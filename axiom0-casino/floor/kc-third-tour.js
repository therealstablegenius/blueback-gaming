// Map stops, not a verified driving route; points are existing waypoints, history-tour positions or sourced public map references.
import { DISTRICTS, tileAt, onGrid } from './kc-grid.js';
import { inThird } from './kc-district.js';
const byId = id => DISTRICTS.find(d=>d.id===id);
const candidates = [
  byId('northeast'),
  {id:'cliff-drive',name:'Cliff Drive / Kessler Park',lat:39.11586,lon:-94.55235,source:'https://kcparks.org/places/cliff-drive/'},
  {id:'kc-museum',name:'Museum of Kansas City',lat:39.1158,lon:-94.54241,source:'https://museumofkansascity.org/plan-your-visit/'},
  byId('pendleton'),
  {id:'prospect-plaza-park',name:'Prospect Plaza Park · approximate map stop',lat:39.100584083407,lon:-94.551399803235,source:'https://kcparks.org/places/prospect-plaza-park/',tigerLineId:'91449331',benchmark:'Public_AR_Current'},
  byId('18th-vine'),
  {id:'nlbm',name:'Negro Leagues Baseball Museum',lat:39.0914,lon:-94.5627,source:'https://www.nlbm.com/visit/plan-your-visit/'},
  {id:'parade-park',name:'Parade Park · approximate map stop',lat:39.092107094038,lon:-94.563660490762,source:'https://kcparks.org/places/the-parade-park/',tigerLineId:'91449030',benchmark:'Public_AR_Current'},
  {id:'gregg-klice',name:'Gregg/Klice Community Center · approximate nearby map stop',lat:39.09204920136377,lon:-94.56330040059264,source:'https://kcparks.org/places/greggklice-community-center/',osmWayIds:[169670923,18522280],attribution:'https://www.openstreetmap.org/copyright'},
  {id:'black-archives',name:'Black Archives of Mid-America · approximate map stop',lat:39.092108323616,lon:-94.563002396516,source:'https://blackarchives.org/plan-a-visit/',tigerLineId:'91449046',benchmark:'Public_AR_Current'},
  {id:'blue-valley-park',name:'Blue Valley Park · approximate map stop',lat:39.08305643862,lon:-94.51521707486,source:'https://kcparks.org/places/blue-valley-park/',tigerLineId:'91458968',benchmark:'Public_AR_Current'},
  byId('27th-prospect'),
  {id:'bluford-library',name:'Lucile H. Bluford Library · approximate map stop',lat:39.070750626888,lon:-94.552872644295,source:'https://kclibrary.org/locations/bluford',tigerLineId:'91450174',benchmark:'Public_AR_Current'},
  byId('ivanhoe'),byId('35th-prospect'),byId('oak-park'),
  {"id": "lykins-square", "name": "Lykins Square · approximate map stop", "lat": 39.103860143981, "lon": -94.53395957949, "source": "https://kcparks.org/places/lykins-dr-johnstone-square/", "tigerLineId": "91450573", "benchmark": "Public_AR_Current"},
  {"id": "spring-valley-park", "name": "Spring Valley Park · approximate map stop", "lat": 39.073696579751, "lon": -94.557849946879, "source": "https://kcparks.org/places/spring-valley-park/", "tigerLineId": "91528302", "benchmark": "Public_AR_Current"},
  {"id": "dunbar-park", "name": "Dunbar Park · approximate map stop", "lat": 39.059886593632, "lon": -94.51942636289, "source": "https://kcparks.org/places/dunbar-park/", "tigerLineId": "91453144", "benchmark": "Public_AR_Current"},
  {"id": "starks-wilson-park", "name": "Yvonne Starks Wilson Park · approximate map stop", "lat": 39.062792749731, "lon": -94.516546991661, "source": "https://kcparks.org/places/starks-wilson-park/", "tigerLineId": "91453159", "benchmark": "Public_AR_Current"},
].filter(Boolean);
export const THIRD_TOUR=Object.freeze(candidates.filter(d=>{const t=tileAt(d.lat,d.lon);return inThird(d.lat,d.lon)&&onGrid(t.c,t.r);}).map(d=>Object.freeze({...d})));
