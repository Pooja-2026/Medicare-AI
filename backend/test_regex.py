import re

lines = [
    "T3 1.2",
    "T4 0.89",
    "TSH 4.5",
    "T3 (Triiodothyronine) : 120",
    "T4 (Thyroxine) : 0.89",
    "TSH (Thyroid Stimulating Hormone) : 4.5",
    "T3     1.2   0.5-1.5",
    "T4     0.89   0.7-1.9",
    "TSH    4.5   0.4-4.0"
]

for line in lines:
    line = line.strip()
    # Pattern 1
    m = re.search(
        r'([A-Za-z][A-Za-z0-9\s\.\-/\(\)%]+?)\s*[:\|=]?\s*(\d+\.?\d*)\s*([a-zA-Z%µ/]+)?',
        line
    )
    # Pattern 2
    m2 = re.match(
        r'^([A-Za-z][A-Za-z0-9\s\.\-/\(\)%]{2,30}?)\s{2,}(\d+\.?\d*)',
        line
    )
    
    print(f"Line: {line}")
    if m:
        print(f"  Pattern 1 Matched: Name='{m.group(1)}', Value='{m.group(2)}'")
    if m2:
        print(f"  Pattern 2 Matched: Name='{m2.group(1)}', Value='{m2.group(2)}'")
    print("-" * 40)
