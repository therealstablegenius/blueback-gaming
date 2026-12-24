// Regional NASA reference, in EPSG:3857. No device-location API, no requests with an actual player's position.
export const Z = 8, SIZE = 256, KC_TILE = Object.freeze({ x:60, y:97, z:Z });
export const NASA_DIR = '/nasa-maps/tiles/';
export function tilePoint(lat, lon, z=Z) {
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat)>85.05112878 || Math.abs(lon)>180) return null;
  const n=2**z, r=lat*Math.PI/180;
  return {x:(lon+180)/360*n, y:(1-Math.asinh(Math.tan(r))/Math.PI)/2*n};
}
export function markerAt(lat,lon,tile=KC_TILE) {
  const p=tilePoint(lat,lon,tile.z); if(!p)return null;
  const x=(p.x-tile.x)*SIZE,y=(p.y-tile.y)*SIZE;
  return x>=0&&x<SIZE&&y>=0&&y<SIZE?{x,y}:null;
}
export function cropRect(s,w,n,e,tile=KC_TILE) {
  const a=tilePoint(n,w,tile.z),b=tilePoint(s,e,tile.z);
  if(!a||!b||b.x<=a.x||b.y<=a.y||a.x<tile.x||a.y<tile.y||b.x>tile.x+1||b.y>tile.y+1)return null;
  return [(a.x-tile.x)*SIZE,(a.y-tile.y)*SIZE,(b.x-a.x)*SIZE,(b.y-a.y)*SIZE];
}
export function nasaPath(layer,tile=KC_TILE) {
  if(!['relief','night'].includes(layer))return null;
  return NASA_DIR+layer+'-'+tile.z+'-'+tile.x+'-'+tile.y+(layer==='relief'?'.jpg':'.png');
}
export function radarURL(tile=KC_TILE) {
  const half=20037508.342789244, width=2*half/2**tile.z;
  // Fixed public geographic tile, not the visitor's location. Same Web Mercator extent and aspect as NASA tile.
  const xmin=-half+tile.x*width,ymax=half-tile.y*width;
  const p=new URLSearchParams({bbox:[xmin,ymax-width,xmin+width,ymax].join(','),bboxSR:'3857',imageSR:'3857',size:'256,256',format:'png32',transparent:'true',f:'image'});
  return 'https://mapservices.weather.noaa.gov/eventdriven/rest/services/radar/radar_base_reflectivity/MapServer/export?'+p;
}
let relief;
export function loadRelief() {
  return relief ||= new Promise(resolve=>{const image=new Image();image.onload=()=>resolve(image);image.onerror=()=>{relief=null;resolve(null)};image.src=nasaPath('relief');});
}
