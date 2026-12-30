# Blueback University · Kansas City and nationwide

Howard Rice’s school combines guided study, simulation and evidence from work or community projects. Start at the [Course Catalog](https://bluebackgaming.com/university#catalog) or [enrollment form](https://bluebackgaming.com/university#enroll). The [simulation labs](https://bluebackgaming.com/university-directory.html#labs) open existing Blueback experiences. Student services run on a configured Azure host. Free access is limited to beta. Closing beta preserves records and does not start billing.

## Free self-study

The Institute home page and campus use the same 67 course IDs. Choose **Enroll** for a class, confirm adult or guardian participation and open its nine-step study guide. Each class links to its ungraded practice test. **My Courses** reopens saved classes. The extra CNA and EMT practice links use the original bank.

A private pass holds a random identifier, course IDs and checked steps. It stays in the current tab unless the learner chooses **Remember my pass on this device**. Download an updated copy before closing the tab or changing devices. Open **My Courses** on another device and use **Restore pass** to read that file locally. The plain JSON file is readable by anyone with a copy. Keep it private. Removing the pass in the browser leaves downloaded copies intact.

No pass is sent to the server. This checklist grants no credit, access to private materials or registrar status. Named applications are separate and require the same-origin Azure registrar. Existing rules for admission, guardian consent, payment and grading still apply.

## Course directory

Each subject file below is a human-readable syllabus and assessment source. The public site shows overviews and first-step samples. The course files contain teaching keys. Use them for practice and require independently reviewed work for advancement.

| Sequence | Courses | Focus |
| --- | ---: | --- |
| [Start Here](subjects/core.md) | 9 | Discovery, reasoning, literacy, quantitative work, evidence and employment |
| [CDL](subjects/cdl.md) | 9 | Classroom transport theory, dispatch records, fleets and network design |
| [Captain](subjects/captain.md) | 9 | River service, chart interpretation, evidence and port logistics |
| [Pilot](subjects/pilot.md) | 9 | Aerodynamics, mapping, measurement, weather and simulation |
| [Broker](subjects/broker.md) | 9 | Freight decisions, data systems, supply chains and public service |
| [Medicine](subjects/medicine.md) | 9 | Terminology, models, signals, ethics and research |
| [Youth](subjects/youth.md) | 9 | Preparatory activities and advanced lesson design for mentors |
| [Extra credit](subjects/extra.md) | 4 | Basic Algebra, Howard Rice’s Metacognitive Algebra, Axiom0 and Extended Metacognitive Thinking |

The 67 course plans include 603 weekly activities and 335 formative questions. Nine assignments and the five-question test are separate checks in each course. Three reviewed milestones make up each of seven track capstones. The program is educational. No accredited degree, government license, operating authority, medical training credential or clinical hours are awarded.

## Open practice center

The [public practice center](https://bluebackgaming.com/university-directory.html#practice) offers five distinct ungraded checks for each of the 67 course plans, with 134 original case-specific questions and 201 course-contextual metacognitive questions. Learners can search, select a track, hear choices, predict a score, review explanations and retry without sign-in. These scores are not stored. The original 154-question practice bank remains available at /practice. No graded question or student record is added to the public bundle.

### Where to start

- [Simulator engineering and creator credits](SIMULATORS.md)
- [Teaching, assessment, accessibility and references](TEACHING.md)
- [Operations and Azure readiness](OPERATIONS.md)
- [2027–2031 course design and storage scenarios](FIVE-YEARS.md)

## Preserve the existing school

The [browser catalog](../../axiom0-casino/floor/institute-catalog.js) and [registrar catalog](../src/catalog.mjs) are separate source surfaces and must be checked together. This directory’s current Markdown source contains 67 course plans: 63 across the seven named tracks plus four extra-credit plans. The source parser assigns each plan a unique course ID and checks its nine weekly rows, five question rows and five matching answer-key rows. The [original practice bank](../../axiom0-casino/floor/institute-tests.js) has 154 questions; its self-study scores never unlock a graded semester.

MED-201 and MED-210 remain available in the original school for specialist programs. Original mastery units vary by course and are separate from semester weeks. Existing course IDs, grade calculations, admission decisions, fees, game assets, finance, registrar migrations and certificates are unchanged. New records never overwrite official registrar mastery. Original mastery units vary by course and are separate from semester weeks. Existing course IDs, grade calculations, admission decisions, fees, game assets, finance, registrar migrations and certificates are unchanged. New records never overwrite official registrar mastery.

The Markdown tables are the curriculum source. Keep the heading, briefing, nine focus rows, five question rows and five matching key rows intact. The parser checks IDs, distinct options, answer keys and numbering. Publish new material with a fresh ID. Review prerequisites, learner age, outcomes and source currency with faculty before promotion. For a breaking change, create a new course version and preserve earlier work and grading rules.

## Verify on Node 24

```sh
node --test institute/coursework/test/*.test.mjs
npm --prefix institute test
node --test test-institute.mjs
npm run test:azure
```

The first three commands exercise the school without cloud credentials. The last command also builds the complete site and needs the normal root dependencies. The Azure workflow runs it before deployment. The school tests use fictional accounts, a temporary SQLite store and simulated delivery. No real learner data belongs in Git.
