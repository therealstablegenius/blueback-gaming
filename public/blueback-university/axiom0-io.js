// Blueback University medical labs. No global monkey-patches or microphone requests at page load.
(() => {
  'use strict';
  if (globalThis.BBAxiom) return;
  const root = new URL('.', document.currentScript.src);
  const AudioCtx = globalThis.AudioContext || globalThis.webkitAudioContext;
  const paths = new WeakMap(), registered = new WeakSet();
  let main, compiled, panel, q, mic, request = 0, busy = false, clip, playback;
  let mode = 'Ready for a sound check', fallback = false;
  const levels = {out:{frames:0, peak:0, repairs:0}, in:{frames:0, peak:0, repairs:0}};
  function show(text) { if (panel) q('notice').textContent = text; }
  function paint(path) {
    if (!panel?.open) return;
    const v = levels[path];
    q(path).value = Math.sqrt(v.peak);
    const dB = v.peak < .00001 ? 'Quiet' : (20 * Math.log10(v.peak)).toFixed(1) + ' dBFS';
    q(path+'-level').textContent = dB + ' · ' + v.frames.toLocaleString() + ' frames processed';
    if (path === 'out') q('mode').textContent = mode;
  }
  function update(path, data) {
    const v = levels[path];
    v.frames += data.frames;
    v.repairs += data.repaired;
    v.peak = data.peak;
    if (path === 'out' && !fallback) mode = 'AXIOM0 processing active';
    paint(path);
    clearTimeout(v.clear);
    v.clear = setTimeout(()=>{v.peak=0;paint(path)},300);
  }
  function moduleForAudio() {
    if (!compiled) compiled = fetch(new URL('axiom0.wasm',root))
      .then(r=>{if(!r.ok) throw Error('DSP not available');return r.arrayBuffer()})
      .then(bytes=>WebAssembly.compile(bytes)).catch(e=>{compiled=null;throw e});
    return compiled;
  }
  function worklet(ctx, module, input) {
    const n = input ? 1 : 2;
    const node = new AudioWorkletNode(ctx,'blueback-axiom0',{
      numberOfInputs:1,numberOfOutputs:1,outputChannelCount:[n],
      channelCount:n,channelCountMode:'explicit',processorOptions:{module,input}
    });
    node.port.onmessage = e=>update(input?'in':'out',e.data);
    return node;
  }
  function route(ctx) {
    if (paths.has(ctx)) return paths.get(ctx);
    const bus=ctx.createGain();
    const path={bus, ready:null, dsp:null, module:null};
    paths.set(ctx,path);
    // Retain normal playback during startup, including unsupported browsers.
    bus.connect(ctx.destination);
    const restore = () => {
      if (ctx.state==='closed') return;
      bus.disconnect();
      path.dsp?.disconnect();
      path.dsp=null;
      bus.connect(ctx.destination);
      fallback=true;
      mode='Direct playback · AXIOM0 unavailable on this path';
      paint('out');
      if (ctx===main) stopMic();
    };
    path.ready=(async()=>{
      if (!ctx.audioWorklet || !globalThis.AudioWorkletNode || !globalThis.WebAssembly)
        throw Error('Audio processing unavailable');
      const [module] = await Promise.all([moduleForAudio(),ctx.audioWorklet.addModule(new URL('axiom0-worklet.js',root))]);
      if (ctx.state==='closed') return false;
      const dsp=worklet(ctx,module,false);
      dsp.onprocessorerror=restore;
      path.dsp=dsp;
      path.module=module;
      dsp.connect(ctx.destination);
      bus.disconnect(ctx.destination);
      bus.connect(dsp);
      if (!fallback) mode='AXIOM0 ready · '+(ctx.sampleRate/1000)+' kHz';
      paint('out');
      return true;
    })().catch(()=>{restore();return false});
    return path;
  }
  // For a lab's existing Web Audio generator. Its mute and volume controls still apply.
  function output(ctx) {
    try { return route(ctx).bus; } catch { return ctx.destination; }
  }
  function activate() {
    if (!AudioCtx) return null;
    try {
      if (!main || main.state==='closed') main=new AudioCtx({latencyHint:'interactive'});
      if (main.state!=='running') main.resume().catch(()=>show('Press Test output to enable audio.'));
      return route(main);
    } catch {return null}
  }
  // Register local media only. A native voice supplied by the operating system has no PCM output here.
  function bind(audio) {
    if (!audio || registered.has(audio)) return audio;
    registered.add(audio);
    let connected=false;
    const attach=()=>{
      const path=activate();
      if (!path || connected) return;
      try {
        const node=main.createMediaElementSource(audio);
        node.connect(path.bus);
        connected=true;
      } catch {
        mode='Direct playback · native media path';fallback=true;paint('out');
      }
    };
    audio.addEventListener('play', attach);
    audio.addEventListener('pointerdown',attach,{passive:true});
    return audio;
  }
  function initMedia() {
    if(!AudioCtx) return;
    // Start the graph inside the user gesture, before the media play event fires.
    for(const e of ['pointerdown','keydown','click']) document.addEventListener(e,()=>{
      if(!main || main.state!=='running') activate();
    },{capture:true,passive:true});
    for(const audio of document.querySelectorAll('audio:not([data-radio])')) bind(audio);
  }
  function stopPlay() {
    if(playback){try{playback.stop()}catch{} playback=null}
  }
  function stopMic() {
    request++;
    busy=false;
    const m=mic;mic=null;
    if(m){
      m.stream.getTracks().forEach(t=>t.stop());
      m.source.disconnect();
      clearTimeout(m.timer);
      if(m.rec && m.rec.state!=='inactive'){try{m.rec.stop()}catch{}}
      m.destination?.stream.getTracks().forEach(t=>t.stop());
      m.dsp.port.postMessage('close');
      m.dsp.disconnect();
      m.mute.disconnect();
    }
    levels.in.peak=0;paint('in');
    if(panel){
      q('mic').textContent='Start microphone';
      q('mic').setAttribute('aria-pressed','false');
      q('record').disabled=true;
    }
  }
  function clearAudio() {
    stopPlay();stopMic();clip=null;
    if(panel){q('replay').disabled=true;show('Microphone off. No audio saved.')}
  }
  async function toggleMic() {
    if(mic||busy){stopMic();show('Microphone off.');return}
    stopPlay();
    const id=++request;busy=true;
    q('mic').textContent='Cancel';show('Preparing the microphone…');
    let stream,source,dsp,mute;
    try {
      const path=activate();
      if (!path || !await path.ready || !path.dsp || !navigator.mediaDevices?.getUserMedia)
        throw Error('unsupported');
      if(id!==request||!panel.open||document.hidden)return;
      stream=await navigator.mediaDevices.getUserMedia({audio:{channelCount:1,echoCancellation:true},video:false});
      if(id!==request||!panel.open||document.hidden){stream.getTracks().forEach(t=>t.stop());return}
      source=main.createMediaStreamSource(stream);
      dsp=worklet(main,path.module,true);
      mute=main.createGain();mute.gain.value=0;
      source.connect(dsp);dsp.connect(mute);mute.connect(main.destination);
      const ended=()=>{if(mic?.stream===stream){stopMic();show('Input disconnected. Microphone off.')}};
      stream.getAudioTracks()[0].addEventListener('ended',ended,{once:true});
      dsp.onprocessorerror=ended;
      mic={stream,source,dsp,mute};
      busy=false;
      q('mic').textContent='Stop microphone';q('mic').setAttribute('aria-pressed','true');
      q('record').disabled=!globalThis.MediaRecorder;
      show('Microphone on · local level check. No live speaker feed.');
    } catch(e) {
      stream?.getTracks().forEach(t=>t.stop());
      source?.disconnect();dsp?.disconnect();mute?.disconnect();
      if(id===request){
        stopMic();
        show(e.name==='NotAllowedError'?'Microphone permission was denied. Playback is still available.':
          'Input unavailable. Use a secure page with a connected microphone and Web Audio support.');
      }
    }
  }
  function record() {
    if(!mic || mic.rec || !globalThis.MediaRecorder) return;
    const m=mic, ticket=request;
    const close=()=>{if(m.rec){const r=m.rec;m.rec=null;if(r.state!=='inactive')r.stop()}};
    try {
      stopPlay();clip=null;
      const destination=main.createMediaStreamDestination();
      m.destination=destination;
      m.dsp.connect(destination);
      const recorder=m.rec=new MediaRecorder(destination.stream);
      q('record').disabled=q('replay').disabled=true;
      const chunks=[];
      recorder.ondataavailable=ev=>{if(ev.data.size && ticket===request)chunks.push(ev.data)};
      recorder.onstop=async()=>{
        destination.stream.getTracks().forEach(t=>t.stop());
        if(ticket!==request || !panel.open)return;
        stopMic();
        const previous=request;
        try{
          const decoded=await main.decodeAudioData(await new Blob(chunks,{type:recorder.mimeType}).arrayBuffer());
          if(previous!==request||!panel.open)return;
          clip=decoded;
          q('replay').disabled=false;
          show('Microphone off. Replay your processed sample or close to discard it.');
        }catch{if(previous===request)show('This browser could not decode the sample. Microphone off.')}
      };
      recorder.onerror=()=>{if(ticket===request){stopMic();show('Recording stopped. Microphone off.')}};
      recorder.start();
      show('Recording five seconds in memory. Stop the microphone to cancel.');
      m.timer=setTimeout(close,5000);
    }catch{stopMic();show('Recording unavailable. Microphone off.')}
  }
  async function play(test) {
    if(!test&&!clip)return;
    stopMic();stopPlay();
    const id=request;
    const path=activate();
    if(!path){show('Web Audio unavailable.');return}
    await path.ready;
    if(id!==request||!panel.open)return;
    const now=main.currentTime;
    if(test) {
      const osc=main.createOscillator(),g=main.createGain();
      g.gain.setValueAtTime(0,now);
      g.gain.linearRampToValueAtTime(.055,now+.035);
      g.gain.linearRampToValueAtTime(0,now+.48);
      osc.frequency.value=520;
      osc.connect(g).connect(path.bus);
      playback=osc;osc.start();osc.stop(now+.50);
      show(path.dsp?'Test tone routed through AXIOM0.':'Playing direct test tone. AXIOM0 unavailable.');
    }else{
      const player=main.createBufferSource();player.buffer=clip;
      player.connect(path.bus);playback=player;player.start();
      show(path.dsp?'Replaying through AXIOM0.':'Replaying through direct audio.');
    }
  }
  function mount() {
    initMedia();
    const anchor=document.querySelector('#sister, #narrator, #aloud, #snd, #speak, #listen, [data-io-anchor]');
    const open=document.createElement('button');
    open.type='button';open.className='bb-io-open';open.textContent='AXIOM0';
    open.setAttribute('aria-label','AXIOM0 audio settings');open.setAttribute('aria-haspopup','dialog');
    if(anchor?.matches('#sister, [data-io-anchor]'))anchor.append(open);
    else if(anchor)anchor.after(open);
    else document.querySelector('header')?.append(open);
    panel=document.createElement('dialog');panel.id='bb-io';
    panel.setAttribute('aria-labelledby','bb-io-title');
    panel.innerHTML=`<div class="bb-io-head"><h2 id="bb-io-title">AXIOM0 Audio</h2><button type="button" data-bb="close">Close</button></div>
      <div class="bb-channel"><h3>Speaker output</h3>
      <div data-bb="mode" class="bb-reading"></div>
      <meter min="0" max="1" value="0" data-bb="out" aria-label="Processed output level"></meter>
      <div class="bb-reading" data-bb="out-level"></div>
      <div class="bb-io-row"><button type="button" data-bb="test">Test output</button></div>
      <p>Recorded lessons and simulator sounds use AXIOM0. Your device handles built-in speech separately.</p></div>
      <div class="bb-channel"><h3>Microphone input</h3>
      <meter min="0" max="1" value="0" data-bb="in" aria-label="Processed microphone level"></meter>
      <div class="bb-reading" data-bb="in-level"></div>
      <div class="bb-io-row"><button type="button" aria-pressed="false" data-bb="mic">Start microphone</button>
      <button type="button" disabled data-bb="record">Record 5 seconds</button>
      <button type="button" disabled data-bb="replay">Replay</button></div>
      <p>Use the meter to check your level. Recording is optional. Audio stays in memory on this device until you close this window. Use fictional cases only.</p></div>
      <div data-bb="notice" role="status">Microphone off.</div>`;
    document.body.append(panel);
    q=id=>panel.querySelector('[data-bb="'+id+'"]');
    open.onclick=()=>{panel.showModal();activate();paint('out');paint('in')};
    q('close').onclick=()=>{clearAudio();panel.close()};
    q('test').onclick=()=>play(true);
    q('mic').onclick=toggleMic;
    q('record').onclick=record;
    q('replay').onclick=()=>play(false);
    panel.addEventListener('close',clearAudio);
    panel.addEventListener('cancel',clearAudio);
    document.addEventListener('visibilitychange',()=>{if(document.hidden)clearAudio()});
    window.addEventListener('pagehide',clearAudio);
  }
  globalThis.BBAxiom=Object.freeze({output,bind});
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',mount,{once:true});
  else mount();
})();
