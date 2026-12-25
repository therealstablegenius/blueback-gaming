"""Isolated desktop and touch-viewport walk/drive smoke on captured public road-only tiles.
No production requests, device geolocation, private addresses, or player data.
Terrain is a flat test fixture; buildings and addresses are explicitly missing.
"""
import json, math, os, runpy, struct, subprocess, zlib
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT=Path(__file__).resolve().parents[1]
SERVER=runpy.run_path(str(ROOT/'deploy/check-audio.py'))['SERVER']
samples=json.loads((ROOT/'docs/street-atlas/kc-metro-v33/tile-samples.json').read_text())
tile_map={tuple(t['tile']):t for t in samples if not t.get('error')}
def chunk(name,data):
 return struct.pack('>I',len(data))+name+data+struct.pack('>I',zlib.crc32(name+data)&0xffffffff)
dem=b'\x89PNG\r\n\x1a\n'+chunk(b'IHDR',struct.pack('>IIBBBBB',256,256,8,2,0,0,0))+chunk(b'IDAT',zlib.compress((b'\0'+bytes((129,12,0))*256)*256))+chunk(b'IEND',b'')
def check(browser,origin,mobile,fixture_tiles=tile_map,key=None):
 if key is None: key='metro-2942032-glen_brook_ln' if mobile else 'metro-2942032-arnet_dr'
 t=next(t for t in fixture_tiles.values() if any(s['passed'] and s['key']==key for s in t['matches'])); c,r=t['tile']
 s=next(s for s in t['matches'] if s['passed'] and s['key']==key)
 lon,lat=s['point']; name=s.get('decoderName',s['street']).upper()
 ctx=browser.new_context(viewport={'width':390,'height':844} if mobile else {'width':1100,'height':720},is_mobile=mobile,has_touch=mobile,service_workers='block')
 def route(req):
  url=req.request.url
  if url.startswith(origin+'/api/kc/tile/'):
   path=url.split('?')[0].split('/'); tc,tr=map(int,path[-2:])
   fixture=fixture_tiles.get((tc,tr))
   req.fulfill(json={'v':1,'c':tc,'r':tr,'s':fixture['roads'] if fixture else [],'b':[],'a':[],'n':[],'missing':['buildings','addresses']+([] if fixture else ['streets'])})
  elif url.startswith(origin+'/api/kc-today'):req.fulfill(status=503)
  elif url.startswith(origin+'/'):req.continue_()
  elif '/terrarium/14/' in url:req.fulfill(content_type='image/png',headers={'Access-Control-Allow-Origin':'*'},body=dem)
  else:req.abort()
 ctx.route('**/*',route)
 page=ctx.new_page(); page.set_default_timeout(60000)
 page.goto(origin+f'/kc-3d?quality=low&at={lat},{lon}',wait_until='domcontentloaded')
 page.wait_for_function("([c,r])=>window.KC3D && KC3D.city.live.get(c+','+r)?.tile.ground",arg=[c,r],timeout=60000)
 page.evaluate("KC3D.renderer.setPixelRatio(.3); KC3D.renderer.setSize(innerWidth,innerHeight)")
 page.evaluate("([lat,lon])=>KC3D.go(lat,lon,'Survey reference')",[lat,lon])
 page.wait_for_function("s=>document.querySelector('#street').textContent===s",arg=name)
 # At the simulated reference, source centerline and the HUD agree.
 start=page.evaluate("""()=>{ const {cam,city}=KC3D;
 return {x:cam.x,z:cam.z,g:city.geo.toLatLon(cam.x,cam.z),hud:document.querySelector('#gps').textContent,street:city.locate(cam.x,cam.z).street};}""")
 assert start['street']==name and abs(start['g']['lat']-lat)<.00002 and abs(start['g']['lon']-lon)<.00002,start
 print('touch' if mobile else 'desktop',name,'reference',start,flush=True)
 for mode in ('walk','drive'):
  page.evaluate("m=>KC3D.setMode(m)",mode)
  page.wait_for_function("s=>document.querySelector('#street').textContent===s",arg=name)
  before=page.evaluate("()=>({x:KC3D.cam.x,z:KC3D.cam.z})")
  page.keyboard.down('KeyW')
  try:page.wait_for_function("p=>Math.hypot(KC3D.cam.x-p.x,KC3D.cam.z-p.z)>1.5",arg=before,timeout=20000)
  finally:page.keyboard.up('KeyW')
  after=page.evaluate("""()=>{const {city,cam}=KC3D;return {x:cam.x,z:cam.z,g:city.geo.toLatLon(cam.x,cam.z),street:city.locate(cam.x,cam.z).street}}""")
  assert after['street']==name,(mode,after)
  page.wait_for_function("""()=>{const {city,cam}=KC3D;const g=city.geo.toLatLon(cam.x,cam.z);const gps=document.querySelector('#gps').textContent;
    return gps.startsWith(g.lat.toFixed(5)+', '+g.lon.toFixed(5));}""",timeout=20000)
  print(mode,round(math.hypot(after['x']-before['x'],after['z']-before['z']),2),'m',after['g'],flush=True)
 ctx.close()
if __name__=='__main__':
 with subprocess.Popen(['node','--input-type=module','-e',SERVER],cwd=ROOT,stdout=subprocess.PIPE,text=True) as server:
  try:
   origin=server.stdout.readline().strip(); assert origin.startswith('http://127.0.0.1:')
   with sync_playwright() as p:
    for mobile in (False,True):
     browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'),args=['--enable-unsafe-swiftshader','--mute-audio'])
     try:check(browser,origin,mobile)
     finally:browser.close()
  finally:server.terminate()
