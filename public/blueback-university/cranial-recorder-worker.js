import {FSW} from './cranial-flight.js';
const {Recorder,FIELDS,crc32,HZ}=FSW;
export function summarize(text){
  const lines=text.trim().split(/\r?\n/),h=JSON.parse(lines[0]);
  if(h.schema!=='blueback.or.kinematics.v2'||h.hz!==HZ||JSON.stringify(h.fields)!==JSON.stringify(FIELDS)||
    !Number.isSafeInteger(h.first_frame)||h.first_frame<0||h.frames!==lines.length-1||h.frames<1||h.frames>HZ*720)throw Error('Expected a complete v2 recording.');
  let peak=0,loss=0,start=0,last=-1,contacts=0;
  const enc=new TextEncoder();
  for(let n=1;n<lines.length;n++){
    const row=JSON.parse(lines[n]),d=row.d;
    if(!Array.isArray(d)||d.length!==FIELDS.length||!d.every(Number.isFinite)||d[0]<=last||
      row.f!==h.first_frame+n-1||row.crc!==crc32(enc.encode(JSON.stringify(d))).toString(16).padStart(8,'0'))
      throw Error('Invalid recording row '+n);
    if(n===1)start=d[0];last=d[0];peak=Math.max(peak,d[4]);loss=d[12];if(d[9])contacts++;
  }
  const ses=h.session||{};
  return {id:String(ses.case||'standard').slice(0,30),seed:Number(ses.seed)||0,duration:last-start,peak,loss,
    contact:contacts/HZ,assisted:!!(ses.autopilot_frames||ses.assisted||ses.assist?.tremor||ses.assist?.clutch)};
}
if(typeof self!=='undefined'&&typeof document==='undefined')self.onmessage=({data})=>{
  try{
    if(data.type==='compare')return self.postMessage({summary:summarize(data.text)});
    const rec=new Recorder(1);rec.cap=data.cap;rec.n=data.n;rec.b=data.samples;
    const encoded=data.type==='ndjson'?rec.ndjson(data.meta):rec.json(data.meta,data.metrics);
    self.postMessage({encoded});
  }catch(e){self.postMessage({error:e.message});}
};
