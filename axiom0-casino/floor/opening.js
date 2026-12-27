'use strict';
/**
 * OPENING + HALLWAY + TOP ROOM HYPERLINKS (Howard, 2026-12-18).
 * HRM seal video opens, then a hallway of doors, then the rooms.
 * Every room is a deep link (#/floor, #/dominoes, #/tv, #/studio, #/walk) and
 * the room hyperlinks stay pinned at the top of every room view.
 * Deep links skip the opening so a room link opens directly.
 */
(function () {
  var ROOMS = ['floor', 'dominoes', 'tv', 'studio', 'walk'];

  function parseRoute(hash) {
    var h = String(hash || '').replace(/^#\/?/, '');
    if (h === 'hallway') return { view: 'hallway' };
    if (h === 'chess') return { view: 'room', room: 'walk', jump: 'chess' }; // Pinnacle Chess door: straight to the board
    if (ROOMS.indexOf(h) !== -1) return { view: 'room', room: h };
    return { view: 'opening' };
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { parseRoute: parseRoute, ROOMS: ROOMS };
  }
  if (typeof document === 'undefined') return;

  var $ = function (id) { return document.getElementById(id); };
  var reducedMotion = window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var opening = $('opening');
  var hallway = $('hallway');
  var main = $('casinoMain');
  var video = $('openingVideo');
  var progress = 0;

  function setView(view) {
    document.body.setAttribute('data-view', view);
    opening.hidden = view !== 'opening';
    hallway.hidden = view !== 'hallway';
    main.hidden = view !== 'room';
    if (view !== 'opening' && video && !video.paused) video.pause();
  }

  function go(hash) {
    if (window.location.hash === hash) route();
    else window.location.hash = hash;
  }

  function route() {
    var r = parseRoute(window.location.hash);
    if(document.pointerLockElement&&document.exitPointerLock)document.exitPointerLock();
    setView(r.view);
    window.__bbJump = r.jump || null;
    if (r.view === 'room' && window.Axiom0Rooms && window.Axiom0Rooms.showRoom) {
      window.Axiom0Rooms.showRoom(r.room);
    }
    if (r.view === 'hallway') {
      setProgress(progress);BBAudio.speak('Welcome to Blueback Gaming. Choose a door to enter.','welcome');
    }
    window.dispatchEvent(new Event('blueback-room'));
    window.scrollTo(0, 0);
  }

  // --- Opening video ---
  function enterHallway() { go('#/hallway'); }
  $('openingSkip').addEventListener('click', enterHallway);
  $('openingEnter').addEventListener('click', enterHallway);
  if (video) {
    video.addEventListener('ended', enterHallway);
    function recoverUnavailableOpening() {
      if (parseRoute(window.location.hash).view === 'opening') enterHallway();
    }
    video.addEventListener('error', recoverUnavailableOpening);
    // The video can fail before this script runs.
    if (video.error) recoverUnavailableOpening();
    BBAudio.media($('openingSound'),video);
    if (reducedMotion) {
      // Final seal frame (poster) + Enter; no motion forced.
      video.removeAttribute('autoplay');
      video.pause();
    } else if (parseRoute(window.location.hash).view === 'opening') {
      var play = video.play();
      if (play && play.catch) play.catch(function () {
        // Autoplay refused: poster + Enter/Skip remain, nothing blocks.
      });
    }
  }

  // --- Hallway: first-person move + look, choose a door to enter ---
  var corridor = $('corridor');
  var lookX = 0, lookY = 0;
  var held = {};
  var holdTimer = null;
  function applyLook() {
    if (!corridor) return;
    corridor.style.setProperty('--look-x', String(lookX));
    corridor.style.setProperty('--look-y', String(lookY));
  }
  function setProgress(p) {
    progress = Math.max(0, Math.min(1, p));
    if (corridor) corridor.style.setProperty('--hall-progress', String(progress));
    var label = $('hallwayProgress');
    if (label) {
      label.textContent = progress >= 1
        ? 'You are at the doors. Choose a room to enter and play.'
        : 'Moving down the hallway… ' + Math.round(progress * 100) + '% — doors ahead: TV Lounge, Casino Floor, ELI Studio.';
    }
  }
  function advance(step) { setProgress(progress + step); }
  function holdStep() {
    var step = 0;
    if (held.forward) step += 0.012;
    if (held.back) step -= 0.012;
    if (step) advance(step);
  }
  function startHold(dir) {
    held[dir] = true;
    if (!holdTimer) holdTimer = setInterval(holdStep, 33);
  }
  function stopHold(dir) {
    held[dir] = false;
    if (!held.forward && !held.back && holdTimer) {
      clearInterval(holdTimer); holdTimer = null;
    }
  }
  function bindHold(id, dir) {
    var el = $(id); if (!el) return;
    el.addEventListener('pointerdown', function (e) { e.preventDefault(); startHold(dir); });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (ev) {
      el.addEventListener(ev, function () { stopHold(dir); });
    });
    el.addEventListener('click', function () { advance(dir === 'forward' ? 0.08 : -0.08); });
  }
  bindHold('hallwayAdvance', 'forward');
  bindHold('hallwayBack', 'back');
  hallway.addEventListener('wheel', function (e) {
    advance(e.deltaY > 0 ? 0.06 : -0.06);
  }, { passive: true });
  // Drag to look (phone + desktop); a tap still clicks the door link.
  var drag = null;
  corridor.addEventListener('pointerdown', function (e) {
    drag = { x: e.clientX, y: e.clientY, moved: false };
  });
  corridor.addEventListener('pointermove', function (e) {
    if (document.pointerLockElement === corridor) {
      lookX = Math.max(-1, Math.min(1, lookX + e.movementX / 500));
      lookY = Math.max(-1, Math.min(1, lookY + e.movementY / 500));
      applyLook(); return;
    }
    if (!drag) return;
    var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (Math.abs(dx) + Math.abs(dy) > 6) drag.moved = true;
    lookX = Math.max(-1, Math.min(1, lookX + dx / 300));
    lookY = Math.max(-1, Math.min(1, lookY + dy / 300));
    drag.x = e.clientX; drag.y = e.clientY;
    applyLook();
  });
  corridor.addEventListener('pointerup', function () { drag = null; });
  corridor.addEventListener('click', function (e) {
    // While pointer-locked, click enters the door you are looking at.
    if (document.pointerLockElement === corridor) {
      e.preventDefault(); enterLookedDoor();
    }
  });
  function enterLookedDoor() {
    var d = window.BBHall && window.BBHall.looked && window.BBHall.looked(); // Hallway V2: the door under the crosshair
    if (d) { d.click(); return; }
    go(lookX < -0.33 ? '#/tv' : lookX > 0.33 ? '#/studio' : '#/floor');
  }
  var lookBtn = $('hallwayLook');
  if (lookBtn) lookBtn.addEventListener('click', function () {
    if (corridor.requestPointerLock) corridor.requestPointerLock();
  });
  document.addEventListener('keydown', function (e) {
    if (document.body.getAttribute('data-view') !== 'hallway') return;
    var k = e.key.toLowerCase();
    if (k === 'w' || e.key === 'ArrowUp') startHold('forward');
    if (k === 's' || e.key === 'ArrowDown') startHold('back');
    if (e.key === 'ArrowLeft' || k === 'a') { lookX = Math.max(-1, lookX - 0.15); applyLook(); }
    if (e.key === 'ArrowRight' || k === 'd') { lookX = Math.min(1, lookX + 0.15); applyLook(); }
    if (k === 'e' || (e.key === 'Enter' && !e.target.closest('a,button,input,select'))) enterLookedDoor();
  });
  document.addEventListener('keyup', function (e) {
    var k = e.key.toLowerCase();
    if (k === 'w' || e.key === 'ArrowUp') stopHold('forward');
    if (k === 's' || e.key === 'ArrowDown') stopHold('back');
  });
  applyLook();

  window.addEventListener('hashchange', route);
  window.Axiom0Opening = { parseRoute: parseRoute, route: route };
  route();
})();
