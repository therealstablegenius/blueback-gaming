/** /homes: every home for sale, address by address, each one a step from its spot on the 3D map. */
import { loadHomes } from './homes-core.js';
import { homesList } from './homes-list.js';
const host = document.getElementById('homes'), feed = await loadHomes();
host.replaceChildren();
homesList(host, feed);
