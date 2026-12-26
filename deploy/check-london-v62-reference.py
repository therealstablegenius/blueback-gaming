"""Check independent OSM checkpoints against existing OS White's Grounds rendering.
Local-only browser with external access blocked and disposable data; no new runtime way.
"""
import json,math,os,runpy,subprocess
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1];SERVER=runpy.run_path(str(ROOT/'deploy/check-audio.py'))['SERVER']
points=json.loads((ROOT/'docs/street-atlas/sources/london-v62-reference-backfill.json').read_text())['summary']['white_grounds_comparison']['checkpoints'];assert len(points)==70

def check(browser,origin,mobile):
 ctx=browser.new_context(viewport={'width':390,'height':844} if mobile else {'width':1280,'height':720},has_touch=mobile,is_mobile=mobile,service_workers='block',reduced_motion='reduce')
 ctx.route('**/*',lambda r:r.continue_() if r.request.url.startswith(origin+'/') else r.abort())
 page=ctx.new_page();page.set_default_timeout(95000)
 page.goto(origin+'/casino-floor/truth-ave.html?city=ldn&osm=0&quality=low'+('&touch=1' if mobile else ''),wait_until='domcontentloaded')
 start=page.locator('#btn-start:enabled');start.wait_for();page.evaluate("TruthAve.renderer.setPixelRatio(.3);TruthAve.renderer.setSize(innerWidth,innerHeight)")
 (start.tap if mobile else start.click)();page.wait_for_function("TruthAve.state.phase==='running'")
 result=page.evaluate("""pts=>{const t=TruthAve,a=t.atlas,c=t.core;return pts.map(p=>{const [lon,lat]=p.coordinates,{x,z}=a.latLonToMeters(lat,lon),s=a.getPlayerLocationTelemetry(x,z),round=a.metersToLatLon(x,z),near=c.spatialIndex.queryRadius(x,z,4,[]);return {...p,street:s.street,blocked:!!c._hitsHorizontal(x,z,1.8,near),delta:Math.hypot(round.lat-lat,round.lon-lon)}})}""",points)
 summary=dict(total=len(result),exact=sum(r['street']=="WHITE'S GROUNDS" for r in result),blocked=sum(r['blocked'] for r in result),roundtripFailures=sum(r['delta']>=1e-9 for r in result))
 print('touch' if mobile else 'desktop',json.dumps(summary),flush=True)
 if summary!={'total':70,'exact':70,'blocked':0,'roundtripFailures':0}:
  print('held checkpoints',json.dumps([r for r in result if r['street']!="WHITE'S GROUNDS" or r['blocked'] or r['delta']>=1e-9]),flush=True)
  raise AssertionError(summary)
 # Set one independently mapped simulated position and inspect the actual HUD.
 p=points[len(points)//2]['coordinates'];page.evaluate("([lon,lat])=>{const t=TruthAve,p=t.atlas.latLonToMeters(lat,lon);t.core.setPosition(p.x,p.z)}",p)
 page.wait_for_function("""([lon,lat])=>document.querySelector('#hud-street').textContent===\"WHITE'S GROUNDS\"&&document.querySelector('#hud-gps').textContent===Math.abs(lat).toFixed(6)+'°N, '+Math.abs(lon).toFixed(6)+'°W'""",arg=p)
 # The adjacent Druid Street road must keep its own identity. The exact shared source node is not assigned to either exclusively.
 junction=page.evaluate("""()=>{const a=TruthAve.atlas,loc=(lon,lat)=>{const p=a.latLonToMeters(lat,lon);return a.getPlayerLocationTelemetry(p.x,p.z)};return {approach:loc(-.0796848,51.5020623),druid:loc(-.079759,51.50212335)}}""")
 assert junction['approach']['street']=="WHITE'S GROUNDS" and 'DRUID STREET' in junction['approach']['cross'],junction
 assert junction['druid']['street']=='DRUID STREET' and "WHITE'S GROUNDS" in junction['druid']['cross'],junction
 print('actual HUD and simulated WGS84 match; exact source-name transition',json.dumps(junction),flush=True);ctx.close()

with subprocess.Popen(['node','--input-type=module','-e',SERVER],cwd=ROOT,stdout=subprocess.PIPE,text=True) as server:
 try:
  origin=server.stdout.readline().strip();assert origin.startswith('http://127.0.0.1:')
  with sync_playwright() as p:
   for mobile in [False,True]:
    browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'),args=['--enable-unsafe-swiftshader','--mute-audio'])
    try:check(browser,origin,mobile)
    finally:browser.close()
 finally:server.terminate()
