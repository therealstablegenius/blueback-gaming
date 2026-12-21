/**
 * BLUEBACK HEIST + PROSPECT — the hook the other games call when a run is done (heistJob('captain') etc.).
 *  With a heist active on this device the prep job is marked. Every finished run also counts as a PROSPECT world
 *  job (rep toward your rank at the warehouse on Prospect Ave). Returns a line to show on the end screen.
 */
import { SAVE_KEY, JOBS, markJob } from './heist-core.js';
import { creditWorldJob } from './prospect-core.js';

export function heistJob(id) {
  try {
    const v = JSON.parse(localStorage.getItem(SAVE_KEY) || '{}'), lines = [];
    if (markJob(v, id)) { const j = JOBS.find((x) => x.id === id), n = Object.keys(v.heist.jobs).length; lines.push(`🎯 HEIST: ${j.role} job done (${n}/${JOBS.length}). ${j.perk} Plan the rest at bluebackgaming.com/heist.`); }
    const pr = creditWorldJob(v, id); if (pr) lines.push(`🏚 PROSPECT: +${pr.rep} rep · ${pr.rank.name}${pr.promoted ? ' — PROMOTED' : ''}.`);
    if (lines.length) localStorage.setItem(SAVE_KEY, JSON.stringify(v));
    return lines.join(' ');
  } catch { return ''; }
}
