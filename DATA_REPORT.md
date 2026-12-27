# Data report

Made by `node app/extract.mjs`. It copies the questions out of the existing pages into `app/data.json`, then opens
the original pages in a real browser, opens every chapter, counts the question cards drawn there and compares every wording.

**2994 questions in data.json, 2994 in the source files. No mismatch.**

| Year | Subject | Source file | In file | Drawn on the original page | In data.json | Times asked | Topics | Result |
|---|---|---|---|---|---|---|---|---|
| 1st Year | Anatomy | 1st-year/index.html | 523 | 523 | 523 | 1348 | 522 | match |
| 1st Year | Physiology | 1st-year/index.html | 165 | 165 | 165 | 505 | 165 | match |
| 1st Year | Biochemistry | 1st-year/index.html | 188 | 188 | 188 | 638 | 188 | match |
| 2nd Year | Pathology | index.html | 335 | 335 | 335 | 556 | 334 | match |
| 2nd Year | Microbiology | index.html | 344 | 344 | 344 | 513 | 274 | match |
| 2nd Year | Pharmacology | index.html | 390 | 390 | 390 | 695 | 325 | match |
| 3rd Year | Ophthalmology | 3rd-year/index.html | 181 | 181 | 181 | 267 | 181 | match |
| 3rd Year | ENT | 3rd-year/index.html | 165 | 165 | 165 | 209 | 163 | match |
| 3rd Year | Forensic Medicine | 3rd-year/index.html | 249 | 249 | 249 | 420 | 247 | match |
| 3rd Year | PSM | 3rd-year/index.html | 454 | 454 | 454 | 657 | 454 | match |


## Other pages that hold a copy

| File | Subject | Questions | Result |
|---|---|---|---|
| 3rd-year-scroll/index.html | Ophthalmology | 181 | identical copy |
| 3rd-year-scroll/index.html | Forensic Medicine | 249 | identical copy |
| 3rd-year-scroll/index.html | PSM | 454 | identical copy |
| 3rd-year-scroll/index.html | ENT | 165 | identical copy |
| mercury.html | Anatomy | 523 of 523 found by exact wording | same questions |
| mercury.html | Physiology | 165 of 165 found by exact wording | same questions |
| mercury.html | Biochemistry | 188 of 188 found by exact wording | same questions |

`scroll.html` has no questions of its own; it reads `index.html`.

## What the source files do not give (left empty, never filled in)

- MCQs and answers: none of the files has any. The notes in each file say MCQs were left out.
- No marks: Biochemistry 188.
- Papers whose year is not given: Anatomy 2, Physiology 5, Biochemistry 4, Pathology 2, Pharmacology 4, Forensic Medicine 2.
- Some of the times asked are in papers the file does not name: Physiology 89. The site shows the printed total and says how many are not named.
- Chapters with no question in any paper: Ophthalmology 2. Physiology of Eye and Vision; Ophthalmology 7. Diseases of Sclera; Ophthalmology 11. Diseases of Vitreous; Ophthalmology 25. Clinical Ophthalmic Cases and OSCE; Ophthalmology 27. Ophthalmic Instruments and Operative Ophthalmology; Ophthalmology 28. Ophthalmology Logbook; ENT 38. Community ENT and National Programmes.
- Exact wording of each paper: only Pharmacology has it. The other files have one wording per question.

## How the levels map

Year > subject > chapter come from the files. The files have one row per question; rows of one chapter with the same wording
asked at different marks (the original pages link these as "same question also asked as") sit under one topic, and every row stays separate inside it.

## Every chapter

| Subject | Chapter | Cards on the original page | In data.json | Wording |
|---|---|---|---|---|
| Anatomy | 1. Upper Limb | 53 | 53 | exact |
| Anatomy | 2. Lower Limb | 50 | 50 | exact |
| Anatomy | 3. Thorax | 39 | 39 | exact |
| Anatomy | 4. Abdomen & Pelvis | 103 | 103 | exact |
| Anatomy | 5. Head & Neck | 65 | 65 | exact |
| Anatomy | 6. Brain / Neuroanatomy | 35 | 35 | exact |
| Anatomy | 7. General Anatomy | 18 | 18 | exact |
| Anatomy | 8. Histology | 63 | 63 | exact |
| Anatomy | 9. Embryology | 76 | 76 | exact |
| Anatomy | 10. Genetics | 7 | 7 | exact |
| Anatomy | 11. Miscellaneous (AETCOM & Others) | 14 | 14 | exact |
| Physiology | 1–2. General / Cell Physiology | 8 | 8 | exact |
| Physiology | 3. Blood | 12 | 12 | exact |
| Physiology | 4. Nerve-Muscle Physiology | 11 | 11 | exact |
| Physiology | 5. Cardiovascular System | 13 | 13 | exact |
| Physiology | 6. Respiratory System | 12 | 12 | exact |
| Physiology | 7. Gastrointestinal System | 11 | 11 | exact |
| Physiology | 8. Renal Physiology | 12 | 12 | exact |
| Physiology | 9. Endocrine Physiology | 21 | 21 | exact |
| Physiology | 10. Reproductive Physiology | 12 | 12 | exact |
| Physiology | 11. Central Nervous System | 30 | 30 | exact |
| Physiology | 12. Special Senses | 11 | 11 | exact |
| Physiology | 13. Integrated Physiology | 5 | 5 | exact |
| Physiology | 14. AETCOM | 7 | 7 | exact |
| Biochemistry | 1. Cell Biology & Biomolecules | 7 | 7 | exact |
| Biochemistry | 2. Enzymes | 10 | 10 | exact |
| Biochemistry | 3. Vitamins & Minerals | 21 | 21 | exact |
| Biochemistry | 4. Bioenergetics & Biological Oxidation | 5 | 5 | exact |
| Biochemistry | 5. Carbohydrate Metabolism | 23 | 23 | exact |
| Biochemistry | 6. Lipid Metabolism | 15 | 15 | exact |
| Biochemistry | 7. Protein & Amino Acid Metabolism | 24 | 24 | exact |
| Biochemistry | 8. Nucleotide Metabolism | 4 | 4 | exact |
| Biochemistry | 9. Molecular Biology | 24 | 24 | exact |
| Biochemistry | 10. Nutrition | 9 | 9 | exact |
| Biochemistry | 11. Hormones & Integration of Metabolism | 7 | 7 | exact |
| Biochemistry | 12. Organ Function Tests & Clinical Biochemistry | 22 | 22 | exact |
| Biochemistry | 13. Environmental Biochemistry & Recent Advances | 17 | 17 | exact |
| Pathology | 1. Introduction to Pathology & Diagnostic Techniques | 7 | 7 | exact |
| Pathology | 2. Cell Injury, Cellular Adaptation, Cell Death & Calcification | 16 | 16 | exact |
| Pathology | 3. Amyloidosis | 3 | 3 | exact |
| Pathology | 4. Inflammation | 14 | 14 | exact |
| Pathology | 5. Healing, Repair & Regeneration | 7 | 7 | exact |
| Pathology | 6. Haemodynamic Disorders (Oedema, Congestion, Thrombosis, Embolism, Shock) | 14 | 14 | exact |
| Pathology | 7. Immunopathology (Hypersensitivity, Autoimmunity, Transplant, HIV/AIDS) | 14 | 14 | exact |
| Pathology | 8. Neoplasia | 14 | 14 | exact |
| Pathology | 9. Genetic & Paediatric Disorders | 6 | 6 | exact |
| Pathology | 10. Environmental & Nutritional Disorders | 4 | 4 | exact |
| Pathology | 11. Infectious Diseases (Tuberculosis, Leprosy, Malaria) | 10 | 10 | exact |
| Pathology | 12. Haematopoiesis & Red Cell Disorders (Anaemias) | 20 | 20 | exact |
| Pathology | 13. White Cell Disorders (Leukaemias, Leukaemoid Reaction, Plasma Cell Disorders) | 15 | 15 | exact |
| Pathology | 14. Haemostasis & Bleeding Disorders | 6 | 6 | exact |
| Pathology | 15. Blood Banking & Transfusion Medicine | 12 | 12 | exact |
| Pathology | 16. Clinical Pathology (Urine, Semen, Body Fluids, Lab Tests) | 11 | 11 | exact |
| Pathology | 17. Blood Vessels (Atherosclerosis, Arteriosclerosis, Aneurysm) | 10 | 10 | exact |
| Pathology | 18. Heart (IHD/MI, Rheumatic & Infective Endocarditis, CHD) | 20 | 20 | exact |
| Pathology | 19. Respiratory System | 17 | 17 | exact |
| Pathology | 20. Oral Cavity, Salivary Glands & Gastrointestinal Tract | 22 | 22 | exact |
| Pathology | 21. Liver, Biliary Tract & Gallbladder | 23 | 23 | exact |
| Pathology | 22. Kidney & Urinary Tract | 16 | 16 | exact |
| Pathology | 23. Male Genital Tract | 4 | 4 | exact |
| Pathology | 24. Female Genital Tract | 11 | 11 | exact |
| Pathology | 25. Breast | 11 | 11 | exact |
| Pathology | 26. Endocrine System (Diabetes, Thyroid) | 6 | 6 | exact |
| Pathology | 27. Lymph Nodes (Lymphomas) | 2 | 2 | exact |
| Pathology | 28. Bones, Joints & Soft Tissue | 3 | 3 | exact |
| Pathology | 29. Skin | 3 | 3 | exact |
| Pathology | 30. Central Nervous System & CSF | 4 | 4 | exact |
| Pathology | 31. AETCOM (Attitude, Ethics & Communication) | 10 | 10 | exact |
| Microbiology | 1. History and Scope of Microbiology | 3 | 3 | exact |
| Microbiology | 2. Microscopy | 3 | 3 | exact |
| Microbiology | 3. Morphology and Classification of Bacteria | 5 | 5 | exact |
| Microbiology | 4. Bacterial Growth and Nutrition | 3 | 3 | exact |
| Microbiology | 5. Culture Media and Culture Methods | 2 | 2 | exact |
| Microbiology | 6. Sterilization and Disinfection | 8 | 8 | exact |
| Microbiology | 7. Bacterial Genetics | 9 | 9 | exact |
| Microbiology | 8. Host-Microbe Interaction, Normal Flora & Epidemiology of Infection | 10 | 10 | exact |
| Microbiology | 9. Antimicrobial Resistance & Susceptibility Testing | 6 | 6 | exact |
| Microbiology | 10. Laboratory Diagnosis of Bacterial Infections (General) & Automation | 2 | 2 | exact |
| Microbiology | 11. Hospital Infection and Infection Control | 14 | 14 | exact |
| Microbiology | 12. Biomedical Waste Management | 3 | 3 | exact |
| Microbiology | 13. Immune System - Organs, Cells & Cytokines | 1 | 1 | exact |
| Microbiology | 14. Immunity (Innate and Acquired) | 3 | 3 | exact |
| Microbiology | 15. Antigens and Antibodies | 5 | 5 | exact |
| Microbiology | 16. Immunoglobulins | 4 | 4 | exact |
| Microbiology | 17. Antigen-Antibody Reactions | 5 | 5 | exact |
| Microbiology | 18. Complement System | 6 | 6 | exact |
| Microbiology | 19. Immune Response (Humoral & Cell-mediated) | 5 | 5 | exact |
| Microbiology | 20. Hypersensitivity | 8 | 8 | exact |
| Microbiology | 21. Immunological Tolerance & Autoimmunity | 3 | 3 | exact |
| Microbiology | 22. Immunodeficiency Disorders | 2 | 2 | exact |
| Microbiology | 23. Transplantation Immunology | 4 | 4 | exact |
| Microbiology | 24. Vaccines and Immunization | 1 | 1 | exact |
| Microbiology | 25. Staphylococcus | 7 | 7 | exact |
| Microbiology | 26. Streptococcus | 6 | 6 | exact |
| Microbiology | 27. Pneumococcus | 3 | 3 | exact |
| Microbiology | 28. Neisseria | 2 | 2 | exact |
| Microbiology | 29. Corynebacterium | 4 | 4 | exact |
| Microbiology | 30. Bacillus | 3 | 3 | exact |
| Microbiology | 31. Clostridium | 6 | 6 | exact |
| Microbiology | 32. Mycobacterium tuberculosis & Non-tuberculous Mycobacteria | 7 | 7 | exact |
| Microbiology | 33. Mycobacterium leprae (Leprosy) | 2 | 2 | exact |
| Microbiology | 34. Escherichia coli | 2 | 2 | exact |
| Microbiology | 35. Salmonella | 7 | 7 | exact |
| Microbiology | 36. Shigella | 1 | 1 | exact |
| Microbiology | 37. Vibrio | 4 | 4 | exact |
| Microbiology | 38. Helicobacter | 2 | 2 | exact |
| Microbiology | 39. Haemophilus | 1 | 1 | exact |
| Microbiology | 40. Yersinia | 1 | 1 | exact |
| Microbiology | 41. Treponema (Syphilis) | 5 | 5 | exact |
| Microbiology | 42. Leptospira | 2 | 2 | exact |
| Microbiology | 43. Rickettsiae (incl. Scrub Typhus) | 4 | 4 | exact |
| Microbiology | 44. Other Medically Important Bacteria | 1 | 1 | exact |
| Microbiology | 45. General Virology - Structure, Classification & Replication | 3 | 3 | exact |
| Microbiology | 46. Bacteriophages | 2 | 2 | exact |
| Microbiology | 47. Interferons | 1 | 1 | exact |
| Microbiology | 48. Laboratory Diagnosis of Viral Infections | 3 | 3 | exact |
| Microbiology | 49. Herpesviruses | 2 | 2 | exact |
| Microbiology | 50. Influenza Virus | 3 | 3 | exact |
| Microbiology | 51. Measles | 2 | 2 | exact |
| Microbiology | 52. Rubella | 1 | 1 | exact |
| Microbiology | 53. Rotavirus | 1 | 1 | exact |
| Microbiology | 54. Hepatitis Viruses | 6 | 6 | exact |
| Microbiology | 55. HIV and AIDS | 8 | 8 | exact |
| Microbiology | 56. Rabies Virus | 3 | 3 | exact |
| Microbiology | 57. Dengue Virus | 5 | 5 | exact |
| Microbiology | 58. Japanese Encephalitis Virus | 1 | 1 | exact |
| Microbiology | 59. Coronavirus (SARS-CoV-2) | 3 | 3 | exact |
| Microbiology | 60. Oncogenic Viruses | 2 | 2 | exact |
| Microbiology | 61. General Properties and Classification of Fungi | 2 | 2 | exact |
| Microbiology | 62. Laboratory Diagnosis of Fungal Infections | 2 | 2 | exact |
| Microbiology | 63. Superficial Mycoses | 1 | 1 | exact |
| Microbiology | 64. Dermatophytes (Cutaneous Mycoses) | 3 | 3 | exact |
| Microbiology | 65. Subcutaneous Mycoses | 3 | 3 | exact |
| Microbiology | 66. Systemic Mycoses | 4 | 4 | exact |
| Microbiology | 67. Candida | 5 | 5 | exact |
| Microbiology | 68. Cryptococcus | 1 | 1 | exact |
| Microbiology | 69. Aspergillus | 1 | 1 | exact |
| Microbiology | 70. Opportunistic Mycoses (Zygomycosis) | 1 | 1 | exact |
| Microbiology | 71. General Parasitology | 1 | 1 | exact |
| Microbiology | 72. Laboratory Diagnosis of Parasitic Infections | 4 | 4 | exact |
| Microbiology | 73. Entamoeba histolytica | 4 | 4 | exact |
| Microbiology | 74. Free-living Amoebae | 2 | 2 | exact |
| Microbiology | 75. Giardia lamblia | 2 | 2 | exact |
| Microbiology | 76. Trichomonas vaginalis | 1 | 1 | exact |
| Microbiology | 77. Leishmania | 2 | 2 | exact |
| Microbiology | 78. Plasmodium (Malaria) | 7 | 7 | exact |
| Microbiology | 79. Toxoplasma | 1 | 1 | exact |
| Microbiology | 80. Intestinal Nematodes | 10 | 10 | exact |
| Microbiology | 81. Tissue Nematodes (Filaria) | 6 | 6 | exact |
| Microbiology | 82. Larva Migrans | 1 | 1 | exact |
| Microbiology | 83. Cestodes | 6 | 6 | exact |
| Microbiology | 84. Parasites of the Urogenital Tract | 1 | 1 | exact |
| Microbiology | 85. Bloodstream Infections and Infective Endocarditis | 6 | 6 | exact |
| Microbiology | 86. Pyrexia of Unknown Origin (PUO) | 3 | 3 | exact |
| Microbiology | 87. Gastrointestinal Tract Infections | 5 | 5 | exact |
| Microbiology | 88. Respiratory Tract Infections | 3 | 3 | exact |
| Microbiology | 89. Central Nervous System Infections | 4 | 4 | exact |
| Microbiology | 90. Urinary Tract Infections | 2 | 2 | exact |
| Microbiology | 91. Sexually Transmitted Infections | 1 | 1 | exact |
| Microbiology | 92. Skin and Soft Tissue Infections | 1 | 1 | exact |
| Microbiology | 93. Ocular Infections | 2 | 2 | exact |
| Microbiology | 94. Congenital & Perinatal (TORCH) Infections | 1 | 1 | exact |
| Microbiology | 95. Opportunistic Infections | 2 | 2 | exact |
| Microbiology | 96. Emerging Infections and Bioterrorism | 1 | 1 | exact |
| Microbiology | 97. National Health Programmes | 1 | 1 | exact |
| Microbiology | 98. AETCOM (Ethics & Communication) | 10 | 10 | exact |
| Pharmacology | 1. General Pharmacology | 52 | 52 | exact |
| Pharmacology | 2. Autonomic Nervous System | 43 | 43 | exact |
| Pharmacology | 3. Peripheral Nervous System (Skeletal Muscle Relaxants & Local Anaesthetics) | 10 | 10 | exact |
| Pharmacology | 4. Autacoids & Related Drugs (Antihistamines, NSAIDs, Migraine, RA, Gout) | 19 | 19 | exact |
| Pharmacology | 5. Respiratory System | 13 | 13 | exact |
| Pharmacology | 6. Endocrine System (Hormones, Uterine Drugs, Bone) | 35 | 35 | exact |
| Pharmacology | 7. Central Nervous System | 42 | 42 | exact |
| Pharmacology | 8. Cardiovascular System | 34 | 34 | exact |
| Pharmacology | 9. Kidney (Diuretics, Antidiuretics, Electrolytes) | 17 | 17 | exact |
| Pharmacology | 10. Blood (Haematinics, Anticoagulants, Antiplatelets, Fibrinolytics, Hypolipidaemics) | 25 | 25 | exact |
| Pharmacology | 11. Gastrointestinal System | 21 | 21 | exact |
| Pharmacology | 12. Antimicrobial Drugs | 47 | 47 | exact |
| Pharmacology | 13. Anticancer Drugs | 5 | 5 | exact |
| Pharmacology | 14. Immunopharmacology | 5 | 5 | exact |
| Pharmacology | 15. Toxicology & Chelating Agents | 3 | 3 | exact |
| Pharmacology | 16. Miscellaneous | 1 | 1 | exact |
| Pharmacology | 17. AETCOM (Ethics & Communication) | 18 | 18 | exact |
| Ophthalmology | 1. Anatomy and Development of Eye | 1 | 1 | exact |
| Ophthalmology | 2. Physiology of Eye and Vision | 0 | 0 | exact |
| Ophthalmology | 3. Elementary and Physiological Optics | 1 | 1 | exact |
| Ophthalmology | 4. Errors of Refraction, Accommodation and Asthenopia | 15 | 15 | exact |
| Ophthalmology | 5. Diseases of Conjunctiva | 10 | 10 | exact |
| Ophthalmology | 6. Diseases of Cornea | 17 | 17 | exact |
| Ophthalmology | 7. Diseases of Sclera | 0 | 0 | exact |
| Ophthalmology | 8. Diseases of Uveal Tract | 9 | 9 | exact |
| Ophthalmology | 9. Diseases of Lens | 15 | 15 | exact |
| Ophthalmology | 10. Glaucoma | 13 | 13 | exact |
| Ophthalmology | 11. Diseases of Vitreous | 0 | 0 | exact |
| Ophthalmology | 12. Diseases of Retina | 15 | 15 | exact |
| Ophthalmology | 13. Neuro-ophthalmology | 11 | 11 | exact |
| Ophthalmology | 14. Ocular Motility and Strabismus | 4 | 4 | exact |
| Ophthalmology | 15. Disorders of Eyelids | 12 | 12 | exact |
| Ophthalmology | 16. Diseases of Lacrimal Apparatus | 10 | 10 | exact |
| Ophthalmology | 17. Diseases of Orbit | 8 | 8 | exact |
| Ophthalmology | 18. Ocular Injuries | 8 | 8 | exact |
| Ophthalmology | 19. Ocular Pharmacology | 9 | 9 | exact |
| Ophthalmology | 20. Lasers and Cryotherapy in Ophthalmology | 2 | 2 | exact |
| Ophthalmology | 21. Systemic Ophthalmology | 6 | 6 | exact |
| Ophthalmology | 22. Community Ophthalmology | 4 | 4 | exact |
| Ophthalmology | 23. Practical Ophthalmology and related AETCOM Modules | 5 | 5 | exact |
| Ophthalmology | 24. Clinical Methods and Skill Exercises in Ophthalmology | 5 | 5 | exact |
| Ophthalmology | 25. Clinical Ophthalmic Cases and OSCE | 0 | 0 | exact |
| Ophthalmology | 26. Darkroom Procedures | 1 | 1 | exact |
| Ophthalmology | 27. Ophthalmic Instruments and Operative Ophthalmology | 0 | 0 | exact |
| Ophthalmology | 28. Ophthalmology Logbook | 0 | 0 | exact |
| ENT | 1. Anatomy of the Ear | 3 | 3 | exact |
| ENT | 2. Physiology of Hearing and Balance | 2 | 2 | exact |
| ENT | 3. Hearing Loss, Assessment of Hearing, Deaf Child and Rehabilitation (including hearing aids and cochlear implant) | 7 | 7 | exact |
| ENT | 4. Vestibular Disorders, Assessment of Vestibular Functions and Ménière's Disease | 7 | 7 | exact |
| ENT | 5. Diseases of the External Ear | 4 | 4 | exact |
| ENT | 6. Eustachian Tube and Disorders of the Middle Ear (including acute otitis media and otitis media with effusion) | 3 | 3 | exact |
| ENT | 7. Cholesteatoma and Chronic Otitis Media | 6 | 6 | exact |
| ENT | 8. Complications of Suppurative Otitis Media | 5 | 5 | exact |
| ENT | 9. Otosclerosis | 6 | 6 | exact |
| ENT | 10. Facial Nerve and Its Disorders | 5 | 5 | exact |
| ENT | 11. Tumours of the Ear and Acoustic Neuroma | 2 | 2 | exact |
| ENT | 12. Otalgia and Tinnitus | 2 | 2 | exact |
| ENT | 13. Anatomy and Physiology of the Nose and Paranasal Sinuses | 6 | 6 | exact |
| ENT | 14. Diseases of the External Nose, Nasal Vestibule and Nasal Septum | 6 | 6 | exact |
| ENT | 15. Acute and Chronic Rhinitis, Granulomatous Diseases, Foreign Bodies, Rhinolith, Nasal Myiasis and CSF Rhinorrhoea | 8 | 8 | exact |
| ENT | 16. Allergic Rhinitis, Vasomotor Rhinitis and Nasal Polypi | 5 | 5 | exact |
| ENT | 17. Epistaxis | 9 | 9 | exact |
| ENT | 18. Trauma to the Face | 2 | 2 | exact |
| ENT | 19. Sinusitis and Its Complications | 4 | 4 | exact |
| ENT | 20. Tumours of the Nose and Paranasal Sinuses, and Proptosis | 1 | 1 | exact |
| ENT | 21. Diseases of the Oral Cavity | 7 | 7 | exact |
| ENT | 22. Diseases of the Salivary Glands | 2 | 2 | exact |
| ENT | 23. Anatomy and Physiology of the Pharynx | 3 | 3 | exact |
| ENT | 24. Adenoids and Tumours of the Nasopharynx (including juvenile nasopharyngeal angiofibroma) | 4 | 4 | exact |
| ENT | 25. Pharyngitis and Diseases of the Tonsils | 9 | 9 | exact |
| ENT | 26. Head and Neck Space Infections | 5 | 5 | exact |
| ENT | 27. Tumours of the Oropharynx and Hypopharynx, and Pharyngeal Pouch | 1 | 1 | exact |
| ENT | 28. Snoring and Sleep Apnoea | 2 | 2 | exact |
| ENT | 29. Anatomy and Physiology of the Larynx and Trachea | 2 | 2 | exact |
| ENT | 30. Inflammations, Trauma and Congenital Lesions of the Larynx, and Stridor | 8 | 8 | exact |
| ENT | 31. Laryngeal Paralysis, Voice and Speech Disorders | 2 | 2 | exact |
| ENT | 32. Benign and Malignant Tumours of the Larynx | 6 | 6 | exact |
| ENT | 33. Tracheostomy, Airway Management and Foreign Bodies of the Air Passages | 3 | 3 | exact |
| ENT | 34. Thyroid Gland and Neck Masses | 5 | 5 | exact |
| ENT | 35. Diseases of the Oesophagus, Dysphagia and Foreign Bodies of the Food Passage | 5 | 5 | exact |
| ENT | 36. Lasers, Cryosurgery, Radiotherapy, Chemotherapy, ENT Pharmacology and Recent Advances | 1 | 1 | exact |
| ENT | 37. Clinical Methods, Investigations, Instruments and General Operative Procedures | 3 | 3 | exact |
| ENT | 38. Community ENT and National Programmes | 0 | 0 | exact |
| ENT | 39. AETCOM: Medical Ethics, Consent and Counselling | 4 | 4 | exact |
| Forensic Medicine | 1. Legal Procedures | 15 | 15 | exact |
| Forensic Medicine | 2. Medical Jurisprudence — Consent and Professional Negligence | 10 | 10 | exact |
| Forensic Medicine | 3. Medical Ethics and AETCOM | 14 | 14 | exact |
| Forensic Medicine | 4. Identification | 11 | 11 | exact |
| Forensic Medicine | 5. Medico-Legal Autopsy | 9 | 9 | exact |
| Forensic Medicine | 6. Death and Its Medico-Legal Aspects | 19 | 19 | exact |
| Forensic Medicine | 7. Mechanical Injuries and Their Medico-Legal Aspects | 14 | 14 | exact |
| Forensic Medicine | 8. Firearm Injuries | 6 | 6 | exact |
| Forensic Medicine | 9. Regional and Transportation Injuries | 9 | 9 | exact |
| Forensic Medicine | 10. Thermal Injuries | 11 | 11 | exact |
| Forensic Medicine | 11. Mechanical Asphyxia | 16 | 16 | exact |
| Forensic Medicine | 12. Starvation | 1 | 1 | exact |
| Forensic Medicine | 13. Impotence, Sterility, Virginity and Artificial Insemination | 5 | 5 | exact |
| Forensic Medicine | 14. Pregnancy, Delivery and Abortion | 10 | 10 | exact |
| Forensic Medicine | 15. Infant Deaths and Child Abuse | 7 | 7 | exact |
| Forensic Medicine | 16. Sexual Offences and Perversions | 11 | 11 | exact |
| Forensic Medicine | 17. Forensic Psychiatry | 10 | 10 | exact |
| Forensic Medicine | 18. Forensic Science and Trace Evidence | 2 | 2 | exact |
| Forensic Medicine | 19. General Toxicology | 14 | 14 | exact |
| Forensic Medicine | 20. Corrosive Poisons | 8 | 8 | exact |
| Forensic Medicine | 21. Irritant Poisons — Inorganic Non-Metallic (Phosphorus) | 2 | 2 | exact |
| Forensic Medicine | 22. Metallic Poisons (Lead, Arsenic) | 8 | 8 | exact |
| Forensic Medicine | 23. Irritant Poisons — Vegetable (Marking Nut, Castor, Abrus) | 4 | 4 | exact |
| Forensic Medicine | 24. Irritant Poisons — Animal (Snake Bite) | 7 | 7 | exact |
| Forensic Medicine | 25. Cerebral Poisons — Somniferous (Opium) | 3 | 3 | exact |
| Forensic Medicine | 26. Cerebral Poisons — Inebriants (Alcohols) | 4 | 4 | exact |
| Forensic Medicine | 27. Cerebral Poisons — Deliriants (Datura, Cocaine) | 6 | 6 | exact |
| Forensic Medicine | 28. Spinal Poisons (Strychnine) | 1 | 1 | exact |
| Forensic Medicine | 29. Cardiac Poisons (Aconite, Nicotine) | 4 | 4 | exact |
| Forensic Medicine | 30. Asphyxiant Poisons (Carbon Monoxide, Cyanide) | 2 | 2 | exact |
| Forensic Medicine | 31. Agricultural Poisons (Organophosphorus, Aluminium Phosphide) | 5 | 5 | exact |
| Forensic Medicine | 32. Drugs of Abuse | 1 | 1 | exact |
| PSM | 1. Concepts of Health and Disease | 18 | 18 | exact |
| PSM | 2. Natural History of Disease and Levels of Prevention | 4 | 4 | exact |
| PSM | 3. Epidemiology and Epidemiological Methods | 28 | 28 | exact |
| PSM | 4. Screening for Disease | 12 | 12 | exact |
| PSM | 5. Communicable Diseases — General Epidemiology | 17 | 17 | exact |
| PSM | 6. Specific Communicable Diseases | 40 | 40 | exact |
| PSM | 7. National Health Programmes for Communicable Diseases | 19 | 19 | exact |
| PSM | 8. Non-Communicable Diseases and Their Prevention | 23 | 23 | exact |
| PSM | 9. National Health Programmes for Non-Communicable Diseases | 2 | 2 | exact |
| PSM | 10. Demography and Vital Statistics | 7 | 7 | exact |
| PSM | 11. Epidemiology of Population and Fertility | 5 | 5 | exact |
| PSM | 12. Family Planning and Contraception | 13 | 13 | exact |
| PSM | 13. Maternal and Child Health | 35 | 35 | exact |
| PSM | 14. Adolescent Health and School Health | 2 | 2 | exact |
| PSM | 15. Nutrition and Nutritional Deficiency Disorders | 30 | 30 | exact |
| PSM | 16. Immunization and Cold Chain | 19 | 19 | exact |
| PSM | 17. Environmental Health and Sanitation | 6 | 6 | exact |
| PSM | 18. Water, Air, Noise and Housing | 20 | 20 | exact |
| PSM | 19. Occupational Health | 15 | 15 | exact |
| PSM | 20. Health Education, Communication and Behaviour Change | 17 | 17 | exact |
| PSM | 21. Health Planning and Management | 8 | 8 | exact |
| PSM | 22. Health Care Delivery System in India | 8 | 8 | exact |
| PSM | 23. Primary Health Care and Health Services | 12 | 12 | exact |
| PSM | 24. National Health Policy and Health Legislation | 1 | 1 | exact |
| PSM | 25. International Health | 5 | 5 | exact |
| PSM | 26. Biostatistics and Health Information | 9 | 9 | exact |
| PSM | 27. Research Methodology | 1 | 1 | exact |
| PSM | 28. Disaster Management | 10 | 10 | exact |
| PSM | 29. Geriatric Health and Rehabilitation | 3 | 3 | exact |
| PSM | 30. Mental Health and Community Mental Health | 10 | 10 | exact |
| PSM | 31. Medicine and Social Sciences | 10 | 10 | exact |
| PSM | 32. Genetics and Health | 7 | 7 | exact |
| PSM | 33. Biomedical Waste Management | 7 | 7 | exact |
| PSM | 34. Medical Entomology and Vector Control | 4 | 4 | exact |
| PSM | 35. Tribal Health | 3 | 3 | exact |
| PSM | 36. AETCOM (Attitude, Ethics and Communication) | 24 | 24 | exact |
