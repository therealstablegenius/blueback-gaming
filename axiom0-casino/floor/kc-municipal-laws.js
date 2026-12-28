/**
 * KC-3D LAW ENFORCEMENT ENGINE — THE MUNICIPAL LAW TABLE.
 * Howard's kit (2026-12-28: src/data/municipalLaws.js), woven into the floor verbatim.
 * Limits are mph by road class: local / arterial / highway. lawRef carries the statute
 * label; url stays null and status BROKEN_LINK_GUARDED until a link is verified —
 * kc-law-link-guard.js renders those as non-clickable labels, never as dead links.
 */
export const MUNICIPAL_LAWS = {
  kansas_city: { jurisdiction: 'Kansas City', department: 'Kansas City PD', limits: { local: 25, arterial: 35, highway: 60 }, camerasEnabled: false, lawRef: { label: 'MO Rev Stat § 304.010 / SB 1408', url: null, status: 'BROKEN_LINK_GUARDED' } },
  st_louis: { jurisdiction: 'St. Louis', department: 'St. Louis Metropolitan PD', limits: { local: 25, arterial: 35, highway: 60 }, camerasEnabled: false, lawRef: { label: 'MO Rev Stat § 304.010 / SB 1408', url: null, status: 'BROKEN_LINK_GUARDED' } },
  chicago: { jurisdiction: 'Chicago', department: 'Chicago PD', limits: { local: 30, arterial: 35, highway: 55 }, camerasEnabled: true, lawRef: { label: 'Chicago Mun. Code Ch. 9-12', url: null, status: 'BROKEN_LINK_GUARDED' } },
  oklahoma_city: { jurisdiction: 'Oklahoma City', department: 'Oklahoma City PD', limits: { local: 25, arterial: 40, highway: 65 }, camerasEnabled: false, lawRef: { label: 'OKC Municipal Code Traffic', url: null, status: 'BROKEN_LINK_GUARDED' } },
  tulsa: { jurisdiction: 'Tulsa', department: 'Tulsa PD', limits: { local: 25, arterial: 35, highway: 65 }, camerasEnabled: false, lawRef: { label: 'Tulsa Traffic Code', url: null, status: 'BROKEN_LINK_GUARDED' } },
  corridor_hp: { jurisdiction: 'Highway Patrol Corridor', department: 'Highway Patrol', limits: { local: 55, arterial: 65, highway: 75 }, camerasEnabled: false, lawRef: { label: 'SB 1408 Rural Corridor Cap', url: null, status: 'BROKEN_LINK_GUARDED' } }
};

export function getEffectiveSpeedLimit(jurisdictionId, roadClass = 'local', isRuralCorridor = false) {
  const law = MUNICIPAL_LAWS[jurisdictionId] || MUNICIPAL_LAWS.corridor_hp;
  if (jurisdictionId === 'corridor_hp' && roadClass === 'highway' && !isRuralCorridor) {
    return 60;
  }
  return law.limits[roadClass] ?? law.limits.local;
}
