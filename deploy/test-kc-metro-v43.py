"""Disposable live-road fixture: exact source name, HUD GPS, walk and drive."""
import json, os, runpy, subprocess
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT=Path(__file__).resolve().parents[1]
fixture=runpy.run_path(str(ROOT/'deploy/test-kc-metro-v33.py'))
tiles=json.loads((ROOT/'docs/street-atlas/kc-metro-v43/tile-samples.json').read_text())
tile_map={tuple(t['tile']):t for t in tiles if not t.get('error')}
with subprocess.Popen(['node','--input-type=module','-e',fixture['SERVER']],cwd=ROOT,stdout=subprocess.PIPE,text=True) as server:
 try:
  origin=server.stdout.readline().strip(); assert origin.startswith('http://127.0.0.1:')
  with sync_playwright() as p:
   for mobile,key in [(False,'metro-2941348-nw_highcliffe_ct'),(True,'metro-2938072-prairie_creek_dr')]:
    browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'),args=['--enable-unsafe-swiftshader','--mute-audio'])
    try:fixture['check'](browser,origin,mobile,tile_map,key)
    finally:browser.close()
 finally:server.terminate()
