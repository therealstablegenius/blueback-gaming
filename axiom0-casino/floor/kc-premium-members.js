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
 *
 * Part 2 (Howard's directive, 2026-12-31: "INSERT IT NOW") adds, directly
 * under the identity section, the exchange door the MEMBERS area was
 * missing: "Send / Receive Text & Gameplay Video" — the two-field send
 * form (phone, email) over the member's recorded moments (last flight
 * lesson, last bodycam shift) or a video file from the device, the
 * member's outbox, and the reply inbox. Sends queue on the house
 * back-end (POST /casino/premium/outbox, status 'queued-gated'); video
 * bytes for a queued package save to the member's account through
 * PUT /casino/premium/media/:id (R2 blueback-premium-media). HONESTY
 * GATE: real text/email delivery stays queued-gated until the Azure
 * messaging authorization lands — the surface says "queued — delivery
 * activates soon" and never shows a send as sent. Its own guarded IIFE:
 * an exchange failure leaves the identity section and the city exactly
 * as they were.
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

/* kc-premium-members.js — part 2: the exchange door in the MEMBERS area
 * ("Send / Receive Text & Gameplay Video", Howard 2026-12-31). A second
 * guest IIFE, guarded independently of part 1: it renders the send form
 * (phone + email — Howard's two fields), the member's recorded moments
 * as the media picker (last Flight School lesson replay, last ON THE
 * BEAT bodycam footage) or a video file from the device, the outbox and
 * the reply inbox. Sends go through BBExchange.sendGameplayVideoSynced:
 * the package queues on the house back-end as 'queued-gated'; a queued
 * video file's bytes save to the member's account via
 * PUT /casino/premium/media/:id. Delivery itself is NOT faked: the
 * status copy says queued until the Azure messaging authorization
 * (blueback-npc-exchange) opens the gate. [BUILD-COMPLETED] */
(function () {
  'use strict';
  var STYLE2 = [
    '.premium-exchange{border:1px solid rgba(201,162,39,.55);border-radius:14px;padding:18px;margin:0 0 16px;background:linear-gradient(165deg,rgba(201,162,39,.09),rgba(20,18,13,.6) 55%);box-shadow:inset 0 1px 0 rgba(232,199,102,.35)}',
    '.premium-exchange h3{margin:0 0 12px;font-size:11.5px;font-weight:700;letter-spacing:.16em;text-transform:uppercase;color:#e8c766}',
    '.premium-exchange .px-note{font-size:13px;line-height:1.6;color:#ddd2b8;margin:0 0 14px}',
    '.premium-exchange label{display:block;font-size:12px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:#a99e86;margin:10px 0 5px}',
    '.premium-exchange input[type=tel],.premium-exchange input[type=email],.premium-exchange select{width:100%;box-sizing:border-box;background:#171410;border:1px solid rgba(201,162,39,.4);border-radius:10px;color:#f3ead8;font-size:14.5px;padding:11px 12px}',
    '.premium-exchange input[type=file]{width:100%;box-sizing:border-box;color:#ddd2b8;font-size:13.5px;padding:8px 0}',
    '.premium-exchange .px-send{margin-top:14px;width:100%;background:rgba(201,162,39,.14);color:#f3ead8;border:1px solid #c9a227;border-radius:12px;padding:13px 16px;font-size:14.5px;font-weight:600;cursor:pointer}',
    '.premium-exchange .px-send:hover{background:rgba(201,162,39,.22)}',
    '.premium-exchange .px-send:disabled{opacity:.55;cursor:default}',
    '.premium-exchange .px-status{font-size:12.5px;line-height:1.55;color:#e8c766;margin:12px 0 0;min-height:1.2em}',
    '.premium-exchange h4{margin:18px 0 8px;font-size:11px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:#a99e86}',
    '.premium-exchange .px-row{border-top:1px solid rgba(243,234,216,.1);padding:9px 0;font-size:13px;line-height:1.5;color:#ddd2b8}',
    '.premium-exchange .px-row .px-game{color:#f3ead8;font-weight:700}',
    '.premium-exchange .px-row .px-state{color:#e8c766}',
    '.premium-exchange .px-row .px-when{color:#a99e86;font-size:12px}',
    '.premium-exchange .px-empty{font-size:13px;line-height:1.55;color:#a99e86;margin:4px 0 0}',
    '.premium-exchange .px-reply{cursor:pointer}',
    '.premium-exchange .px-reply .px-unread{color:#e8c766;font-weight:700}'
  ].join('\n');

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  }
  function readJson(key) {
    try {
      var raw = window.localStorage.getItem(key);
      return raw ? JSON.parse(raw) : null;
    } catch (e) { return null; }
  }
  function whenLabel(iso) {
    var d = new Date(iso || '');
    return isNaN(d.getTime()) ? '' : d.toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
  }

  /* The member's recorded moments on this device — the same replay refs
   * the games' own send doors use (Flight School: last lesson in the
   * logbook; ON THE BEAT: last shift's bodycam footage in the ledger). */
  function recordedMoments() {
    var out = [];
    try {
      var lb = readJson('flight_school_logbook_v1');
      var books = lb && lb.books ? Object.keys(lb.books).map(function (k) { return lb.books[k]; }) : [];
      for (var i = 0; i < books.length; i++) {
        var lessons = books[i] && books[i].lessons;
        if (lessons && lessons.length) {
          var last = lessons[lessons.length - 1];
          out.push({
            label: 'My last flight lesson' + (last.field ? ' — ' + last.field : ''),
            gameId: 'flight-school', kind: 'flight',
            replayRef: 'replay://fs/' + String(last.at || '') + '-' + String(last.field || '')
          });
          break;
        }
      }
    } catch (e) { /* a moment is a courtesy, never a dependency */ }
    try {
      var led = readJson('on_the_beat_shift_ledger_v1');
      if (Array.isArray(led)) {
        for (var j = 0; j < led.length; j++) {
          if (led[j] && led[j].bodycam && led[j].bodycam.footageRef) {
            out.push({
              label: 'My last shift — bodycam footage',
              gameId: 'on-the-beat', kind: 'bodycam',
              replayRef: led[j].bodycam.footageRef
            });
            break;
          }
        }
      }
    } catch (e) { /* same discipline */ }
    return out;
  }

  function bootExchange() {
    try {
      var bx = window.BBExchange;
      if (!bx || typeof bx.exchange !== 'function') return;
      var body = document.querySelector('#members [data-members-body]');
      if (!body || document.getElementById('premium-exchange')) return;
      var ex = bx.exchange();
      try { if (typeof ex.attachBackend === 'function') ex.attachBackend({}); } catch (e) {}

      var style = el('style'); style.textContent = STYLE2; document.head.appendChild(style);

      var section = el('section', 'premium-exchange'); section.id = 'premium-exchange';
      section.appendChild(el('h3', null, 'Send / Receive Text & Gameplay Video'));
      section.appendChild(el('p', 'px-note',
        'Your play, carried out. Pick one of your recorded moments — or a video from this device — ' +
        'enter a phone number, an email, or both, and the house exchange queues it under your account. ' +
        'Replies to your sends land here too. Delivery by text and email activates when the house ' +
        'messaging service switches on: until then every send is saved as QUEUED, and nothing is ' +
        'marked sent that has not gone out.'));

      var moments = recordedMoments();
      var mediaLabel = el('label', null, 'Your gameplay video'); section.appendChild(mediaLabel);
      var mediaSelect = el('select'); mediaSelect.id = 'premium-send-media';
      moments.forEach(function (m, ix) {
        var o = el('option', null, m.label); o.value = String(ix); mediaSelect.appendChild(o);
      });
      var fileOpt = el('option', null, 'A video file from this device'); fileOpt.value = '__file__';
      mediaSelect.appendChild(fileOpt);
      if (!moments.length) {
        var noneOpt = el('option', null, 'No recorded moments yet — fly a lesson or work a shift');
        noneOpt.value = '__none__'; noneOpt.disabled = true;
        mediaSelect.insertBefore(noneOpt, mediaSelect.firstChild);
        mediaSelect.value = '__file__';
      }
      section.appendChild(mediaSelect);
      var fileInput = document.createElement('input');
      fileInput.type = 'file'; fileInput.accept = 'video/webm,video/mp4'; fileInput.id = 'premium-send-file';
      fileInput.style.display = mediaSelect.value === '__file__' ? '' : 'none';
      section.appendChild(fileInput);
      mediaSelect.addEventListener('change', function () {
        fileInput.style.display = mediaSelect.value === '__file__' ? '' : 'none';
      });

      section.appendChild(el('label', null, 'Text it — phone number'));
      var phoneInput = document.createElement('input');
      phoneInput.type = 'tel'; phoneInput.autocomplete = 'tel'; phoneInput.placeholder = '(816) 555-0100';
      section.appendChild(phoneInput);
      section.appendChild(el('label', null, 'Email it'));
      var emailInput = document.createElement('input');
      emailInput.type = 'email'; emailInput.autocomplete = 'email'; emailInput.placeholder = 'you@example.com';
      section.appendChild(emailInput);

      var sendBtn = el('button', 'px-send', 'Queue my video to send'); sendBtn.type = 'button';
      section.appendChild(sendBtn);
      var status = el('p', 'px-status'); status.id = 'premium-send-status'; section.appendChild(status);
      function setStatus(t) { status.textContent = t; }

      section.appendChild(el('h4', null, 'Your sends'));
      var outboxBox = el('div'); outboxBox.id = 'premium-outbox'; section.appendChild(outboxBox);
      section.appendChild(el('h4', null, 'Replies to you'));
      var inboxBox = el('div'); inboxBox.id = 'premium-inbox'; section.appendChild(inboxBox);

      var identitySection = document.getElementById('premium-identity');
      if (identitySection && identitySection.parentNode === body) {
        body.insertBefore(section, identitySection.nextSibling);
      } else {
        body.insertBefore(section, body.firstChild);
      }

      function recipientLine(p) {
        var r = p.recipient || {};
        var bits = [];
        if (r.phone) bits.push(r.phone);
        if (r.email) bits.push(r.email);
        return bits.join(' · ');
      }
      function drawOutboxRows(rows, serverHeld) {
        outboxBox.textContent = '';
        if (!rows.length) {
          outboxBox.appendChild(el('p', 'px-empty', 'Nothing queued yet. Your sends will wait here — honestly labeled — until delivery activates.'));
          return;
        }
        rows.slice(0, 10).forEach(function (p) {
          var row = el('div', 'px-row');
          var head = el('div');
          head.appendChild(el('span', 'px-game', (p.brand && p.brand.gameName) || p.gameId || 'Gameplay video'));
          head.appendChild(el('span', 'px-when', ' · ' + whenLabel(p.createdAt)));
          row.appendChild(head);
          var to = recipientLine(p);
          if (to) row.appendChild(el('div', null, 'To: ' + to));
          row.appendChild(el('div', 'px-state', serverHeld
            ? 'Queued — delivery activates soon; not sent yet.'
            : 'On this device only — sign in to Blueback Gaming to queue it with the house.'));
          outboxBox.appendChild(row);
        });
      }
      function refreshOutbox() {
        try {
          window.fetch('/casino/premium/outbox', { credentials: 'same-origin' })
            .then(function (r) { return r.ok ? r.json() : null; })
            .then(function (j) {
              if (j && Array.isArray(j.packages)) drawOutboxRows(j.packages, true);
              else drawOutboxRows(ex.outbox() || [], false);
            })
            .catch(function () { drawOutboxRows(ex.outbox() || [], false); });
        } catch (e) { drawOutboxRows(ex.outbox() || [], false); }
      }
      function drawInbox() {
        inboxBox.textContent = '';
        var msgs = [];
        try { msgs = ex.inbox() || []; } catch (e) { msgs = []; }
        if (!msgs.length) {
          inboxBox.appendChild(el('p', 'px-empty', 'No replies yet. When someone answers one of your sends, the reply lands here — and at the hangar, the precinct or the lobby where the moment happened.'));
          return;
        }
        msgs.slice(-10).reverse().forEach(function (m) {
          var row = el('div', 'px-row px-reply');
          var head = el('div');
          if (!m.read) head.appendChild(el('span', 'px-unread', '● '));
          head.appendChild(el('span', 'px-game', m.from || 'A player'));
          head.appendChild(el('span', 'px-when', ' · ' + whenLabel(m.at) + (m.surface ? ' · ' + m.surface : '')));
          row.appendChild(head);
          row.appendChild(el('div', null, m.body || ''));
          row.addEventListener('click', function () {
            try {
              var raw = window.localStorage.getItem('bb_exchange_inbox_v1');
              var list = raw ? JSON.parse(raw) : [];
              list.forEach(function (e2) { if (e2.id === m.id) e2.read = true; });
              window.localStorage.setItem('bb_exchange_inbox_v1', JSON.stringify(list));
            } catch (e) {}
            try {
              window.fetch('/casino/premium/inbox/' + encodeURIComponent(m.id) + '/read', { method: 'POST', credentials: 'same-origin' }).catch(function () {});
            } catch (e) {}
            m.read = true; drawInbox();
          });
          inboxBox.appendChild(row);
        });
      }
      function refreshInbox() {
        try {
          if (typeof ex.fetchServerInbox === 'function') {
            ex.fetchServerInbox().catch(function () {}).then(drawInbox);
            return;
          }
        } catch (e) {}
        drawInbox();
      }

      sendBtn.addEventListener('click', function () {
        var phone = phoneInput.value.trim();
        var email = emailInput.value.trim();
        if (!phone && !email) { setStatus('Enter a phone number, an email, or both — we take it from there.'); return; }
        var input = { phone: phone || undefined, email: email || undefined };
        var file = null;
        var sel = mediaSelect.value;
        if (sel === '__file__') {
          file = fileInput.files && fileInput.files[0];
          if (!file) { setStatus('Choose a video file from this device, or pick one of your recorded moments above.'); return; }
          if (file.type !== 'video/webm' && file.type !== 'video/mp4') { setStatus('That video type cannot be queued — the house exchange carries WebM or MP4 clips.'); return; }
          if (file.size > 209715200) { setStatus('That video is too large for the exchange (200 MB house limit).'); return; }
          input.videoBlob = file; input.gameId = 'kc-3d'; input.kind = 'gameplay';
        } else {
          var m = moments[parseInt(sel, 10)];
          if (!m) { setStatus('No recorded moment picked — fly a lesson, work a shift, or attach a video file.'); return; }
          input.replayRef = m.replayRef; input.gameId = m.gameId; input.kind = m.kind;
        }
        sendBtn.disabled = true;
        setStatus('Recording your send…');
        ex.sendGameplayVideoSynced(input).then(function (res) {
          sendBtn.disabled = false;
          if (res && res.server && res.server.queued) {
            var note = 'Queued with the house — delivery activates soon, when the house messaging service switches on. Nothing has been sent yet.';
            if (file && res.id) {
              setStatus(note + ' Saving your video to your account…');
              return window.fetch('/casino/premium/media/' + encodeURIComponent(res.id), {
                method: 'PUT', credentials: 'same-origin',
                headers: { 'Content-Type': file.type }, body: file
              }).then(function (r) {
                setStatus(note + (r.ok ? ' Your video is saved to your account.' : ' The send record is queued; the video bytes stayed on this device.'));
                refreshOutbox();
              }).catch(function () {
                setStatus(note + ' The send record is queued; the video bytes stayed on this device.');
                refreshOutbox();
              });
            }
            setStatus(note);
          } else if (res && res.server && res.server.reason === 'signed-out') {
            setStatus('Saved on this device only — sign in to Blueback Gaming to queue this send with the house. Nothing has been sent.');
          } else {
            setStatus('Saved on this device. Nothing has been sent.');
          }
          refreshOutbox();
        }).catch(function (err) {
          sendBtn.disabled = false;
          if (err && err.code === 'GATE_CLOSED') {
            setStatus('Held at the gate — real delivery waits on the house messaging authorization. Your send is saved in the outbox, queued.');
          } else {
            setStatus('That send could not be queued: ' + (err && err.message ? err.message : 'unknown error'));
          }
          refreshOutbox();
        });
      });

      refreshOutbox();
      refreshInbox();
    } catch (e) {
      if (window.console && console.warn) console.warn('premium exchange wiring skipped:', e);
    }
  }

  var tries2 = 0;
  var timer2 = setInterval(function () {
    tries2++;
    var body = document.querySelector('#members [data-members-body]');
    if (body && (body.children.length || tries2 > 40)) { clearInterval(timer2); bootExchange(); }
    else if (tries2 > 150) clearInterval(timer2);
  }, 200);
})();

/* kc-premium-members.js — part 3: HRM Railroad member booking (Howard,
 * 2027-01-01). A third guarded IIFE in the same pattern: a member books a
 * passenger ride between main stations, a sleeper room on sleeper runs,
 * or the party car for a leg — from the MEMBERS tab. Booking only: no
 * money, no pricing, no tickets sold.
 *
 * CAPACITY RULE (Howard, 2027-01-01: "Up to 100 members at a time — in
 * booking."): the cap lives in this booking layer. A train run takes up
 * to 100 members booked in total, counted across all its passenger cars
 * (coach, sleeper, cafe, lounge, party car combined). At 100 the run
 * shows FULL and closed to further bookings — never a silent overbook.
 * The KC Streetcar is fare-free and hop-on: no booking, and it never
 * counts against the cap.
 *
 * Persistence is the member state this codebase actually has: local
 * device storage, the same localStorage discipline as Parts 1–2 (the
 * identity section syncs when signed in; bookings have no server store
 * yet, so they live on this device — stated plainly in the section).
 * The pure rules are canonical in kc-rail-core.js (addBooking /
 * bookedMembers / MEMBER_CAPACITY, unit-tested); this tab applies the
 * same rules to the same store (key kc-railroad-bookings-v1), which the
 * railroad panel reads back for its bookings line. */
(function () {
  'use strict';
  var KEY = 'kc-railroad-bookings-v1', CAP = 100;
  var TRAINS_RR = [
    { id: 'passenger', name: 'Blueback Limited', cars: ['coach', 'cafe', 'suite'] },
    { id: 'grand', name: 'The Blueback Grand', cars: ['parlor', 'suite', 'diner', 'cafe', 'party', 'lounge', 'wellness'] }
  ];
  var STATIONS_RR = [
    ['kc', 'Kansas City Union Station'], ['ind', 'Independence'], ['lees', 'Lee’s Summit'], ['jc', 'Jefferson City'],
    ['hermann', 'Hermann'], ['wash', 'Washington'], ['kirk', 'Kirkwood'], ['stl', 'St. Louis Gateway'],
    ['chi', 'Chicago Union Station'], ['okc', 'Oklahoma City Santa Fe Depot'], ['tulsa', 'Tulsa Union Station']
  ];
  var STYLE3 = [
    '.premium-rail{border:1px solid rgba(201,162,39,.55);border-radius:14px;padding:18px;margin:0 0 16px;background:linear-gradient(165deg,rgba(201,162,39,.09),rgba(20,18,13,.6) 55%);box-shadow:inset 0 1px 0 rgba(232,199,102,.35)}',
    '.premium-rail h3{margin:0 0 12px;font-size:11.5px;font-weight:700;letter-spacing:.16em;text-transform:uppercase;color:#e8c766}',
    '.premium-rail .pr-note{font-size:13px;line-height:1.6;color:#ddd2b8;margin:0 0 14px}',
    '.premium-rail label{display:block;font-size:12px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:#a99e86;margin:10px 0 5px}',
    '.premium-rail select{width:100%;box-sizing:border-box;background:#171410;border:1px solid rgba(201,162,39,.4);border-radius:10px;color:#f3ead8;font-size:14.5px;padding:11px 12px}',
    '.premium-rail .pr-book{margin-top:14px;width:100%;background:rgba(201,162,39,.14);color:#f3ead8;border:1px solid #c9a227;border-radius:12px;padding:13px 16px;font-size:14.5px;font-weight:600;cursor:pointer}',
    '.premium-rail .pr-book:hover{background:rgba(201,162,39,.22)}',
    '.premium-rail .pr-book:disabled{opacity:.55;cursor:default}',
    '.premium-rail .pr-status{font-size:12.5px;line-height:1.55;color:#e8c766;margin:12px 0 0;min-height:1.2em}',
    '.premium-rail .pr-count{font-size:13px;line-height:1.55;color:#f3ead8;margin:10px 0 0}',
    '.premium-rail .pr-full{color:#ffb3aa;font-weight:700}',
    '.premium-rail h4{margin:18px 0 8px;font-size:11px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:#a99e86}',
    '.premium-rail .pr-row{border-top:1px solid rgba(243,234,216,.1);padding:9px 0;font-size:13px;line-height:1.5;color:#ddd2b8;display:flex;justify-content:space-between;gap:10px;align-items:center}',
    '.premium-rail .pr-row .pr-cancel{background:none;border:1px solid rgba(201,162,39,.5);color:#e8c766;border-radius:8px;padding:5px 10px;cursor:pointer;font-size:12px}',
    '.premium-rail .pr-empty{font-size:13px;line-height:1.55;color:#a99e86;margin:4px 0 0}'
  ].join('\n');

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  }
  function load() {
    try { var raw = window.localStorage.getItem(KEY); var v = raw ? JSON.parse(raw) : []; return Array.isArray(v) ? v : []; }
    catch (e) { return []; }
  }
  function save(list) { try { window.localStorage.setItem(KEY, JSON.stringify(list)); } catch (e) {} }
  function trainOf(id) { for (var i = 0; i < TRAINS_RR.length; i++) if (TRAINS_RR[i].id === id) return TRAINS_RR[i]; return null; }
  function stationName(id) { for (var i = 0; i < STATIONS_RR.length; i++) if (STATIONS_RR[i][0] === id) return STATIONS_RR[i][1]; return id; }
  function bookedMembers(list, train) {
    return list.filter(function (b) { return b && b.train === train; })
      .reduce(function (n, b) { return n + Math.max(1, b.members || 1); }, 0);
  }
  /* The same rules as kc-rail-core.js addBooking. Returns a reason string, or null when the booking is good. */
  function refusal(list, b) {
    var t = trainOf(b.train);
    if (!t) return 'That train does not take bookings.';
    if (b.from === b.to) return 'Pick two different stations — a ride needs a start and a finish.';
    if (b.kind === 'sleeper' && t.cars.indexOf('suite') < 0) return 'That train carries no sleeper car on this run.';
    if (b.kind === 'party' && t.cars.indexOf('party') < 0) return 'The party car rides on The Blueback Grand only.';
    if (bookedMembers(list, b.train) + b.members > CAP) return 'full';
    return null;
  }

  function bootRail() {
    try {
      var body = document.querySelector('#members [data-members-body]');
      if (!body || document.getElementById('premium-rail')) return;

      var style = el('style'); style.textContent = STYLE3; document.head.appendChild(style);
      var section = el('section', 'premium-rail'); section.id = 'premium-rail';
      section.appendChild(el('h3', null, 'HRM Railroad — book your ride'));
      section.appendChild(el('p', 'pr-note',
        'Members ride the railroad. Book a seat between main stations, a sleeper room on a sleeper run, ' +
        'or the party car for a leg (its screens play Blueback TV). Every passenger run carries a cafe car — ' +
        'its screens play Mandingo Wave videos. Up to 100 members ride a train at a time, counted across all ' +
        'its cars; at 100 the run is full and bookings close. Booking only — no fares, nothing is charged. ' +
        'The KC Streetcar is fare-free and hop-on: no booking, and it never counts against the 100. ' +
        'Bookings live on this device, like the rest of your member state here.'));

      function select(id, options) {
        var s = el('select'); s.id = id;
        options.forEach(function (o) { var op = el('option', null, o[1]); op.value = o[0]; s.appendChild(op); });
        return s;
      }
      section.appendChild(el('label', null, 'Train'));
      var trainSel = select('premium-rail-train', TRAINS_RR.map(function (t) { return [t.id, t.name]; }));
      section.appendChild(trainSel);
      section.appendChild(el('label', null, 'From'));
      var fromSel = select('premium-rail-from', STATIONS_RR);
      section.appendChild(fromSel);
      section.appendChild(el('label', null, 'To'));
      var toSel = select('premium-rail-to', STATIONS_RR); toSel.value = 'stl';
      section.appendChild(toSel);
      section.appendChild(el('label', null, 'What are you booking?'));
      var kindSel = select('premium-rail-kind', [['ride', 'A passenger ride (seat)'], ['sleeper', 'A sleeper room'], ['party', 'The party car — for this leg']]);
      section.appendChild(kindSel);
      section.appendChild(el('label', null, 'Members in your party'));
      var sizeSel = select('premium-rail-size', [1, 2, 3, 4, 5, 6].map(function (n) { return [String(n), String(n)]; }));
      section.appendChild(sizeSel);

      var count = el('p', 'pr-count'); section.appendChild(count);
      var bookBtn = el('button', 'pr-book', 'Book it'); bookBtn.type = 'button'; section.appendChild(bookBtn);
      var status = el('p', 'pr-status'); status.id = 'premium-rail-status'; section.appendChild(status);
      section.appendChild(el('h4', null, 'Your bookings'));
      var mine = el('div'); mine.id = 'premium-rail-mine'; section.appendChild(mine);

      var anchor = document.getElementById('premium-exchange') || document.getElementById('premium-identity');
      if (anchor && anchor.parentNode === body) body.insertBefore(section, anchor.nextSibling);
      else body.insertBefore(section, body.firstChild);

      function render() {
        var list = load(), n = bookedMembers(list, trainSel.value), full = n >= CAP;
        count.textContent = '';
        count.appendChild(document.createTextNode(trainOf(trainSel.value).name + ': ' + n + ' / ' + CAP + ' members booked'));
        if (full) { var f = el('span', 'pr-full', ' — FULL. Bookings are closed for this run; try the other train.'); count.appendChild(f); }
        bookBtn.disabled = full;
        bookBtn.textContent = full ? 'This run is full' : 'Book it';
        mine.textContent = '';
        if (!list.length) { mine.appendChild(el('p', 'pr-empty', 'No bookings yet. Your rides, sleeper rooms and party car legs will wait here.')); return; }
        list.slice().reverse().forEach(function (b) {
          var row = el('div', 'pr-row');
          var kindLabel = b.kind === 'sleeper' ? 'Sleeper room' : b.kind === 'party' ? 'Party car' : 'Ride';
          var txt = el('span', null, kindLabel + ' · ' + (trainOf(b.train) ? trainOf(b.train).name : b.train) + ' · ' +
            stationName(b.from) + ' → ' + stationName(b.to) + ' · ' + Math.max(1, b.members || 1) + ' member' + ((b.members || 1) > 1 ? 's' : ''));
          row.appendChild(txt);
          var cancel = el('button', 'pr-cancel', 'Cancel'); cancel.type = 'button';
          cancel.addEventListener('click', function () {
            save(load().filter(function (x) { return x.id !== b.id; }));
            status.textContent = 'Booking cancelled — those seats are open again.';
            render();
          });
          row.appendChild(cancel);
          mine.appendChild(row);
        });
      }
      trainSel.addEventListener('change', render);
      bookBtn.addEventListener('click', function () {
        var b = {
          train: trainSel.value, kind: kindSel.value, from: fromSel.value, to: toSel.value,
          members: parseInt(sizeSel.value, 10) || 1,
          id: 'bk' + Date.now().toString(36) + Math.floor(Math.random() * 1e4).toString(36),
          at: new Date().toISOString()
        };
        var list = load(), why = refusal(list, b);
        if (why === 'full') { status.textContent = 'That run is full — 100 members are booked. Bookings are closed for it; try the other train.'; render(); return; }
        if (why) { status.textContent = why; return; }
        list.push(b); save(list);
        status.textContent = 'Booked. ' + bookedMembers(list, b.train) + ' of ' + CAP + ' member places taken on ' + trainOf(b.train).name + '.';
        render();
      });
      render();
    } catch (e) {
      if (window.console && console.warn) console.warn('premium railroad booking skipped:', e);
    }
  }

  var tries3 = 0;
  var timer3 = setInterval(function () {
    tries3++;
    var body = document.querySelector('#members [data-members-body]');
    if (body && (body.children.length || tries3 > 40)) { clearInterval(timer3); bootRail(); }
    else if (tries3 > 150) clearInterval(timer3);
  }, 200);
})();
