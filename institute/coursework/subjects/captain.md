# Captain · Nine-week courses

[School guide](../README.md) · [Teaching notes and sources](../TEACHING.md)

Choose one course. Spend one week on each assignment. Keep your work together and use it to explain your final project. Take the five-question test after the project, then open the key. A practice target of four correct answers leaves room to review one mistake.

## CAP-001 · Deckhand Starter

**Existing course · proposed semester** · Audit a deck log for a river exhibit. Facing the bow, port is left and starboard right. A log places crates P1–P4 on port and S1–S3 on starboard. A photo caption labels the stern as the front.

| Week | Focus | Assignment |
| --- | --- | --- |
| 1 | Orientation | Draw a vessel with bow forward and stern aft. |
| 2 | Perspective | Redraw it facing the observer. Preserve vessel-relative labels. |
| 3 | Inventory | Plot all seven crates by identifier. |
| 4 | Cross-check | Match each prefix to the side it denotes. |
| 5 | Reliability | Explain why a viewer’s left can change. |
| 6 | Discrepancy | Correct the caption and cite your diagram. |
| 7 | Data capture | Design a time-stamped log that preserves corrections. |
| 8 | Peer test | Rotate a partner’s diagram and recheck all labels. |
| 9 | Deck portfolio | Submit two perspectives and defend the invariant labels. |

### Practice test

| # | Question | A | B | C | D |
| --- | --- | --- | --- | --- | --- |
| 1 | What is the forward end called? | Port | Starboard | Bow | Stern |
| 2 | Facing forward, which side holds P2? | Center | Right | Aft only | Left |
| 3 | How many crates are on starboard? | 1 | 4 | 7 | 3 |
| 4 | Which name describes the aft end? | Beam | Bow | Port | Stern |
| 5 | What stays fixed when the drawing rotates? | Page coordinates | Vessel-relative sides | Heading on the page | Viewer’s left on paper |

<details>
<summary>Check answers and reasoning</summary>

| # | Key | Explanation |
| --- | --- | --- |
| 1 | C | Bow identifies the front. |
| 2 | D | P2 has a port prefix. |
| 3 | D | S1 through S3 form that group. |
| 4 | D | The caption reverses bow and stern. |
| 5 | B | The reference frame belongs to the vessel. |

</details>

## CAP-101 · OUPV (Six-Pack) Inland

**Existing course · proposed semester** · Design a simulated inland charter reservations desk. The exercise limits each departure to six booked guests. Morning groups request 4, 3 and 2 seats. Groups stay together. An afternoon slot is available.

| Week | Focus | Assignment |
| --- | --- | --- |
| 1 | Terminology | Expand OUPV from the Coast Guard reference and identify its scope. |
| 2 | Constraints | Represent each group with a binary accept or defer variable. |
| 3 | Capacity | List every feasible morning combination. |
| 4 | Optimization | Maximize morning seats without splitting groups. |
| 5 | Fairness | Compare first-come order to maximum occupancy. |
| 6 | Rebooking | Offer the deferred group the second departure. |
| 7 | Uncertainty | Analyze one cancellation from the largest group. |
| 8 | Boundary | Separate a booking exercise from a vessel operating decision. |
| 9 | Proposal | Defend a two-departure plan using occupancy and fairness. |

### Practice test

| # | Question | A | B | C | D |
| --- | --- | --- | --- | --- | --- |
| 1 | How many guest requests are there in total? | 8 | 7 | 6 | 9 |
| 2 | Which pair exactly fills the original morning slot? | 4 and 3 | 3 and 2 | 4 and 2 | 3 and 1 |
| 3 | With maximum morning use, which group waits? | 3 | 2 | All | 4 |
| 4 | What share of twelve seats is booked across both slots? | 75% | 50% | 100% | 90% |
| 5 | If the group of four loses one, what pair now fills six? | 3 and 2 | 4 and 3 | 3 and 3 | 2 and 2 |

<details>
<summary>Check answers and reasoning</summary>

| # | Key | Explanation |
| --- | --- | --- |
| 1 | D | The three groups request nine seats. |
| 2 | C | Four plus two reaches six. |
| 3 | A | The four- and two-person groups take the first departure. |
| 4 | A | Nine divided by twelve gives three quarters. |
| 5 | C | Two groups of three can now fit together. |

</details>

## CAP-201 · Master 25/50/100 Ton Inland

**Existing course · proposed semester** · Compare two fictional inland service schedules. East runs a 30-minute cycle with 18 model seats. West runs a 45-minute cycle with 24. Count only completed cycles in a 180-minute window. Capacity here is a planning assumption.

| Week | Focus | Assignment |
| --- | --- | --- |
| 1 | Credential map | Locate the inland Master checklist. Separate route from vessel description. |
| 2 | Cycle model | Write a whole-cycle count formula. |
| 3 | Throughput | Compute seat offers per service. |
| 4 | Utilization | Apply 75% occupancy to each service. |
| 5 | Delay | Add ten minutes per East cycle. Recompute completed cycles. |
| 6 | Sensitivity | Find the East cycle duration needed for five full cycles. |
| 7 | Visualization | Graph cumulative seats at completed cycles. |
| 8 | Evaluation | Compare averages to completion times for short windows. |
| 9 | Service review | Submit two schedules and defend one under variable delays. |

### Practice test

| # | Question | A | B | C | D |
| --- | --- | --- | --- | --- | --- |
| 1 | How many original East cycles finish? | 3 | 5 | 4 | 6 |
| 2 | How many seats can West offer? | 96 | 72 | 108 | 120 |
| 3 | How many East seats are used at 75%? | 75 | 90 | 81 | 72 |
| 4 | How many full 40-minute cycles fit? | 5 | 6 | 4.5 | 4 |
| 5 | What is the longest cycle allowing five runs? | 45 minutes | 37 minutes | 35 minutes | 36 minutes |

<details>
<summary>Check answers and reasoning</summary>

| # | Key | Explanation |
| --- | --- | --- |
| 1 | D | Divide 180 by 30. |
| 2 | A | Four cycles times 24 equals 96. |
| 3 | C | Three quarters of 108 is 81. |
| 4 | D | The last 20 minutes cannot complete another cycle. |
| 5 | D | Dividing the window by five gives 36. |

</details>

## CAP-301 · Near Coastal Upgrade

**Existing course · proposed semester** · Investigate chart scale using two fictional coastal charts. One is 1 to 20,000 and the other 1 to 80,000. A printed feature spans 6 cm on the first. One kilometer equals 100,000 cm. These are paper models.

| Week | Focus | Assignment |
| --- | --- | --- |
| 1 | Provenance | Record source, edition and measurement units for a sample chart. |
| 2 | Ratios | Translate both denominators to distance per centimeter. |
| 3 | Conversion | Compute the feature’s represented length. |
| 4 | Scale transfer | Predict its size on the second chart. |
| 5 | Resolution | Compare the real distance represented by a 1 mm error. |
| 6 | Symbols | Use a NOAA chart legend to explain two symbols. |
| 7 | Distortion | Explain why resizing a screenshot changes a ruler measurement. |
| 8 | Reproduction | Design a scale-bar check for two printouts. |
| 9 | Chart critique | Defend a scale choice and report its uncertainty. |

### Practice test

| # | Question | A | B | C | D |
| --- | --- | --- | --- | --- | --- |
| 1 | What does one centimeter on the first model represent? | 2 km | 80 m | 20 m | 200 m |
| 2 | What distance does the feature represent? | 12 km | 4.8 km | 0.12 km | 1.2 km |
| 3 | What length appears on the second model? | 1.5 cm | 6 cm | 3 cm | 24 cm |
| 4 | How much distance is a 1 mm error on the second chart? | 800 m | 20 m | 80 m | 8 m |
| 5 | Which print check detects resizing? | Check ink color | Measure its scale bar | Find a title | Read the page number |

<details>
<summary>Check answers and reasoning</summary>

| # | Key | Explanation |
| --- | --- | --- |
| 1 | D | Twenty thousand centimeters equals 200 meters. |
| 2 | D | Six times 20,000 is 120,000 centimeters. |
| 3 | A | The denominator quadruples, so the printed length quarters. |
| 4 | C | Multiply one millimeter by 80,000 and convert to meters. |
| 5 | B | A scale bar grows or shrinks with the drawing. |

</details>

## CAP-401 · Assistance Towing

**Existing course · proposed semester** · Audit simulated assistance requests. Desk A completed cases in 12, 15 and 63 minutes. Desk B took 24, 25 and 26. The median is the middle sorted value. Never use this dataset for real towing decisions.

| Week | Focus | Assignment |
| --- | --- | --- |
| 1 | Scope | Separate a request log from an authorization to perform work. |
| 2 | Intervals | Reconstruct example start and end times for both desks. |
| 3 | Mean | Compute average duration by desk. |
| 4 | Median | Identify each middle observation. |
| 5 | Spread | Compare maximum minus minimum. |
| 6 | Outliers | Recalculate A without 63 and justify keeping the original series. |
| 7 | Confounding | Explain how case type might distort the ranking. |
| 8 | Protocol | Propose fields for a fair comparison of similar calls. |
| 9 | Quality report | Defend a pair of measures for the next review. |

### Practice test

| # | Question | A | B | C | D |
| --- | --- | --- | --- | --- | --- |
| 1 | What is A’s average time? | 15 minutes | 30 minutes | 90 minutes | 45 minutes |
| 2 | What is A’s median? | 63 | 30 | 15 | 12 |
| 3 | Which desk has the smaller range? | A | Both equal | B | Unknown |
| 4 | Which desk has the smaller mean? | They tie | A | No mean exists | B |
| 5 | Why retain the 63-minute observation? | It shortens the range | It is the median | It may represent real variation | It forces equal means |

<details>
<summary>Check answers and reasoning</summary>

| # | Key | Explanation |
| --- | --- | --- |
| 1 | B | The three observations sum to 90. |
| 2 | C | Fifteen lies between 12 and 63. |
| 3 | C | B spans two minutes while A spans 51. |
| 4 | D | B averages 25 against A at 30. |
| 5 | C | Excluding a long case without evidence biases the comparison. |

</details>

## CAP-110 · River Science and Tidal Data

**Proposed course** · A fictional station records water levels of 2, 3, 5, 4 and 2 meters at two-hour intervals. Tide describes changing water level. Current describes water movement. Analyze the difference with NOAA’s explanation.

| Week | Focus | Assignment |
| --- | --- | --- |
| 1 | Datum | Define a reference zero and label the units. |
| 2 | Graph | Plot heights at elapsed hours zero through eight. |
| 3 | Range | Compute the observed maximum minus minimum. |
| 4 | Slope | Calculate change per hour in each interval. |
| 5 | Inference | Identify which intervals tie for fastest absolute change. |
| 6 | Resolution | Sketch a hidden peak consistent with the samples. |
| 7 | Current | List the additional observations needed to estimate horizontal motion. |
| 8 | Replication | Shift every reading up one meter. Identify unchanged metrics. |
| 9 | Field notebook | Explain what the station can and cannot establish. |

### Practice test

| # | Question | A | B | C | D |
| --- | --- | --- | --- | --- | --- |
| 1 | When is the highest reading? | Hour 5 | Hour 2 | Hour 8 | Hour 4 |
| 2 | What is the observed range? | 5 m | 3 m | 2 m | 4 m |
| 3 | What is the mean slope from hours 2 to 4? | 3 m per hour | 1 m per hour | 2 m per hour | 0.5 m per hour |
| 4 | What survives a uniform datum shift? | Last reading | First reading | Maximum value | Range |
| 5 | What remains unknown from these heights alone? | Sample count | Observed maximum | Horizontal current direction | Sampling interval |

<details>
<summary>Check answers and reasoning</summary>

| # | Key | Explanation |
| --- | --- | --- |
| 1 | D | The third sample is four hours from the start. |
| 2 | B | Five minus two equals three. |
| 3 | B | Two meters over two hours gives one per hour. |
| 4 | D | The offset cancels in a difference. |
| 5 | C | The table measures vertical level only. |

</details>

## CAP-210 · Port Logistics and Queues

**Proposed course** · A model terminal serves one barge at a time in arrival order. Arrivals are minute 0, 10 and 45. Service takes 20 minutes each. Each start is the later of arrival and the prior finish.

| Week | Focus | Assignment |
| --- | --- | --- |
| 1 | Rule | Express the start rule as a maximum. |
| 2 | Timeline | Draw arrivals and completions separately. |
| 3 | Waiting | Subtract arrival from start for each barge. |
| 4 | Idle time | Identify gaps between service intervals. |
| 5 | Utilization | Divide total service by elapsed time through final completion. |
| 6 | Shock | Add 15 minutes to the first service and recalculate all starts. |
| 7 | Recovery | Compare delay at the first and final departure. |
| 8 | Capacity | Model two identical berths and identify a tradeoff. |
| 9 | Port briefing | Recommend a scenario using waiting and idle time. |

### Practice test

| # | Question | A | B | C | D |
| --- | --- | --- | --- | --- | --- |
| 1 | When does barge two start? | 10 | 20 | 30 | 40 |
| 2 | How long does barge two wait? | 10 minutes | 30 minutes | 20 minutes | 0 minutes |
| 3 | How much idle time occurs before the third barge? | None | 5 minutes | 10 minutes | 15 minutes |
| 4 | When does the original queue clear? | 45 | 55 | 65 | 60 |
| 5 | When does the delayed third service start? | 55 | 60 | 45 | 50 |

<details>
<summary>Check answers and reasoning</summary>

| # | Key | Explanation |
| --- | --- | --- |
| 1 | B | The first service ends at minute 20. |
| 2 | A | It arrives at ten and starts at twenty. |
| 3 | B | Service ends at 40 and resumes at 45. |
| 4 | C | The third arrival needs 20 minutes beyond 45. |
| 5 | A | The first ends at 35 and the second at 55. |

</details>

## CAP-220 · Maritime Records and Research

**Proposed course** · Two log extracts describe a fictional crossing. A records departure 09:12 and arrival 10:02. B records 09:17 and 10:07. Both use the same time zone. A clock offset changes readings but can preserve durations.

| Week | Focus | Assignment |
| --- | --- | --- |
| 1 | Provenance | Assign source IDs and capture both timestamp pairs. |
| 2 | Normalization | Convert the times to minutes after midnight. |
| 3 | Elapsed time | Derive each duration by subtraction. |
| 4 | Offset | Find both differences between B and A. |
| 5 | Hypothesis | Distinguish clock bias from delayed entry. |
| 6 | External check | Design an independent time-reference observation. |
| 7 | Integrity | Create a correction log preserving all four originals. |
| 8 | Limits | Explain why equal intervals cannot settle absolute time. |
| 9 | Archive | Defend a reconciled timeline with explicit confidence labels. |

### Practice test

| # | Question | A | B | C | D |
| --- | --- | --- | --- | --- | --- |
| 1 | How long is crossing A? | 90 minutes | 50 minutes | 40 minutes | 55 minutes |
| 2 | How long is crossing B? | 45 minutes | 55 minutes | 60 minutes | 50 minutes |
| 3 | What is B minus A at departure? | 5 minutes | 10 minutes | Zero | −5 minutes |
| 4 | Which hypothesis fits both differences? | Constant offset | Durations doubled | Only departure shifted | Only arrival shifted |
| 5 | Which evidence best tests the clock hypothesis? | B’s font | Another copy of A | Independent synchronized record | A rounded average |

<details>
<summary>Check answers and reasoning</summary>

| # | Key | Explanation |
| --- | --- | --- |
| 1 | B | It takes 48 minutes to ten and two more minutes. |
| 2 | D | The five-minute shift affects both endpoints. |
| 3 | A | 09:17 follows 09:12 by five. |
| 4 | A | The differences have equal magnitude and sign. |
| 5 | C | A third clock can anchor the two logs. |

</details>

## CAP-410 · Waterfront Access Studio

**Proposed course** · Design an accessible river exhibit using 60 visitor surveys. Thirty want daytime tours, 18 evening and 12 either. Each of four sessions holds 15 participants. Responses are preferences, not bookings.

| Week | Focus | Assignment |
| --- | --- | --- |
| 1 | Stakeholders | Draft two visitor profiles from the aggregate data. |
| 2 | Shares | Compute a percentage for each preference group. |
| 3 | Feasibility | Find the minimum whole sessions for each fixed group. |
| 4 | Assignment | Place the flexible group in remaining seats. |
| 5 | Access | Design a text alternative to a spoken exhibit. |
| 6 | Resilience | Evaluate the loss of one session. |
| 7 | Equity | Propose an allocation rule for excess demand. |
| 8 | Evaluation | Write a follow-up survey that avoids leading language. |
| 9 | Public defense | Present the exhibit plan, access alternative and capacity evidence. |

### Practice test

| # | Question | A | B | C | D |
| --- | --- | --- | --- | --- | --- |
| 1 | Which fraction prefers daytime? | 1/5 | 3/4 | 1/2 | 1/3 |
| 2 | How many sessions cover 18 evening preferences? | 1 | 3 | 2 | 4 |
| 3 | How many flexible seats remain after fixed preferences? | 30 | 15 | 12 | 18 |
| 4 | How many places disappear with one cancellation? | 30 | 12 | 15 | 18 |
| 5 | Which item complements a spoken tour for readers? | An extra ticket | Another time slot | A louder speaker | A transcript |

<details>
<summary>Check answers and reasoning</summary>

| # | Key | Explanation |
| --- | --- | --- |
| 1 | C | Thirty of 60 is half. |
| 2 | C | One session holds only 15. |
| 3 | C | Sixty minus 48 leaves twelve. |
| 4 | C | Each session accounts for 15 seats. |
| 5 | D | A transcript conveys spoken material in text. |

</details>
