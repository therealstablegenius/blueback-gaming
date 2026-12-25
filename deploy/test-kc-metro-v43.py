"""Disposable live-road fixture: exact source name, HUD GPS, walk and drive."""
import json, os, runpy, subprocess, sys
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT=Path(__file__).resolve().parents[1]
fixture=runpy.run_path(str(ROOT/'deploy/test-kc-metro-v33.py'))
batch=next((version for version in ('v47','v46','v45','v44') if '--'+version in sys.argv),'v43')
tiles=json.loads((ROOT/f'docs/street-atlas/kc-metro-{batch}/tile-samples.json').read_text())
samples=[(False,'metro-2039350-mettee_st'),(True,'metro-2958178-hillcrest_dr')] if batch == 'v44' else [
 (False,'metro-2941348-nw_highcliffe_ct'),(True,'metro-2938072-prairie_creek_dr')]
tile_map={tuple(t['tile']):t for t in tiles if not t.get('error')}
if batch=='v47':
 samples=[(False,'metro-2053775-knight_st'),(True,'metro-2046000-royalty_way')]
if batch=='v46':
 samples=[(False,'metro-2036000-verde_dr'),(True,'metro-2956288-clear_creek_dr')]
if batch=='v45':
 samples=[(False,'metro-2052575-s_carraige_rd'),(True,'metro-2956288-eagle_ln')]
 alias=next(s for s in tile_map[(7,23)]['matches'] if s['key']==samples[0][1])
 assert alias['canonicalKey']=='metro-2052575-s_carriage_rd'
 # Visit the source typo's checkpoint while requiring the independently verified name.
 alias.update(passed=True,decoderName='S Carriage Rd')
with subprocess.Popen(['node','--input-type=module','-e',fixture['SERVER']],cwd=ROOT,stdout=subprocess.PIPE,text=True) as server:
 try:
  origin=server.stdout.readline().strip(); assert origin.startswith('http://127.0.0.1:')
  with sync_playwright() as p:
   for mobile,key in samples:
    browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'),args=['--enable-unsafe-swiftshader','--mute-audio'])
    try:fixture['check'](browser,origin,mobile,tile_map,key)
    finally:browser.close()
 finally:server.terminate()
