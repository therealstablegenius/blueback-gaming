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
  {"id": "central-park", "name": "Central Park \u00b7 approximate map stop", "lat": 39.069495600637, "lon": -94.5434740128, "source": "https://kcparks.org/places/central-park-2-2/", "tigerLineId": "91450288", "benchmark": "Public_AR_Current"},
  {"id": "montgall-park", "name": "Montgall Park \u00b7 approximate map stop", "lat": 39.086418875474, "lon": -94.545751475438, "source": "https://kcparks.org/places/montgall-park/", "tigerLineId": "91450039", "benchmark": "Public_AR_Current"},
  {"id": "harmony-park", "name": "Harmony Park \u00b7 approximate map stop", "lat": 39.101240481297, "lon": -94.546889640888, "source": "https://kcparks.org/places/harmony-park/", "tigerLineId": "91449431", "benchmark": "Public_AR_Current"},
  {"id": "chelsea-park", "name": "Chelsea Park \u00b7 approximate map stop", "lat": 39.078001940618, "lon": -94.526677941267, "source": "https://kcparks.org/places/chelsea-park/", "tigerLineId": "91451503", "benchmark": "Public_AR_Current"},
  {"id": "indiana-park", "name": "Indiana Park \u00b7 approximate map stop", "lat": 39.080460486927, "lon": -94.543005680652, "source": "https://kcparks.org/places/indiana-park/", "tigerLineId": "91450137", "benchmark": "Public_AR_Current"},
  {"id": "ashland-square-park", "name": "Ashland Square Park \u00b7 approximate map stop", "lat": 39.085337554247, "lon": -94.529552160309, "source": "https://kcparks.org/places/ashland-square/", "tigerLineId": "656480256", "benchmark": "Public_AR_Current"},
  {"id": "nelson-crews-square", "name": "Nelson C. Crews Square \u00b7 approximate map stop", "lat": 39.07915229881, "lon": -94.561536416834, "source": "https://kcparks.org/places/crews-nelson-c-square/", "tigerLineId": "91449656", "benchmark": "Public_AR_Current"},
  {"id": "grove-park", "name": "The Grove Park · approximate nearby map stop", "lat": 39.094494301509954, "lon": -94.54713627464956, "source": "https://kcparks.org/places/the-grove-park/", "boundarySource": "https://data.kcmo.org/d/6mtg-8522", "boundaryObjectId": "385", "tileURL": "https://bluebackgaming.com/api/kc/tile/47/68"},
  {"id": "van-brunt-park", "name": "Van Brunt Park · approximate nearby map stop", "lat": 39.092334, "lon": -94.52347, "source": "https://kcparks.org/places/van-brunt-park/", "tileURL": "https://bluebackgaming.com/api/kc/tile/52/68"},
  {"id": "van-brunt-athletic-fields", "name": "9th & Van Brunt Athletic Fields · approximate nearby map stop", "lat": 39.101383, "lon": -94.525977, "source": "https://kcparks.org/places/9th-van-brunt-athletic-fields/", "tileURL": "https://bluebackgaming.com/api/kc/tile/51/70"},
  {"id": "williams-neal-center", "name": "Mary Williams-Neal Community Center · approximate nearby map stop", "lat": 39.037831, "lon": -94.540664, "source": "https://kcparks.org/places/williams-neal-community-center/", "osmWayIds": [172959462], "attribution": "https://www.openstreetmap.org/copyright", "tileURL": "https://bluebackgaming.com/api/kc/tile/48/54"},
  {"id": "blue-valley-rec-football", "name": "Blue Valley Recreation Center Park Football Field · approximate map stop", "lat": 39.089675551543, "lon": -94.512598611126, "source": "https://kcparks.org/places/blue-valley-recreation-center-park-football-field/", "tigerLineId": "91458948", "benchmark": "Public_AR_Current", "tileURL": "https://bluebackgaming.com/api/kc/tile/54/67"},
  {"id": "maple-park", "name": "Maple Park · approximate nearby map stop", "lat": 39.109281796954, "lon": -94.559307453584, "source": "https://kcparks.org/places/maple-park/", "tigerLineId": "91448884", "benchmark": "Public_AR_Current", "osmWayIds": [467088557], "attribution": "https://www.openstreetmap.org/copyright", "tileURL": "https://bluebackgaming.com/api/kc/tile/44/72"},
  {"id": "concourse-park", "name": "Concourse Park · approximate nearby map stop", "lat": 39.112363197659, "lon": -94.544397669941, "source": "https://kcparks.org/places/the-concourse/", "tigerLineId": "91449243", "benchmark": "Public_AR_Current", "tileURL": "https://bluebackgaming.com/api/kc/tile/47/73"},
].filter(Boolean);
export const THIRD_TOUR=Object.freeze(candidates.filter(d=>{const t=tileAt(d.lat,d.lon);return inThird(d.lat,d.lon)&&onGrid(t.c,t.r);}).map(d=>Object.freeze({...d})));
