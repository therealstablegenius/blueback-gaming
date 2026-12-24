import {cavern,move,lanes,aqua,gold,red,clamp,steel} from './cave-kit.js';

export default {
  title:'The Last Barricade',location:'Cave 04 • Freight lock',goal:'Hold for 36 seconds',
  brief:'Select a barricade and hold Repair to lower its damage. Keep all three below 100% until the freight lock opens.',
  radio:'I can see them piling up behind those boards. Keep moving your tools to the worst damage. Thirty-six seconds, then run.',
  keys:['Left','Repair','Right'],
  create(renderer){
    const k=cavern(4,0xff5e29),{scene,group,box,stone,ball,glow,rod,label,pack,shadow}=k;
    const boards=[],damage=[.19,.31,.09];
    let time=0,selected=1,fixing=false,result='';
    const swarm=()=>[1,2,0,1,0,2,1,2,0,2,1,0][Math.min(11,Math.floor(time/3))];
    function walker(host,x,z,n){
      const body=group(host,x,0,z);
      stone(body,[0x544240,0x3f5340,0x765343][n%3],0,1.1,0,.71,.91,.49);
      stone(body,0x9d9c7a,0,1.74,.09,.41,.52,.47);
      stone(body,0x62362c,.05,1.58,.22,.28,.21,.15);
      for(const side of [-1,1]){
        box(body,red,side*.081,1.78,.29,.073,.043,.054,true);
        rod(body,0x393b40,[side*.16,.82,0],[side*.22,.02,.06],.16);
        rod(body,0x7f7562,[side*.23,1.39,0],[side*.35,1.15,.47],.15);
        rod(body,0x898867,[side*.35,1.15,.47],[side*.21,1.39+.24*(n%2),.77],.12);
      }
      return pack(body);
    }
    for(let i=0;i<3;i++){
      const x=(i-1)*3;
      const g=group(scene,x,0,.5),rail=group(g),boardsGroup=group(g),walkers=[];
      for(const side of [-1,1]){
        box(rail,steel,side*1.43,1.55,0,.14,3.1,.29);
        box(rail,0x26272d,side*1.43,.31,.14,.31,.62,.58);
      }
      for(let j=0;j<5;j++){
        const plank=box(boardsGroup,j%2?0x83553b:0x9f7046,0,.2+j*.27,.16,2.74,.21,.17);
        plank.rotation.z=.025*Math.sin(j*3.83+i);
        for(const side of [-1,1])ball(boardsGroup,0x28313b,1.24*side,plank.position.y,.26,.079,.079,.05);
      }
      box(boardsGroup,0x4d3021,0,.71,.32,2.73,.15,.12).rotation.z=-.39;
      box(rail,0x151a25,0,2.6,0,2.8,.46,.22);
      label(rail,lanes[i],0,3.03,.08,1.5,.39);
      const bar=box(g,red,0,2.6,.14,2.61,.25,.1,true);
      const sel=group(g);
      for(const side of [-1,1])box(sel,aqua,side*1.36,1.39,.22,.083,2.54,.11,true);
      box(sel,aqua,0,.074,.6,2.73,.06,.21,true);
      pack(rail);pack(boardsGroup);pack(sel);
      shadow(g,0,-1,3.6,3);
      for(let j=0;j<6;j++)walkers.push(walker(g,((j%3)-1)*.81,-.9-Math.floor(j/3)*1.3,j));
      const lamp=glow(g,red,0,2.6,.29,3.7);
      const torch=glow(g,aqua,0,.9,.65,2.4);
      boards.push({bar,sel,lamp,torch,walkers,boardsGroup});
    }
    function largest(){return damage.indexOf(Math.max(...damage));}
    function step(dt,c){
      if(result)return;
      time=Math.min(36,time+dt);
      const next=move(selected,c);
      if(next!==selected||(!fixing&&c.action))k.cue('tap');
      selected=next;fixing=c.action;
      for(let i=0;i<3;i++){
        const pressure=.039+(swarm()===i?.126:0)+.025*time/36;
        damage[i]=clamp(damage[i]+dt*(pressure-(selected===i&&fixing?.436:0)),0,1);
      }
      if(Math.floor(time/3)!==Math.floor((time-dt)/3))k.cue('pulse');
      if(damage[largest()]>=1)result='lost';else if(time>=36)result='won';
    }
    function draw(aspect,bass){
      boards.forEach((b,i)=>{
        b.sel.visible=i===selected;
        b.torch.visible=fixing&&i===selected;
        b.torch.position.x=Math.sin(time*10)*1.06;
        b.lamp.material.opacity=damage[i]**2*.92;
        b.bar.material=k.material(damage[i]>.68?red:gold,true);
        b.bar.scale.x=Math.max(.01,damage[i]*2.61);
        b.bar.position.x=-1.305+1.305*damage[i];
        b.boardsGroup.rotation.z=damage[i]*.079*Math.sin(time*19+i);
        b.walkers.forEach((w,j)=>{
          w.rotation.x=.046*Math.sin(4*time+j+i);
          w.position.z=-.92-Math.floor(j/3)*1.28-.4*Math.abs(Math.sin(2.1*time+j))-(swarm()===i?0:1);
          w.rotation.z=.089*Math.sin(time*3+j*5);
        });
      });
      k.render(renderer,aspect,bass,time);
    }
    return {step,draw,dispose:k.dispose,cover(){const i=largest();damage[i]=Math.max(0,damage[i]-.28);return 'Barricade reinforced'},status(){
      return {...k.feedback,lane:selected,progress:time/36,metric:Math.ceil(36-time)+' s',
        message:'Damage L • C • R   '+damage.map(d=>Math.floor(d*100)+'%').join(' / ')+' · '+lanes[selected],result};
    }};
  }
};
