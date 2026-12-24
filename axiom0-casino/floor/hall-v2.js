/* Hallway V2 — Blueback's luxury corridor.
 * The backdrop is Howard Rice Media's original concept art: the flagship hallway plus 100 interchangeable scenes in
 * ten collections (Midnight Royale, Sapphire Palace, Emerald Dynasty, Ruby Imperial, Copper Reserve, Obsidian &
 * Platinum, Ivory Monarch, Amethyst Nocturne, Onyx Aurora, Bronze Jazz Age). Scenes cross-fade; the choice is saved
 * on this device. The look and walk come from opening.js (--look-x, --look-y, --hall-progress on #corridor).
 */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var corridor = $('corridor'), A = $('hallSceneA'), B = $('hallSceneB');
  if (!corridor || !A || !B) return;
  var KEY = 'bb-hall-scene', scenes = [], idx = -1, requested = -1, front = A, back = B;
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)');
  var sequence = 0, pending = null, fadeTimer = null, pickerReady = false, catalogFailed = false;
  var name = $('hallSceneName'), status = $('hallSceneStatus');
  var FLAG = { id: 'flagship', name: 'Blueback Flagship — Grand Art Deco Hallway', collection: 'Blueback Flagship', file: 'hall/flagship.webp', palette: { metal: '#d6ad63', jewel: '#791e3d', light: '#ffd49a' } };

  function message(text) { if (status) status.textContent = text || ''; }
  function selectScene(i) { var sel = $('hallCollection'); if (sel && scenes[i]) sel.value = scenes[i].collection; }
  function cancelPending() {
    if (!pending) return;
    clearTimeout(pending.timer);
    pending.image.onload = pending.image.onerror = null;
    pending.image.removeAttribute('src'); // best effort: stale results cannot publish even if transfer already finished
    pending = null;
  }
  // The outgoing picture remains opaque UNDER the incoming one. Two layers,
  // one decoded image per layer; no crossfade through a black background.
  function settleFade() {
    clearTimeout(fadeTimer); fadeTimer = null;
    front.style.zIndex = '1';
    back.classList.add('hall-reset'); back.classList.remove('on');
    back.style.zIndex = '0'; back.replaceChildren();
  }
  function publish(i, img, announce) {
    settleFade();
    var sc = scenes[i], previous = idx >= 0;
    back.replaceChildren(img);
    back.style.zIndex = '2';
    // Install the decoded image while hidden, then reveal above the old one.
    void back.offsetWidth;
    back.classList.remove('hall-reset');
    back.classList.add('on');
    var t = front; front = back; back = t;
    if (previous && !(reduce && reduce.matches)) fadeTimer = setTimeout(settleFade, 1200);
    else { front.style.transition = 'none'; settleFade(); void front.offsetWidth; front.style.removeProperty('transition'); }
    idx = requested = i;
    var p = sc.palette || {};
    corridor.style.setProperty('--hall-metal', p.metal || '#d6ad63');
    corridor.style.setProperty('--hall-jewel', p.jewel || '#791e3d');
    corridor.style.setProperty('--hall-light', p.light || '#ffd49a');
    corridor.dataset.scene = sc.id;
    if (name) name.textContent = sc.name;
    selectScene(i);
    try { localStorage.setItem(KEY, sc.id); } catch (e) { /* private mode */ }
    message(catalogFailed ? 'Collection list unavailable.' : '');
    if (announce && window.BBAudio && BBAudio.speak) { try { BBAudio.speak('Welcome to the ' + sc.name.replace(' — ', ', ') + '.'); } catch (e) { /* voice off */ } }
  }
  function setScene(i, announce) {
    if (!scenes.length) return;
    i = ((i % scenes.length) + scenes.length) % scenes.length;
    if (pending && i === requested) return;
    var token = ++sequence;
    cancelPending();
    requested = i;
    if (idx === i) { selectScene(i); message(catalogFailed ? 'Collection list unavailable.' : ''); return; }
    var sc = scenes[i], url = sc.file || ('hall/' + sc.id + '.webp'), img = new Image();
    img.alt = ''; img.decoding = 'async';
    selectScene(i);
    message('Loading ' + sc.name + '…');
    function fail() {
      if (token !== sequence || !pending) return;
      cancelPending(); requested = idx;
      // If the saved picture fails on initial entry, try the flagship once.
      if (idx < 0 && i !== 0) { setScene(0, false); return; }
      if (idx >= 0) selectScene(idx);
      else if (name) name.textContent = 'Hallway preview unavailable';
      message('Scene unavailable. ' + (idx >= 0 ? 'Previous scene retained.' : 'Choose another scene or enter a room.'));
    }
    function ready() {
      if (token !== sequence || !pending) return;
      if (!img.naturalWidth || !img.naturalHeight) { fail(); return; }
      clearTimeout(pending.timer); pending = null;
      img.onload = img.onerror = null;
      publish(i, img, announce);
    }
    img.onerror = fail;
    img.onload = function () {
      if (token !== sequence || !pending) return;
      if (typeof img.decode === 'function') img.decode().then(ready, fail);
      else ready();
    };
    pending = { image: img, timer: setTimeout(fail, 15000) };
    img.src = url;
    // Do not fetch two speculative neighbouring scenes on every click.
    // The chosen picture is prioritized; the browser can cache visited art.
  }

  function buildPicker() {
    var sel = $('hallCollection'); if (!sel || pickerReady) return;
    pickerReady = true;
    var seen = {};
    scenes.forEach(function (sc) {
      if (seen[sc.collection]) return; seen[sc.collection] = 1;
      var o = document.createElement('option'); o.value = sc.collection; o.textContent = sc.collection; sel.append(o);
    });
    [sel, $('hallPrev'), $('hallNext'), $('hallEz')].forEach(function (el) { if (el) el.disabled = scenes.length < 2; });
    sel.addEventListener('change', function () { for (var i = 0; i < scenes.length; i++) if (scenes[i].collection === sel.value) { setScene(i, true); break; } });
    $('hallPrev').addEventListener('click', function () { setScene((requested < 0 ? 0 : requested) - 1, false); });
    $('hallNext').addEventListener('click', function () { setScene((requested < 0 ? 0 : requested) + 1, false); });
    $('hallEz').addEventListener('click', function () { var k = requested; while (scenes.length > 1 && k === requested) k = Math.floor(Math.random() * scenes.length); if (k >= 0) setScene(k, true); });
    document.addEventListener('keydown', function (e) {
      if (document.getElementById('hallway').hidden || scenes.length < 2 || e.target && (/INPUT|SELECT|TEXTAREA/.test(e.target.tagName) || e.target.isContentEditable)) return;
      if (e.key === '[') setScene((requested < 0 ? 0 : requested) - 1, false); else if (e.key === ']') setScene((requested < 0 ? 0 : requested) + 1, false);
    });
  }

  // chandelier glints: a handful of twinkles placed in the upper half
  var glints = corridor.querySelector('.hall-glints');
  if (glints && !(reduce && reduce.matches)) for (var g = 0; g < 18; g++) {
    var s = document.createElement('i');
    s.style.left = (8 + Math.random() * 84) + '%'; s.style.top = (4 + Math.random() * 42) + '%';
    s.style.animationDelay = (Math.random() * 6).toFixed(2) + 's'; s.style.animationDuration = (3 + Math.random() * 4).toFixed(2) + 's';
    glints.append(s);
  }

  /* The door under the crosshair glows; E / Enter / click on the hallway enters it. */
  var doors = [].slice.call(corridor.querySelectorAll('.fp-door'));
  function looked() {
    var r = corridor.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, best = null, bd = 1e9;
    doors.forEach(function (d) { var b = d.getBoundingClientRect(), dx = Math.max(b.left - cx, 0, cx - b.right), dy = Math.max(b.top - cy, 0, cy - b.bottom), dist = dx + dy * 0.5; if (dist < bd) { bd = dist; best = d; } });
    return bd < r.width * 0.12 ? best : null;
  }
  var lookQueued = false;
  function markLooked() { if (lookQueued) return; lookQueued = true; requestAnimationFrame(function () { lookQueued = false; var d = looked(); doors.forEach(function (x) { x.classList.toggle('looked', x === d); }); }); }
  new MutationObserver(markLooked).observe(corridor, { attributes: true, attributeFilter: ['style'] });
  window.BBHall = { looked: looked, set: function (i) { setScene(i, false); } };

  /* Entering a room: the doors swing open into light, then you're through. */
  doors.forEach(function (d) {
    d.addEventListener('click', function (e) {
      if ((reduce && reduce.matches) || d.dataset.entering) return; // reduced motion: straight through
      e.preventDefault(); d.dataset.entering = '1';
      try { if (window.BBAudio && BBAudio.tone) BBAudio.tone('door'); } catch (x) { /* no audio */ }
      corridor.classList.add('entering'); d.classList.add('entering');
      setTimeout(function () {
        var href = d.getAttribute('href'); delete d.dataset.entering; corridor.classList.remove('entering'); d.classList.remove('entering');
        if (href.charAt(0) === '#') location.hash = href; else location.assign(href);
      }, 650);
    });
  });

  fetch('hall/scenes.json', { cache: 'force-cache' }).then(function (r) { if (!r.ok) throw Error('scene catalog'); return r.json(); }).then(function (d) {
    scenes = [FLAG].concat(d.scenes || []);
    buildPicker();
    var saved = null; try { saved = localStorage.getItem(KEY); } catch (e) { /* private mode */ }
    var start = 0; for (var i = 0; i < scenes.length; i++) if (scenes[i].id === saved) start = i;
    setScene(start, false);
  }).catch(function () { catalogFailed = true; scenes = [FLAG]; buildPicker(); setScene(0, false); });
})();
