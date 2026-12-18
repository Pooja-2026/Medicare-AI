"""
extractor.py
Extracts lab values from PDF reports and image-based scanned reports.
Pipeline:
  1. Try pypdf text extraction (digital PDFs)
  2. Fall back to pdfplumber (better table parsing)
  3. Fall back to pytesseract OCR (scanned/image PDFs)
  4. Parse extracted text with regex patterns
  5. Match against known parameter names using fuzzy matching
"""

import re
import io
import os
import logging
import json
import requests as http_requests

logger = logging.getLogger(__name__)


# ─── Step 1: Extract raw text from uploaded file ──────────────────────────────

def extract_text_from_file(file_bytes: bytes, filename: str) -> str:
    """
    Extract all text from a PDF or image file.
    Returns combined text string.
    """
    ext = filename.lower().split('.')[-1]

    if ext in ('jpg', 'jpeg', 'png', 'bmp', 'tiff', 'tif', 'webp'):
        return _ocr_image(file_bytes)

    if ext == 'pdf':
        text = _extract_pdf_pypdf(file_bytes)
        if len(text.strip()) < 50:
            text = _extract_pdf_pdfplumber(file_bytes)
        if len(text.strip()) < 50:
            text = _ocr_pdf(file_bytes)
        return text

    # Plain text file
    try:
        return file_bytes.decode('utf-8', errors='ignore')
    except Exception:
        return ""


def _extract_pdf_pypdf(file_bytes: bytes) -> str:
    try:
        from pypdf import PdfReader
        reader = PdfReader(io.BytesIO(file_bytes))
        pages = []
        for page in reader.pages:
            t = page.extract_text() or ""
            pages.append(t)
        return "\n".join(pages)
    except Exception as e:
        logger.warning(f"pypdf failed: {e}")
        return ""


def _extract_pdf_pdfplumber(file_bytes: bytes) -> str:
    try:
        import pdfplumber
        text_parts = []
        with pdfplumber.open(io.BytesIO(file_bytes)) as pdf:
            for page in pdf.pages:
                # Extract raw text
                t = page.extract_text() or ""
                text_parts.append(t)
                # Also extract tables as text rows
                tables = page.extract_tables() or []
                for table in tables:
                    for row in table:
                        if row:
                            row_text = "  |  ".join(str(cell or "") for cell in row)
                            text_parts.append(row_text)
        return "\n".join(text_parts)
    except Exception as e:
        logger.warning(f"pdfplumber failed: {e}")
        return ""


def _ocr_image(file_bytes: bytes) -> str:
    try:
        import pytesseract
        from PIL import Image
        img = Image.open(io.BytesIO(file_bytes))
        # Enhance for OCR
        img = img.convert('L')  # grayscale
        text = pytesseract.image_to_string(img, config='--psm 6')
        return text
    except ImportError:
        return "[OCR not available - install pytesseract and pillow]"
    except Exception as e:
        logger.warning(f"OCR image failed: {e}")
        return ""


def _ocr_pdf(file_bytes: bytes) -> str:
    try:
        from pdf2image import convert_from_bytes
        import pytesseract
        images = convert_from_bytes(file_bytes, dpi=300)
        texts = []
        for img in images:
            text = pytesseract.image_to_string(img, config='--psm 6')
            texts.append(text)
        return "\n".join(texts)
    except ImportError:
        return "[OCR not available - install pdf2image and pytesseract]"
    except Exception as e:
        logger.warning(f"OCR PDF failed: {e}")
        return ""


# ─── Step 2: Parse extracted text into key-value pairs ────────────────────────

def parse_lab_values(raw_text: str) -> dict:
    """
    Parse raw text and return dict of {parameter_name: numeric_value}.
    Handles various report formats: tabular, colon-separated, space-separated.
    """
    lines = raw_text.split('\n')
    found = {}

    for line in lines:
        line = line.strip()
        if not line:
            continue

        # Try multiple patterns to extract name + value pairs
        # We use finditer to handle lines with multiple columns/parameters

        # Pattern 1: Standard Name : Value (handles separators like :, =, |, or many dots)
        matches = re.finditer(
            r'([A-Za-z][A-Za-z0-9\s\.\-/\(\)%]{2,50}?)\s*([:\|=]|\.{3,})\s*([<>]?\s*\d+\.?\d*)\s*([a-zA-Z%µ/]+)?',
            line
        )
        for m in matches:
            name = m.group(1).strip()
            name = re.sub(r'[\.\s\-_:=|]+$', '', name).lower()
            try:
                # Group 3 is the value in this refined regex
                value_str = m.group(3).replace('<', '').replace('>', '').strip()
                value = float(value_str)
                found[name] = value
            except ValueError:
                pass

        # Pattern 2: Tabular format without explicit separators (at least 2 spaces)
        matches2 = re.finditer(
            r'([A-Za-z][A-Za-z0-9\s\.\-/\(\)%]{2,30}?)\s{2,}([<>]?\s*\d+\.?\d*)',
            line
        )
        for m2 in matches2:
            name = m2.group(1).strip()
            name = re.sub(r'[\.\s\-_:=|]+$', '', name).lower()
            if len(name) < 2 or name.isdigit():
                continue
            try:
                value = float(m2.group(2).replace('<', '').replace('>', '').strip())
                if name not in found:
                    found[name] = value
            except ValueError:
                pass

    return found


# ─── Step 3: Match parsed names to known parameters ───────────────────────────

def match_to_known_parameters(parsed: dict) -> dict:
    """
    Match raw parsed keys to known parameter keys using alias matching.
    Returns {canonical_key: value}
    """
    from lab.normal_ranges import NORMAL_RANGES

    matched = {}
    used_canonical = set()

    for raw_name, value in parsed.items():
        raw_clean = raw_name.lower().strip()
        # Also try cleaning the name of parenthetical info for matching
        # e.g. "Hemoglobin (Hb)" -> "Hemoglobin"
        raw_base = re.sub(r'\(.*?\)', '', raw_clean).strip()

        best_match = None
        best_score = 0

        for canonical, info in NORMAL_RANGES.items():
            if canonical in used_canonical:
                continue

            aliases = [a.lower() for a in info.get('aliases', [])]
            aliases.append(canonical.lower())

            # Try to match both the raw name and the cleaned base name
            for candidate in [raw_clean, raw_base]:
                if not candidate: continue

                # Exact match
                if candidate in aliases:
                    best_match = canonical
                    best_score = 100
                    break

                # Substring match — check if any alias is contained in raw or vice versa
                for alias in aliases:
                    if alias in candidate or candidate in alias:
                        # Basic score based on length overlap
                        score = len(alias) / max(len(candidate), len(alias)) * 95
                        if score > best_score:
                            best_score = score
                            best_match = canonical
                
                if best_score == 100: break

        if best_match and best_score >= 45:
            matched[best_match] = value
            used_canonical.add(best_match)

    return matched


# ─── Step 4: AI Extraction Fallback ──────────────────────────────────────────

def extract_findings_with_ai(raw_text: str) -> list:
    """
    Use Groq LLM to extract all clinical findings from any medical report.
    Returns: [
        {
          "name": "...", 
          "value": "...", 
          "unit": "...", 
          "ref_range": "...", 
          "status": "normal|low|high|critical_low|critical_high",
          "category": "...",
          "advice": "..."
        },
        ...
    ]
    """
    api_key = os.environ.get('GROQ_API_KEY')
    if not api_key:
        return []

    # Use a larger snippet for complex reports
    text_snippet = raw_text[:8000]

    prompt = f"""
Analyze the following medical report text and extract ALL clinical findings, test results, or observations into a structured JSON list.

Rules:
1. Extract EVERY finding (e.g., Blood tests, Radiology observations, Biopsy results, etc.).
2. Include both numeric values (e.g. 14.2) and qualitative findings (e.g. "Positive", "Trace", "Normal", "Reactive", "Grade 2").
3. Capture the 'reference_range' if explicitly mentioned in the text for that finding.
4. Determine 'status' based on the report's own flags or reference ranges: "normal", "low", "high", "critical_low", or "critical_high".
5. Categorize each finding (e.g., "CBC", "Radiology", "Liver Function", "General Observation").
6. If a finding is abnormal, briefly include 'advice' (general health tip).

Return ONLY a JSON object with a "findings" key:
{{
  "findings": [
    {{
      "name": "Hemoglobin",
      "value": "13.5",
      "unit": "g/dL",
      "ref_range": "13.0 - 17.0",
      "status": "normal",
      "category": "CBC",
      "advice": ""
    }}
  ]
}}

Text to analyze:
{text_snippet}
"""

    payload = {
        "model": "llama-3.3-70b-versatile",
        "messages": [
            {"role": "system", "content": "You are a professional medical data extraction agent. You output ONLY valid JSON."},
            {"role": "user", "content": prompt}
        ],
        "temperature": 0.1,
        "response_format": { "type": "json_object" }
    }

    try:
        resp = http_requests.post(
            "https://api.groq.com/openai/v1/chat/completions",
            json=payload,
            headers={"Authorization": f"Bearer {api_key.strip('\"')}"},
            timeout=45
        )
        resp.raise_for_status()
        data = resp.json()["choices"][0]["message"]["content"]
        extracted = json.loads(data).get("findings", [])
        return extracted
    except Exception as e:
        logger.error(f"AI extraction failed: {e}")
        return []


# ─── Step 5: Full pipeline ────────────────────────────────────────────────────

def process_lab_report(file_bytes: bytes, filename: str) -> dict:
    """
    Full pipeline: file → text → parsed values → matched parameters
    Returns {
        "raw_text": str,
        "parsed_values": dict,
        "matched_values": dict,
        "extra_findings": list   # For non-numeric or non-matched findings
    }
    """
    raw_text = extract_text_from_file(file_bytes, filename)
    
    # Standard Pipeline: Regex Match
    parsed   = parse_lab_values(raw_text)
    matched  = match_to_known_parameters(parsed)

    extra_findings = []
    
    # For complex reports, or if regex found very little, trigger Universal AI Extraction
    if len(matched) < 3 and len(raw_text.strip()) > 100:
        logger.info("Triggering Universal AI Extraction for complex report...")
        findings = extract_findings_with_ai(raw_text)
        
        # Integrate AI findings
        for f in findings:
            name = f.get("name", "").strip()
            # Try to match AI name to known parameters for "matched_values" (standard lookup)
            m = match_to_known_parameters({name: f.get("value")})
            if m:
                # If it's a known numeric parameter, add to matched_values
                for k, v in m.items():
                    if k not in matched: matched[k] = v
            else:
                # If it's qualitative or unknown, add to extra_findings
                extra_findings.append(f)

    return {
        "raw_text":       raw_text[:5000],   # first 5k for UI context
        "parsed_values":  parsed,
        "matched_values": matched,
        "extra_findings": extra_findings
    }
