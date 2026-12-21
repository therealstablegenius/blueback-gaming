/**
 * BLUEBACK HEIST — prep-job hook for the other games. A game calls heistJob('captain') when its run is done;
 * with a heist active on this device the job is marked and the call returns a line to show on the end screen.
 */
import { SAVE_KEY, JOBS, markJob } from './heist-core.js';

export function heistJob(id) {
  try {
    const v = JSON.parse(localStorage.getItem(SAVE_KEY) || '{}');
    if (!markJob(v, id)) return '';
    localStorage.setItem(SAVE_KEY, JSON.stringify(v));
    const j = JOBS.find((x) => x.id === id), n = Object.keys(v.heist.jobs).length;
    return `🎯 HEIST: ${j.role} job done (${n}/${JOBS.length}). ${j.perk} Plan the rest at bluebackgaming.com/heist.`;
  } catch { return ''; }
}
