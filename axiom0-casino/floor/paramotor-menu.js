// Sky Run: fill both trick lists (menu and in-flight K panel) from the trick table.
import { TRICKS } from './paramotor-core.js';
for (const id of ['pm-tricklist-menu', 'pm-tricks']) {
  const ol = document.getElementById(id); if (!ol) continue;
  for (const t of TRICKS) { const li = document.createElement('li'); const b = document.createElement('b'); b.textContent = `${t.key} · ${t.name}`; li.append(b, ` — ${t.blurb} ${t.minFt ? `(${t.minFt}+ ft above ground) ` : ''}+${t.points}`); ol.append(li); }
}
