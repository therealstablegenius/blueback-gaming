# Skyshield action group — playable side operation

Available from the original campaign menu without replacing an episode. Three fictional relief environments: Lantern Harbor, Cedar Valley and Meridian District. Choose ground team or remote-pilot mode and either existing protagonist/companion role. In pilot mode the player controls a fictional hovering craft with an overhead remote feed, optional wider chase/overview and an abstract pulse for intercepting hostile synthetic machines. Ground mode has character movement, a dash, recharge field, evacuation guidance and the same fictional pulse mechanic. The goal is relief readiness and bringing residents to safety, not tracking or targeting real people. The game uses geometric warning markers and abstract game units; no real drone equipment, targeting data, evasion methods or facility plans.

The simulated relief score, stress, remaining residents, machine count and mission clock update in real time. The 20,000-person roster has stable unique fictional names, dog tags, specialties, and simulated rotating duties. Ten actual AI personnel are instantiated in each playable side operation and move independently with low-rate abstract machine-disabling assistance. The remaining personnel are lightweight background records, not 20,000 simultaneous animated combatants, and no genuine sentience is claimed. The registry duty clock is computed from client time when viewed; no always-running server process.

## News inspiration

The game uses broad humanitarian themes from public reporting, not reconstructed incidents or attacks. ICRC's *FAQ on drones in armed conflict* describes civilian stress, interrupted daily life and displacement; its October 22, 2026 news release discusses the risk to civilian communities and medical care. The October 9, 2026 Security Council record describes disruption to aid delivery and essential services. These themes inspired the fictional relief-capacity, stress and evacuation meters. No actual conflict locations or headlines are reproduced in the playable scenes, and this is not a live news feed.
- https://www.icrc.org/en/article/faq-international-humanitarian-law-drones-armed-conflict
- https://www.icrc.org/en/news-release/sudan-aerial-attacks-populated-areas-are-endangering-civilian-lives
- https://digitallibrary.un.org/record/4131468/files/S_PV.10237-EN.pdf

## Verification

- Node regression suite: 27 passing groups, including stable 20,000-member roster, all 12 scenario/role/mode combinations, actual AI assistance and synthetic interception, cooldown/pause, rescue and persistent local records.
- Browser test harness: `the-don-tests/skyshield_browser.py` (desktop remote pilot and mobile ground mode, touch/keyboard, roster search, camera, dodge, shield, pause and exit).
- Original low-poly PBR procedural models reuse Blueback Three.js; hardware FPS and physical controller tests are pending. This is a stylized fictional arcade simulation, not a full fidelity UAV simulator. New character faces or voice audio aren't included.
