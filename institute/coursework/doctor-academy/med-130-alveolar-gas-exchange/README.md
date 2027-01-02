# MED-130: Alveolar Gas Exchange Lab

Status: complete lesson handoff; Doctor Academy school reserve, not published.
Level: introductory anatomy and physiology, grades 9-12 or adult self-study.
Estimated time: 45-60 minutes.

## Prerequisites

Learners should recognize the nose, trachea, bronchi, lungs, heart, blood, and the words oxygen and carbon dioxide. No diagnosis, treatment, or clinical credential is part of this lesson.

## Measurable outcomes

A learner can:

1. Locate an alveolus, pulmonary capillary, respiratory membrane, and diaphragm in the 3D model.
2. Trace oxygen from alveolar air into capillary blood and carbon dioxide in the opposite direction.
3. Explain that diffusion follows a partial-pressure gradient in this simplified model.
4. Distinguish ventilation (air movement) from perfusion (blood flow) at a basic level.
5. Use two observations from the lab to explain why a thin, large-surface-area respiratory membrane supports gas exchange.
6. State what this educational model leaves out and why it cannot be used for patient decisions.

OpenStax describes the respiratory zone and alveoli as the site of gas exchange, with oxygen moving into blood and carbon dioxide moving into alveolar air. Source: https://openstax.org/books/anatomy-and-physiology/pages/22-1-organs-and-structures-of-the-respiratory-system and https://openstax.org/books/anatomy-and-physiology-2e/pages/22-4-gas-exchange

NHLBI explains that inhaled air travels to alveoli, where oxygen moves into surrounding capillaries while carbon dioxide moves from blood into alveoli. Source: https://www.nhlbi.nih.gov/health/lungs/respiratory-system and https://www.nhlbi.nih.gov/health/lungs/breathing-benefits

## Clinical and privacy boundary

This is an educational simulation only. It does not diagnose disease, interpret a person's oxygen reading, recommend treatment, train a clinician, or provide medical accreditation. Use synthetic particles and fictional classroom values only. No names, contact information, patient data, or telemetry are collected; notes remain device-local.

## Action-based 3D room

The learner enters a simplified alveolus-and-capillary scene. This is an interactive model, not a question-and-answer room.

1. Rotate the model and select the alveolar air space, capillary, respiratory membrane, and diaphragm. Each selected component highlights and announces its name in the transcript-controlled caption panel.
2. Press Inhale. The diaphragm moves down in the model and an air packet moves toward the alveolus. Press Exhale to reverse the motion.
3. Toggle Capillary Flow on. Blue blood enters the capillary and red blood exits. The colors are teaching symbols, not measured oxygen saturation.
4. Press Step O2. One oxygen token crosses from alveolar air through the membrane into blood.
5. Press Step CO2. One carbon-dioxide token crosses from blood into the alveolar air space.
6. Turn on Gradient View. A simple arrow points from higher to lower partial pressure; the displayed values are fictional classroom values and are not patient measurements.
7. Reset, repeat, and describe the direction of each gas using the observation table.

### Accessible fallback

A nonvisual table mode lists the same actions, component names, gas direction, and fictional gradient arrows in text. Keyboard focus order is: scene controls, component list, action buttons, table mode, transcript. A teacher or learner may use a tactile diagram or paper flow arrows. Captions and the complete narration transcript are in narration.txt. No claim depends on color alone.

## Worked example

If the classroom table says alveolar oxygen is 100 units and incoming capillary oxygen is 40 fictional units, the O2 arrow points alveolus to capillary. If capillary carbon dioxide is 45 fictional units and alveolar carbon dioxide is 40 fictional units, the CO2 arrow points capillary to alveolus. The numbers are intentionally labeled fictional; the learning target is direction and evidence, not a real blood-gas calculation.

## Sensemaking and remediation

Learner response should name the structure, direction, and evidence: “In the model, oxygen crosses from alveolar air to the capillary because the arrow follows the displayed gradient. Carbon dioxide crosses from capillary to alveolar air.”

Remediation: turn off the gradient display, use the table rows, and move one token at a time. Then restore the arrows and explain the direction without relying on color.

Extension: predict what would happen to the model if the membrane were represented as thicker or the available surface area were smaller. State that this is a conceptual prediction, not a patient claim.

## Separate assessment

assessment.json contains six original formative items, rationales, targeted remediation, and a 5/6 mastery gate. It is external to the action-based simulator room. A missed item routes to a retry; no learner record is transmitted.

## Release and review status

This is a student-ready lesson handoff, not an outline. Medical educator review, browser/mobile/WebGL, screen-reader, captions/audio, full build, and school-only release gates remain pending. Keep the branch and PR in draft until those gates pass.
