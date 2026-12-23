// User-activated Web Audio. The visual channel follows actual 40–120 Hz energy.
// All signals are synthesized locally. Missing speech voices leave captions intact.
export function soundtrack(){
  let ctx,bus,analyser,bins,beat=0,off=false,active=false;
  function tone(from,to,duration,volume,kind='sine',delay=0,pan=0){
    if(!ctx||off)return;
    const t=ctx.currentTime+delay,g=ctx.createGain(),o=ctx.createOscillator();
    o.type=kind;o.frequency.setValueAtTime(from,t);
    o.frequency.exponentialRampToValueAtTime(to,t+duration);
    g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(volume,t+.016);
    g.gain.exponentialRampToValueAtTime(.0001,t+duration);
    o.connect(g);
    if(pan && ctx.createStereoPanner){
      const channel=ctx.createStereoPanner();channel.pan.value=pan;
      g.connect(channel);channel.connect(bus);
    }else g.connect(bus);
    o.start(t);o.stop(t+duration+.02);
  }
  function cue(id){
    if(!ctx||off||!id)return;
    // Synthesized cues for the Dry Wash at Dusk event names.
    if(id.includes('snake')){
      for(let i=0;i<16;i++)tone((2900+i%3*560)*.94,940,.055,.026,'sawtooth',i*.037);
    }else if(id.includes('coyote')){
      tone(465,1120,.19,.056,'triangle',0,-.35);tone(1150,490,.32,.07,'triangle',.129,-.35);
      tone(370,204,.18,.043,'sawtooth',.56,-.35);
    }else if(id.includes('wings')){
      for(let i=0;i<4;i++)tone(330,58,.18,.052,'triangle',i*.136,.42);
    }else if(id.includes('crow')){
      for(let i=0;i<2;i++)tone(690*1.03,380*1.03,.29,.038,'sawtooth',i*.42,.42);
    }else if(id.includes('frog')){
      for(let j=0;j<2;j++)for(let i=0;i<6;i++)tone(196*.96,88*.96,.078,.076,'triangle',i*.041+.4*j);
    }else if(id==='rotor'){
      for(let j=0;j<50;j++)tone(96+j*.2,38,.114,.105*(1-j/51),'triangle',j*.081);
    }else if(id==='knock'){
      for(const d of [0,.16,.32,1.02,1.2])tone(d<1?266:414,86,.107,.116,'triangle',d,d<1?-.22:.26);
    }else if(id==='arrow')tone(1160,115,.155,.07,'triangle');
    else if(id==='pulse')tone(740,44,.65,.15,'triangle');
    else if(id==='radio'||id==='won'){
      [440,660,880,1320].slice(0,id==='won'?4:2).forEach((f,i)=>tone(f,f,.37,.095,'sine',i*.105));
    }else if(id==='hit'||id==='lost')tone(174,34,.64,.15,'sawtooth');
    else tone(250,120,.12,.05,'triangle');
  }
  function stop(){active=false;window.speechSynthesis?.cancel();if(ctx)ctx.suspend().catch(()=>{})}
  function play(line){
    if(off)return;
    try{
      if(!ctx){
        ctx=new (window.AudioContext||window.webkitAudioContext)();
        bus=ctx.createGain();bus.gain.value=.65;analyser=ctx.createAnalyser();analyser.fftSize=2048;
        bins=new Uint8Array(analyser.frequencyBinCount);
        bus.connect(analyser);analyser.connect(ctx.destination);
        const n=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate),samples=n.getChannelData(0);
        for(let j=0;j<samples.length;j++)samples[j]=Math.random()*.04-.02;
        const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter();
        filter.type='bandpass';filter.frequency.value=820;source.buffer=n;source.loop=true;
        source.connect(filter);filter.connect(bus);source.start();
      }
      active=true;ctx.resume().catch(()=>{});beat=0;
      if(line&&window.speechSynthesis&&window.SpeechSynthesisUtterance){
        const radio=new SpeechSynthesisUtterance(line);radio.lang='en-US';radio.pitch=.74;radio.rate=1;radio.volume=.68;
        window.speechSynthesis.cancel();window.speechSynthesis.speak(radio);
      }
    }catch{/* A blocked audio device must not prevent play. */}
  }
  function sample(){
    if(!active||off||!analyser)return 0;
    if(ctx.currentTime>=beat){
      beat=ctx.currentTime+1.13;tone(99,47,.6,.18);tone(81,56,.35,.14,'sine',.29);
      tone(149,106,.95,.045,'triangle');
    }
    analyser.getByteFrequencyData(bins);
    const width=ctx.sampleRate/analyser.fftSize;
    let sum=0,n=0;for(let i=Math.ceil(40/width);i*width<=120;i++){sum+=bins[i];n++}
    return sum/(255*Math.max(1,n));
  }
  return {play,stop,cue,sample,mute(v){off=v;if(v)stop()}};
}
