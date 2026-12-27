// Public geographic airport reference, entertainment scenery only.
// FAA facts via AirNav record effective 2026-12-24 (not a survey or navigation product).
export const KMCI=Object.freeze({icao:'KMCI',name:'Kansas City International Airport',lat:39.2976036,lon:-94.7139058,elevationM:1027.1*.3048,radiusM:15000});
export const SOURCE='https://www.airnav.com/airport/KMCI';
const p=(latMin,lonMin,ft)=>Object.freeze({lat:39+latMin/60,lon:-(94+lonMin/60),altM:ft*.3048});
export const RUNWAYS=Object.freeze([
  Object.freeze({id:'01L/19R',lengthM:10801*.3048,widthM:150*.3048,surface:'concrete',a:p(17.600085,43.759187,1014.6),b:p(19.334038,43.246460,979.6)}),
  Object.freeze({id:'09/27',lengthM:9501*.3048,widthM:150*.3048,surface:'asphalt',a:p(17.451668,43.595677,1015.5),b:p(17.284488,41.593338,1027.1)}),
  Object.freeze({id:'01R/19L',lengthM:9500*.3048,widthM:150*.3048,surface:'concrete',a:p(16.887238,42.539880,1017.2),b:p(18.412285,42.088693,978.6)})
]);
export function distanceFromMci(lat,lon){
  const r=Math.PI/180, a=Math.sin((lat-KMCI.lat)*r/2)**2+Math.cos(lat*r)*Math.cos(KMCI.lat*r)*Math.sin((lon-KMCI.lon)*r/2)**2;
  return 6371008.8*2*Math.asin(Math.sqrt(Math.max(0,Math.min(1,a))));
}
// Scope selection is fixed to two public airports, never the player's physical location.
export function airportFetcher(getAirport,fetcher=fetch){
  return async (_url,options)=>{
    const scope=getAirport();
    if(scope!=='KMKC'&&scope!=='KMCI')throw Error('Invalid airport scope');
    const response=await fetcher(scope==='KMCI'?'/api/kmci-air':'/api/kmkc-air',options);
    if(!response.ok)return response;
    const frame=await response.json();
    if(getAirport()!==scope||frame?.airport!==scope||frame?.source!=='OBSERVED')throw Error('Airport scope mismatch');
    return {ok:true,json:async()=>frame};
  };
}
