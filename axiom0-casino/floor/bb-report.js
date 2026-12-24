/** Report a player, a chat line or an AI reply. It opens the player's own email app; nothing is sent until they press send. */
export const REPORT_TO = 'therealhowardrice@gmail.com';
export function reportLink({ game = 'Blueback', about = 'a player', who = '', lines = [], when = new Date() } = {}) {
  const body = [`Game: ${game}`, who && `Callsign: ${who}`, `Time: ${when.toISOString()}`, '', lines.length ? 'What was said:' : '', ...lines.slice(-5).map((l) => '> ' + String(l).slice(0, 300)), '', 'What happened:', ''].filter((x) => x !== false);
  return `mailto:${REPORT_TO}?subject=${encodeURIComponent(`Report ${about} — ${game}`)}&body=${encodeURIComponent(body.join('\r\n'))}`;
}
export function openReport(o) { const a = document.createElement('a'); a.href = reportLink(o); a.click(); }
