// Reuse the instructor and lesson text already shown at the flight desk.
// The shared narrator uses its local recordings where available.
import { INSTRUCTORS, PREFLIGHT_TEACHING } from './flight-school-lesson.js';

const lines = new Map([
  ['fs-choose', 'Choose an instructor to hear a greeting. Open the preflight briefing for a story or a short review at each station.'],
  ['fs-takeoff', 'Your lesson is booked. Meet your instructor at the hangar and open Discovery Flight to begin.'],
  ['fs-signoff', 'You earned a sign-off. Review your flight and instructor notes in the logbook.'],
  ['fs-send', 'Review the replay and recipient before sharing your last flight.'],
]);
for (const [city, instructor] of Object.entries(INSTRUCTORS)) {
  lines.set('fs-meet-' + city, instructor.greeting);
}
for (const item of PREFLIGHT_TEACHING) {
  lines.set('fs-teach-' + item.id, item.story);
  lines.set('fs-teach-' + item.id + '-short', item.short);
}

export function playNarration(id, host = globalThis) {
  const text = lines.get(id);
  if (!text) return false;
  const heading = host.document?.getElementById('fs-desk-heading');
  if (heading) {
    let caption = host.document.getElementById('fs-lesson-caption');
    if (!caption) {
      caption = host.document.createElement('p');
      caption.id = 'fs-lesson-caption';
      caption.setAttribute('role', 'status');
      caption.dataset.noread = '';
      heading.after(caption);
    }
    caption.textContent = text;
  }
  if (host.BBNarrator?.on === false || host.BBAudio?.enabled === false) return false;
  try {
    if (host.BBNarrator?.read?.(text)) return true;
    if (!host.speechSynthesis || !host.SpeechSynthesisUtterance) return false;
    const voice = new host.SpeechSynthesisUtterance(text);
    voice.lang = 'en-US';
    host.speechSynthesis.speak(voice);
    return true;
  } catch { return false; }
}
