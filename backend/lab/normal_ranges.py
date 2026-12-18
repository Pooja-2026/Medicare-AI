"""
normal_ranges.py
Complete medical normal ranges database for lab report analysis.
Covers: CBC, Blood Sugar, Lipid Profile, LFT, KFT, Thyroid, Iron studies, Vitamins
"""

# ─── Structure for each test parameter ────────────────────────────────────────
# {
#   "aliases": [...],       # alternate names found in reports
#   "unit": "...",          # standard unit
#   "male":   {"min": x, "max": y},
#   "female": {"min": x, "max": y},
#   "common": {"min": x, "max": y},   # if same for both genders
#   "critical_low": x,     # emergency low
#   "critical_high": y,    # emergency high
#   "category": "...",     # CBC / Sugar / Lipid / LFT / KFT / Thyroid / Vitamin / Iron
#   "simple_name": "...",  # plain english name
#   "low_meaning": "...",  # what low value means in simple language
#   "high_meaning": "...", # what high value means in simple language
#   "advice_low": "...",   # what to do if low
#   "advice_high": "...",  # what to do if high
# }

NORMAL_RANGES = {

    # ═══════════════════════════════════════════════════════════════
    # CBC — Complete Blood Count
    # ═══════════════════════════════════════════════════════════════

    "hemoglobin": {
        "aliases": ["hb", "hgb", "haemoglobin", "hemoglobin", "h.b", "hb%", "hemoglobin level", "hb level"],
        "unit": "g/dL",
        "male":   {"min": 13.5, "max": 17.5},
        "female": {"min": 12.0, "max": 15.5},
        "critical_low": 7.0, "critical_high": 20.0,
        "category": "CBC",
        "simple_name": "Hemoglobin (Blood Level)",
        "low_meaning": "Your blood has less oxygen-carrying capacity than normal. This may indicate anemia — your body may feel tired, weak, or short of breath.",
        "high_meaning": "Your hemoglobin is higher than normal. This can happen due to dehydration, smoking, or living at high altitude. Rarely it can indicate a blood disorder.",
        "advice_low": "Eat iron-rich foods: spinach, dates, pomegranate, lentils, eggs, red meat. Consult a doctor — you may need iron supplements or further tests.",
        "advice_high": "Drink more water. Stop smoking if applicable. Consult a doctor for further evaluation.",
    },

    "rbc": {
        "aliases": ["rbc", "red blood cell", "red blood count", "erythrocytes", "red cell count"],
        "unit": "million/µL",
        "male":   {"min": 4.5, "max": 5.9},
        "female": {"min": 4.0, "max": 5.2},
        "critical_low": 2.5, "critical_high": 8.0,
        "category": "CBC",
        "simple_name": "Red Blood Cells (RBC)",
        "low_meaning": "You have fewer red blood cells than normal. This means less oxygen is being carried in your blood, causing fatigue and weakness.",
        "high_meaning": "Too many red blood cells. This can thicken your blood and increase clotting risk.",
        "advice_low": "Increase iron, B12, and folate intake. See a doctor for further testing.",
        "advice_high": "Stay well hydrated. Doctor may investigate for polycythemia.",
    },

    "wbc": {
        "aliases": ["wbc", "white blood cell", "white blood count", "leukocytes", "tlc", "total leukocyte count", "total wbc"],
        "unit": "thousand/µL",
        "common": {"min": 4.5, "max": 11.0},
        "critical_low": 2.0, "critical_high": 30.0,
        "category": "CBC",
        "simple_name": "White Blood Cells (WBC / Immunity Cells)",
        "low_meaning": "Low immunity cells — your body may struggle to fight infections. You are more vulnerable to getting sick.",
        "high_meaning": "High immunity cells — your body is fighting something. This often means infection, inflammation, or stress. Rarely it could indicate a blood disorder.",
        "advice_low": "Avoid crowded places. Eat well. See a doctor urgently if very low.",
        "advice_high": "Look for signs of infection (fever, pain). Consult doctor if persistently high.",
    },

    "platelets": {
        "aliases": ["platelets", "platelet count", "plt", "thrombocytes", "thrombocyte count"],
        "unit": "thousand/µL",
        "common": {"min": 150, "max": 400},
        "critical_low": 50, "critical_high": 1000,
        "category": "CBC",
        "simple_name": "Platelets (Clotting Cells)",
        "low_meaning": "Low platelets means your blood may not clot properly. Even small cuts can bleed for longer. Risk of internal bleeding if very low.",
        "high_meaning": "Too many platelets — higher risk of blood clots which can block blood vessels.",
        "advice_low": "Avoid blood thinners (aspirin). Be careful with cuts. Urgently see doctor if below 50.",
        "advice_high": "Stay hydrated. Doctor may investigate for clotting disorders.",
    },

    "hematocrit": {
        "aliases": ["hematocrit", "haematocrit", "hct", "pcv", "packed cell volume"],
        "unit": "%",
        "male":   {"min": 41, "max": 53},
        "female": {"min": 36, "max": 46},
        "critical_low": 20, "critical_high": 65,
        "category": "CBC",
        "simple_name": "Hematocrit (Blood Thickness)",
        "low_meaning": "Your blood has fewer solid cells than normal — sign of anemia or blood loss.",
        "high_meaning": "Blood is thicker than normal — dehydration or blood disorder possible.",
        "advice_low": "Treat underlying anemia. Iron and B12 supplements may help.",
        "advice_high": "Drink more fluids. Consult doctor.",
    },

    "mcv": {
        "aliases": ["mcv", "mean corpuscular volume", "mean cell volume"],
        "unit": "fL",
        "common": {"min": 80, "max": 100},
        "critical_low": 60, "critical_high": 120,
        "category": "CBC",
        "simple_name": "MCV (Red Cell Size)",
        "low_meaning": "Your red blood cells are smaller than normal — common in iron deficiency anemia.",
        "high_meaning": "Your red blood cells are larger than normal — common in B12 or folate deficiency.",
        "advice_low": "Check iron levels. Iron-rich diet recommended.",
        "advice_high": "Check Vitamin B12 and folate levels. Supplement if needed.",
    },

    "mch": {
        "aliases": ["mch", "mean corpuscular hemoglobin", "mean cell hemoglobin"],
        "unit": "pg",
        "common": {"min": 27, "max": 33},
        "critical_low": 15, "critical_high": 45,
        "category": "CBC",
        "simple_name": "MCH (Hemoglobin per Cell)",
        "low_meaning": "Each red blood cell carries less hemoglobin — iron deficiency likely.",
        "high_meaning": "Each red blood cell carries more hemoglobin than normal — B12 or folate issue possible.",
        "advice_low": "Iron supplements and iron-rich diet. Consult doctor.",
        "advice_high": "Check B12 and folate levels.",
    },

    "neutrophils": {
        "aliases": ["neutrophils", "neutrophil", "neut", "polymorphs", "pmn", "seg"],
        "unit": "%",
        "common": {"min": 50, "max": 70},
        "critical_low": 10, "critical_high": 95,
        "category": "CBC",
        "simple_name": "Neutrophils (Bacteria Fighters)",
        "low_meaning": "Low neutrophils — increased risk of bacterial infections.",
        "high_meaning": "High neutrophils — body is actively fighting a bacterial infection or under stress.",
        "advice_low": "Avoid infection risk. Consult doctor urgently if very low.",
        "advice_high": "Likely sign of bacterial infection. Take prescribed antibiotics if recommended.",
    },

    "lymphocytes": {
        "aliases": ["lymphocytes", "lymphocyte", "lymph", "lymphs"],
        "unit": "%",
        "common": {"min": 20, "max": 40},
        "critical_low": 5, "critical_high": 90,
        "category": "CBC",
        "simple_name": "Lymphocytes (Virus Fighters)",
        "low_meaning": "Low lymphocytes — reduced ability to fight viral infections.",
        "high_meaning": "High lymphocytes — body may be fighting a viral infection like cold, flu, or dengue.",
        "advice_low": "Boost immunity: good sleep, nutrition, exercise.",
        "advice_high": "Rest, hydrate, and monitor for viral symptoms. Consult doctor if very high.",
    },

    "eosinophils": {
        "aliases": ["eosinophils", "eosinophil", "eos"],
        "unit": "%",
        "common": {"min": 1, "max": 4},
        "critical_low": 0, "critical_high": 30,
        "category": "CBC",
        "simple_name": "Eosinophils (Allergy/Parasite Fighters)",
        "low_meaning": "Slightly low eosinophils — usually not a concern.",
        "high_meaning": "High eosinophils — may indicate allergy, asthma, or parasitic infection.",
        "advice_low": "Usually no action needed.",
        "advice_high": "Consult doctor for allergy testing or parasite screening.",
    },

    # ═══════════════════════════════════════════════════════════════
    # BLOOD SUGAR
    # ═══════════════════════════════════════════════════════════════

    "fasting_glucose": {
        "aliases": ["fasting glucose", "fasting blood sugar", "fbs", "fasting sugar", "glucose fasting",
                    "blood glucose fasting", "fasting blood glucose", "fbg", "sugar fasting", "bs fasting", "s. fasting", "sugar (fasting)", "fasting (sugar)"],
        "unit": "mg/dL",
        "common": {"min": 70, "max": 99},
        "critical_low": 50, "critical_high": 400,
        "category": "Blood Sugar",
        "simple_name": "Fasting Blood Sugar",
        "low_meaning": "Your sugar level is too low (hypoglycemia). You may feel shaky, dizzy, or sweaty. This can be dangerous.",
        "high_meaning": "Your fasting sugar is higher than normal. 100-125 means pre-diabetes, above 126 means diabetes is likely.",
        "advice_low": "Eat or drink something sugary immediately. If recurring, see a doctor.",
        "advice_high": "Reduce sugar, refined carbs, and sweets. Exercise daily. Consult doctor for diabetes management.",
    },

    "postprandial_glucose": {
        "aliases": ["postprandial glucose", "pp glucose", "post meal glucose", "2hr pp", "2 hour pp",
                    "post prandial", "ppbs", "2hpp", "post meal sugar"],
        "unit": "mg/dL",
        "common": {"min": 70, "max": 139},
        "critical_low": 50, "critical_high": 500,
        "category": "Blood Sugar",
        "simple_name": "Post-Meal Blood Sugar (2hr after eating)",
        "low_meaning": "Sugar dropped too low after eating — consult doctor about insulin/medication.",
        "high_meaning": "Sugar after meal is too high. 140-199 is pre-diabetic range. Above 200 strongly suggests diabetes.",
        "advice_low": "Review medications with doctor. Eat smaller, more frequent meals.",
        "advice_high": "Limit refined carbs and sugary drinks. Walk 30 minutes after meals. See doctor.",
    },

    "hba1c": {
        "aliases": ["hba1c", "hb a1c", "a1c", "glycated hemoglobin", "glycosylated hemoglobin",
                    "hemoglobin a1c", "hba 1c", "glycohemoglobin"],
        "unit": "%",
        "common": {"min": 4.0, "max": 5.6},
        "critical_low": 3.0, "critical_high": 15.0,
        "category": "Blood Sugar",
        "simple_name": "HbA1c (3-Month Average Sugar)",
        "low_meaning": "Your average blood sugar over 3 months has been very low — check for hypoglycemia causes.",
        "high_meaning": "5.7-6.4% = Pre-diabetes. 6.5% and above = Diabetes. This is your average sugar for the past 3 months.",
        "advice_low": "Discuss with doctor — may indicate over-medication.",
        "advice_high": "Diet control, regular exercise, medication if prescribed. Monitor sugar daily.",
    },

    "random_glucose": {
        "aliases": ["random glucose", "random blood sugar", "rbs", "random sugar", "blood glucose random", "sugar random", "bs random", "s. random"],
        "unit": "mg/dL",
        "common": {"min": 70, "max": 199},
        "critical_low": 50, "critical_high": 500,
        "category": "Blood Sugar",
        "simple_name": "Random Blood Sugar",
        "low_meaning": "Random sugar level is below normal — risk of hypoglycemia.",
        "high_meaning": "Above 200 with symptoms like frequent urination or thirst strongly suggests diabetes.",
        "advice_low": "Eat something sugary. Consult doctor.",
        "advice_high": "Consult doctor for formal diabetes diagnosis and management.",
    },

    # ═══════════════════════════════════════════════════════════════
    # LIPID PROFILE
    # ═══════════════════════════════════════════════════════════════

    "total_cholesterol": {
        "aliases": ["total cholesterol", "cholesterol total", "cholesterol", "t. cholesterol",
                    "serum cholesterol", "chol"],
        "unit": "mg/dL",
        "common": {"min": 0, "max": 199},
        "critical_low": 0, "critical_high": 300,
        "category": "Lipid Profile",
        "simple_name": "Total Cholesterol",
        "low_meaning": "Very low cholesterol is rare but can affect hormone production.",
        "high_meaning": "High cholesterol means fatty deposits can build up in blood vessels, increasing heart attack and stroke risk.",
        "advice_low": "Usually no action needed unless very low.",
        "advice_high": "Reduce fried foods, red meat, full-fat dairy. Exercise 30 min daily. Doctor may prescribe statins.",
    },

    "ldl": {
        "aliases": ["ldl", "ldl cholesterol", "ldl-c", "low density lipoprotein", "ldl-cholesterol",
                    "bad cholesterol", "ldl chol"],
        "unit": "mg/dL",
        "common": {"min": 0, "max": 99},
        "critical_low": 0, "critical_high": 250,
        "category": "Lipid Profile",
        "simple_name": "LDL (Bad Cholesterol)",
        "low_meaning": "LDL is very low — usually a good thing unless on medication causing this.",
        "high_meaning": "LDL is the 'bad' cholesterol. High LDL clogs arteries and increases heart attack and stroke risk significantly.",
        "advice_low": "Usually good. No action unless extremely low.",
        "advice_high": "Cut saturated fats (ghee, butter, red meat). Eat oats, almonds, olive oil. Exercise. Doctor may start statin medicine.",
    },

    "hdl": {
        "aliases": ["hdl", "hdl cholesterol", "hdl-c", "high density lipoprotein", "good cholesterol",
                    "hdl-cholesterol", "hdl chol"],
        "unit": "mg/dL",
        "male":   {"min": 40, "max": 999},
        "female": {"min": 50, "max": 999},
        "critical_low": 20, "critical_high": 999,
        "category": "Lipid Profile",
        "simple_name": "HDL (Good Cholesterol)",
        "low_meaning": "HDL is the 'good' cholesterol that removes bad cholesterol from arteries. Low HDL increases heart risk.",
        "high_meaning": "High HDL is generally good — it protects your heart.",
        "advice_low": "Exercise regularly (most effective way to raise HDL). Stop smoking. Eat healthy fats (nuts, avocado, olive oil).",
        "advice_high": "Great news! Keep up the healthy lifestyle.",
    },

    "triglycerides": {
        "aliases": ["triglycerides", "triglyceride", "tg", "trigs", "serum triglycerides",
                    "s. triglycerides", "trig"],
        "unit": "mg/dL",
        "common": {"min": 0, "max": 149},
        "critical_low": 0, "critical_high": 1000,
        "category": "Lipid Profile",
        "simple_name": "Triglycerides (Blood Fats)",
        "low_meaning": "Very low triglycerides — usually not a concern.",
        "high_meaning": "High triglycerides — excess fat in blood. Increases risk of heart disease and pancreatitis. Often linked to high sugar intake.",
        "advice_low": "No action needed.",
        "advice_high": "Reduce sugar, alcohol, and refined carbs. Increase omega-3 foods (fish, flaxseed). Exercise regularly.",
    },

    "vldl": {
        "aliases": ["vldl", "vldl cholesterol", "very low density lipoprotein"],
        "unit": "mg/dL",
        "common": {"min": 2, "max": 30},
        "critical_low": 0, "critical_high": 100,
        "category": "Lipid Profile",
        "simple_name": "VLDL Cholesterol",
        "low_meaning": "Low VLDL — usually not concerning.",
        "high_meaning": "High VLDL cholesterol contributes to arterial plaque buildup.",
        "advice_low": "No action needed.",
        "advice_high": "Reduce triglycerides through diet and exercise. Same advice as high triglycerides.",
    },

    # ═══════════════════════════════════════════════════════════════
    # LIVER FUNCTION TESTS (LFT)
    # ═══════════════════════════════════════════════════════════════

    "sgpt": {
        "aliases": ["sgpt", "alt", "alanine aminotransferase", "alanine transaminase", "sgpt/alt",
                    "alat", "serum glutamate pyruvate"],
        "unit": "U/L",
        "male":   {"min": 7, "max": 56},
        "female": {"min": 7, "max": 45},
        "critical_low": 0, "critical_high": 500,
        "category": "Liver Function",
        "simple_name": "SGPT/ALT (Liver Enzyme)",
        "low_meaning": "Low SGPT is normal and not a concern.",
        "high_meaning": "SGPT is a liver enzyme. High levels indicate liver inflammation or damage — from fatty liver, hepatitis, alcohol, or medications.",
        "advice_low": "No action needed.",
        "advice_high": "Avoid alcohol completely. Reduce fatty foods. Consult doctor for liver ultrasound and further tests.",
    },

    "sgot": {
        "aliases": ["sgot", "ast", "aspartate aminotransferase", "aspartate transaminase", "sgot/ast",
                    "asat", "serum glutamic oxaloacetic"],
        "unit": "U/L",
        "male":   {"min": 10, "max": 40},
        "female": {"min": 10, "max": 35},
        "critical_low": 0, "critical_high": 500,
        "category": "Liver Function",
        "simple_name": "SGOT/AST (Liver/Heart Enzyme)",
        "low_meaning": "Low SGOT is normal.",
        "high_meaning": "High SGOT indicates liver or heart damage. Combined with high SGPT strongly suggests liver disease.",
        "advice_low": "No action needed.",
        "advice_high": "Avoid alcohol. Eat a liver-friendly diet (garlic, turmeric, green vegetables). See doctor immediately.",
    },

    "bilirubin_total": {
        "aliases": ["bilirubin total", "total bilirubin", "t. bilirubin", "s. bilirubin",
                    "serum bilirubin", "tbil", "total bil"],
        "unit": "mg/dL",
        "common": {"min": 0.2, "max": 1.2},
        "critical_low": 0, "critical_high": 15,
        "category": "Liver Function",
        "simple_name": "Total Bilirubin (Liver Waste Product)",
        "low_meaning": "Low bilirubin is normal — no concern.",
        "high_meaning": "High bilirubin causes jaundice (yellow skin/eyes). Indicates liver is not processing waste properly.",
        "advice_low": "No action needed.",
        "advice_high": "Avoid alcohol and fatty food. Rest. See doctor urgently — may need liver tests or treatment for jaundice.",
    },

    "alkaline_phosphatase": {
        "aliases": ["alkaline phosphatase", "alp", "alk phos", "alkp", "alkphos"],
        "unit": "U/L",
        "common": {"min": 44, "max": 147},
        "critical_low": 0, "critical_high": 1000,
        "category": "Liver Function",
        "simple_name": "Alkaline Phosphatase (ALP)",
        "low_meaning": "Low ALP is rarely a concern.",
        "high_meaning": "High ALP may indicate liver disease, bile duct blockage, or bone disorders.",
        "advice_low": "Usually no concern.",
        "advice_high": "Doctor will investigate liver or bone causes. Avoid alcohol.",
    },

    "albumin": {
        "aliases": ["albumin", "serum albumin", "s. albumin"],
        "unit": "g/dL",
        "common": {"min": 3.5, "max": 5.0},
        "critical_low": 2.0, "critical_high": 6.5,
        "category": "Liver Function",
        "simple_name": "Albumin (Blood Protein)",
        "low_meaning": "Low albumin means your liver is not making enough protein. Can cause swelling in legs or abdomen.",
        "high_meaning": "High albumin is usually due to dehydration.",
        "advice_low": "High-protein diet (eggs, pulses, chicken). Treat underlying liver disease.",
        "advice_high": "Drink more water.",
    },

    # ═══════════════════════════════════════════════════════════════
    # KIDNEY FUNCTION TESTS (KFT)
    # ═══════════════════════════════════════════════════════════════

    "creatinine": {
        "aliases": ["creatinine", "serum creatinine", "s. creatinine", "creat", "crea"],
        "unit": "mg/dL",
        "male":   {"min": 0.7, "max": 1.2},
        "female": {"min": 0.5, "max": 1.0},
        "critical_low": 0, "critical_high": 10,
        "category": "Kidney Function",
        "simple_name": "Creatinine (Kidney Waste Filter Test)",
        "low_meaning": "Low creatinine is usually harmless — common in elderly or low muscle mass.",
        "high_meaning": "High creatinine means kidneys are not filtering waste properly. This is a sign of kidney stress or damage.",
        "advice_low": "No major concern. Eat adequate protein.",
        "advice_high": "Drink plenty of water. Reduce protein intake temporarily. Avoid NSAIDs (ibuprofen). See doctor urgently.",
    },

    "urea": {
        "aliases": ["urea", "blood urea", "blood urea nitrogen", "bun", "serum urea", "s. urea"],
        "unit": "mg/dL",
        "common": {"min": 15, "max": 45},
        "critical_low": 0, "critical_high": 200,
        "category": "Kidney Function",
        "simple_name": "Blood Urea (Kidney Test)",
        "low_meaning": "Low urea — may be due to low protein diet or liver issues.",
        "high_meaning": "High urea means kidneys are not clearing protein waste. Combined with high creatinine = kidney concern.",
        "advice_low": "No major concern.",
        "advice_high": "Drink more water. Reduce protein. Avoid dehydration. Consult doctor.",
    },

    "uric_acid": {
        "aliases": ["uric acid", "serum uric acid", "s. uric acid", "urate"],
        "unit": "mg/dL",
        "male":   {"min": 3.5, "max": 7.2},
        "female": {"min": 2.6, "max": 6.0},
        "critical_low": 0, "critical_high": 15,
        "category": "Kidney Function",
        "simple_name": "Uric Acid (Gout Risk Marker)",
        "low_meaning": "Low uric acid is rarely a concern.",
        "high_meaning": "High uric acid can cause gout (joint pain, especially big toe). Also linked to kidney stones.",
        "advice_low": "No action needed.",
        "advice_high": "Avoid red meat, organ meat (liver/kidney), shellfish, alcohol, and sugary drinks. Drink 3+ liters of water daily.",
    },

    # ═══════════════════════════════════════════════════════════════
    # THYROID
    # ═══════════════════════════════════════════════════════════════

    "tsh": {
        "aliases": ["tsh", "thyroid stimulating hormone", "thyrotropin", "s.tsh", "serum tsh"],
        "unit": "mIU/L",
        "common": {"min": 0.4, "max": 4.0},
        "critical_low": 0.01, "critical_high": 20,
        "category": "Thyroid",
        "simple_name": "TSH (Thyroid Control Hormone)",
        "low_meaning": "Low TSH means thyroid is overactive (hyperthyroidism) — you may feel anxious, lose weight, have fast heartbeat or feel hot.",
        "high_meaning": "High TSH means thyroid is underactive (hypothyroidism) — you may feel tired, gain weight, feel cold, or have hair loss.",
        "advice_low": "See doctor — hyperthyroidism needs medication. Avoid excess iodine.",
        "advice_high": "Thyroid hormone replacement may be needed. Take prescribed thyroxine. Regular follow-up with doctor.",
    },

    "t3": {
        "aliases": ["t3", "triiodothyronine", "total t3", "t3 total"],
        "unit": "ng/dL",
        "common": {"min": 80, "max": 200},
        "critical_low": 40, "critical_high": 400,
        "category": "Thyroid",
        "simple_name": "T3 (Active Thyroid Hormone)",
        "low_meaning": "Low T3 — thyroid is not producing enough active hormone. Fatigue and weight gain possible.",
        "high_meaning": "High T3 — thyroid overproducing. Anxiety, weight loss, fast heart rate.",
        "advice_low": "Thyroid medication may be needed. Consult doctor.",
        "advice_high": "Consult doctor for anti-thyroid medication.",
    },

    "t4": {
        "aliases": ["t4", "thyroxine", "total t4", "t4 total", "free t4", "ft4", "t4 (free)", "t4-free"],
        "unit": "µg/dL",
        "common": {"min": 5.0, "max": 12.0},
        "critical_low": 1.0, "critical_high": 25.0,
        "category": "Thyroid",
        "simple_name": "T4 (Thyroid Storage Hormone)",
        "low_meaning": "Low T4 indicates underactive thyroid (hypothyroidism).",
        "high_meaning": "High T4 indicates overactive thyroid (hyperthyroidism).",
        "advice_low": "Thyroxine replacement therapy. Regular monitoring.",
        "advice_high": "Anti-thyroid drugs or other treatment. See specialist.",
    },

    # ═══════════════════════════════════════════════════════════════
    # IRON STUDIES
    # ═══════════════════════════════════════════════════════════════

    "serum_iron": {
        "aliases": ["serum iron", "iron", "s. iron", "fe"],
        "unit": "µg/dL",
        "male":   {"min": 65, "max": 175},
        "female": {"min": 50, "max": 170},
        "critical_low": 20, "critical_high": 400,
        "category": "Iron Studies",
        "simple_name": "Serum Iron",
        "low_meaning": "Low iron in blood — your body is running low on iron, leading to tiredness and weakness.",
        "high_meaning": "Too much iron in blood — can damage organs. May be from supplements overdose or iron storage disease.",
        "advice_low": "Eat iron-rich foods: spinach, dates, pomegranate, lentils, liver, red meat. Take iron supplements as prescribed.",
        "advice_high": "Stop iron supplements. Consult doctor urgently.",
    },

    "ferritin": {
        "aliases": ["ferritin", "serum ferritin", "s. ferritin"],
        "unit": "ng/mL",
        "male":   {"min": 12, "max": 300},
        "female": {"min": 12, "max": 150},
        "critical_low": 5, "critical_high": 1000,
        "category": "Iron Studies",
        "simple_name": "Ferritin (Iron Storage Level)",
        "low_meaning": "Low ferritin means your iron stores are depleted. This is the earliest sign of iron deficiency, even before anemia develops.",
        "high_meaning": "High ferritin — excess iron stored. Can indicate inflammation, liver disease, or iron overload condition.",
        "advice_low": "Start iron-rich diet and iron supplements. Treat with doctor's guidance.",
        "advice_high": "Consult doctor. May need to reduce iron intake or investigate cause.",
    },

    # ═══════════════════════════════════════════════════════════════
    # VITAMINS
    # ═══════════════════════════════════════════════════════════════

    "vitamin_d": {
        "aliases": ["vitamin d", "vit d", "25-oh vitamin d", "25 hydroxyvitamin d",
                    "25-hydroxycholecalciferol", "vitamin d3", "vit d3", "25(oh)d", "vitd", "vitamin-d", "25-hydroxy vit d"],
        "unit": "ng/mL",
        "common": {"min": 30, "max": 100},
        "critical_low": 10, "critical_high": 150,
        "category": "Vitamins",
        "simple_name": "Vitamin D (Sunshine Vitamin)",
        "low_meaning": "Vitamin D deficiency is very common in India. It causes bone weakness, muscle pain, fatigue, and low immunity. Levels below 20 are deficient.",
        "high_meaning": "Vitamin D toxicity from excess supplements — can cause nausea, weakness, and kidney problems.",
        "advice_low": "15-30 minutes of morning sunlight daily. Eat eggs, fatty fish, fortified milk. Take Vitamin D3 supplement (60,000 IU weekly or as prescribed).",
        "advice_high": "Stop Vitamin D supplements immediately. Consult doctor.",
    },

    "vitamin_b12": {
        "aliases": ["vitamin b12", "vit b12", "b12", "cobalamin", "cyanocobalamin",
                    "methylcobalamin", "b 12", "vitb12", "vitamin-b12", "s. b12"],
        "unit": "pg/mL",
        "common": {"min": 200, "max": 900},
        "critical_low": 100, "critical_high": 2000,
        "category": "Vitamins",
        "simple_name": "Vitamin B12 (Nerve & Blood Vitamin)",
        "low_meaning": "B12 deficiency causes extreme fatigue, tingling in hands/feet, memory problems, and anemia. Very common in vegetarians.",
        "high_meaning": "Very high B12 from supplements — usually harmless but discuss with doctor.",
        "advice_low": "B12 injections (most effective) or supplements. Eat eggs, dairy, fish, meat. Vegetarians must supplement.",
        "advice_high": "Reduce B12 supplements. Usually harmless.",
    },

    # ═══════════════════════════════════════════════════════════════
    # ELECTROLYTES
    # ═══════════════════════════════════════════════════════════════

    "sodium": {
        "aliases": ["sodium", "serum sodium", "s. sodium", "na", "na+"],
        "unit": "mEq/L",
        "common": {"min": 136, "max": 145},
        "critical_low": 120, "critical_high": 160,
        "category": "Electrolytes",
        "simple_name": "Sodium (Salt Balance)",
        "low_meaning": "Low sodium causes headache, confusion, and in severe cases seizures. Often from excess water intake or kidney issues.",
        "high_meaning": "High sodium causes thirst, confusion, and hypertension. Usually from dehydration.",
        "advice_low": "Reduce excess water. Consult doctor urgently if very low.",
        "advice_high": "Drink water. Reduce salt intake. See doctor.",
    },

    "potassium": {
        "aliases": ["potassium", "serum potassium", "s. potassium", "k", "k+"],
        "unit": "mEq/L",
        "common": {"min": 3.5, "max": 5.0},
        "critical_low": 2.5, "critical_high": 6.5,
        "category": "Electrolytes",
        "simple_name": "Potassium (Heart & Muscle Mineral)",
        "low_meaning": "Low potassium causes muscle weakness, cramps, and dangerous heart rhythm problems.",
        "high_meaning": "High potassium is dangerous for the heart — can cause irregular heartbeat.",
        "advice_low": "Eat bananas, oranges, potatoes, spinach. Supplement if prescribed. Urgent if very low.",
        "advice_high": "Reduce high-potassium foods. Urgent medical attention if very high.",
    },
}

# ─── Category display order ────────────────────────────────────────────────────
CATEGORY_ORDER = [
    "CBC", "Blood Sugar", "Lipid Profile",
    "Liver Function", "Kidney Function", "Thyroid",
    "Iron Studies", "Vitamins", "Electrolytes"
]

CATEGORY_ICONS = {
    "CBC":            "🩸",
    "Blood Sugar":    "🍬",
    "Lipid Profile":  "💧",
    "Liver Function": "🫁",
    "Kidney Function":"🫘",
    "Thyroid":        "🦋",
    "Iron Studies":   "⚙️",
    "Vitamins":       "💊",
    "Electrolytes":   "⚡",
}
