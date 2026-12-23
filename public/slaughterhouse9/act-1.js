import {createStreet} from './street.js';
import {newRun,stepRun} from './run.js';
export default {
  title:'Dead Air',location:'Independence Ave  /  Cave 01',goal:'Collect 6 radios',
  brief:'Switch lanes to collect six cyan radios before the cave. Pulse clears birds and walkers. Dodge wrecks. Three hits end the run.',
  radio:'This is Howard. Independence Avenue is going dark. Bring me six signals and I’ll open the gate.',
  keys:['Left','Pulse','Right'],
  create(renderer){
    const world=createStreet(renderer),s=newRun();
    return {
      step(dt,controls){stepRun(s,dt,controls)},
      team(team){s.onSignal=i=>team.signal(i)},
      receiveSignal(i){
        if(!Number.isInteger(i)||i<0||i>10||s.collected.has(i))return false;
        s.collected.add(i);s.radios++;
        s.items.find(o=>o.kind==='radio'&&o.index===i).taken=true;
        return true;
      },
      cover(){
        s.flash=1;
        for(const o of s.items)if(o.at>=s.distance-1&&o.at<s.distance+42&&['birds','walker'].includes(o.kind))o.taken=true;
        s.cool=0;return 'Pulse ready • 42 m clear of creatures';
      },
      setWildlife(fn){s.onWildlife=fn},
      setRoute(route){s.route=route},
      draw(aspect,bass){if(s.route)Object.assign(s,s.route(s.distance));s.bass=bass;world.draw(s,aspect)},
      dispose:world.dispose,
      status(){
        const result=['won','lost'].includes(s.phase)?s.phase:'';
        const next=s.items.find(i=>!i.taken&&i.kind==='radio');
        const where=next?['LEFT','CENTER','RIGHT'][next.x/3+1]:'';
        const cue=next?'Radio '+where+' · '+Math.max(0,Math.ceil(next.at-s.distance))+' m':'Cave 01 · '+Math.ceil(720-s.distance)+' m';
        return {lane:s.lane+1,progress:s.distance/720,metric:s.radios+' / 6',message:result||s.time<s.until?s.notice:cue,result,serial:s.serial,event:s.event,
          detail:s.lives+' lives  /  '+Math.floor(s.distance)+' m',cool:Math.ceil(s.cool),flash:s.flash,hit:s.hit};
      }
    };
  }
};
