// kc-offense-copy.js — bodycam → court + the member's offense copy
// (connection pass piece 5, 2026-12-29; Howard's premium directives 15:09/15:38 CST).
//
// When the house engine writes a driver a citation or a warning, this files:
//   1. a per-citation bodycam session (the citing officer, the jurisdiction,
//      the moment) — ending the session files the footage to the Chief's
//      review queue automatically, and the footage ref is attached to the
//      stored court record, so the footage travels with the case;
//   2. the member's own copy of the offense in their premium inbox
//      (BBExchange.receiveReply) — with the Living Code citation text when
//      the engine provides it (piece 6's citation wiring).
// Everything is guarded: if the premium scripts are absent, citations work
// exactly as they always have. Play credits only; nothing here sells.

import { loadDrivingRecord, saveDrivingRecord } from './kc-law-enforcement-engine.js';

function fileCopy(citation, bodycam) {
  try {
    const X = window.BBExchange;
    if (!X || !X.exchange) return false;
    const ex = X.exchange();
    if (!ex || !ex.receiveReply) return false;
    const lines = [
      'Offense copy — ' + (citation.type === 'WARNING' ? 'warning' : 'citation') + ' ' + citation.id,
      (citation.violation || '') + (citation.codeSection ? ' · ' + citation.codeSection : ''),
    ];
    if (citation.citationText) lines.push(citation.citationText);
    if (citation.fine) lines.push('Fine: ' + citation.fine + ' play credits. It sits on your driving record — pay it, plead, or contest it in the court drawer.');
    if (bodycam && bodycam.footageRef) lines.push('Bodycam footage ' + bodycam.footageRef + ' is attached to the court case.');
    ex.receiveReply({
      gameId: 'on-the-beat',
      from: (bodycam && bodycam.officerName) || 'Living City PD',
      body: lines.filter(Boolean).join('\n'),
      inReplyTo: citation.id,
    });
    return true;
  } catch { return false; }
}

export function fileOffenseCopy(citation) {
  const out = { bodycam: null, copyFiled: false };
  try {
    const BB = window.BBBodycam;
    if (BB && BB.createBodycam && citation && citation.id) {
      const officerName = (citation.officer && (citation.officer.name || citation.officer.callsign)) || 'Officer';
      const cam = BB.createBodycam({});
      cam.startShift({ shiftId: citation.id, officerId: null, officerName, jurisdictionId: citation.jurisdictionId || 'kansas_city' });
      cam.markEvent(citation.type === 'WARNING' ? 'warning' : 'citation', { violation: citation.violation || '', fine: citation.fine || 0 });
      return cam.endShift().then((footage) => {
        out.bodycam = { footageRef: footage && footage.footageRef ? footage.footageRef : null, officerName };
        try {
          const rec = loadDrivingRecord();
          const stored = (rec.docket || []).find((t) => t.id === citation.id) || (rec.history || []).find((t) => t.id === citation.id);
          if (stored) { stored.bodycam = out.bodycam; saveDrivingRecord(rec); }
        } catch { /* the court attach is garnish, never a gate */ }
        out.copyFiled = fileCopy(citation, out.bodycam);
        return out;
      }).catch(() => { out.copyFiled = fileCopy(citation, out.bodycam); return out; });
    }
  } catch { /* bodycam never gates a citation */ }
  out.copyFiled = fileCopy(citation, out.bodycam);
  return Promise.resolve(out);
}
