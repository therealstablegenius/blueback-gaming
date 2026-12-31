# High-End Full-Spectrum Medical & Surgical Simulation Kit (BOM)

**FOR SIMULATION AND EDUCATION ONLY.**

## 1. General Surgery, Laparoscopic & Robotic Modules
- **Open & Suturing Stations:** Mayo-Hegar/Olsen-Hegar needle drivers, toothed & smooth Adson forceps, iris scissors, #15 training scalpels, multi-layer silicone skin pads, synthetic bowel/vessel anastomosis rigs.
- **FLS / Laparoscopic Box Trainers:** Dual-operator enclosed towers, 0°/30° HD/4K laparoscopes, trocars, suction/irrigation mockups, peg-transfer boards, precision cutting inserts, intracorporeal/extracorporeal knot modules, ligating loops.
- **Advanced Laparoscopic Tasks:** Plane-dissection modules (blunt vs. sharp separation along avascular planes) and organ-mobilization phantoms (neurovascular pedicle preservation & hemostasis).
- **Robotic-Assisted Training:** Console-style dual-hand master controllers / VR robotic skills simulator (EndoWrist manipulation, camera/clutching, fourth-arm integration, energy & dissection, needle control).

## 2. Endoscopy, Endovascular & Microsurgery
- **GI Endoscopy / Bronchoscopy / ERCP / EUS:** Virtual patient endoscopic simulator supporting upper/lower GI diagnostic and therapeutic workflows (120+ virtual cases).
- **Endovascular & Interventional Radiology:** Clear polymer arterial/venous flow models (aneurysms, AVMs, tumor resection phantoms), catheter navigation rigs, pulsatile perfusion pump, pressure-monitored burst/leak testing.
- **Microsurgery (Neuro, Plastics, ENT):** Benchtop microsurgery platform with magnification/loupes or smartphone/microscope mount, micro forceps, micro needle holder, disposable microvascular anastomosis vessels.

## 3. Specialty Procedural Trainers
- **Orthopedics, OB/GYN & Urology:** VR arthroscopy/orthopedic modules, pelvic/obstetric task trainers, endoscopic urology stations.
- **Airway, Trauma & Critical Care:** Adult/pediatric airway & intubation trainers, pressurized vascular/trauma training models, patient-specific 3D-printed anatomical models for complex cardiac/neuro pre-op rehearsal.

## 4. Sensor, Haptics, Compute & Physics Stack
- **Motion & Force Telemetry:** 6-DOF optical or electromagnetic instrument trackers, multi-axis force/torque plates, HX711/load-cell under-pad tension monitors, foot-pedal energy loggers.
- **Synchronized Capture:** Dual/quad 1080p–4K camera array with fixed lighting and timestamped frame sync.
- **Open-Source Simulation Frameworks:**
  - **iMSTK (C++ / Apache 2.0):** Modular Entity Component System (ECS) separating physics, 500–1000 Hz haptics, and VTK/Unity/Unreal rendering.
  - **SQLite WAL Telemetry Ledger:** Local-first hash-chained run logging included in `simulator_suite.py`.

## 5. Governance, Biosafety & Debrief
- Dedicated debrief room with synchronized video + telemetry scrubbers.
- Formal sharps containers, laminated pre-op checklists, and biosafety protocols if ex-vivo or pressurized cadaver models are ever used.
