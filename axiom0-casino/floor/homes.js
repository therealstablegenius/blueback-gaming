/** /homes: every home for sale, address by address, each one a step from its spot on the 3D map. */
import { loadHomes } from './homes-core.js';
import { homesList } from './homes-list.js';
const host = document.getElementById('homes'), feed = await loadHomes();
host.replaceChildren();
if (feed.homes.length) homesList(host, feed);
else { const p = document.createElement('p'); p.setAttribute('role', 'status'); p.textContent = feed.failed ? 'The listings did not load. Refresh the page to try again.' : 'No homes are listed right now.'; host.append(p); }
