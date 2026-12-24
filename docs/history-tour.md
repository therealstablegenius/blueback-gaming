# Kansas City History Tour

In Kansas City in 3D (`/tour`, `/history-tour`, or the History Tour button). Howard leads it.

- **Timetable:** every hour on the hour from Union Station, 13 stops, about 34 minutes, 25 seats. Doors open ten minutes before; people can hop on while it is on the road. Its place comes from the clock (`src/tour-core.mjs`).
- **Reservations:** any departure in the next 24 hours, 25 play credits, up to three per visit, with a calendar file and an invitation. Saved on the server as departure, seat and a random code (`tour_seats`), no name. Held until two minutes after departure. Cancelling returns the credits. Anyone short on credits rides standby free.
- **The bus** is Howard's Starliner-25 design: glass canopy, bass wall (its sound is off until asked for), four views, and a Hyperdrive button that gives everyone on that bus an 8-second light show. It does not change the bus's speed, because the timetable is shared. The simulated player list in his file became the real riders; made-up riders have amber headrest lights and are never counted.
- **Ezmerelda narrates**, in recordings (`kc-tour-lines.js`, `kc-voice.js`, `tour-voice/`). Same voice as the casino (Kokoro af_heart), made at 24 kHz and delivered as 48 kHz, 96 kbps MP3 at one level. Music and bass drop while she talks. Change a line, then run `deploy/tour-voice.py`; a test fails if a recording is missing.
- **Company:** arrivals are announced, and the History Tour button shows how many people are here.
- **Promotion:** she names Howard Rice at boarding and at the end. After 18th & Vine she reads one campaign line that says who paid for it. His signs show along the route.
- **Your own way:** 280ZX, Trans Am, Escalade or Challenger (one open passenger seat), bicycle, recumbent, motorcycle, paraglider, VTOL, on foot.
- **Live line:** `src/tour-hub.ts` at `/tour/ws`, also on Azure. Only reservations are stored. Chat hides links, email addresses and phone numbers.
- **Lists:** `kc-tour-data.js`. History is Howard's list of historic sites. City guide is his list of attractions.
- **Booking form to share:** `/book-tour` (`book-tour.html`, `book-tour.js`; shared code in `kc-tour-book.js`; link picture `tour-share.jpg`). It reserves the same seats as the game. It collects no email or phone, so there is no rider list to contact, only counts.

## Troy Robertson and Team Honk (`kc-honk.js`)
Directed by Howard: Troy at 35th & Prospect with his sign, 14 people around him, his three YouTube videos on a billboard behind him; 35th from 8 AM to 4 PM and 51st from 4 PM to midnight, Kansas City time (Howard gave the lengths; the clock times are ours), then home. In Kansas City 3D and Truth Ave, those two corners only, never in app-store editions. No campaign sign shows within 45 m, so the game doesn't say he endorses anyone. He is a plain game figure: no photo of him is used. `ON = false` removes it. He is a real person; Howard reported Troy's verbal permission on 2026-12-22.

## Facts changed from the lists
Checked on Wikipedia, 2026-12-22: Sauer Castle is in Kansas City, Kansas; the Savoy closed for renovation in 2016; the Scarritt Building is 1906-07; Arabia Steamboat Museum looks closed; the 1863 women's prison collapse is one cause of the Lawrence raid, not the only one; Charlie Parker was born in Kansas City, Kansas. "Hanna Dustin Memorial" was left out: no such Kansas City memorial was found.
NOT checked online (Howard to confirm): The Paseo named after Mexico City's Paseo de la Reforma; the Nichols name coming off the fountain in 2020; where the trails split; Fairfax and Strawberry Hill being in Kansas.

## Sources
Bus route: OpenStreetMap contributors (ODbL), through OSRM. Coordinates: Wikipedia. Addresses: the U.S. Census address search, looked up when picked.

## Asked for, not built: needs Howard's decisions
Paid membership with a house or farm, and sold ad space. Both take real money, which this project does not do yet (`peer-pay/`, `src/machine.ts` keep live payments off). Needed: prices, a payment processor in his name, refund terms, and the campaign treasurer's answer on selling ad space next to campaign signs.
