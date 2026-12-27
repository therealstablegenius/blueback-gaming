export const clamp=(v,min,max)=>Math.min(max,Math.max(min,v));
export const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export const WIDTH=12, DEPTH=20;
export function createRun(index=0){return {index,health:100,stamina:100,collected:[false,false],puzzle:false,phase:"playing",elapsed:0,enemyMode:"patrol",enemyMemory:0,climbed:false};}
export function objectivePositions(index) {
 const sign=index%2===0?-1:1;
 return [{x:sign*5,z:6},{x:-sign*5,z:-7},{x:0,z:-17}];
}
export function activate(run,which,climb=false){
 if(run.phase!=="playing") return "Run is not active";
 if(which===0){if(run.collected[0])return "Evidence already recovered";run.collected[0]=true;return "Evidence recovered";}
 if(which===1){if(!run.collected[0])return "Recover the first clue";if(run.collected[1])return "Passage already unlocked";run.collected[1]=true;run.puzzle=true;if(climb)run.climbed=true;return "Passage unlocked";}
 if(which===2) {if(!run.puzzle)return "Complete both objectives first";run.phase=run.index===8?"won":"complete";return run.phase==="won"?"Escaped":"Chapter complete";}
 return "Nothing to interact with";
}
export function move(body,dx,dz,obstacles=[],radius=.43){
 const blocked=(x,z)=>obstacles.some(o=>x+radius>o.x-o.w/2&&x-radius<o.x+o.w/2&&z+radius>o.z-o.d/2&&z-radius<o.z+o.d/2&&(body.y||0)<(o.h||99)-.06);
 let x=clamp(body.x+dx,-WIDTH+radius,WIDTH-radius),z=clamp(body.z+dz,-DEPTH+radius,DEPTH-radius);
 if(!blocked(x,body.z))body.x=x;if(!blocked(body.x,z))body.z=z;
 return body;
}
export function enemyDecision(run,enemy,player,dt,{hidden=false,sprinting=false,visible=true}={}){
 const d=distance(enemy,player),detect=sprinting?10:hidden?2.4:6.8;
 if((visible&&d<detect)||d<1.7){run.enemyMemory=6;run.enemyMode="pursuit";}
 else if(run.enemyMemory>0){run.enemyMemory=Math.max(0,run.enemyMemory-dt);run.enemyMode="search";}
 else run.enemyMode="patrol";
 return run.enemyMode;
}
export function getCipher(index){const signs=['CIRCLE','BELL','EYE','KEY'];return [index%4,(index+1)%4,(index+3)%4].map(i=>signs[i]);}
export function checkCipher(index,input){return Array.isArray(input)&&getCipher(index).every((s,i)=>s===input[i])&&input.length===3;}
