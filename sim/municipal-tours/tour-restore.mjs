// Local development-only restore adapter. No browser storage, network or real bookings.
import {session,TourBook} from './tour-core.mjs';
const HORIZON=7*1440, MAX_HISTORY=32;
const minute=n=>Number.isSafeInteger(n)&&n>=0&&n<=Number.MAX_SAFE_INTEGER-HORIZON-1440;
const plain=o=>o!==null&&typeof o==='object'&&!Array.isArray(o);
function canonical(record,closed,clock){
 if(!plain(record))throw Error('Invalid record');
 const s=session(record.department,record.start);
 if(!s||Object.keys(s).some(k=>record[k]!==s[k]))throw Error('Invalid or changed session');
 if(!closed){
  if(record.status!=='booked'||record.end<=clock||record.start>clock+HORIZON)throw Error('Invalid active reservation');
  return {...s,status:'booked'};
 }
 const t=record.closedAt;
 if(!minute(t)||t>clock||s.start>t+HORIZON)throw Error('Invalid closure time');
 if(record.status==='expired'){if(t<s.end)throw Error('Early expiry');}
 else if(['cancelled','rescheduled'].includes(record.status)){if(t>=s.end)throw Error('Late closure');}
 else throw Error('Invalid closure status');
 return {...s,status:record.status,closedAt:t};
}
export function restoreTourBook(snapshot,now){
 // Reject bad payloads; caller may show a local reset confirmation rather than silently losing a booking.
 if(!plain(snapshot)||snapshot.version!==1||!minute(snapshot.clock)||!minute(now)||now<snapshot.clock||!Array.isArray(snapshot.history)||snapshot.history.length>MAX_HISTORY)throw Error('Invalid tour snapshot');
 const history=snapshot.history.map(r=>canonical(r,true,snapshot.clock));
 if(history.some((r,i)=>i>0&&r.closedAt<history[i-1].closedAt))throw Error('Unordered history');
 const current=snapshot.current===null?null:canonical(snapshot.current,false,snapshot.clock);
 const book=new TourBook();book.clock=snapshot.clock;book.history=history;book.current=current;
 if(!book.advance(now))throw Error('Invalid restored clock');
 return book;
}
export function decodeTourBook(raw,now){
 if(typeof raw!=='string'||raw.length>32768)throw Error('Invalid tour save size');
 return restoreTourBook(JSON.parse(raw),now);
}
