import {cavern,clamp,steel,gold,aqua,red} from './cave-kit.js';

const pads=[2.6,-1.4,3.15,-2.75,.85];
const limits=[.86,.73,.66,.58,.47];
const gravity=9.8,initial=4.52,touchdown=.94;
const duration=Math.sqrt(2*(initial-touchdown)/gravity);

export default {
  title:'The Long Haul',location:'Cave 07 • Supply dock',goal:'Land 5 crates',
  brief:'Steer the overhead crane and drop five crates onto the moving pallet. The small mark predicts landing. Three misses or 60 seconds ends the run.',
  radio:'The crates keep drifting when you let go. Watch the little mark on the floor. Give that pallet some lead.',
  keys:['Left','Drop','Right'],
  create(renderer){
    const k=cavern(7,gold,{aim:2.45,y:4.31,dist:10.4,halfWidth:5.5});
    const {scene,group,box,rod,glow,label,shadow,pack}=k;
    const track=group(),pallet=group(),cargo=group(),hook=group(),ropes=group(hook);
    for(const s of [-1,1]){
      box(track,0x95661d,0,5.62,s*.46,11.4,.41,.18);
      box(track,steel,s*5.23,2.84,0,.43,5.62,1.34);
      rod(track,steel,[s*5.15,4.1,0],[s*3.81,5.58,0],.19);
      box(track,steel,0,.18,s*.69,11,.25,.14);
      box(pallet,0x0b4250,0,.39,s*.76,2.48,.22,.15);
      box(pallet,aqua,0,.45,s*.85,2.44,.079,.065,true);
      box(hook,0x433e38,0,5.65,s*.55,1.32,.63,.17);
      rod(ropes,0x8a8c83,[s*.51,5.39,0],[s*.43,4.9,0],.049);
    }
    for(let j=0;j<25;j++)box(track,0x242833,-4.93+j*.41,5.62,.565,.16,.4,.035).rotation.z=-.54;
    for(let j=0;j<10;j++){
      const x=(j<5?-1:1)*(3.2+(j%2)*1.39);
      box(track,0x375061,x,.58+Math.floor((j%5)/2)*1.12,-4.7,1.33,1.07,1.29);
      box(track,0x172731,x,.62+Math.floor((j%5)/2)*1.12,-4,1.34,.13,.11);
    }
    box(pallet,0x285162,0,.31,0,2.49,.29,1.55);
    box(cargo,0xbd7835,0,0,0,1.2,.96,1.09);
    for(const s of [-1,1]){
      box(cargo,0x252d37,s*.46,0,0,.121,1,1.14);
      box(cargo,0xf6bf59,0,s*.43,0,1.23,.097,1.12);
    }
    label(cargo,'AID',0,0,.562,.76,.38,'#462113','#ffe9ba');
    for(const o of [track,pallet,cargo,hook,ropes])pack(o);
    const landing=box(scene,aqua,0,.047,1.14,1.8,.059,.26,true);
    const marker=box(scene,gold,0,.082,1.44,.19,.081,.48,true);
    const shade=shadow(scene,0,0,2,1.45),light=glow(scene,aqua,0,.55,.97,2);
    let time=0,x=0,v=0,dropped=-1,crane=0,rest=0,hits=0,miss=0,success=false,result='',lastPad=pads[0];
    const round=()=>Math.min(4,hits);
    function pad(t){
      const i=round();
      return pads[i]+[.26,.71,.58,.98,1.49][i]*Math.sin(t*(.93+.16*i));
    }
    function step(dt,c){
      if(result)return;
      time+=dt;
      if(time>=60){result='lost';return;}
      if(rest>0){
        rest-=dt;
        if(rest<=0){x=crane;v=0;dropped=-1;}
      }else if(dropped<0){
        const dir=Number(!!c.right)-Number(!!c.left);
        v=clamp(v+dir*dt*9.5,-4.7,4.7)*Math.exp(-(dir?.56:7)*dt);
        x=clamp(x+dt*v,-4.28,4.28);
        if(Math.abs(x)>=4.28)v=0;
        crane=x;
        if(c.pressAction){dropped=0;k.cue('pulse');}
      }else{
        const delta=Math.min(dt,duration-dropped);
        dropped+=delta;x+=v*delta;
        if(dropped>=duration){
          lastPad=pad(time);
          success=Math.abs(x-lastPad)<=limits[round()];
          if(success){hits++;k.cue('radio');}else {miss++;k.cue('hit');}
          rest=.88;
          if(hits===5)result='won';else if(miss===3)result='lost';
        }
      }
    }
    function aligned(){
      const dt=duration-Math.max(0,dropped);
      return Math.abs(x+v*dt-pad(time+dt))<=limits[round()];
    }
    function draw(aspect,bass){
      const target=rest>0?lastPad:pad(time);
      hook.position.x=crane;
      ropes.visible=dropped<0;
      cargo.position.set(x,dropped<0?initial:initial-.5*gravity*dropped*dropped,0);
      pallet.position.x=target;
      landing.position.x=target;
      landing.scale.x=limits[round()]*2;
      light.position.x=target;
      light.material.color.set(rest>0&&!success?red:aqua);
      marker.position.x=x+v*(duration-Math.max(0,dropped));
      marker.material=k.material(aligned()?aqua:gold,true);
      shade.position.x=x;
      k.render(renderer,aspect,bass,time);
    }
    return {step,draw,dispose:k.dispose,cover(){miss=Math.max(0,miss-1);return 'Cargo net repaired'},status(){
      const cue=rest>0?(success?'DELIVERED':'MISSED'):dropped>=0?'IN FLIGHT':aligned()?'DROP NOW':'AIM FOR CYAN';
      return {...k.feedback,lane:x<-1?0:x>1?2:1,progress:hits/5,metric:hits+' / 5',
        message:cue+' · '+miss+' / 3 misses · '+Math.ceil(60-time)+'s',result};
    }};
  }
};
