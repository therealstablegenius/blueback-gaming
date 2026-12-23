import {cavern,lanes,animal,red,aqua,gold,steel} from './cave-kit.js';

export default {
  title:'Tiger Echo',location:'Cave 03 • The listening gallery',goal:'Repeat 4 echoes',
  brief:'Watch the pillars pulse, then tap the same sequence from memory. Each wrong tap or four-second silence costs one of three chances.',
  radio:'Hear that low beat? The cats are circling. Copy the lights in order once the echo dies.',
  keys:['Left','Center','Right'],
  create(renderer){
    const k=cavern(3,0xac72ff),{scene,group,box,stone,glow,label,cylinder,pack}=k;
    const pillars=[],cat=animal(k,true);
    const sequences=[[1,0],[2,0,1],[0,1,2,1],[1,2,2,0,1]];
    let sequence=0,shown=-1,guess=0,errors=0,clock=0,time=0,remaining=4,feedback='',result='',flash=-1,hold=0;
    // Keep the memory order independent of frame rate. The first pulse always has a lead-in.
    const pattern=()=>sequences[Math.min(sequence,3)];
    const listening=()=>clock<.75+pattern().length*.91;
    cat.root.scale.setScalar(1.27);
    for(let i=0;i<3;i++){
      const g=group(scene,(i-1)*3.2,0,-1.25);
      const fixed=group(g);
      for(let j=0;j<6;j++){
        stone(fixed,0x81756e,0,.52+j*1.18,0,2.95,2.35,2.35).rotation.y=.3*j;
      }
      cylinder(fixed,steel,0,2.63,0,2.52,1.27,2.52);
      label(fixed,lanes[i],0,2.65,1.3,1.96,.51);
      pack(fixed);
      const lit=group(g);
      for(const y of [2.12,3.14])cylinder(lit,gold,0,y,0,2.6,.15,2.6,true);
      glow(lit,gold,0,2.7,1.42,4.5,.94);
      const echo=group(g);
      for(const y of [2.12,3.14])cylinder(echo,aqua,0,y,0,2.6,.15,2.6,true);
      glow(echo,aqua,0,2.7,1.42,4,.8);
      const eyes=glow(g,red,0,.7,1.16,1.2,.3);
      pillars.push({lit,echo,eyes});
    }
    function relay(text){feedback=text;clock=-.8;shown=-1;guess=0;remaining=4;}
    function step(dt,c){
      if(result)return;
      time+=dt;clock+=dt;hold-=dt;
      const previous=shown,pos=(clock-.75)/.91;
      shown=listening()&&pos>=0&&pos%1<.68?Math.floor(pos):-1;
      if(shown>=0&&previous!==shown)k.cue(['tap','pulse','radio'][pattern()[shown]]);
      if(listening())return;
      const tap=c.pressLeft?0:c.pressAction?1:c.pressRight?2:-1;
      remaining-=dt;
      if(remaining<=0||(tap>=0&&tap!==pattern()[guess])){
        errors++;k.cue('hit');
        if(errors>=3)result='lost';
        relay(remaining<=0?'TOO SLOW':'MISSED • Listen again');
      }else if(tap>=0){
        flash=tap;k.cue('tap');hold=.24;guess++;remaining=4;
        if(guess===pattern().length){
          sequence++;k.cue('radio');
          if(sequence===4)result='won';
          relay('ECHO MATCHED');
        }
      }
    }
    function draw(aspect,bass){
      pillars.forEach((p,i)=>{
        p.lit.visible=pattern()[shown]===i;
        p.echo.visible=hold>0&&flash===i;
        p.eyes.material.opacity=.35+.18*Math.sin(time*4+i);
      });
      cat.root.position.set(3.02*Math.sin(.82*time-.44),0,1.65);
      cat.root.rotation.y=Math.atan2(Math.cos(.82*time-.44)*6,.56);
      cat.pose(time*6);
      k.render(renderer,aspect,bass,time);
    }
    return {step,draw,dispose:k.dispose,cover(){remaining=4;errors=Math.max(0,errors-1);return 'Echo restored'},status(){
      let msg=listening()?(clock<0?feedback:'WATCH • '+(shown<0?'…':lanes[pattern()[shown]])):
        'REPEAT • '+guess+'/'+pattern().length+' • '+Math.ceil(remaining)+'s';
      return {...k.feedback,lane:flash>=0?flash:1,progress:sequence/4,metric:sequence+' / 4',message:msg+' · '+(3-errors)+' lives',result};
    }};
  }
};
