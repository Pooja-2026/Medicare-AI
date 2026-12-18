import sys
import os

# Add current dir to path to import lab
sys.path.append(os.getcwd())

from lab.analyzer import analyze_values

def test_universal_analysis():
    print("Testing Universal Analysis Logic...")
    
    # 1. Standard matched values
    matched = {
        "hemoglobin": 13.5,
        "wbc": 4.5
    }
    
    # 2. Extra findings (what LLM might output for complex reports)
    extra = [
        {
            "name": "Chest X-Ray",
            "value": "Normal",
            "unit": "",
            "ref_range": "Normal appearance",
            "status": "normal",
            "category": "Radiology",
            "advice": "Continue healthy lifestyle."
        },
        {
            "name": "PSA Level",
            "value": "8.2",
            "unit": "ng/mL",
            "ref_range": "0.0 - 4.0",
            "status": "high",
            "category": "Oncology",
            "advice": "Consult a urologist for further screening."
        }
    ]
    
    result = analyze_values(matched, gender="male", extra_findings=extra)
    
    print(f"Overall Risk: {result['overall_risk']}")
    print(f"Total Results: {len(result['results'])}")
    print(f"Summary: {result['summary']}")
    
    for res in result['results']:
        print(f"- {res['simple_name']}: {res['value']} {res['unit']} [{res['status'].upper()}]")
        print(f"  Message: {res['message']}")
    
    # Verify categories
    print("\nCategories found:")
    for cat in result['categories']:
        print(f"  {cat}")

if __name__ == "__main__":
    test_universal_analysis()
