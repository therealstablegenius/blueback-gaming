import {cavern,clamp,animal,aqua,red,gold,steel} from './cave-kit.js';

const offsets=[-2.25,1.65,0,2.4,-2.16,.76,-1.78,2.2,-.24,-2.38,1.47,.2];
const row=i=>9+i*8;
const end=row(offsets.length-1)+4;
const width=1.13;

export default {
  title:'Pillar Run',location:'Cave 05 • Limestone pillars',goal:'Clear 12 gaps',
  brief:'Hold Run and steer through the cyan gaps. Release Run to sidestep. Three hits or 40 seconds and the tiger catches you.',
  radio:'The cat’s right on your trail. Look for the two glowing edges. If the opening shifts, let go of Run and line up.',
  keys:['Left','Run','Right'],
  create(renderer){
    const k=cavern(5,0xf5a151,{travel:true,dist:7.5,y:4.7,aim:.86,halfWidth:4.83});
    const {scene,group,box,stone,rod,glow,pack,shadow,ball}=k;
    const walls=[],player=group(scene,0,0,.42),suit=group(player),legs=[],arms=[];
    let time=0,x=0,travel=0,hits=0,cleared=0,flash=0,result='';
    const tiger=animal(k,true);
    tiger.root.scale.setScalar(1.19);
    tiger.root.rotation.y=Math.PI;
    shadow(player,0,0,1.52,1.52);
    stone(suit,0x294f53,0,.99,0,.69,.98,.48);
    ball(suit,0xf69f32,0,1.58,0,.45,.46,.47);
    box(suit,0x274156,0,1.07,.22,.51,.61,.23);
    for(let j=0;j<2;j++)box(suit,aqua,0,1.16-j*.15,.35,.36,.058,.035,true);
    for(const s of [-1,1]){
      const leg=group(player,s*.135,.73,0);
      rod(leg,steel,[0,0,0],[0,-.33,-.06],.2);
      rod(leg,0x1b2434,[0,-.33,-.06],[0,-.67,.02],.16);
      box(leg,0x171e26,0,-.68,-.07,.205,.125,.34);
      const arm=group(player,s*.31,1.22,0);
      rod(arm,0x315256,[0,0,0],[s*.062,-.35,.03],.17);
      rod(arm,0x1e2738,[s*.062,-.35,.03],[s*.065,-.52,-.22],.15);
      legs.push(pack(leg));arms.push(pack(arm));
    }
    pack(suit);
    const hit=glow(player,red,0,1,.51,5);
    const arrow=box(scene,aqua,0,.04,0,.056,.045,1.8,true);
    for(let j=0;j<5;j++){
      const wall=group(),g=group(wall);
      for(const side of [-1,1]){
        // The colored edges mark the actual collision limits.
        const offset=side*(width+.78);
        for(let l=0;l<6;l++)stone(g,0x6c6159,offset, .58+l*1.05,0,1.55,2.45,1.92).rotation.y=.15*l;
        box(g,0x43454a,side*(width+4.85),1.26,0,6.91,2.52,1.11);
        box(g,steel,side*(width+.125),1.89,.48,.25,3.78,.39);
        box(g,aqua,side*(width+.052),1.92,.72,.104,3.79,.087,true);
        for(let m=0;m<12;m++)box(g,red,side*(width+1.85+.54*m),1.56,.59,.25,.43,.07,true).rotation.z=side*.49;
        glow(wall,aqua,side*width,1.1,.85,2.18,.41);
      }
      box(g,aqua,0,.043,.68,width*2,.035,.145,true);
      pack(g);walls.push(wall);
    }
    function step(dt,c){
      if(result)return;
      time+=dt;flash=Math.max(0,flash-dt);
      x=clamp(x+(Number(!!c.right)-Number(!!c.left))*dt*5.8,-3.5,3.5);
      if(c.action)travel+=dt*4.8;
      while(cleared<offsets.length&&travel>=row(cleared)){
        if(Math.abs(x-offsets[cleared])>width){hits++;flash=.48;k.cue('hit');}else k.cue('radio');
        cleared++;
      }
      if(hits>=3||time>=40)result='lost';else if(travel>=end)result='won';
    }
    function draw(aspect,bass){
      walls.forEach((w,j)=>{
        const i=cleared+j;
        w.visible=i<offsets.length;
        if(w.visible)w.position.set(offsets[i],0,travel-row(i)-.29);
      });
      player.position.x=x;
      player.rotation.z=.04*Math.sin(travel*2.7);
      legs.forEach((leg,j)=>{leg.rotation.x=(j?1:-1)*.66*Math.sin(travel*3.4);arms[j].rotation.x=-leg.rotation.x;});
      arrow.position.set(x,.04,-.81);
      hit.material.opacity=flash*2;
      tiger.root.position.set(x*.53+1.65*Math.sin(.76*time),0,3.24-.71*hits-.012*time);
      tiger.pose(time*10);
      k.render(renderer,aspect,bass,time,travel);
    }
    return {step,draw,dispose:k.dispose,cover(){hits=Math.max(0,hits-1);time=Math.max(0,time-2);return 'Tiger distracted'},status(){
      const d=(offsets[cleared]??x)-x;
      const hint=cleared===offsets.length?'FINISH':Math.abs(d)<width?'RUN':d<0?'GO LEFT':'GO RIGHT';
      return {...k.feedback,lane:x<-1?0:x>1?2:1,hit:flash*1.75,progress:clamp(travel/end,0,1),metric:cleared+' / 12',
        message:(flash?'HIT':hint)+' · '+(3-hits)+' lives · '+Math.ceil(40-time)+'s',result};
    }};
  }
};
