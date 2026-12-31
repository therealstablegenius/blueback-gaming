# MED-110-DA02 — Body Cavities: Compartments, Layers, and Evidence

**Parent course:** MED-110 · The Human Body: Anatomy in 3D  
**Level:** introductory anatomy, grades 9–adult self-study  
**Prerequisites:** MED-110-DA01 body planes, anatomical position, and left/right model orientation  
**Status:** complete written lesson; interactive implementation and expert review pending

## Scope and clinical boundary

This is an educational anatomy model. It does not diagnose, interpret patient imaging, recommend treatment, establish clinical competence, or confer accreditation or licensure eligibility. The 3D room is an action lab; the formal assessment below is separate and must not appear as a quiz overlay inside the room.

## Measurable outcomes

By the end of the lesson, a learner can:

1. distinguish the dorsal (posterior) and ventral (anterior) body cavities;
2. place the cranial and vertebral/spinal cavities under the dorsal cavity;
3. place the thoracic and abdominopelvic cavities under the ventral cavity;
4. use a visible layer and a text fallback to connect a cavity with representative contents without claiming that the list is exhaustive;
5. document a reproducible observation using cavity, subdivision, view, and layer state.

## Source-checked instruction

OpenStax describes the dorsal cavity as the posterior cavity containing the cranial and spinal cavities, and the ventral cavity as the larger anterior cavity containing thoracic and abdominopelvic subdivisions. NCBI’s open medical-terminology chapter similarly presents dorsal and ventral cavities as the two largest compartments and emphasizes that compartments help organize internal structures. These sources are teaching references, not patient-specific guidance.

The model uses this hierarchy:

- **Dorsal/posterior cavity**
  - **Cranial cavity:** houses the brain.
  - **Vertebral/spinal cavity:** houses the spinal cord.
- **Ventral/anterior cavity**
  - **Thoracic cavity:** contains the pleural cavities and the pericardial cavity in the teaching model.
  - **Abdominopelvic cavity**
    - **Abdominal region:** represented with digestive-organ placeholders.
    - **Pelvic region:** represented with pelvic-organ placeholders.

The labels are intentionally representative rather than exhaustive. “Contains” in this lesson means “the teaching model places this representative structure in or with this compartment”; it is not a clinical interpretation.

## Worked examples

### Example 1 — classify a compartment

**Observation:** The selected overlay is posterior, inside the skull, and the model label reads “brain.”

**Reasoning:** Posterior is the dorsal side. The skull compartment is the cranial subdivision.  
**Recorded description:** “Dorsal cavity → cranial cavity; side view; brain layer visible.”

### Example 2 — separate level from contents

**Observation:** The learner selects the ventral cavity and then the thoracic subdivision. The lung placeholders appear in paired lateral regions.

**Reasoning:** “Ventral” is the parent cavity; “thoracic” is its subdivision. The displayed lungs are representative contents.  
**Recorded description:** “Ventral cavity → thoracic cavity; anterior view; lung layer visible.”

### Example 3 — use evidence instead of a guess

If a label appears to move when the camera rotates, first return to the neutral view and inspect the layer state. A camera change does not change the model’s anatomical frame. A layer that disappears and returns with the visibility control was hidden, not removed.

## Interactive 3D action room

The room must provide a physical, inspectable sequence rather than a question-and-answer page.

### Controls

- **Rotate model:** pointer drag or keyboard rotation buttons.
- **View presets:** anterior, posterior, and lateral.
- **Cavity selector:** dorsal, ventral, or all.
- **Subdivision selector:** cranial, vertebral/spinal, thoracic, abdominopelvic, abdominal, pelvic.
- **Layer toggles:** skeleton boundary, cavity overlay, representative contents, labels.
- **Reset:** returns to anatomical position, anterior view, all layers visible.
- **Evidence tray:** records the learner’s chosen view and visible layers locally for the current session only.

### Action progression

1. Reset the model and choose the posterior view.
2. Select **dorsal**, then **cranial**; show the cavity overlay and brain layer.
3. Hide the brain layer, confirm the cavity boundary remains, then restore the layer.
4. Select **ventral**, then **thoracic**; rotate to anterior view and show paired lung placeholders.
5. Select **abdominopelvic**, then compare abdominal and pelvic sublayers.
6. Write one evidence sentence using the provided template:
   cavity → subdivision; view; visible layers; one limitation.
7. Reset and repeat once from a different view.

**Action acceptance:** the room marks each action complete only when the selected control state and visible layer state match the action. It never assigns a test score, diagnosis, or professional-readiness label.

## Accessible nonvisual fallback

If 3D, WebGL, audio, or pointer input is unavailable, expose the same sequence as a keyboard-navigable table:

| Parent cavity | Subdivision | Representative teaching contents | View-independent evidence |
|---|---|---|---|
| Dorsal/posterior | Cranial | Brain | Skull compartment selected |
| Dorsal/posterior | Vertebral/spinal | Spinal cord | Vertebral canal selected |
| Ventral/anterior | Thoracic | Lungs and heart spaces | Chest compartment selected |
| Ventral/anterior | Abdominopelvic | Digestive and pelvic-organ placeholders | Lower trunk compartment selected |

Required keyboard order: **Reset → View → Parent cavity → Subdivision → Layer toggles → Evidence sentence → Completion summary**. Every state change must have visible text and an aria-live update. The fallback must not claim that a missing visual layer was inspected.

## Active-learning practice

- Build the hierarchy from parent cavity to subdivision using drag-free keyboard buttons.
- Predict which layer should return after hiding it; test the prediction.
- Compare an anterior and posterior view without changing the cavity selection.
- Explain one limitation of the representative-content list to a peer or in a private reflection.

## Remediation and mastery

A learner who confuses parent and subdivision should rebuild the hierarchy in the fallback table, then repeat the dorsal and ventral action paths. A learner who confuses camera orientation with anatomy should reset, record the view preset, and inspect the unchanged model-side label. Mastery is demonstrated only by the separate assessment: at least 5 of 6 correct, including items 1 and 4. Missed items route to the specific replay path; no centralized learner record is created.

## References

- OpenStax, *Anatomy and Physiology 2e*, “1.6 Anatomical Terminology”: https://openstax.org/books/anatomy-and-physiology-2e/pages/1-6-anatomical-terminology
- NCBI Bookshelf, *Medical Terminology*, “Chapter 2: Medical Language Related to the Whole Body”: https://www.ncbi.nlm.nih.gov/books/NBK607445/?report=classic

## Release evidence

Written content, assessment alignment, transcript, action-state specification, and fallback requirements are included in this handoff. Browser/mobile/WebGL behavior, audio playback, screen-reader announcements, performance, and qualified medical-educator review remain pending.