/** What the booking form and the game share: play credits, saved reservations, calendar files and invitations. All of it stays in this browser. */
import * as T from './tour-core.js';
const SAVE = 'bb-truth-ave-v1', MINE = 'kc-tour-v1';
const read = (k) => { try { return JSON.parse(localStorage.getItem(k) || '{}') || {}; } catch { return {}; } }, keep = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* not saved */ } };
/** The tour's own settings: { name, see, sound, bookings }. */
export const saved = () => read(MINE), save = (more) => keep(MINE, { ...read(MINE), ...more }), setName = (name) => save({ name });
/** Play credits, shared with Truth Ave: everybody starts with 250. */
export const credits = () => { const n = read(SAVE).afk; return Number.isFinite(n) ? n : 250; };
export const spend = (n) => { const s = read(SAVE); s.afk = Math.max(0, credits() - n); keep(SAVE, s); };
export const bookings = () => (saved().bookings || []).filter((b) => b && Number.isInteger(b.dep) && typeof b.code === 'string' && T.busAt(b.dep, Date.now()).state !== 'done');
export const keepBookings = (list) => save({ bookings: list });
export const when = (n) => { const d = new Date(T.leaves(n)), today = new Date().toDateString() === d.toDateString(); return `${today ? 'Today' : d.toLocaleDateString([], { weekday: 'long' })}, ${d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}`; };
/** A calendar file, so a tour tomorrow isn't forgotten. */
export function icsLink(b) { const z = (t) => new Date(t).toISOString().replace(/[-:]|\.\d+/g, ''), ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Blueback Gaming//KC History Tour//EN', 'BEGIN:VEVENT', `UID:kc-tour-${b.dep}-${b.seat}@bluebackgaming.com`, 'DTSTAMP:' + z(Date.now()), 'DTSTART:' + z(T.leaves(b.dep)), 'DTEND:' + z(T.leaves(b.dep) + T.TRIP), 'SUMMARY:Kansas City History Tour with Howard Rice', `DESCRIPTION:Seat ${b.seat + 1}. Open ${location.origin}/history-tour on the device and browser you booked with.`, 'BEGIN:VALARM', 'TRIGGER:-PT10M', 'ACTION:DISPLAY', 'DESCRIPTION:Your tour is boarding', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n'), a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' })); a.download = 'kc-history-tour.ics'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
/** Opens the share sheet, or copies the words. Returns something to say, or nothing. */
export async function invite(n) { const link = location.origin + '/book-tour', text = n === undefined ? 'Ride the Kansas City History Tour with Howard Rice. It leaves every hour on the hour.' : `Ride the Kansas City History Tour with me: ${when(n)}. Book the same hour.`; try { if (navigator.share) { await navigator.share({ text, url: link }); return ''; } await navigator.clipboard.writeText(`${text} ${link}`); return 'Copied. Paste it anywhere.'; } catch (e) { return e?.name === 'AbortError' ? '' : 'Copy this link: ' + link; } }
