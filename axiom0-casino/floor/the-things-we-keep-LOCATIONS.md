# THE THINGS WE KEEP — Locations, traced to our maps

Rule (Howard, 2026-12-24): real KCMO & St. Louis streets and scenarios, **based off our maps**.
Every episode below names its map source. People and events in every tale are fictional.

## Map sources actually read for this build
- **KC3D** — `~/workspace/kansas-city-3d/game/js/city-data.js`: districts, avenues
  (Broadway, Main, Grand, Oak, Truth Ave·Troost x=95, The Paseo x=155, Vine x=175,
  Prospect Ave x=215), east–west streets (12th z=30, 18th z=95, Pershing z=150,
  31st z=215, 39th z=295, 47th z=375), landmarks, and district hubs
  (incl. HUBS.paseo at x=155, z=215).
- **KC3D map spec** — `~/workspace/kansas-city-3d/specs/living-city-and-map.md`:
  map anchors table (Missouri River band z<−70, River Market, 18th & Vine,
  Truth Ave/Troost spine, Paseo, Prospect) and district model.
- **Black Salt page pattern** — casino-fix asset store `black-salt.html` (read as text):
  story-game page structure (intro card, content warning, choices, end card, privacy/fine print).

## Coverage gap — CLOSED on push (2026-12-24 night, after Howard's approval)
- At first build, the repo's STL material was not in the local checkout and a
  repo-processing safety check held further work. Howard approved processing the
  repo in the main chat ("Approved"), the local checkout was fast-forwarded to
  origin/main (298db0b1), and Tales 9–12 were **re-traced to the repo's own STL
  street maps** (`maps/streets/stl-*.json`, the same map family `test-stl-nights.mjs`
  verifies): Cherokee Street and Gravois Avenue are ways in `stl-cherokee-street.json`;
  Saint Louis Avenue is a way in `stl-the-ville.json` and `stl-old-north.json`;
  Delmar Boulevard is a way in `stl-delmar-loop.json` (also grand-center /
  central-west-end / university-city); South 9th Street is a way in
  `stl-soulard.json`. No STL honesty flags remain.

## Episodes
| # | Title | Location | Map source |
|---|-------|----------|------------|
| 1 | Big Mama's Boa | Prospect Ave & 31st St, Kansas City, MO — Paseo & Prospect district | KC3D city-data.js (Prospect x=215, 31st z=215, district 'paseo') |
| 2 | Eight Legs on Prospect | Prospect Ave & 39th St, Kansas City, MO | KC3D city-data.js (Prospect x=215, 39th z=295) |
| 3 | The Gator on 39th | 39th St & Truth Ave (Troost Ave), Kansas City, MO | KC3D city-data.js (Troost x=95, 39th z=295) |
| 4 | The Bug Man | 18th & Vine district, Kansas City, MO | KC3D city-data.js (Vine x=175, 18th z=95, district 'vine', 18TH & VINE landmark) |
| 5 | Rat Season | River Market / Missouri Riverfront, Kansas City, MO | KC3D city-data.js (district 'riverfront', River Market x=−60 z=−28) + living-city spec (river band z<−70) |
| 6 | Everybody Eats | Truth Ave (Troost) & 31st St — Truth Ave Corridor | KC3D city-data.js (Troost x=95, 31st z=215, district 'truthave') |
| 7 | Pretty Bird | The Paseo & 18th St, Kansas City, MO | KC3D city-data.js (Paseo x=155, 18th z=95) |
| 8 | No Pets Allowed | Prospect Ave & 12th St, Kansas City, MO | KC3D city-data.js (Prospect x=215, 12th z=30) |
| 9 | The Fish Room | Cherokee St & Gravois Ave, South St. Louis, MO — brick two-flat | Repo STL maps — `maps/streets/stl-cherokee-street.json` (Cherokee Street + Gravois Avenue ways) |
| 10 | Little Brother | Saint Louis Ave, North City / The Ville, St. Louis, MO | Repo STL maps — `maps/streets/stl-the-ville.json` + `stl-old-north.json` (Saint Louis Avenue way) |
| 11 | Forever Home | Delmar Blvd (the Delmar Divide), St. Louis, MO | Repo STL maps — `maps/streets/stl-delmar-loop.json` (Delmar Boulevard way) |
| 12 | Lost and Found | Soulard, S 9th St by the river, St. Louis, MO | Repo STL maps — `maps/streets/stl-soulard.json` (South 9th Street way) |
| 13 | Chestnuts Roasting | Chestnut's own house — The Paseo at 31st St, Kansas City, MO | KC3D city-data.js (Paseo x=155, 31st z=215; HUBS.paseo) |

Route frame: Tales 1–8 are Chestnut's East Side KC route; Tales 9–12 are a second
cleanup route across I-70 to St. Louis; Tale 13 brings him home to the Paseo.
