# BBU-STEM-018: Kinetic Energy Data Lab

Status: complete lesson handoff; school-only reserve, not published.
Level: grades 6-8 (middle school).
Course ID: BBU-STEM-018.
Estimated time: 45-60 minutes.
Prerequisites: unit rate (distance/time), mass in kilograms, speed in meters per second, and reading a table and graph.

## Learning outcomes

By the end of the lesson, a learner can:

1. Construct a data table and graph for kinetic-energy trials.
2. Describe how kinetic energy changes when mass changes while speed is held constant.
3. Describe how kinetic energy changes when speed changes while mass is held constant.
4. Use evidence from a graph to distinguish a proportional trend from a squared-speed trend.
5. State a limitation of a simplified classroom model and identify what would need to be measured in a physical test.

The lesson targets NGSS MS-PS3-1: construct and interpret graphical displays describing the relationships of kinetic energy to mass and speed. The standard emphasizes descriptive relationships and separates mass and speed comparisons. Source: https://www.nextgenscience.org/pe/ms-ps3-1-energy

## Safety and privacy

This is an educational, synthetic-data simulation. It is not a vehicle, sports, engineering, or safety qualification. Do not use real road, machinery, or human-impact data. The lab stores no names, contact information, or telemetry; a learner may record observations locally or use a teacher-provided worksheet.

## Lesson sequence

### 1. Launch (5 minutes)

Open the Kinetic Energy Lab room. Select a cart, set a mass and speed, and press Run trial. The room shows a moving cart, a numeric readout, a table row, and a graph point. Controls are keyboard reachable and also have large touch targets. The learner may pause, reset, or switch to the nonvisual table mode.

Ask learners to predict: if mass doubles at the same speed, will the motion energy double, stay the same, or change another way? Then make a separate prediction for doubling speed at the same mass. Predictions are recorded locally as optional notes; they are not scored inside the simulator.

### 2. Mini-lesson (10 minutes)

For this lesson only, use the simplified model:

KE = 0.5 x mass x speed squared

- KE is kinetic energy in joules (J).
- mass is in kilograms (kg).
- speed is in meters per second (m/s).
- The model is a classroom representation. It does not model friction, air resistance, wheel losses, or collisions.

Worked example: for mass = 2 kg and speed = 3 m/s, KE = 0.5 x 2 x 3 squared = 9 J.

If mass changes to 4 kg while speed remains 3 m/s, the result is 18 J: twice the mass produces twice the modeled kinetic energy. If speed changes from 3 m/s to 6 m/s while mass remains 2 kg, the result is 36 J: doubling speed produces four times the modeled kinetic energy because speed is squared.

### 3. Action lab (20 minutes)

Run these five trials in order. Use the built-in table; do not alter the synthetic values.

| Trial | Mass (kg) | Speed (m/s) | Expected KE (J) | Purpose |
|---|---:|---:|---:|---|
| A | 1 | 2 | 2 | baseline |
| B | 2 | 2 | 4 | mass doubled |
| C | 4 | 2 | 8 | mass quadrupled |
| D | 1 | 4 | 8 | speed doubled |
| E | 1 | 6 | 18 | speed tripled |

Learner actions:

1. Select each mass and speed.
2. Run the trial and check that the displayed value matches the table.
3. Plot mass versus KE for A-C while speed is fixed at 2 m/s.
4. Plot speed versus KE for A, D, and E while mass is fixed at 1 kg.
5. Use the graph cursor or table mode to state one evidence-based relationship for mass and one for speed.
6. Reset and repeat one trial with a different order to check that the result is unchanged.

Accessibility fallback: if graph interaction is unavailable, use the equivalent table rows and a tactile or hand-drawn graph. Every graph claim can be answered from the table. Captions and the full narration transcript are provided in narration.txt.

### 4. Sensemaking (10 minutes)

A complete response uses evidence, not a slogan. Example:

At 2 m/s, increasing mass from 1 kg to 4 kg changes modeled KE from 2 J to 8 J, so KE rises in direct proportion to mass in these trials. At 1 kg, increasing speed from 2 to 6 m/s changes KE from 2 J to 18 J; the speed ratio is 3 but the energy ratio is 9, so the speed relationship is squared in this model.

Invite learners to identify one limitation: the simulated cart is frictionless and uses exact values. A real investigation would need calibrated sensors, repeated trials, uncertainty, and a safe test setup.

### 5. Remediation and extension

- Remediation: keep speed fixed, change only mass, and complete the sentence frame “When mass changes from __ to __ at __ m/s, KE changes from __ J to __ J, so…”
- Second remediation: use the table-mode cards for 1 kg at 2, 4, and 6 m/s; compare the ratios before looking at the formula.
- Extension: propose a sixth synthetic trial that tests a new mass at 4 m/s. Predict first, then calculate and explain.
- Metacognition: locally record “I used ___ evidence; my next check would be ___.”

## Separate assessment

assessment.json is a six-item formative practice set with answer rationales and remediation. It is deliberately outside the action-based simulator room. Mastery is 5/6, with item 4 marked critical because it checks the squared-speed relationship. A missed item routes to a targeted retry; no student record is transmitted.

## Quality and scope notes

- Student-ready lesson, not an outline.
- Synthetic classroom model only; not a claim of physical validation or professional qualification.
- Teacher or qualified curriculum reviewer should inspect the lesson before classroom adoption.
- Browser, mobile-emulated, screen-reader, narration playback, and full repository build gates remain pending for this reserve handoff.
