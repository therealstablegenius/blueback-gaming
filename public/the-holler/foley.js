/* Scene-specific 3D sound sources. Original non-musical procedural Foley;
 * generated cinematic soundscape is a separate layer. */
export const worldFoley={
 street:[['rain','rain striking pavement',8,4,-4,4.4],['transformer','a faulty streetlamp',-7,5,-12,7.3]],
 road:[['rain','rain across the road',-6,3,-4,3.5],['wind','wind across the dead street',7,3,-18,6.2]],
 sedan:[['rain','drizzle on metal roof',0,2,-10,3.3],['creak','old car settling',-3,1,-5,8.0]],
 bluff:[['rain','freezing drizzle',-6,4,-7,3.1],['wind','air from cave mouth',0,2,-25,7.4]],
 shack:[['rain','tin roof rainfall',-7,3,-8,3.0],['creak','corrugated iron flexing',7,1,-14,6.3]],
 tunnel:[['drip','limestone drip',-5,3,-8,4.5],['stone','small stone dislodged',5,4,-19,7.3]],
 caveasset:[['drip','distant cavern droplets',-5,5,-10,5.3],['wind','deep-cave air pressure',5,3,-22,7.7]],
 altar:[['drip','tar droplets off altar',2,2,-15,5.1],['chain','loose chain near altar',-5,2,-18,8.3]],
 gate:[['chain','gate chain links',-2,3,-18,5.0],['stone','limestone moving',5,2,-17,9.0]],
 cell:[['chain','a chain beyond the bars',5,1,-12,6.0],['drip','water behind the cell',-6,3,-19,4.6]],
 throne:[['fire','burning oil drums',-5,2,-12,3.2],['chain','chains at the throne',5,1,-17,6.5]],
 dungeon:[['chain','hanging iron',-4,4,-9,4.6],['creak','a cage turning',5,3,-16,6.9]],
 cathedral:[['fire','hanging lantern flame',-6,4,-17,3.6],['chain','echoing chains overhead',5,5,-12,6.9]],
 market:[['creak','counter boards',-6,2,-11,5.4],['coin','coins moving in darkness',4,1,-15,6.6]],
 rail:[['chain','metal on rusty rail',-3,1,-17,5.7],['stone','grit on rail sleepers',5,1,-10,6.9]],
 vault:[['coin','a coin rolling',2,1,-15,4.1],['chain','vault lock moving',-5,2,-20,7.4]],
 banquet:[['creak','table legs flexing',-4,1,-13,6.5],['drip','liquid at an empty setting',3,1,-19,5.1]],
 flood:[['water','flow against metal',-6,0,-8,3.2],['fire','oil drum hiss',5,2,-17,6.0]],
 freezer:[['transformer','failing cold-room motor',-6,3,-15,4.8],['stone','ice cracking',5,1,-10,6.1]],
 sewer:[['water','water below grate',-6,.4,-12,3.3],['scrape','something behind the wall',6,1,-20,6.7]],
 lake:[['water','black water lapping',-6,.3,-9,3.6],['drip','droplet from high rock',4,4,-19,5.5]],
 motel:[['transformer','fluorescent fixture',-6,2,-7,4.5],['creak','door on its hinge',6,1,-13,6.9]],
 mirror:[['scrape','glass under pressure',-6,2,-14,4.8],['creak','reflection moving out of time',5,2,-21,7.1]],
 forge:[['fire','furnace embers',-5,2,-12,3.4],['chain','metal cooling',5,3,-21,6]],
 bridge:[['fire','heat from below bridge',-6,1,-13,4],['creak','plank bend',5,1,-16,6]],
 house:[['creak','unseen wooden floor',-5,1,-13,4.9],['transformer','old wiring',4,3,-19,6.7]],
};
const heroCues=[
['water','Tire spray moving across Westport'],['creak','Glovebox latch and vinyl seat'],['wind','A gust from the Holler entrance'],['scrape','The stray shifts near the damp mattresses'],['drip','Dark drops beside the torn sneaker'],['chain','Satan rises, heavy iron swings'],
['drip','A drop of black liquid into the cup'],['coin','One iron lock responds'],['scrape','Watcher circles behind the wall'],['coin','Wallet and loose change'],['chain','Broken key scrapes along the rail'],['coin','A vault full of rattling offerings'],
['creak','The empty chair moves'],['water','Greasy sluice pushes open'],['stone','Frost cracks across the pantry'],['scrape','Rats retreat behind the grate'],['water','Drowned lantern breaks the surface'],['creak','The table moves without hands'],
['transformer','A phone rings as electricity falters'],['scrape','Mirror flexes in the motel'],['wind','Engine air in the impossible street'],['chain','Names echo against the iron'],['drip','The cup is offered again'],['scrape','A double matches your footsteps'],
['chain','Three locks rattle'],['stone','Bone gate opens'],['chain','Chains shift above your head'],['creak','The prison door moves'],['drip','A lamp reveals a cave pool'],['chain','The keeper drags a chain'],
['fire','Air pulls into the furnace'],['creak','A plank creaks over the heat'],['stone','Cracked ceramic fragment'],['fire','Six flames wake in sequence'],['scrape','A captive moves against the wall'],['chain','Warden approaches through sparks'],
['water','Wheel spray returns'],['transformer','Streetlights hum into emptiness'],['creak','The house door slowly opens'],['scrape','Movement at a motel window'],['scrape','The stray crosses wet gravel'],['creak','Sedan door opens on its own'],
['coin','The first seal answers'],['water','Something moves beneath the pool'],['fire','The second seal begins to burn'],['wind','The deep cave closes around you'],['stone','The third seal grinds into place'],['chain','The last chain grows taut'],
['drip','Tar falls from the throne'],['stone','Cave ceiling sheds rubble'],['chain','Sarah shifts against the cell wall'],['drip','Three fragments answer softly'],['coin','The last marks speak through metal'],['chain','The final chain crashes to stone']
];
export function foleyFor(scene){
 const base=(worldFoley[scene.world]||worldFoley.tunnel).map(([kind,label,x,y,z,cadence])=>({kind,label,x,y,z,cadence}));
 const [kind,label]=heroCues[scene.id-1]||['drip','Distant droplets'];base.push({kind,label,x:(scene.id%2?2:-2),y:1.3,z:-16.3,cadence:7.8+(scene.id%4)*.8});
 return base;
}
export const cueMap=heroCues.map(([kind,label],i)=>({id:i+1,kind,label}));
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const bank={rain:[.40,1600,.10],water:[.65,680,.13],transformer:[.7,220,.10],creak:[.5,430,.16],drip:[.23,1900,.16],chain:[.49,2300,.19],stone:[.32,570,.18],wind:[.72,270,.12],fire:[.44,2200,.13],coin:[.34,3500,.16],scrape:[.44,1400,.14],step:[.18,600,.12],mud:[.27,480,.15],attack:[.23,200,.24],gate:[.43,1200,.18],flash:[.065,3100,.12],dodge:[.13,700,.11]};
export class FearAudioBus{
 constructor(ctx){this.ctx=ctx;this.input=ctx.createGain();this.input.channelCount=2;const split=ctx.createChannelSplitter(2),merge=ctx.createChannelMerger(2);this.input.connect(split);this.direct=[ctx.createGain(),ctx.createGain()];this.cross=[ctx.createGain(),ctx.createGain()];for(let i=0;i<2;i++){split.connect(this.direct[i],i);this.direct[i].connect(merge,0,i);split.connect(this.cross[i],i);this.cross[i].connect(merge,0,1-i)}
 this.filter=ctx.createBiquadFilter();this.filter.type='lowpass';merge.connect(this.filter);this.filter.connect(ctx.destination);this.setDread(0)}
 setDread(dread){let d=clamp(dread,0,1),width=1-.65*d*d,t=this.ctx.currentTime;for(let i=0;i<2;i++){this.direct[i].gain.setTargetAtTime((1+width)/2,t,.24);this.cross[i].gain.setTargetAtTime((1-width)/2,t,.24)}this.filter.frequency.setTargetAtTime(15000-10500*d*d,t,.24);this.dread=d}
}
export class SpatialFoley {
 constructor(ctx,out){this.ctx=ctx;this.output=out;this.gain=ctx.createGain();this.gain.gain.value=.63;this.gain.connect(out);this.wet=ctx.createGain();this.wetLevel=.09;this.wet.gain.value=.09;this.wet.connect(out);this.convolver=ctx.createConvolver();let impulse=ctx.createBuffer(2,Math.floor(ctx.sampleRate*1.6),ctx.sampleRate);for(let c=0;c<2;c++){const a=impulse.getChannelData(c);for(let i=0;i<a.length;i++)a[i]=(Math.random()*2-1)*Math.pow(1-i/a.length,3)*.4}this.convolver.buffer=impulse;this.convolver.connect(this.wet);this.cues=[];this.buffers=new Map();this.active=new Set();this.enabled=true;this.world=null;this.emitted=0}
 configure(scene,map){for(const node of this.active){try{node.stop()}catch{}}this.active.clear();this.world=scene.world;let now=this.ctx.currentTime;this.cues=foleyFor(scene).map((c,i)=>({...c,due:now+1.1+i*1.8}));if(map){const p=map.start.point;this.cues.forEach((c,i)=>{c.x=p.x+(i%2?-8:8);c.z=p.z-8-i*4})}this.wetLevel=['cathedral','caveasset','throne'].includes(scene.world)?.30:['street','road','sedan','bluff','shack'].includes(scene.world)?.025:.15;this.wet.gain.setTargetAtTime(this.enabled?this.wetLevel:0,now,.3)}
 setEnabled(on){this.enabled=on;this.gain.gain.setTargetAtTime(on?.63:0,this.ctx.currentTime,.08);this.wet.gain.setTargetAtTime(on?this.wetLevel:0,this.ctx.currentTime,.08)}
 sample(kind){if(this.buffers.has(kind))return this.buffers.get(kind);const [duration,freq,volume]=bank[kind]||bank.step,c=this.ctx,n=Math.round(duration*c.sampleRate),b=c.createBuffer(1,n,c.sampleRate),a=b.getChannelData(0),harmonic=['transformer','chain','coin','drip','gate'].includes(kind);
 for(let i=0;i<n;i++){const t=i/n,tt=i/c.sampleRate;let env=Math.pow(1-t,kind==='chain'||kind==='coin'?1.5:2.3)*Math.min(1,t/.02);let noise=Math.random()*2-1;let reson=harmonic?(Math.sin(tt*freq*2*Math.PI)+.35*Math.sin(tt*freq*1.414*2*Math.PI))*.18:0;let pulse=kind==='fire'?(Math.random()>.965?2:.3):kind==='rain'?.45+Math.random()*.7:1;a[i]=clamp((noise*.45*pulse+reson)*env*volume,-.5,.5)}
 this.buffers.set(kind,b);return b}
 event(kind,p,volume=1){if(!this.enabled||this.active.size>=8)return;let c=this.ctx,src=c.createBufferSource(),f=c.createBiquadFilter(),panner=c.createPanner(),gain=c.createGain();src.buffer=this.sample(kind);f.type='lowpass';f.frequency.value=(bank[kind]||bank.step)[1]*1.9;panner.panningModel='HRTF';panner.distanceModel='inverse';panner.refDistance=2.5;panner.maxDistance=45;panner.rolloffFactor=.82;panner.positionX.value=p.x;panner.positionY.value=p.y;panner.positionZ.value=p.z;gain.gain.value=clamp(volume,0,1.4);src.connect(f).connect(gain).connect(panner);panner.connect(this.gain);panner.connect(this.convolver);this.active.add(src);src.onended=()=>{this.active.delete(src);src.disconnect();f.disconnect();gain.disconnect();panner.disconnect()};src.start();this.emitted++}
 tick(camera,active=true,map=null){const c=this.ctx,L=c.listener,p=camera.position,d=camera.getWorldDirection(camera.position.clone()),now=c.currentTime;if(L.positionX){L.positionX.setValueAtTime(p.x,now);L.positionY.setValueAtTime(p.y,now);L.positionZ.setValueAtTime(p.z,now);L.forwardX.setValueAtTime(d.x,now);L.forwardY.setValueAtTime(d.y,now);L.forwardZ.setValueAtTime(d.z,now);L.upX.setValueAtTime(0,now);L.upY.setValueAtTime(1,now);L.upZ.setValueAtTime(0,now)}else {L.setPosition(p.x,p.y,p.z);L.setOrientation(d.x,d.y,d.z,0,1,0)}
 if(!active||!this.enabled)return;
 for(const cue of this.cues){if(now>=cue.due){let src=cue;if(map)src={x:p.x+(cue.x>map.start.point.x?7:-7),y:cue.y,z:p.z-6};this.event(cue.kind,src,.7);cue.due=now+cue.cadence*(.7+Math.random()*.6)}}}
}
