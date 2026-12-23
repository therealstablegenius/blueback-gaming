import {cavern,move,lanes,aqua,red,gold,steel} from './cave-kit.js';

export default {
  title:'Flood Control',location:'Cave 06 • Pump vault',goal:'Point all valves up',
  brief:'Point all arrows up on three panels in 60 seconds. Turn rotates your valve and its right neighbor clockwise.',
  radio:'Start on the left. Lock that arrow at twelve o’clock, then work your way across. The last wheel turns alone.',
  keys:['Left','Turn','Right'],
  create(renderer){
    const k=cavern(6,0x39cfe2,{water:true,aim:2.2,y:3.8}),{scene,group,box,ring,rod,cylinder,glow,label,pack}=k;
    const banks=[[2,3,2],[1,3,1],[3,1,3]];
    const valves=[],state=[...banks[0]],angles=state.map(v=>-v*Math.PI/2),destination=[...angles];
    let selected=0,time=0,moves=0,bank=0,interlock=0,result='';
    const fixed=group();
    for(let n=0;n<7;n++)box(fixed,n%2?0x2b404a:0x324953,0,.49+n*.95,-2,11.2,.89,.34);
    for(const s of [-1,1])rod(fixed,0xa05a2a,[s*5.1,.1,-1.4],[s*5.1,6.7,-1.4],.33);
    pack(fixed);
    const indicators=banks.map((_,i)=>{
      const root=group(scene,(i-1)*1.56,5.31,-1.13);
      box(root,0x152432,0,0,0,1.45,.44,.35);
      return box(root,steel,0,0,.2,1.25,.25,.05,true);
    });
    for(let i=0;i<3;i++){
      const root=group(scene,(i-1)*3.17,2.48,0);
      const base=group(root),wheel=group(root);
      cylinder(base,0x7e4a39,0,-1,-.68,.84,4.58,.84);
      for(let n=0;n<3;n++)cylinder(base,steel,0,-1.45+n*1.4,-.68,1,.18,1);
      cylinder(base,0x182632,0,0,-.32,2.29,.49,2.29).rotation.x=Math.PI/2;
      ring(base,steel,0,0,-.11,1.12,.15);
      label(base,lanes[i],0,1.79,.1,1.65,.46);
      for(let j=0;j<12;j++){
        const a=j*Math.PI/6;
        box(base,j?0x7b8791:aqua,Math.sin(a)*1.11,Math.cos(a)*1.11,.065,j?.066:.2,.14,.085,true).rotation.z=-a;
      }
      ring(wheel,0xaf5337,0,0,.07,.86,.107);
      for(let j=0;j<3;j++)box(wheel,0xcb5936,0,0,.068,.115,1.74,.11).rotation.z=j*Math.PI/3;
      cylinder(wheel,steel,0,0,.135,.47,.32,.47).rotation.x=Math.PI/2;
      box(wheel,0xfff7dd,0,.39,.34,.124,1.05,.066,true);
      for(const s of [-1,1])box(wheel,0xfff7dd,s*.15,.79,.34,.116,.46,.069,true).rotation.z=s*.8;
      pack(base);pack(wheel);
      const pick=ring(root,gold,0,0,.15,1.32,.047,true);
      const lamp=glow(root,aqua,0,1.09,.17,1.65,.84);
      const ready=ring(root,aqua,0,0,.16,1.02,.04,true);
      valves.push({wheel,pick,lamp,ready});
    }
    const alarm=glow(scene,red,0,4.95,-1.37,4);
    const count=()=>state.filter(v=>v===0).length;
    function step(dt,c){
      if(result)return;
      time+=dt;
      if(time>=60){result='lost';return;}
      if(interlock>0){
        interlock-=dt;
        if(interlock<=0){
          selected=0;
          state.splice(0,3,...banks[bank]);
          for(let i=0;i<3;i++)angles[i]=destination[i]=-state[i]*Math.PI/2;
        }
        return;
      }
      selected=move(selected,c);
      if(c.pressAction){
        moves++;k.cue('tap');
        for(let j=selected;j<=Math.min(selected+1,2);j++){
          state[j]=(state[j]+1)%4;
          destination[j]-=Math.PI/2;
        }
      }
      for(let i=0;i<3;i++)angles[i]+=(destination[i]-angles[i])*(1-Math.exp(-dt*18));
      if(count()===3){
        bank++;angles.splice(0,3,...destination);k.cue('radio');
        if(bank===banks.length)result='won';else interlock=.9;
      }
    }
    function draw(aspect,bass){
      indicators.forEach((m,i)=>{m.material=k.material(i<bank?aqua:i===bank?gold:steel,true);});
      k.ground.position.y=.08+time*.016;
      valves.forEach((v,i)=>{
        v.wheel.rotation.z=angles[i];
        v.pick.visible=i===selected;
        v.ready.visible=v.lamp.visible=!state[i];
      });
      alarm.material.opacity=time>45?.55+.4*Math.sin(time*7):.09;
      k.render(renderer,aspect,bass,time);
    }
    return {step,draw,dispose:k.dispose,cover(){time=Math.max(0,time-3);return 'Pump running'},status(){
      return {...k.feedback,lane:selected,progress:bank/3,metric:bank+' / 3',
        message:(interlock>0?'SEALED':lanes[selected]+' • '+state.map(i=>['↑','→','↓','←'][i]).join('  '))+' · '+moves+' turns · '+Math.ceil(60-time)+'s',result};
    }};
  }
};
