import { TRACKS, COURSES } from './institute-catalog.js';

const esc = s => String(s ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));

function render() {
  const box = document.getElementById('tracks');
  if (!box) return;
  box.innerHTML = TRACKS.map(t => `
    <article class="track">
      <h3>${esc(t.name)}</h3>
      <p>${esc(t.blurb)}</p>
      <ol>${COURSES.filter(c => c.track === t.id).map(c => `
        <li><span class="level">${c.level}</span>
          <div><strong>${esc(c.title)}</strong>${c.free ? ' <span class="price">Free</span>' : ''}
          <small>${esc(c.leadsTo)}${c.partner ? ' &middot; In person: ' + esc(c.partner) : ''}</small></div></li>`).join('')}
      </ol>
    </article>`).join('');
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', render);
else render();

globalThis.institute = { TRACKS, COURSES, render };
