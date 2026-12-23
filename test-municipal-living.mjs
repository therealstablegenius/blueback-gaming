import test from 'node:test';
import assert from 'node:assert/strict';
import { Municipal } from './axiom0-casino/floor/kc-municipal-core.js';
function verify(L,assert) {
 const eq=(a,b)=>assert(JSON.stringify(a)===JSON.stringify(b),`${JSON.stringify(a)} != ${JSON.stringify(b)}`);
 const results=[];
 const check=(name,fn)=>{fn();results.push(name)};
 check("seven unique service lines and provenance",()=>{eq(L.catalog.length,7);eq(new Set(L.catalog.map(x=>x.id)).size,7);assert(L.catalog.every(x=>x.synthetic&&x.source.startsWith("https://")&&x.topics.length===3));eq(L.catalog[0].parent,"Neighborhood Services");eq(L.catalog[4].parent,"Public Works")});
 check("crew shift boundaries and meal",()=>{eq(L.crewAt("water",389).phase,"off-duty");eq(L.crewAt("water",390).phase,"commute");eq(L.crewAt("water",420).phase,"briefing");eq(L.crewAt("water",450).phase,"field-service");eq(L.crewAt("water",720).phase,"meal");eq(L.crewAt("water",930).phase,"return");eq(L.crewAt("water",960).phase,"off-duty")});
 check("weekend and malformed time fail closed",()=>{eq(L.crewAt("parks",5*1440+540).phase,"off-duty");eq(L.crewAt("bad",540),null);eq(L.sessions("water",NaN),[]);eq(L.sessions("water",-1),[])});
 check("sessions deterministic and in shift",()=>{for(const d of L.catalog){const s=L.sessions(d.id,0);eq(s,L.sessions(d.id,0));eq(s.length,d.id==='waste'?18:20);assert(s.every(x=>x.start%1440>=d.begin&&x.end%1440<=d.end&&Math.floor(x.start/1440)%7<5));}});
 check("booking conflicts and expiry",()=>{const a=L.reserve(L.empty(),"parks",540,500);assert(a.ok);assert(!L.reserve(a.state,"water",540,500).ok);assert(!L.reserve(a.state,"parks",540,541).ok);assert(!L.reserve(a.state,"parks",541,500).ok)});
 check("reminder and atomic rescheduling",()=>{const a=L.reserve(L.empty(),"water",540,500);eq(L.reminder(a.state,529),[]);eq(L.reminder(a.state,530)[0].minutes,10);const b=L.reserve(a.state,"parks",780,500);const fail=L.reschedule(b.state,a.booking.id,780,500);assert(!fail.ok);eq(fail.state,b.state);const ok=L.reschedule(b.state,a.booking.id,1980,500);assert(ok.ok);eq(ok.state.bookings.length,2);assert(!ok.state.bookings.some(x=>x.id===a.booking.id))});
 check("cancellation and invalid stored data",()=>{const a=L.reserve(L.empty(),"parks",540,500);const b=L.cancel(a.state,a.booking.id,500);assert(b.ok);eq(L.reminder(b.state,535),[]);assert(!L.cancel(b.state,a.booking.id,500).ok);eq(L.restore({version:2,bookings:[]}),L.empty());eq(L.restore({version:1,bookings:[{id:"bad",department:"parks",start:541,status:"reserved"}]}),L.empty())});
 check("start refuses unverified geometry",()=>{const a=L.reserve(L.empty(),"parks",540,500);eq(L.start(a.state,a.booking.id,539).reason,"outside-session");eq(L.start(a.state,a.booking.id,540).reason,"route-not-verified");eq(L.start(a.state,a.booking.id,585).reason,"outside-session")});
 check("booking cap enforced",()=>{let s=L.empty();for(const session of L.sessions("parks",0).slice(0,8)){const a=L.reserve(s,"parks",session.start,0);assert(a.ok);s=a.state;}eq(L.reserve(s,"parks",L.sessions("parks",0)[8].start,0).reason,"capacity")});
 return results;
}
test('municipal schedule and booking contract', () => { assert.equal(verify(Municipal, assert.ok).length, 9); });
