'use strict';
/**
 * CONNECTED ROOMS — Casino Floor, TV Lounge, ELI Studio, Walkthrough.
 *
 * One animated space, navigable by room tabs (phone-first) and by the
 * first-person walkthrough (walk.js). Ezmerelda is the life of the
 * party: an animated host presence in every room. Her floor narration
 * still comes only from settled records (floor.js); her social lines
 * here are local, guardrail-checked, and never urge play. Howard the
 * dealer appears through the casino via a portrait slot — placeholder
 * silhouette until Howard confirms which portrait to use.
 *
 * Mystery and mystique are atmosphere only: fog, reveal light, the
 * Oracle in the rafters. Odds, RTP and records stay bright and readable.
 */
(function () {
  const $ = (id) => document.getElementById(id);
  const F = window.Axiom0Floor;
  const reducedMotion = window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const HOST_LINES = {
    floor: [
      'Welcome in, welcome in. Three rooms, one record — mind the Oracle, she keeps the books.',
      'Howard deals, AXIOM0 proves, I host. Everybody has a job and nobody fudges theirs.',
      'The math is on the cabinet face, darling. Published, enumerated, no fine print.',
    ],
    dominoes: [
      'Dominoes, darling — Howard deals, I cause trouble, the tiles tell the truth.',
      'Double-six, no mercy, all charm. Sit down, handsome.',
    ],
    tv: [
      'The lounge! Channel 2 by default, the way Howard likes it. Tap for sound, the picture is already talking.',
      'Council, committees, Kansas City pictures — ambience with a civic record. My favorite kind.',
    ],
    studio: [
      'ELI Studio, where the floor learns rhythm. Demo pads, real sound — the full instrument is Howard\'s masterpiece next door.',
      'Tap a pad, feel the room answer. Then go hear what ELI really does.',
    ],
    walk: [
      'Welcome to the Oracle, darling. Kansas City in gold light — the casino hall is west, the Sankofa stage is south.',
      'Howard is at the Sanctum with a crate of gold disks. Ask the Oracle a question and I will read it for you.',
    ],
  };
  let hostTimer = null;
  let hostIdx = 0;
  let currentRoom = 'floor';

  function hostSpeak(room,enter=false) {
    const lines = HOST_LINES[room] || HOST_LINES.floor;
    const line = lines[hostIdx % lines.length];
    hostIdx++;
    // Guardrail-filtered like every Ezmerelda line, social or settled.
    if (F && !F.isSafeLine(line)) return;
    $('hostLine').textContent = line;
    if(enter&&document.body.dataset.view==='room')BBAudio.speak(line,room);
    const avatar = $('ezAvatar');
    avatar.classList.remove('speaking');
    // Restart the speaking animation without layout thrash.
    void avatar.offsetWidth;
    if (!reducedMotion) avatar.classList.add('speaking');
  }

  function showRoom(room) {
    if (!Object.hasOwn(HOST_LINES, room)) return;
    currentRoom = room;
    ['floor', 'dominoes', 'tv', 'studio', 'walk'].forEach((r) => {
      $('room-' + r).hidden = r !== room;
    });
    document.querySelectorAll('.room-tab').forEach((tab) => {
      const on = tab.getAttribute('data-room') === room;
      tab.classList.toggle('selected', on);
      if (on) tab.setAttribute('aria-current', 'page'); else tab.removeAttribute('aria-current');
    });
    document.body.setAttribute('data-room', room);
    hostSpeak(room,true);
    clearInterval(hostTimer);
    if (!reducedMotion) {
      hostTimer = setInterval(() => hostSpeak(currentRoom), 14000);
    }
    if (room === 'walk' && window.Axiom0Walk) window.Axiom0Walk.start();
    if (window.Axiom0Rooms) {
      if (room === 'tv') window.Axiom0Rooms.pulseEdge('edgeFloorTv', 4200);
      if (room === 'studio') window.Axiom0Rooms.pulseEdge('edgeFloorStudio', 4200);
      window.Axiom0Rooms.refreshEdges();
    }
  }

  document.querySelectorAll('.room-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      // The router handles changed hashes. Keep same-tab replay and standalone use.
      if (!window.Axiom0Opening || tab.hash === window.location.hash) {
        showRoom(tab.getAttribute('data-room'));
      }
    });
  });

  // ---------- ELI Studio demo pads (WebAudio, tap-for-sound) ----------
  let audioCtx = null;
  let studioPlaying = false;
  const inStudio=()=>document.body.dataset.view==='room'&&document.body.dataset.room==='studio';
  const menu=$('studioMenu'), awake=$('studioAwake'), status=$('studioStatus');
  function expand(open){
    document.body.classList.toggle('studio-expanded',open);
    menu.setAttribute('aria-expanded',String(open));
    menu.textContent=open?'× Close':'☰ Menu';
  }
  menu.onclick=()=>expand(menu.getAttribute('aria-expanded')!=='true');
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&inStudio()&&menu.getAttribute('aria-expanded')==='true'&&!document.querySelector('dialog[open]')){
      expand(false);menu.focus();
    }
  });
  let lock,requesting=false,keepAwake=true;
  async function syncScreen(){
    if(!navigator.wakeLock){awake.textContent='Screen lock unavailable';awake.disabled=true;return}
    if(!keepAwake||!inStudio()||document.hidden){
      const old=lock;lock=null;old?.release().catch(()=>{});
      awake.textContent='Keep screen awake';awake.setAttribute('aria-pressed','false');return;
    }
    if(lock||requesting)return;
    requesting=true;
    try{
      const held=await navigator.wakeLock.request('screen');
      if(!keepAwake||!inStudio()||document.hidden){await held.release();return}
      lock=held;awake.title='Allow screen sleep';awake.textContent='Screen awake ✓';awake.setAttribute('aria-pressed','true');
      held.addEventListener('release',()=>{
        if(lock===held){lock=null;awake.textContent='Keep screen awake';awake.setAttribute('aria-pressed','false')}
      });
    }catch{awake.textContent='Keep awake · Retry';awake.title='Screen wake lock was blocked by this browser or device.'}
    finally{requesting=false}
  }
  awake.onclick=()=>{keepAwake=!lock;syncScreen()};
  document.addEventListener('visibilitychange',syncScreen);
  window.addEventListener('pageshow',syncScreen);
  window.addEventListener('pagehide',()=>{lock?.release().catch(()=>{});lock=null;stopPattern()});
  let meter,output,samples,frame,testTimer,until=0;
  function monitor(){
    frame=0;
    if(!meter||!BBAudio.enabled||BBAudio.output!==output||!inStudio()||document.hidden||performance.now()>until){
      $('meterL').style.width=$('meterR').style.width='0%';return;
    }
    // A first tap can queue a pad before AudioContext.resume() resolves.
    // Keep this short measurement window open while the same output starts.
    if(!BBAudio.running){
      $('meterL').style.width=$('meterR').style.width='0%';
      if(!reducedMotion)frame=requestAnimationFrame(monitor);
      return;
    }
    meter.getFloatTimeDomainData(samples);
    let peak=0,sum=0;
    for(const v of samples){peak=Math.max(peak,Math.abs(v));sum+=v*v}
    $('meterL').style.width=Math.min(100,peak*160)+'%';
    $('meterR').style.width=Math.min(100,Math.sqrt(sum/samples.length)*260)+'%';
    if(peak>.001)status.textContent=studioPlaying?'Playing · 92 BPM':'Signal detected';
    if(!reducedMotion)frame=requestAnimationFrame(monitor);
  }
  function ensureAudio() {
    if(!BBAudio.enabled){status.textContent='Muted. Tap Enable sound.';return false}
    audioCtx=BBAudio.unlock();
    if(!audioCtx){status.textContent='Audio unavailable. Tap Retry sound.';return false}
    if(output!==BBAudio.output){
      output=BBAudio.output;
      meter=audioCtx.createAnalyser();meter.fftSize=2048;
      samples=new Float32Array(meter.fftSize);meter.connect(output);
    }
    if(audioCtx.state!=='running')status.textContent='Tap Enable sound to resume.';
    return true;
  }
  BBAudio.bind($('studioSoundBtn'));
  $('studioTest').onclick=()=>{
    if(!BBAudio.enabled)BBAudio.set(true);
    BBAudio.stop();padSound(0);
    if(audioCtx)BBAudio.tone(784,.38,'sine',.19,.35);
    clearTimeout(testTimer);testTimer=setTimeout(()=>{
      if(studioPlaying||!BBAudio.running||!inStudio())return;
      status.textContent='Check device volume and audio output if silent.';
    },1100);
  };
  function padSound(index) {
    if (!ensureAudio()) return;
    const t = audioCtx.currentTime;
    const row = Math.floor(index / 4);
    const gain = audioCtx.createGain();
    gain.gain.setValueAtTime(0.5, t);
    gain.connect(meter);
    if (row === 3) {
      // Kick: sine pitch drop.
      const osc = audioCtx.createOscillator();
      osc.frequency.setValueAtTime(150, t);
      osc.frequency.exponentialRampToValueAtTime(45, t + 0.18);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      osc.connect(gain); osc.start(t); osc.stop(t + 0.24);
    } else if (row === 2) {
      // Snare/clap: filtered noise burst.
      const len = audioCtx.sampleRate * 0.12;
      const buf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = audioCtx.createBufferSource();
      src.buffer = buf;
      const filter = audioCtx.createBiquadFilter();
      filter.type = 'bandpass'; filter.frequency.value = 1800;
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
      src.connect(filter); filter.connect(gain); src.start(t);
    } else if (row === 1) {
      // Hat: short high noise.
      const len = audioCtx.sampleRate * 0.04;
      const buf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = audioCtx.createBufferSource();
      src.buffer = buf;
      const filter = audioCtx.createBiquadFilter();
      filter.type = 'highpass'; filter.frequency.value = 4200;
      gain.gain.setValueAtTime(0.45, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
      src.connect(filter); filter.connect(gain); src.start(t);
    } else {
      // Melodic top row: pentatonic plucks.
      const notes = [523.25, 587.33, 659.25, 783.99];
      const osc = audioCtx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.value = notes[index % 4];
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
      osc.connect(gain); osc.start(t); osc.stop(t + 0.37);
    }
    until=performance.now()+550;
    if(reducedMotion)status.textContent=BBAudio.running?'Audio running':'Tap Enable sound';
    else if(!frame)frame=requestAnimationFrame(monitor);
  }
  function buildPads() {
    const wrap = $('pads');
    const labels = ['C5', 'D5', 'E5', 'G5', 'Hat', 'Hat', 'Hat', 'Hat',
      'Snare', 'Snare', 'Clap', 'Snare', 'Kick', 'Kick', 'Kick', 'Kick'];
    for (let i = 0; i < 16; i++) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'pad pad-row-' + Math.floor(i / 4);
      b.textContent = labels[i];
      b.setAttribute('aria-label', 'Demo pad ' + labels[i]);
      b.addEventListener('click', () => {
        clearTimeout(testTimer);BBAudio.stop();padSound(i);
        b.classList.add('hit');
        setTimeout(() => b.classList.remove('hit'), 140);
      });
      wrap.appendChild(b);
    }
  }

  let patternTimer;
  function stopPattern(){
    clearTimeout(testTimer);clearInterval(patternTimer);studioPlaying=false;
    if(meter)meter.disconnect();
    meter=output=null;
    $('meterL').style.width=$('meterR').style.width='0%';
    $('studioPlayBtn').setAttribute('aria-pressed','false');
    window.Axiom0Rooms?.refreshEdges();
  }
  window.addEventListener('blueback-room',()=>{
    expand(false);syncScreen();
    if(!inStudio())stopPattern();
    else status.textContent=BBAudio.enabled?'Tap Play or a pad to hear it.':'Muted. Tap Enable sound.';
  });
  window.addEventListener('blueback-sound',()=>{
    if(!BBAudio.enabled)stopPattern();
    status.textContent=BBAudio.enabled?'Tap a pad to play.':'Muted. Tap Enable sound.';
  });
  document.addEventListener('visibilitychange',()=>{if(document.hidden){stopPattern();status.textContent='Paused. Tap Play to resume.'}});
  $('studioPlayBtn').onclick=()=>{
    if(!BBAudio.enabled)BBAudio.set(true);
    BBAudio.stop();stopPattern();
    if(!ensureAudio())return;
    const groove=[[12,0],[4],[8],[4,2],[12],[12,4],[8,3],[4]];
    let beat=0;
    const step=()=>{groove[beat].forEach(padSound);beat=(beat+1)%groove.length};
    studioPlaying=true;$('studioPlayBtn').setAttribute('aria-pressed','true');
    step();patternTimer=setInterval(step,60000/184);
    window.Axiom0Rooms.refreshEdges();
  };
  $('studioStopBtn').onclick=()=>{stopPattern();BBAudio.stop();status.textContent='Stopped'};
  if (window.Axiom0DealerPortrait) {
      $('dealerImg').src = window.Axiom0DealerPortrait;
      const c1 = $('castDealerImg'); if (c1) c1.src = window.Axiom0DealerPortrait;
      const c2 = $('castDealerImg2'); if (c2) c2.src = window.Axiom0DealerPortrait;
    }
  // ---------- Rack (Howard's RackSlot spec) + signal edges ----------
  const Rack = window.Axiom0Rack;
  const rackSlots = Rack ? Rack.casinoRack() : [];
  const rackStore = Rack ? Rack.createRackStore(rackSlots) : null;
  const rackPresence = Rack ? Rack.createRackPresence({
    userId: 'howard', color: '#fbbf24',
    transport: Rack.createLocalTransport(),
  }) : null;
  const presenceCoalescer = Rack ? Rack.createPresenceCoalescer({
    windowMs: 24,
    emit: (presence) => {
      if (rackPresence) rackPresence.focusSlot(presence.roomId, presence.hoverSlotId);
      renderRack();
    },
  }) : null;
  let selectedSlot = null;
  function renderRack() {
    if (!Rack) return;
    const viewport = $('rackViewport');
    const spacer = $('rackSpacer');
    const win = Rack.visibleWindow(viewport.scrollTop || 0, rackSlots.length);
    spacer.style.height = win.totalHeight + 'px';
    while (spacer.firstChild) spacer.removeChild(spacer.firstChild);
    rackSlots.slice(win.start, win.end).forEach((slot) => {
      const row = document.createElement('button');
      row.type = 'button';
      row.className = 'rack-row state-' + slot.state +
        (selectedSlot && selectedSlot.id === slot.id ? ' selected' : '');
      row.style.transform = 'translate3d(0,' + (slot.unitIndex * Rack.ROW_HEIGHT) + 'px,0)';
      row.style.height = Rack.ROW_HEIGHT + 'px';
      const unit = document.createElement('span');
      unit.className = 'rack-unit';
      unit.textContent = Rack.unitLabel(slot.unitIndex);
      const label = document.createElement('span');
      label.className = 'rack-label';
      label.textContent = slot.label;
      row.appendChild(unit);
      row.appendChild(label);
      const highlights = rackPresence
        ? rackPresence.slotHighlights(slot.roomId, slot.id) : [];
      const primary = Rack.primaryHighlight(highlights);
      if (primary) {
        row.style.borderColor = primary.color;
        row.style.boxShadow = '0 0 0 1px ' + primary.color;
      }
      Rack.presenceDots(highlights, 3).forEach((h) => {
        const dot = document.createElement('span');
        dot.className = 'rack-presence-dot';
        dot.style.backgroundColor = h.color;
        row.appendChild(dot);
      });
      if (slot.state === 'agent-running') {
        const dot = document.createElement('span');
        dot.className = 'rack-dot hot';
        row.appendChild(dot);
      } else if (slot.state === 'error') {
        const dot = document.createElement('span');
        dot.className = 'rack-dot error';
        row.appendChild(dot);
      }
      const fireHover = () => {
        // Guardrail: hover presence coalesced, highlight stays local.
        if (rackStore) rackStore.setHover(slot.id, null);
        if (presenceCoalescer) {
          presenceCoalescer.push({ hoverSlotId: slot.id, roomId: slot.roomId });
        }
      };
      row.addEventListener('pointerenter', fireHover);
      row.addEventListener('pointermove', fireHover);
      row.addEventListener('pointerleave', () => {
        if (rackPresence) rackPresence.clearSlot(slot.roomId, slot.id);
        renderRack();
      });
      row.addEventListener('focus', fireHover);
      row.addEventListener('click', () => {
        // Touch: tap = focus highlight with TTL (no hover on phone).
        if (rackPresence) rackPresence.focusSlot(slot.roomId, slot.id);
        selectedSlot = slot;
        if (rackStore) rackStore.setHighlight(slot.id);
        $('rackNote').textContent = slot.id + ' · room ' + slot.roomId +
          ' · ' + slot.state +
          (slot.agentPulseMs ? ' · agent pulse ' + slot.agentPulseMs + 'ms' : '') +
          '. Local state; Liveblocks key modeled, not wired.';
        renderRack();
      });
      spacer.appendChild(row);
    });
  }
  if (Rack) {
    $('rackViewport').addEventListener('scroll', renderRack);
    renderRack();
    // Guardrail: pause ping/pulse animation outside the viewport,
    // when the document is hidden, or under reduced motion.
    const applyGate = (inViewport) => {
      const gate = Rack.animationGate({
        inViewport,
        documentHidden: document.hidden,
        zoom: 1,
        reducedMotion,
      });
      document.body.classList.toggle('animations-paused', !gate.animate);
      if (!gate.animate) {
        setEdgeActive('edgeFloorTv', false);
        setEdgeActive('edgeFloorStudio', false);
      } else {
        refreshEdges();
      }
    };
    if (typeof IntersectionObserver !== 'undefined') {
      const io = new IntersectionObserver(
        (entries) => applyGate(entries.some((e) => e.isIntersecting)),
        { threshold: 0.05 });
      io.observe($('roomGraph'));
    }
    document.addEventListener('visibilitychange', () => applyGate(true));
  }

  // Signal edges: amber pulse travels only on genuine activity.
  const edgeTimers = {};
  function setEdgeActive(edgeId, on) {
    const svg = $('roomGraph');
    const path = $(edgeId);
    if (!svg || !path) return;
    path.classList.toggle('active', !!on);
    const existing = svg.querySelector('[data-pulse-for="' + edgeId + '"]');
    if (existing) existing.remove();
    if (on && !reducedMotion) {
      const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      circle.setAttribute('r', '4');
      circle.setAttribute('fill', '#fbbf24');
      circle.setAttribute('data-pulse-for', edgeId);
      const motion = document.createElementNS('http://www.w3.org/2000/svg', 'animateMotion');
      motion.setAttribute('dur', '1.4s');
      motion.setAttribute('repeatCount', 'indefinite');
      motion.setAttribute('path', path.getAttribute('d'));
      circle.appendChild(motion);
      svg.appendChild(circle);
    }
  }
  function pulseEdge(edgeId, ms) {
    setEdgeActive(edgeId, true);
    clearTimeout(edgeTimers[edgeId]);
    edgeTimers[edgeId] = setTimeout(() => refreshEdges(), ms || 2800);
  }
  function refreshEdges() {
    // Genuine activity only: TV signal while in the lounge, ELI agent
    // while the studio transport plays, floor agents while on the floor.
    setEdgeActive('edgeFloorTv', currentRoom === 'tv');
    setEdgeActive('edgeFloorStudio', currentRoom === 'studio' && studioPlaying);
  }
  window.Axiom0Rooms = { pulseEdge, refreshEdges, rackSlots, showRoom };

  buildPads();
  showRoom('floor');
})();
