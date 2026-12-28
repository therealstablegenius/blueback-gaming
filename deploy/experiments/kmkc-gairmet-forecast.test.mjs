import test from 'node:test';
import assert from 'node:assert/strict';
import {screenKmkcGairmet,CANDIDATE_URL} from './kmkc-gairmet-forecast.mjs';
const hour=3600000, now=Date.parse('2026-12-28T16:00:00Z');
const inside=[[-95,38],[-94,38],[-94,40],[-95,40]];
const outside=[[-90,38],[-89,38],[-89,40],[-90,40]];
function rec(over={}) {return {product:'ZULU',hazard:'ICE',forecastHour:3,
  geometryType:'AREA',fixtureId:'fixture-a',issuedMs:now-hour,
  providerReceiptMs:now-hour+60000,validMs:now+2*hour,
  expiryMs:now+3*hour,vertices:inside,...over};}
function env(over={}){return {url:CANDIDATE_URL,status:200,redirected:false,
  contentType:'application/json; charset=utf-8',receivedAtMs:now-1000,
  httpAgeSeconds:0,records:[rec()],...over};}
const run=(e=env(),t=now)=>screenKmkcGairmet(e,t);
const reject=(e,reason)=>{const result=run(e);assert.equal(result.status,'unavailable');
  assert.equal(result.reason,reason);assert.equal('matchingCount' in result,false);};
test('matching forecast: exact limited output, not observed',()=>assert.deepEqual(run(),
  {status:'forecast-candidate-only',sourceClass:'forecast snapshot',
   label:'AWC G-AIRMET Zulu +3h forecast candidate (not observed weather)',
   scope:'rounded KMKC weather-station point only',validAt:'2026-12-28T18:00:00.000Z',matchingCount:1}));
test('closed and clockwise ring',()=>assert.equal(run(env({records:[rec({vertices:[...inside,inside[0]].reverse()})]})).matchingCount,1));
test('disjoint polygons count only matching candidates',()=>assert.equal(run(env({records:[rec(),rec({fixtureId:'b',vertices:outside})]})).matchingCount,1));
test('outside never implies clear',()=>reject(env({records:[rec({vertices:outside})]}),'no-matching-candidate'));
test('station on edge is ambiguous',()=>reject(env({records:[rec({vertices:[[-94.6,38],[-94,38],[-94,40],[-94.6,40]]})]}),'invalid-or-ambiguous-geometry'));
test('self-crossing ring rejected',()=>reject(env({records:[rec({vertices:[inside[0],inside[2],inside[1],inside[3]]})]}),'invalid-or-ambiguous-geometry'));
test('duplicate vertex rejected',()=>reject(env({records:[rec({vertices:[...inside,inside[1]]})]}),'invalid-or-ambiguous-geometry'));
test('unsupported geographic extent rejected',()=>reject(env({records:[rec({vertices:[[0,38],[-94,38],[-94,40]]})]}),'invalid-or-ambiguous-geometry'));
test('oversize geometry rejected',()=>reject(env({records:[rec({vertices:Array(130).fill([-94,39])})]}),'invalid-or-ambiguous-geometry'));
test('unavailable transport statuses',()=>{for(const status of [204,429,503])reject(env({status}),'unverified-transport');});
test('unexpected URL/redirect/MIME',()=>{for(const over of [{url:'https://example.invalid'},{redirected:true},{redirected:undefined},{contentType:'text/html'}])reject(env(over),'unverified-transport');});
test('unknown, negative or stale HTTP age',()=>{for(const httpAgeSeconds of [undefined,-1,601,NaN])reject(env({httpAgeSeconds}),'unknown-or-stale-transport');});
test('staleness aggregates received and upstream age',()=>reject(env({receivedAtMs:now-300001,httpAgeSeconds:300}),'unknown-or-stale-transport'));
test('future received time',()=>reject(env({receivedAtMs:now+1}),'unknown-or-stale-transport'));
test('empty or oversize records',()=>{for(const records of [[],Array(33).fill(rec()),null])reject(env({records}),'empty-or-oversize');});
test('unexpected type or missing fixture ID',()=>{for(const over of [{product:'SIERRA'},{hazard:'TURB'},{forecastHour:6},{geometryType:'LINE'},{fixtureId:undefined}])reject(env({records:[rec(over)]}),'unverified-record');});
test('duplicate record',()=>reject(env({records:[rec(),rec()]}),'unverified-record'));
test('timestamp ordering',()=>{for(const over of [{issuedMs:now+1},{providerReceiptMs:now-2*hour},{providerReceiptMs:now+1}])reject(env({records:[rec(over)]}),'unverified-forecast-time');});
test('missing/epoch-second time rejected',()=>{for(const issuedMs of [undefined,Math.floor((now-hour)/1000)])reject(env({records:[rec({issuedMs})]}),'unverified-forecast-time');});
test('expired, already valid, off-grid and wrong horizon rejected',()=>{for(const over of [{expiryMs:now},{validMs:now},{validMs:now+2*hour+1},{issuedMs:now-5*hour}])reject(env({records:[rec(over)]}),'unverified-forecast-time');});
test('mixed issuance rejected',()=>reject(env({records:[rec(),rec({fixtureId:'b',issuedMs:now-hour-1000})]}),'mixed-snapshot'));
test('a bad record cannot be ignored after a match',()=>reject(env({records:[rec(),rec({fixtureId:'b',vertices:[]})]}),'invalid-or-ambiguous-geometry'));
test('no identifiers or geometry returned',()=>{const s=JSON.stringify(run(env({records:[rec({fixtureId:'SECRET_FIXTURE'})]})));assert.equal(s.includes('SECRET_FIXTURE'),false);assert.equal(s.includes('-94'),false);});
test('out-of-envelope clock rejected',()=>{for(const t of [0,Number.MAX_SAFE_INTEGER,4102444800000])assert.equal(run(env(),t).reason,'invalid-envelope');});
