// Fictional classroom transport model, not legal procedure or physical cart certification.
export const M=Object.freeze({archiveZ:2,reviewZ:-3,maxSpeed:1.8,dt:1/60,cartHalfX:.52,aisleHalfX:1.55});
export const PACKETS=Object.freeze(['A','B']);
export function createRun(){return {z:M.archiveZ,direction:0,ticks:0,distance:0,carried:null,packets:{A:'archived',B:'archived'},recorded:false,fault:false};}
// Action credit requires the hard-clamped endpoint, not proximity after a pause.
export function dock(s){if(s.direction!==0||s.fault||!Number.isFinite(s.z))return null;return s.z===M.archiveZ?'archive':s.z===M.reviewZ?'review':null;}
export function take(s,id){if(s.recorded||dock(s)!=='archive'||s.carried!==null||!PACKETS.includes(id)||s.packets[id]!=='archived')return false;s.packets[id]='in-transit';s.carried=id;return true;}
export function drive(s,target){if(s.fault||s.recorded||s.carried===null||s.direction!==0||!['review','archive'].includes(target))return false;
 const stage=s.packets[s.carried];if(target==='review'&&stage!=='in-transit'||target==='archive'&&stage!=='reviewed')return false;
 const goal=target==='review'?M.reviewZ:M.archiveZ;
 if(!Number.isFinite(s.z)||s.z<M.reviewZ||s.z>M.archiveZ||s.z===goal)return false;
 s.direction=Math.sign(goal-s.z);return true;
}
export function pause(s){if(s.direction===0)return false;s.direction=0;return true;}
export function step(s){if(s.fault||s.direction===0)return false;
 if(!Number.isFinite(s.z)||s.z<M.reviewZ||s.z>M.archiveZ||![-1,1].includes(s.direction)){s.fault=true;s.direction=0;return false;}
 const old=s.z; s.z=Math.max(M.reviewZ,Math.min(M.archiveZ,old+s.direction*M.maxSpeed*M.dt));s.distance+=Math.abs(s.z-old);s.ticks++;
 if(s.z===M.reviewZ||s.z===M.archiveZ)s.direction=0;return true;
}
export function review(s){if(s.recorded||dock(s)!=='review'||s.carried===null||s.packets[s.carried]!=='in-transit')return false;s.packets[s.carried]='reviewed';return true;}
export function storePacket(s){if(s.recorded||dock(s)!=='archive'||s.carried===null||s.packets[s.carried]!=='reviewed')return false;s.packets[s.carried]='returned';s.carried=null;return true;}
export function record(s){if(s.recorded||dock(s)!=='archive'||s.carried!==null||!PACKETS.every(p=>s.packets[p]==='returned'))return false;s.recorded=true;return true;}
export function report(s){return {trainingOnly:true,model:'fictional guided aisle transport',aisleM:M.aisleHalfX*2,cartWidthM:M.cartHalfX*2,positionM:s.z,modelSeconds:s.ticks*M.dt,distanceM:s.distance,packets:{...s.packets},carried:s.carried,recorded:s.recorded,fault:s.fault};}
