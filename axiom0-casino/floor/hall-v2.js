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
  var KEY = 'bb-hall-scene', scenes = [], idx = -1, front = A, back = B;
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var FLAG = { id: 'flagship', name: 'Blueback Flagship — Grand Art Deco Hallway', collection: 'Blueback Flagship', file: 'hall/flagship.webp', palette: { metal: '#d6ad63', jewel: '#791e3d', light: '#ffd49a' } };

  function setScene(i, announce) {
    if (!scenes.length) return;
    idx = (i + scenes.length) % scenes.length;
    var sc = scenes[idx], url = sc.file || ('hall/' + sc.id + '.webp'), img = new Image();
    img.onload = function () {
      back.style.backgroundImage = 'url("' + url + '")';
      back.classList.add('on'); front.classList.remove('on');
      var t = front; front = back; back = t;
      var p = sc.palette || {};
      corridor.style.setProperty('--hall-metal', p.metal || '#d6ad63');
      corridor.style.setProperty('--hall-jewel', p.jewel || '#791e3d');
      corridor.style.setProperty('--hall-light', p.light || '#ffd49a');
      corridor.dataset.scene = sc.id;
    };
    img.src = url;
    var name = $('hallSceneName'); if (name) name.textContent = sc.name;
    var sel = $('hallCollection'); if (sel) sel.value = sc.collection;
    try { localStorage.setItem(KEY, sc.id); } catch (e) { /* private mode */ }
    if (announce && window.BBAudio && BBAudio.speak) { try { BBAudio.speak('Welcome to the ' + sc.name.replace(' — ', ', ') + '.'); } catch (e) { /* voice off */ } }
    // preload the neighbours so arrowing through is instant
    [idx + 1, idx - 1].forEach(function (k) { var n = scenes[(k + scenes.length) % scenes.length]; var im = new Image(); im.src = n.file || ('hall/' + n.id + '.webp'); });
  }

  function buildPicker() {
    var sel = $('hallCollection'); if (!sel) return;
    var seen = {};
    scenes.forEach(function (sc) {
      if (seen[sc.collection]) return; seen[sc.collection] = 1;
      var o = document.createElement('option'); o.value = sc.collection; o.textContent = sc.collection; sel.append(o);
    });
    sel.addEventListener('change', function () { for (var i = 0; i < scenes.length; i++) if (scenes[i].collection === sel.value) { setScene(i, true); break; } });
    $('hallPrev').addEventListener('click', function () { setScene(idx - 1, false); });
    $('hallNext').addEventListener('click', function () { setScene(idx + 1, false); });
    $('hallEz').addEventListener('click', function () { var k = idx; while (scenes.length > 1 && k === idx) k = Math.floor(Math.random() * scenes.length); setScene(k, true); });
    document.addEventListener('keydown', function (e) {
      if (document.getElementById('hallway').hidden || e.target && /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return;
      if (e.key === '[') setScene(idx - 1, false); else if (e.key === ']') setScene(idx + 1, false);
    });
  }

  // chandelier glints: a handful of twinkles placed in the upper half
  var glints = corridor.querySelector('.hall-glints');
  if (glints && !reduce) for (var g = 0; g < 18; g++) {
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
      if (reduce || d.dataset.entering) return; // reduced motion: straight through
      e.preventDefault(); d.dataset.entering = '1';
      try { if (window.BBAudio && BBAudio.tone) BBAudio.tone('door'); } catch (x) { /* no audio */ }
      corridor.classList.add('entering'); d.classList.add('entering');
      setTimeout(function () {
        var href = d.getAttribute('href'); delete d.dataset.entering; corridor.classList.remove('entering'); d.classList.remove('entering');
        if (href.charAt(0) === '#') location.hash = href; else location.assign(href);
      }, 650);
    });
  });

  fetch('hall/scenes.json', { cache: 'force-cache' }).then(function (r) { return r.json(); }).then(function (d) {
    scenes = [FLAG].concat(d.scenes || []);
    buildPicker();
    var saved = null; try { saved = localStorage.getItem(KEY); } catch (e) { /* private mode */ }
    var start = 0; for (var i = 0; i < scenes.length; i++) if (scenes[i].id === saved) start = i;
    setScene(start, false);
  }).catch(function () { scenes = [FLAG]; setScene(0, false); });
})();
