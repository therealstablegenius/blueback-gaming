import {cavern,move,lanes,aqua,red,gold,steel,animal,clamp} from './cave-kit.js';

export default {
  title:'Ram Gate',location:'Cave 02 • The stock pens',goal:'Block 8 charges',
  brief:'Move the cyan brace under the charging goat. Hold Brace at impact to stop eight charges before the third breach.',
  radio:'That’s a goat coming down the ramp. Watch the red light above the gate. Brace it before those horns hit.',
  keys:['Left','Brace','Right'],
  create(renderer) {
    const k=cavern(2,gold),{scene,group,box,cylinder,glow,pack,label,rod}=k;
    const gates=[],goat=animal(k);
    goat.root.scale.setScalar(1.3);
    const sequence=[1,0,2,2,1,2,0,1,0,2];
    let selected=1,success=0,miss=0,turn=0,elapsed=0,time=0,held=false,result='',cue='',cueTime=0;
    const span=()=>Math.max(1.75,3.1-.15*turn);
    const gate=()=>sequence[turn%sequence.length];
    const charge=()=>clamp(elapsed/span(),0,1);
    for(let i=0;i<3;i++){
      const x=(i-1)*3;
      const g=group(scene,x,0,1.17);
      const structure=group(g);
      for(const side of [-1,1]){
        cylinder(structure,0x754231,side*1.4,1.74,0,.16,3.51,.16);
        for(let j=0;j<3;j++)cylinder(structure,steel,side*1.4,.24+1.1*j,0,.23,.24,.23);
      }
      for(let j=0;j<9;j++)box(structure,0x704b39,j*.3-1.2,.6,0,.045,.94,.05);
      for(const y of [.15,1.03,3.49])box(structure,0x644533,0,y,0,2.77,.125,.17);
      rod(structure,0x7f5739,[-1.35,.21,.04],[1.35,.98,.04],.1);
      box(structure,steel,0,3.49,.1,1.7,.52,.2);
      label(structure,lanes[i],0,3.49,.21,1.61,.42);
      pack(structure);
      const warning=group(g);
      box(warning,red,0,3.86,0,2.68,.115,.1,true);
      const bulb=glow(warning,red,0,3.94,.18,2.7,.89);
      const alert=box(warning,red,0,.085,.18,2.65,.1,.1,true);
      box(warning,red,0,.026,-4,.08,.015,7.3,true);
      const brace=group(g);
      for(const side of [-1,1]){
        box(brace,aqua,side*1.23,.59,.126,.085,.93,.13,true);
        box(brace,0x256971,side*1.25,.44,.32,.19,1,.17).rotation.x=-.54;
      }
      box(brace,aqua,0,.25,.21,2.44,.078,.11,true);
      const bar=box(brace,aqua,0,.82,.21,2.54,.17,.17,true);
      gates.push({warning,brace,bar,bulb,alert});
    }
    function step(dt,c) {
      if(result)return;
      time+=dt;cueTime-=dt;
      selected=move(selected,c);
      held=c.action||c.pressAction;
      elapsed+=dt;
      if(elapsed>=span()){
        if(selected===gate()&&held){success++;cue='BLOCKED';k.cue('radio');}
        else {miss++;cue='BREACH';k.cue('hit');}
        cueTime=.62;
        if(success>=8)result='won';
        else if(miss>=3)result='lost';
        else {turn++;elapsed=-.42;}
      }
    }
    function draw(aspect,bass){
      gates.forEach((g,i)=>{
        g.warning.visible=i===gate()&&elapsed>=0;
        g.bulb.material.opacity=.57+.39*Math.sin(12*time);
        g.alert.scale.x=2.65*charge();
        g.brace.visible=i===selected;
        g.bar.visible=held;
      });
      goat.root.visible=elapsed>=0;
      const travelled=7.43*charge();
      goat.root.position.set((gate()-1)*3,0,-7.5+travelled);
      goat.poseCharge(travelled);
      k.render(renderer,aspect,bass,time);
    }
    return {step,draw,dispose:k.dispose,cover(){elapsed=Math.max(-.42,elapsed-.55);if(miss)miss--;return 'Gate reinforced'},status(){
      const msg=cueTime>0?cue:lanes[gate()]+' • '+(span()-elapsed).toFixed(1)+'s • '+(held&&selected===gate()?'BRACED':'HOLD BRACE');
      return {...k.feedback,lane:selected,hit:cue==='BREACH'?Math.max(0,cueTime):0,progress:success/8,metric:success+' / 8',message:msg+' · '+miss+' / 3 breaches',result};
    }};
  }
};
