# Kansas City History Tour

In Kansas City in 3D (`/tour`, `/history-tour`, or the History Tour button). Howard leads it.

- **Bus:** every 5 minutes from Union Station, 13 stops, about 34 minutes, 24 seats. Its place comes from the clock (`src/tour-core.mjs`), so everyone sees it in the same spot. A ticket is 25 play credits; anyone short rides standby free. Empty seats are filled with made-up riders, who have no name tag and are never counted as people.
- **Your own way:** 280ZX, Trans Am, Escalade or Challenger (one open passenger seat), bicycle, recumbent, motorcycle, paraglider, VTOL, on foot.
- **Live line:** `src/tour-hub.ts` at `/tour/ws`, also on Azure. Nothing is stored. Chat hides links, email addresses and phone numbers.
- **Lists:** `kc-tour-data.js`. History is Howard's list of historic sites. City guide is his list of attractions.
- **Campaign signs** are hidden on the bus and near a stop where Howard is standing.
- **Howard's voice** is a computer voice until he records the 13 stops (`STOPS[].say`).

## Facts changed from the lists
Checked on Wikipedia, 2026-12-22: Sauer Castle is in Kansas City, Kansas; the Savoy closed for renovation in 2016; the Scarritt Building is 1906-07; Arabia Steamboat Museum looks closed; the 1863 women's prison collapse is one cause of the Lawrence raid, not the only one; Charlie Parker was born in Kansas City, Kansas. "Hanna Dustin Memorial" was left out: no such Kansas City memorial was found.
NOT checked online (Howard to confirm): The Paseo named after Mexico City's Paseo de la Reforma; the Nichols name coming off the fountain in 2020; where the trails split; Fairfax and Strawberry Hill being in Kansas.

## Sources
Bus route: OpenStreetMap contributors (ODbL), through OSRM. Coordinates: Wikipedia. Addresses: the U.S. Census address search, looked up when picked.
