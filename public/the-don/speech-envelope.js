// Original recorded Don check-ins, reconciled from the approved audio branch.
// 40ms RMS windows, normalized to the 90th percentile of active windows.
// This is energy-driven articulation, NOT phoneme/viseme alignment or voice imitation.
// The media element's own currentTime is the clock; no wall-clock animation.
const envelopes=Object.freeze({"line-0020.mp3":{"duration":6.68,"interval":0.04,"levels":[0,0,0,0,0,0,0,0,0,1,71,100,100,100,100,83,65,88,91,100,100,54,18,20,10,31,43,26,14,4,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,51,72,18,0,13,37,99,100,100,41,67,52,11,0,11,33,64,67,73,67,57,59,55,17,1,18,81,66,58,51,37,12,0,33,70,41,13,43,47,43,39,55,53,42,19,20,36,53,49,23,6,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0]},"line-0021.mp3":{"duration":6.66,"interval":0.04,"levels":[0,0,0,0,0,0,0,0,17,53,64,80,100,70,15,10,4,0,0,88,100,100,89,39,21,36,100,100,99,78,45,30,3,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,5,65,81,79,70,13,5,0,0,29,53,12,0,0,9,26,68,33,0,0,34,39,30,18,7,2,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0]}});
export function speechEnvelope(file,time){
 const e=envelopes[file];
 if(!e||!Number.isFinite(time)||time<0||time>=e.duration)return 0;
 const frame=time/e.interval,i=Math.floor(frame),f=frame-i;
 const a=e.levels[i]??0,b=e.levels[i+1]??0;
 return (a+(b-a)*f)/100;
}
export function speechDuration(file){return envelopes[file]?.duration??0;}
