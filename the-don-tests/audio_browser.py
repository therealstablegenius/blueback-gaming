"""Isolated real-media regression. Start a server with the built assets before running."""
import os
from playwright.sync_api import sync_playwright
BASE=os.environ.get('THE_DON_BASE_URL','http://127.0.0.1:8765/the-don/index.html')
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE') or None,headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 for size in [(1366,768),(390,844)]:
  page=browser.new_page(viewport={'width':size[0],'height':size[1]},is_mobile=size[0]<500,has_touch=size[0]<500)
  errors=[]
  page.on('pageerror',lambda e: errors.append(str(e)))
  page.add_init_script("""(() => {window.__audio=[];const Native=window.Audio;window.Audio=function(...args){const a=new Native(...args);window.__audio.push(a);return a;};window.Audio.prototype=Native.prototype;})();""")
  page.goto(BASE,wait_until='domcontentloaded',timeout=30000)
  page.wait_for_function("document.body.dataset.ready==='true'",timeout=30000)
  page.wait_for_function("document.getElementById('audio-status').textContent.includes('ready')",timeout=20000)
  page.locator('#opening-narrate').click()
  page.wait_for_function("window.__audio.some(a=>a.src.endsWith('opening.mp3')&&a.currentTime>0.15&&!a.paused)",timeout=20000)
  assert page.evaluate("window.__audio.some(a=>a.src.endsWith('score.mp3')&&a.volume===0.12&&!a.paused)")
  page.locator('#continue').click()
  page.wait_for_function("window.__audio.some(a=>a.src.endsWith('episode-1.mp3')&&a.currentTime>0.15&&!a.paused)",timeout=20000)
  assert page.evaluate("window.__audio.filter(a=>!a.paused&&!a.loop).length===1")
  page.locator('#sound').click()
  page.wait_for_function("window.__audio.filter(a=>!a.paused&&!a.loop).length===0")
  page.locator('#music').click()
  page.wait_for_function("window.__audio.every(a=>a.paused)")
  page.locator('#brief-narrate').click()
  page.wait_for_function("window.__audio.some(a=>a.src.endsWith('episode-1.mp3')&&a.currentTime>0.1&&!a.paused)",timeout=15000)
  page.locator('#launch').click()
  page.wait_for_function("window.TheDon.snapshot().screen==='playing'")
  assert page.evaluate("window.__audio.every(a=>a.paused)"),'briefing speech must stop when gameplay begins'
  page.locator('#pause').click()
  assert page.evaluate("window.TheDon.snapshot().screen==='paused'")
  assert not errors,errors
  print(f'{size[0]}x{size[1]}: real MP3 playback, ducking, interruption, manual replay, mute, launch and pause PASS')
  page.close()
 browser.close()
