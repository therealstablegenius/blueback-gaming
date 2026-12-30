/* kc-premium-members.js — Premium Program foundation wiring for the KC-3D
 * MEMBERS tab (Stage 1, 2026-12-29). A guest module in the city's own
 * discipline: everything runs guarded, and any failure leaves the city
 * and the MEMBERS tab exactly as they were. It never touches kc-3d.js.
 *
 * What it adds, at the top of the MEMBERS dialog body:
 *   1. the premium upload link — "Enter the universe — add your picture"
 *      (BBMemberIdentity.bindPhotoUpload: pick a picture, enter the
 *      universe; the module owns downscale + validation);
 *   2. the member card (BBMemberIdentity.cardModel — photo, name, since,
 *      tier, founding label, pilot/officer/citizen rank slots read from
 *      the games' own stores at render time);
 *   3. the identity back-end sync state (attachBackend + syncDown:
 *      server wins when signed in; signed out, the identity lives on
 *      this device and the state line says so in plain words).
 * Reading never creates a record: with no identity on the device the
 * card renders the door state only.
 */
(function () {
  'use strict';
  var STYLE = [
    '.premium-identity{border:1px solid rgba(201,162,39,.55);border-radius:14px;padding:18px;margin:0 0 16px;background:linear-gradient(165deg,rgba(201,162,39,.09),rgba(20,18,13,.6) 55%);box-shadow:inset 0 1px 0 rgba(232,199,102,.35)}',
    '.premium-identity h3{margin:0 0 12px;font-size:11.5px;font-weight:700;letter-spacing:.16em;text-transform:uppercase;color:#e8c766}',
    '.premium-upload{display:flex;align-items:center;justify-content:center;gap:10px;position:relative;overflow:hidden;background:rgba(201,162,39,.07);color:#f3ead8;font-size:14.5px;font-weight:600;letter-spacing:.01em;border:1px dashed rgba(201,162,39,.65);border-radius:12px;padding:13px 16px;cursor:pointer;text-align:center;transition:background .15s ease,border-color .15s ease}',
    '.premium-upload:hover{background:rgba(201,162,39,.14);border-color:#c9a227}',
    '.premium-upload::before{content:"+";display:flex;align-items:center;justify-content:center;width:26px;height:26px;flex:0 0 auto;border-radius:50%;border:1px solid #c9a227;color:#e8c766;font-size:17px;font-weight:600;line-height:1}',
    '.premium-upload input{position:absolute;inset:0;opacity:0;cursor:pointer}',
    '.premium-card{display:flex;gap:14px;align-items:center;margin-top:16px;padding-top:16px;border-top:1px solid rgba(243,234,216,.1)}',
    '.premium-card img,.premium-card .premium-nophoto{width:72px;height:72px;border-radius:50%;object-fit:cover;border:2px solid #c9a227;box-shadow:0 0 0 3px rgba(201,162,39,.18);flex:0 0 auto}',
    '.premium-card .premium-nophoto{display:flex;align-items:center;justify-content:center;font-size:28px;font-weight:700;color:#e8c766;background:#262219}',
    '.premium-card .premium-lines{font-size:13.5px;line-height:1.55;color:#ddd2b8;min-width:0}',
    '.premium-card .premium-lines>div{margin:1px 0}',
    '.premium-card .premium-name{font-size:17px;font-weight:700;letter-spacing:.01em;color:#f3ead8}',
    '.premium-sync{font-size:12px;line-height:1.5;color:#a99e86;margin:12px 0 0}',
    '.premium-door{font-size:13.5px;line-height:1.6;color:#ddd2b8;margin:12px 0 0}'
  ].join('\n');

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  }
  function rankFrom(key, fields) {
    try {
      var raw = window.localStorage.getItem(key);
      if (!raw) return null;
      var o = JSON.parse(raw);
      for (var i = 0; i < fields.length; i++) {
        if (o && typeof o[fields[i]] === 'string' && o[fields[i]]) return o[fields[i]];
      }
    } catch (e) { /* a rank slot is a courtesy, never a dependency */ }
    return null;
  }

  function boot() {
    try {
      var api = window.BBMemberIdentity;
      if (!api || typeof api.identity !== 'function') return;
      var body = document.querySelector('#members [data-members-body]');
      if (!body || document.getElementById('premium-identity')) return;
      var id = api.identity();

      var style = el('style'); style.textContent = STYLE; document.head.appendChild(style);

      var section = el('section', 'premium-identity'); section.id = 'premium-identity';
      section.appendChild(el('h3', null, 'Premium — your identity in the universe'));
      var label = el('label', 'premium-upload');
      label.appendChild(el('span', null, 'Enter the universe — add your picture'));
      var input = document.createElement('input');
      input.type = 'file'; input.accept = 'image/*'; input.id = 'premium-photo-input';
      label.appendChild(input);
      section.appendChild(label);
      var card = el('div'); card.id = 'premium-card'; section.appendChild(card);
      var sync = el('p', 'premium-sync'); sync.id = 'premium-sync'; section.appendChild(sync);
      body.insertBefore(section, body.firstChild);

      function render() {
        try {
          sync.textContent = typeof id.syncMessage === 'function' ? id.syncMessage() : '';
          card.textContent = '';
          var rec = typeof id.get === 'function' ? id.get() : null;
          if (!rec) {
            card.appendChild(el('p', 'premium-door',
              'No member identity yet. Add your picture and you are in the universe: ' +
              'your face on your pilot logbook, your officer ID and your citizen record. ' +
              'It lives on this device and syncs with the house when you sign in.'));
            return;
          }
          var m = id.cardModel({
            pilot: rankFrom('flight_school_logbook_v1', ['tier', 'rank', 'level']),
            officer: rankFrom('on_the_beat_career_v1', ['rankTitle', 'rank', 'title']),
            citizen: 'Kansas City'
          });
          var wrap = el('div', 'premium-card');
          if (m.hasPhoto) {
            var img = document.createElement('img');
            img.src = m.photoDataUrl; img.alt = 'Your member portrait';
            wrap.appendChild(img);
          } else {
            wrap.appendChild(el('div', 'premium-nophoto', (m.displayName || 'M').charAt(0).toUpperCase()));
          }
          var lines = el('div', 'premium-lines');
          lines.appendChild(el('div', 'premium-name', m.displayName));
          lines.appendChild(el('div', null, 'Member since ' + m.memberSinceLabel + ' · ' + m.tier));
          if (m.foundingLabel) lines.appendChild(el('div', null, m.foundingLabel));
          if (m.rankSlots.pilot) lines.appendChild(el('div', null, 'Pilot — ' + m.rankSlots.pilot));
          if (m.rankSlots.officer) lines.appendChild(el('div', null, 'Officer — ' + m.rankSlots.officer));
          if (m.rankSlots.citizen) lines.appendChild(el('div', null, 'Citizen — ' + m.rankSlots.citizen));
          wrap.appendChild(lines);
          card.appendChild(wrap);
        } catch (e) { /* render is a courtesy surface; never break the tab */ }
      }

      if (typeof api.bindPhotoUpload === 'function') {
        api.bindPhotoUpload(input, id, {
          onPhoto: function () {
            render();
            if (typeof id.syncUp === 'function') {
              id.syncUp().catch(function () {}).then(render);
            }
          },
          onError: function (err) {
            sync.textContent = 'That picture could not be used: ' + (err && err.message ? err.message : 'unknown error');
          }
        });
      }
      if (typeof id.onChange === 'function') id.onChange(render);
      try { if (typeof id.attachBackend === 'function') id.attachBackend({}); } catch (e) {}
      try {
        var bx = window.BBExchange;
        if (bx && typeof bx.exchange === 'function') {
          var ex = bx.exchange();
          if (ex && typeof ex.attachBackend === 'function') ex.attachBackend({});
        }
      } catch (e) {}
      render();
      if (typeof id.syncDown === 'function') {
        id.syncDown().catch(function () {}).then(render);
      }
    } catch (e) {
      if (window.console && console.warn) console.warn('premium members wiring skipped:', e);
    }
  }

  /* kc-3d.js renders the MEMBERS list during its module boot; wait for
   * the dialog body to exist with content, then wire exactly once. */
  var tries = 0;
  var timer = setInterval(function () {
    tries++;
    var body = document.querySelector('#members [data-members-body]');
    if (body && (body.children.length || tries > 40)) { clearInterval(timer); boot(); }
    else if (tries > 150) clearInterval(timer);
  }, 200);
})();
