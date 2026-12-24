# Show-Me Bullet — 1,000-question rotation

December 21, 2026. This release retains the original 64 questions (32 Kansas City, 32 Black history) and adds 936 original multiple-choice prompts. The entire bank is bundled locally: no runtime trivia service, API fee, or connection required. Every added row includes the source URL in its sixth field, which remains separate from the speech and answer UI.

| Subject | New questions | Total including legacy |
| --- | ---: | ---: |
| Kansas City architecture and architects | 43 | |
| Kansas City institutions and inception | 34 | |
| Kansas City baseball seasons and managers | 69 | |
| Kansas City-born people's honors and professions | 122 | |
| All Kansas City | 268 | 300 |
| Black Americans in Congress | 162 | |
| Literature and written works | 126 | |
| Honors | 142 | |
| Careers | 105 | |
| Birthplaces | 133 | |
| All Black history | 668 | 700 |
| **Total** | **936** | **1,000** |

## Sourcing and limits

- [Wikidata structured data](https://www.wikidata.org/wiki/Wikidata:Data_access) ([CC0 data licensing](https://www.wikidata.org/wiki/Wikidata:Licensing)): 705 added items made from factual claims, not copied trivia or prose. Each points to the relevant entity or written work. Queried English labels for persons with ethnicity claim P172 = Q49085 (African Americans), birth date/place P569/P19, honors P166, and occupations P106; written works with author P50. For Kansas City, queried P19 or P131 = Q41819, P571 inception, P84 architect and P149 style. Select awards and occupations from restricted recognizable lists, screen labels for unresolved entity IDs, conflicting birthplace/year claims and overly long choices. Literature questions use selected authors and distinct works; options exclude documented coauthors. These are structured-data-backed questions, not independently historian-reviewed claims. The Wikidata records may have omissions, ambiguous labels or errors; correct individual rows when new evidence is available.
- [U.S. House History, Art & Archives: Black American Representatives and Senators by Congress](https://history.house.gov/Exhibitions-and-Publications/BAIC/Historical-Data/Black-American-Representatives-and-Senators-by-Congress/): 162 prompts from the official congressional service table, selecting a single state or territory and the first listed congressional term where applicable. Each points to the person's official profile. The first Congress start is not necessarily the date a member took office.
- [Lahman Teams](https://vincentarelbundock.github.io/Rdatasets/doc/Lahman/Teams.html), [Managers](https://vincentarelbundock.github.io/Rdatasets/doc/Lahman/Managers.html), [People](https://vincentarelbundock.github.io/Rdatasets/doc/Lahman/People.html): 69 Kansas City Athletics and Royals season questions through 2024, using recorded regular-season wins/losses and the manager with the largest number of games when unambiguous. Data retrieved from the Rdatasets public CSV mirrors. No proprietary game material or purchased assets.
- Original 64 were retained as existing game content; they were not independently reverified in this change. New prompts have distinct normalized wording and four distinct answer choices, with original concise feedback. Individual source citations permit correction. Source-backed does not guarantee every distractor or historical statement is error-free.

## Rotation and integration

The global 30-second quiz slot selects a single bank index from a deterministic shuffled permutation. Each consecutive sequence of 1,000 slots covers every index exactly once, including permutation cycle boundaries. All clients running the same bank version select the same prompt for a slot; each independently shuffles the answer choices and preserves the correct answer. A new per-ride set tracks indices at display time, before any answer, so unanswered, missed, answered, and previously displayed items cannot reappear on the same ride, even after a clock rollback, skipped slots, or a full 1,000-slot cycle. A reserved index is skipped rather than replaced; this preserves shared questions between online riders. Starting a new ride clears the set. A ride that uses all 1,000 prompts ends its trivia rotation without extra penalties; driving continues. The 15-second timer, existing scoring, train physics, network messages and Ezmerelda voice behavior are unchanged.

Tests check exact count, normalized prompt uniqueness, unique options, correct-answer remapping, source URLs, full-cycle permutations with varied offsets, skipped and repeated slots, exhaustion, reset, and narration. Browser tests simulate the clock and record the browser speech API calls rather than claiming actual audible playback or physical device validation.
