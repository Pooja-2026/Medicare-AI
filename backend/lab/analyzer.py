"""
analyzer.py
Compares extracted lab values against normal ranges.
Produces structured analysis results with status, explanation, and advice.
"""

from lab.normal_ranges import NORMAL_RANGES, CATEGORY_ORDER, CATEGORY_ICONS


STATUS_NORMAL   = "normal"
STATUS_LOW      = "low"
STATUS_HIGH     = "high"
STATUS_CRIT_LOW  = "critical_low"
STATUS_CRIT_HIGH = "critical_high"


def analyze_values(matched_values: dict, gender: str = "common", extra_findings: list = None) -> dict:
    """
    Compare matched lab values against normal ranges, and integrate extra findings.
    """
    results = []
    extra_findings = extra_findings or []

    # 1. Process matched (standard) values
    for canonical, value in matched_values.items():
        info = NORMAL_RANGES.get(canonical)
        if not info:
            continue

        # Get the correct range for this gender
        if gender in ("male", "female") and gender in info:
            ref_range = info[gender]
        elif "common" in info:
            ref_range = info["common"]
        elif "male" in info:
            ref_range = info["male"]
        else:
            continue

        ref_min = ref_range.get("min")
        ref_max = ref_range.get("max")
        crit_low  = info.get("critical_low")
        crit_high = info.get("critical_high")

        # Determine status
        try:
            val_num = float(value)
            if crit_low is not None and val_num < crit_low:
                status = STATUS_CRIT_LOW
            elif crit_high is not None and val_num > crit_high:
                status = STATUS_CRIT_HIGH
            elif ref_min is not None and val_num < ref_min:
                status = STATUS_LOW
            elif ref_max is not None and val_num > ref_max:
                status = STATUS_HIGH
            else:
                status = STATUS_NORMAL
        except (ValueError, TypeError):
            status = STATUS_NORMAL

        # Deviation logic (only if numeric)
        deviation_pct = 0
        severity_word = ""
        try:
            val_num = float(value)
            if status in (STATUS_LOW, STATUS_CRIT_LOW) and ref_min and ref_min > 0:
                deviation_pct = round((ref_min - val_num) / ref_min * 100, 1)
                severity_word = _severity_word(deviation_pct)
            elif status in (STATUS_HIGH, STATUS_CRIT_HIGH) and ref_max and ref_max > 0:
                deviation_pct = round((val_num - ref_max) / ref_max * 100, 1)
                severity_word = _severity_word(deviation_pct)
        except: pass

        # Build human-readable message
        message = _build_message(
            info, value, status, severity_word,
            ref_min, ref_max, info.get("unit", "")
        )

        results.append({
            "canonical":     canonical,
            "simple_name":   info.get("simple_name", canonical.replace("_", " ").title()),
            "category":      info.get("category", "Other"),
            "value":         value,
            "unit":          info.get("unit", ""),
            "ref_min":       ref_min,
            "ref_max":       ref_max,
            "status":        status,
            "severity_word": severity_word,
            "deviation_pct": deviation_pct,
            "message":       message,
            "low_meaning":   info.get("low_meaning", ""),
            "high_meaning":  info.get("high_meaning", ""),
            "advice":        info.get("advice_low" if "low" in status else "advice_high", ""),
        })

    # 2. Process extra (non-standard/complex) findings
    for find in extra_findings:
        status = find.get("status", "normal").lower()
        # Normalize status to our constants
        if "crit" in status and "low" in status: status = STATUS_CRIT_LOW
        elif "crit" in status and "high" in status: status = STATUS_CRIT_HIGH
        elif "low" in status: status = STATUS_LOW
        elif "high" in status: status = STATUS_HIGH
        else: status = STATUS_NORMAL

        name = find.get("name", "Unknown Finding")
        val  = find.get("value", "")
        unit = find.get("unit", "")
        ref  = find.get("ref_range", "")
        cat  = find.get("category", "Other")
        adv  = find.get("advice", "")

        # Build a message for the finding
        prefix = "✅" if status == STATUS_NORMAL else "🚨" if "crit" in status else "⚠️"
        msg = f"{prefix} {name}: {val} {unit}. (Ref: {ref})"
        
        results.append({
            "canonical":     name.lower().replace(" ", "_"),
            "simple_name":   name,
            "category":      cat,
            "value":         val,
            "unit":          unit,
            "ref_min":       None, # Can't easily split ref_range string here
            "ref_max":       None,
            "status":        status,
            "severity_word": "",
            "deviation_pct": 0,
            "message":       msg,
            "low_meaning":   f"Finding is recorded as {status}.",
            "high_meaning":  f"Finding is recorded as {status}.",
            "advice":        adv,
        })

    # Sort and Group
    status_priority = {
        STATUS_CRIT_LOW: 0, STATUS_CRIT_HIGH: 0,
        STATUS_LOW: 1, STATUS_HIGH: 1,
        STATUS_NORMAL: 2
    }
    results.sort(key=lambda r: (status_priority.get(r["status"], 2), r["category"]))

    summary = {
        "total":    len(results),
        "normal":   sum(1 for r in results if r["status"] == STATUS_NORMAL),
        "low":      sum(1 for r in results if r["status"] in (STATUS_LOW, STATUS_CRIT_LOW)),
        "high":     sum(1 for r in results if r["status"] in (STATUS_HIGH, STATUS_CRIT_HIGH)),
        "critical": sum(1 for r in results if r["status"] in (STATUS_CRIT_LOW, STATUS_CRIT_HIGH)),
    }

    critical_alerts = [r for r in results if r["status"] in (STATUS_CRIT_LOW, STATUS_CRIT_HIGH)]

    if summary["critical"] > 0: overall_risk = "critical"
    elif summary["high"] + summary["low"] > 3: overall_risk = "high"
    elif summary["high"] + summary["low"] > 0: overall_risk = "moderate"
    else: overall_risk = "low"

    categories = {}
    # Use Category Order but also handle new ones
    all_cats = list(CATEGORY_ORDER)
    for r in results:
        if r["category"] not in all_cats: all_cats.append(r["category"])

    for cat_name in all_cats:
        cat_results = [r for r in results if r["category"] == cat_name]
        if cat_results:
            categories[cat_name] = {
                "icon":    CATEGORY_ICONS.get(cat_name, "🔬"),
                "results": cat_results,
            }

    return {
        "results":        results,
        "summary":        summary,
        "categories":     categories,
        "overall_risk":   overall_risk,
        "critical_alerts": critical_alerts,
    }


def _severity_word(deviation_pct: float) -> str:
    if deviation_pct < 10:
        return "slightly"
    elif deviation_pct < 25:
        return "moderately"
    elif deviation_pct < 50:
        return "significantly"
    else:
        return "severely"


def _build_message(info, value, status, severity_word, ref_min, ref_max, unit) -> str:
    name = info.get("simple_name", "This parameter")

    if status == STATUS_NORMAL:
        return f"✅ {name} is normal ({value} {unit}). No action needed."

    if status == STATUS_CRIT_LOW:
        return (f"🚨 CRITICAL: {name} is dangerously low ({value} {unit}). "
                f"Normal range: {ref_min}–{ref_max} {unit}. Seek immediate medical attention.")

    if status == STATUS_CRIT_HIGH:
        return (f"🚨 CRITICAL: {name} is dangerously high ({value} {unit}). "
                f"Normal range: {ref_min}–{ref_max} {unit}. Seek immediate medical attention.")

    if status == STATUS_LOW:
        ref_str = f"{ref_min}–{ref_max} {unit}" if ref_max else f"above {ref_min} {unit}"
        return (f"⬇️ {name} is {severity_word} low ({value} {unit}). "
                f"Normal range: {ref_str}. "
                f"{info.get('low_meaning', '')}")

    if status == STATUS_HIGH:
        ref_str = f"{ref_min}–{ref_max} {unit}" if ref_max else f"below {ref_max} {unit}"
        return (f"⬆️ {name} is {severity_word} high ({value} {unit}). "
                f"Normal range: {ref_str}. "
                f"{info.get('high_meaning', '')}")

    return f"{name}: {value} {unit}"


def format_for_ai_prompt(analysis: dict, raw_text_snippet: str, report_type: str = "Auto-Detect") -> str:
    """Build a compact prompt for Ollama to generate patient-friendly explanation."""
    lines = [f"Report Type: {report_type}\n"]
    lines.append("Lab Report Analysis — findings for AI to explain in simple language:\n")

    for r in analysis["results"]:
        if r["status"] != STATUS_NORMAL:
            lines.append(
                f"- {r['simple_name']}: {r['value']} {r['unit']} "
                f"[{r['status'].upper()}] — {r['message'][:120]}"
            )

    if not any(r["status"] != STATUS_NORMAL for r in analysis["results"]):
        lines.append("All parameters are within normal range.")

    expected = _get_expected_parameters(report_type)
    if expected:
        lines.append("\nExpected standard parameters for this report type (for your reference):")
        lines.append(", ".join(expected))

    lines.append(f"\nOverall Risk: {analysis['overall_risk'].upper()}")
    lines.append(f"\nRaw report snippet:\n{raw_text_snippet[:800]}")
    return "\n".join(lines)


def _get_expected_parameters(report_type: str) -> list:
    rt = report_type.lower()
    expected = []
    cat = None
    
    if "cbc" in rt or "blood count" in rt: cat = "CBC"
    elif "lipid" in rt: cat = "Lipid Profile"
    elif "liver" in rt or "lft" in rt: cat = "Liver Function"
    elif "sugar" in rt or "glucose" in rt: cat = "Blood Sugar"
    elif "kidney" in rt or "kft" in rt: cat = "Kidney Function"
    elif "thyroid" in rt or "tft" in rt: cat = "Thyroid"
    elif "iron" in rt: cat = "Iron Studies"
    elif "vitamin" in rt: cat = "Vitamins"
    elif "electrolyte" in rt: cat = "Electrolytes"

    if cat:
        for key, info in NORMAL_RANGES.items():
            if info.get('category') == cat:
                expected.append(info.get('simple_name', key))
    elif "full body" in rt or "checkup" in rt:
        for key, info in NORMAL_RANGES.items():
            expected.append(info.get('simple_name', key))
            
    return expected
