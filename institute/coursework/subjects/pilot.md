# Pilot · Nine-week courses

[School guide](../README.md) · [Teaching notes and sources](../TEACHING.md)

Choose one course. Spend one week on each assignment. Keep your work together and use it to explain your final project. Take the five-question test after the project, then open the key. A practice target of four correct answers leaves room to review one mistake.

## PIL-101 · Remote Pilot (Part 107 Drone)

**Existing course · proposed semester** · A remote mapping contract requests 4 by 6 image tiles. A test dataset contains 25 files including three extra copies. Each unique image covers one tile. Measure completeness separately from file count.

| Week | Focus | Assignment |
| --- | --- | --- |
| 1 | Scope | Locate the FAA remote pilot knowledge areas relevant to a mapping proposal. |
| 2 | Index | Give each grid location a row and column identifier. |
| 3 | Uniqueness | Deduplicate a sample manifest without deleting source files. |
| 4 | Coverage | Compute missing tiles and percent covered. |
| 5 | Spatial error | Compare adjacent gaps to separated gaps. |
| 6 | Precision | Explain why coverage cannot establish image sharpness. |
| 7 | Review | Specify a second reviewer’s acceptance checklist. |
| 8 | Variation | Recompute coverage if one unique image is unusable. |
| 9 | Delivery | Defend a revision request with a labeled coverage map. |

### Practice test

| # | Question | A | B | C | D |
| --- | --- | --- | --- | --- | --- |
| 1 | How many tiles are requested? | 25 | 24 | 10 | 22 |
| 2 | How many distinct files remain? | 28 | 21 | 22 | 24 |
| 3 | How many tiles lack images? | 0 | 2 | 1 | 3 |
| 4 | What is coverage to one decimal place? | 104.2% | 88.0% | 91.7% | 96.0% |
| 5 | Which evidence tests image quality? | File count | Grid dimensions | Inspection at agreed resolution | Delivery date |

<details>
<summary>Check answers and reasoning</summary>

| # | Key | Explanation |
| --- | --- | --- |
| 1 | B | Four rows times six columns gives 24. |
| 2 | C | Remove three extra copies from 25. |
| 3 | B | Only 22 of 24 locations are represented. |
| 4 | C | Divide 22 by 24. |
| 5 | C | Visual detail requires an image check. |

</details>

## PIL-201 · Private Pilot Ground School

**Existing course · proposed semester** · Investigate an idealized diagram with lift 900 units upward, weight 900 downward, thrust 150 forward and drag 120 rearward. Treat the two axes independently. This is an abstract force model.

| Week | Focus | Assignment |
| --- | --- | --- |
| 1 | Vocabulary | Define each force using the FAA handbook. |
| 2 | Vectors | Draw four arrows to a common scale. |
| 3 | Coordinates | Declare positive vertical and horizontal directions. |
| 4 | Resultants | Subtract opposing components separately. |
| 5 | Balance | Find the thrust value giving zero horizontal sum. |
| 6 | Change | Increase drag by 25% and recompute. |
| 7 | Model limits | Explain the assumption that the arrows stay aligned. |
| 8 | Experiment | Make a table for five drag values with other values fixed. |
| 9 | Defense | Explain why a balanced axis leaves the other unresolved. |

### Practice test

| # | Question | A | B | C | D |
| --- | --- | --- | --- | --- | --- |
| 1 | Which force opposes thrust here? | Weight | Lift | Gravity alone | Drag |
| 2 | What is the vertical sum? | 1800 | 30 | 900 | 0 |
| 3 | What is the original forward sum? | 0 | 30 | 270 | 120 |
| 4 | Which new drag balances unchanged thrust? | 150 | 130 | 180 | 900 |
| 5 | What is a 25% increase on 120? | 25 units | 150 units | 12 units | 30 units |

<details>
<summary>Check answers and reasoning</summary>

| # | Key | Explanation |
| --- | --- | --- |
| 1 | D | Drag points rearward in the diagram. |
| 2 | D | Equal opposing magnitudes cancel. |
| 3 | B | Subtract 120 from 150. |
| 4 | A | Equal opposing components give zero. |
| 5 | D | One quarter of 120 is 30. |

</details>

## PIL-301 · Instrument Rating Ground School

**Existing course · proposed semester** · A simulator displays two altitude traces at three instants. Reference values are 1000, 1200 and 1100 feet. Instrument readings are 1020, 1220 and 1120. Residual equals reading minus reference. Analyze measurement bias.

| Week | Focus | Assignment |
| --- | --- | --- |
| 1 | Instrument roles | Relate altitude and airspeed displays to different quantities. |
| 2 | Alignment | Make a time-matched comparison table. |
| 3 | Residuals | Compute signed error for each pair. |
| 4 | Bias | Average the residuals and interpret the sign. |
| 5 | Noise | Compare this series to residuals of −20, 0 and 20. |
| 6 | Scale | Compute relative error at the first sample. |
| 7 | Validation | Predict a reading at 1300 under constant bias. |
| 8 | Falsification | Identify one observation that contradicts your prediction. |
| 9 | Lab report | Defend or reject a constant-offset model with limits. |

### Practice test

| # | Question | A | B | C | D |
| --- | --- | --- | --- | --- | --- |
| 1 | What is the first residual? | 0 feet | +10 feet | +20 feet | −20 feet |
| 2 | What is the average residual? | 0 feet | 60 feet | 10 feet | 20 feet |
| 3 | What is the first relative error? | 1% | 2% | 0.2% | 20% |
| 4 | What reading does the fitted offset predict at 1300? | 1300 | 1320 | 1340 | 1280 |
| 5 | What is the mean of −20, 0 and 20? | 40 | −20 | 0 | 20 |

<details>
<summary>Check answers and reasoning</summary>

| # | Key | Explanation |
| --- | --- | --- |
| 1 | C | 1020 minus 1000 is positive 20. |
| 2 | D | Every pair differs by the same 20. |
| 3 | B | Twenty divided by 1000 equals 0.02. |
| 4 | B | Add the observed offset of 20. |
| 5 | C | Opposite errors cancel despite individual mistakes. |

</details>

## PIL-401 · Commercial Pilot Ground School

**Existing course · proposed semester** · A commercial simulator program sells training blocks of 45 minutes with a 15-minute reset. Two machines operate for six hours each. Resets count inside every block cycle. Analyze throughput without making assumptions about actual flight time.

| Week | Focus | Assignment |
| --- | --- | --- |
| 1 | Constraints | Define block time, reset and total machine time. |
| 2 | Capacity | Convert machine-hours to available minutes. |
| 3 | Cycle | Compute completed blocks per machine. |
| 4 | Demand | Compare capacity to 14 requests. |
| 5 | Utilization | Separate instruction time from reset time. |
| 6 | Outage | Remove one machine for two hours. Recompute maximum throughput. |
| 7 | Alternative | Compare an extra hour per machine to the original shortfall. |
| 8 | Equity | Design a transparent waitlist policy. |
| 9 | Business brief | Recommend a timetable with demand and downtime assumptions. |

### Practice test

| # | Question | A | B | C | D |
| --- | --- | --- | --- | --- | --- |
| 1 | How long is a complete cycle? | 15 minutes | 60 minutes | 90 minutes | 45 minutes |
| 2 | How many original blocks fit across both machines? | 6 | 12 | 16 | 8 |
| 3 | How many of 14 requests initially wait? | 6 | 4 | 2 | 0 |
| 4 | What share of a cycle is instruction? | 60% | 45% | 25% | 75% |
| 5 | What capacity remains after the two-hour outage? | 8 blocks | 9 blocks | 10 blocks | 11 blocks |

<details>
<summary>Check answers and reasoning</summary>

| # | Key | Explanation |
| --- | --- | --- |
| 1 | B | Each use includes the reset. |
| 2 | B | Each machine supports six cycles. |
| 3 | C | Twelve places leave two requests. |
| 4 | D | Forty-five out of sixty minutes is three quarters. |
| 5 | C | Two one-hour cycles are lost. |

</details>

## PIL-501 · Air Cargo Operations

**Existing course · proposed semester** · An air cargo desk expects 40 labeled packages in five equal batches. Scanners report 8, 8, 7, 9 and 8 entries. A repeated identifier could conceal a missing package. Treat counts as records only.

| Week | Focus | Assignment |
| --- | --- | --- |
| 1 | Schema | Design unique batch and package keys. |
| 2 | Control totals | Compare the expected total with the scanner sum. |
| 3 | Variance | Compute each batch deviation from eight. |
| 4 | Reconciliation | Propose two explanations for offsetting errors. |
| 5 | Test | Construct a repeated-ID example preserving total count. |
| 6 | Traceability | Design a chain of timestamps and custodians. |
| 7 | Sampling | Compare checking only batch one with checking all exceptions. |
| 8 | Correction | Document a hypothetical reassignment without altering raw scans. |
| 9 | Cargo audit | Present acceptance criteria and an unresolved-item register. |

### Practice test

| # | Question | A | B | C | D |
| --- | --- | --- | --- | --- | --- |
| 1 | What should each batch contain? | 7 records | 9 records | 8 records | 5 records |
| 2 | What total do the scans show? | 38 | 41 | 40 | 39 |
| 3 | Which batch has a negative variance? | Fifth | First | Third | Fourth |
| 4 | Which pair needs count reconciliation? | Second and fifth | First and fifth | First and second | Third and fourth |
| 5 | What check detects repeated labels? | Count scanners | Sort by weight | Group by package ID | Sum the batches |

<details>
<summary>Check answers and reasoning</summary>

| # | Key | Explanation |
| --- | --- | --- |
| 1 | C | Forty divided by five is eight. |
| 2 | C | The deficit and excess offset. |
| 3 | C | Seven is one below eight. |
| 4 | D | Only seven and nine differ from eight. |
| 5 | C | Repeated keys become visible when grouped. |

</details>

## PIL-110 · Aviation Weather Literacy

**Proposed course** · A fictional terminal forecast predicts visibility values 6, 5, 3. Matched observations report 5, 5, 5 in the same units. A METAR reports observed conditions and a TAF describes a terminal forecast. Study forecast error only.

| Week | Focus | Assignment |
| --- | --- | --- |
| 1 | Sources | Distinguish forecast issue time and observation time. |
| 2 | Pairing | Align the three valid-time pairs. |
| 3 | Signed error | Subtract each observation from its forecast. |
| 4 | Absolute error | Convert signed errors to magnitudes. |
| 5 | Averages | Compute mean signed and mean absolute error. |
| 6 | Baseline | Compare with a constant prediction of four. |
| 7 | Uncertainty | Explain why a three-point sample is weak evidence. |
| 8 | Communication | Graph both series and label their differences. |
| 9 | Review | Defend a metric for comparing forecast accuracy. |

### Practice test

| # | Question | A | B | C | D |
| --- | --- | --- | --- | --- | --- |
| 1 | Which product gives a terminal forecast? | Cargo manifest | Roster | METAR | TAF |
| 2 | What is the first signed error? | +2 | −1 | +1 | 0 |
| 3 | What is the largest absolute error? | 5 | 2 | 3 | 1 |
| 4 | What is mean absolute error? | 1 | 0 | 3 | −1/3 |
| 5 | How does constant four compare on absolute error? | Zero error | Half as large | Twice as large | Equal average |

<details>
<summary>Check answers and reasoning</summary>

| # | Key | Explanation |
| --- | --- | --- |
| 1 | D | TAF expresses expected conditions. |
| 2 | C | Six minus five gives one. |
| 3 | B | The last pair differs by two. |
| 4 | A | Magnitudes 1, 0 and 2 average one. |
| 5 | D | It misses all three observations by one. |

</details>

## PIL-210 · Aerospace Structures Lab

**Proposed course** · A digital model records deflections of 2, 4 and 7 mm at input levels 1, 2 and 3. Compare observations to the simple prediction of two millimeters per level. Real structures are outside this exercise.

| Week | Focus | Assignment |
| --- | --- | --- |
| 1 | Variables | Classify the input and response with units. |
| 2 | Plot | Mark the origin separately from observed data. |
| 3 | Linear model | Predict all three responses. |
| 4 | Deviation | Subtract predictions from measurements. |
| 5 | Ratios | Compute deflection per level. |
| 6 | Precision | Test whether a half-millimeter tolerance explains every gap. |
| 7 | Replication | Design three repeat measurements at the largest input. |
| 8 | Extrapolation | Explain the risk of extending the line beyond the sample. |
| 9 | Technical poster | Show the data, model and one falsifiable alternative. |

### Practice test

| # | Question | A | B | C | D |
| --- | --- | --- | --- | --- | --- |
| 1 | Which variable is measured in millimeters? | Trial number | Sample count | Deflection | Input index |
| 2 | What is predicted at level 3? | 6 mm | 3 mm | 9 mm | 7 mm |
| 3 | Which level has nonzero deviation? | 3 | 2 | 1 | All |
| 4 | What is the final residual? | −1 mm | +2 mm | +1 mm | 0 mm |
| 5 | Does the last error fit a 0.5 mm tolerance? | No, it exceeds it | No comparison possible | Yes, error is zero | Yes, exactly |

<details>
<summary>Check answers and reasoning</summary>

| # | Key | Explanation |
| --- | --- | --- |
| 1 | C | The output carries length units. |
| 2 | A | The model doubles the input. |
| 3 | A | Only the third observation differs from prediction. |
| 4 | C | Observed seven minus predicted six is one. |
| 5 | A | One millimeter exceeds half a millimeter. |

</details>

## PIL-320 · Airport Systems Analytics

**Proposed course** · A terminal has 120 arrivals per hour. Three counters each process 35 per hour. Model a steady two-hour period with an empty initial queue and no departures from the line. Ignore randomness first.

| Week | Focus | Assignment |
| --- | --- | --- |
| 1 | Rates | Distinguish people per hour from people waiting. |
| 2 | Supply | Combine the three service rates. |
| 3 | Balance | Compute net arrivals each hour. |
| 4 | Queue | Plot the waiting count at 30-minute intervals. |
| 5 | Scenario | Model a fourth counter open from the beginning. |
| 6 | Recovery | Open it after two hours and estimate time to clear the backlog. |
| 7 | Stress test | Increase demand by 20% and repeat the comparison. |
| 8 | Limits | Identify two sources of real variation. |
| 9 | Planning memo | Defend a staffing proposal and a data collection plan. |

### Practice test

| # | Question | A | B | C | D |
| --- | --- | --- | --- | --- | --- |
| 1 | What is the hourly capacity with three counters? | 120 | 35 | 140 | 105 |
| 2 | How fast does the queue initially grow? | 25 per hour | 35 per hour | 15 per hour | 5 per hour |
| 3 | How many wait after two hours? | 30 | 60 | 15 | 210 |
| 4 | How much spare hourly capacity comes with four counters at original demand? | 35 | 15 | 20 | 5 |
| 5 | How long can that spare capacity take to clear 30 people? | 1.5 hours | 30 hours | 0.5 hours | 2.5 hours |

<details>
<summary>Check answers and reasoning</summary>

| # | Key | Explanation |
| --- | --- | --- |
| 1 | D | Three times 35 gives 105. |
| 2 | C | Arrivals exceed service by 15. |
| 3 | A | Two hours add 30. |
| 4 | C | Capacity rises to 140 against 120. |
| 5 | A | Thirty divided by 20 gives 1.5. |

</details>

## PIL-410 · Flight Simulation Research

**Proposed course** · Group A scores 60 then 78 on a fictional simulator rubric. Group B scores 72 then 84. Both groups chose their own training. Separate change over time from evidence of cause.

| Week | Focus | Assignment |
| --- | --- | --- |
| 1 | Question | Define the treatment and measured outcome. |
| 2 | Baseline | Compute the starting gap and its direction. |
| 3 | Gains | Find each group’s point change. |
| 4 | Comparison | Calculate A’s gain minus B’s gain. |
| 5 | Selection | Explain how self-selection can confound results. |
| 6 | Design | Propose a randomized comparison with the same evaluation task. |
| 7 | Validity | Identify a skill the rubric might omit. |
| 8 | Ethics | Draft an anonymous data plan using aggregate scores. |
| 9 | Research defense | Write a claim that respects sample and design limitations. |

### Practice test

| # | Question | A | B | C | D |
| --- | --- | --- | --- | --- | --- |
| 1 | What is A’s point gain? | 78 | 12 | 18 | 6 |
| 2 | What is B’s point gain? | 12 | 6 | 84 | 18 |
| 3 | Which group finishes with a higher score? | Both equal | Neither was measured | A | B |
| 4 | What is A’s gain minus B’s gain? | 30 | −6 | 12 | 6 |
| 5 | What limits a causal conclusion? | Self-selection | Two time points alone prove cause | The score scale is even | Letters label the groups |

<details>
<summary>Check answers and reasoning</summary>

| # | Key | Explanation |
| --- | --- | --- |
| 1 | C | Subtract 60 from 78. |
| 2 | A | Subtract 72 from 84. |
| 3 | D | B ends at 84 while A ends at 78. |
| 4 | D | Eighteen minus twelve is six. |
| 5 | A | The groups may already differ in ways related to learning. |

</details>
