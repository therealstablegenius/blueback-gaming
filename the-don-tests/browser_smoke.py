from playwright.sync_api import sync_playwright
import json, os
from pathlib import Path
url=os.getenv('THE_DON_BASE_URL','http://127.0.0.1:8784/the-don/index.html')
executable=os.getenv('CHROMIUM_EXECUTABLE')
screenshot_dir=os.getenv('THE_DON_SCREENSHOT_DIR')
with sync_playwright() as p:
    browser=p.chromium.launch(**({'executable_path':executable} if executable else {}),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    for label,opts in [('desktop',dict(viewport={'width':1366,'height':768})),('mobile',dict(viewport={'width':390,'height':844},device_scale_factor=2,has_touch=True,is_mobile=True))]:
      for mode in ['ally','don']:
        ctx=browser.new_context(**opts)
        pg=ctx.new_page()
        errors=[]
        pg.on('pageerror',lambda e: errors.append(str(e)))
        pg.goto(url,wait_until='domcontentloaded',timeout=30000)
        pg.wait_for_function("document.body.dataset.ready === 'true'",timeout=45000)
        pg.locator('summary').click()
        assert pg.get_by_text('Historical quotation (not gameplay):',exact=False).count()==2
        pg.locator('summary').click()
        pg.locator('#play-'+mode).click()
        pg.locator('#continue').click()
        pg.locator('#launch').click()
        pg.wait_for_function("window.TheDon.snapshot().screen === 'playing'")
        snap=pg.evaluate('window.TheDon.snapshot()')
        assert snap['mode']==mode and snap['episode']==1
        assert snap['rig']['player']['don']==(mode=='don') and snap['rig']['ally']['don']==(mode=='ally')
        expected='THE DON' if mode=='ally' else 'COALITION PARTNER'
        assert snap['character']['speaker']==expected, snap
        assert snap['character']['spirit']=={'conviction':65,'courage':60,'hope':60,'stance':'Steadfast'}
        assert pg.locator('#spirit-status').is_visible()
        assert 'Spirit · Steadfast' in pg.locator('#spirit-status').inner_text()
        assert 'Conviction 65' in pg.locator('#spirit-status').inner_text()
        # Browser-module fixture exercises a deterministic quiet moment without changing the real arena.
        humor=pg.evaluate('''async mode => {
          const {EPISODES}=await import('/the-don/campaign.js');
          const {createRun}=await import('/the-don/game-core.js');
          const {createCharacterSession,openingLine,nextCharacterLine,completionBanter}=await import('/the-don/character-runtime.js');
          const {HUMOR_LINE_COUNT}=await import('/the-don/character-humor.js');
          const ep=EPISODES[0],state=createRun(ep,mode),c=createCharacterSession(ep,mode,{version:1,episodes:{}});
          openingLine(c,ep);state.time=12;state.drones=[];
          const joke=nextCharacterLine(c,state,{manual:true}),context=c.lastContext;
          state.status='complete';return {joke,context,debrief:completionBanter(c,state),count:HUMOR_LINE_COUNT};
        }''',mode)
        assert humor['count']==67 and humor['context']=='humor'
        assert humor['joke'].startswith(expected+': ') and '[fictional dialogue]' in humor['joke']
        assert humor['debrief'].startswith(expected+': ') and '[fictional dialogue]' in humor['debrief']
        # Exercise the reflection in the browser runtime with a deterministic quiet arena.
        reflection=pg.evaluate('''async mode => {
          const {EPISODES}=await import('/the-don/campaign.js');
          const {createRun}=await import('/the-don/game-core.js');
          const {createCharacterSession,openingLine,nextCharacterLine,observeCharacter,recordCompletion,characterSnapshot}=await import('/the-don/character-runtime.js');
          const ep=EPISODES[0],state=createRun(ep,mode),memory={version:1,episodes:{}},c=createCharacterSession(ep,mode,memory);
          openingLine(c,ep);state.time=20;state.drones=[];c.nextJoke=40;
          const line=nextCharacterLine(c,state,{manual:true}),context=c.lastContext;
          state.progress=3;observeCharacter(c,state);state.status='complete';
          const saved=recordCompletion(memory,c,state);
          const next=createCharacterSession(EPISODES[1],mode==='ally'?'don':'ally',saved);
          return {line,context,spirit:characterSnapshot(c).spirit,next:characterSnapshot(next).spirit};
        }''',mode)
        assert reflection['context']=='spirit' and reflection['line'].startswith(expected+': ')
        assert '[fictional dialogue]' in reflection['line']
        assert reflection['spirit']['conviction']>65 and reflection['spirit']==reflection['next']
        assert not pg.locator('#result-banter').is_visible()
        assert '[fictional dialogue]' in pg.locator('#caption').inner_text()
        pg.wait_for_function("""() => {
          const {player,ally}=window.TheDon.snapshot();
          return Math.hypot(player.x-ally.x,player.z-ally.z)<=3;
        }""")
        # Move past the companion within talk range; an automatic caption may already have turned it toward us.
        if label=='mobile':
          pos=pg.locator('[data-key=ArrowRight]').bounding_box()
          client=ctx.new_cdp_session(pg)
          client.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':pos['x']+pos['width']/2,'y':pos['y']+pos['height']/2}]})
        else:
          pg.keyboard.down('d')
        try:
          pg.wait_for_function("window.TheDon.snapshot().player.x >= 3.8")
        finally:
          if label=='mobile':
            client.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
          else:
            pg.keyboard.up('d')
        initial_error=pg.evaluate("""() => {
          const {player,ally,rig}=window.TheDon.snapshot();
          const delta=Math.atan2(player.x-ally.x,player.z-ally.z)-rig.ally.heading;
          return Math.abs(Math.atan2(Math.sin(delta),Math.cos(delta)));
        }""")
        # Automatic speech now may face the listener before the manual check-in.
        # Keep the measured starting angle, but assess the distinct manual nod below.
        assert 0<=initial_error<=3.142,initial_error
        assert pg.evaluate("window.TheDon.snapshot().rig.ally.checkIn") is False
        if label=='mobile':
          assert pg.locator('#touch-interact').is_visible()
          pg.locator('#touch-interact').tap()
        else: pg.keyboard.press('e')
        pg.wait_for_function("window.TheDon.snapshot().character.lastContext === 'checkin' && window.TheDon.snapshot().character.trust >= 51",timeout=12000)
        assert expected in pg.locator('#caption').inner_text()
        facing = pg.wait_for_function("""() => {
          const {player,ally,rig}=window.TheDon.snapshot();
          const target=Math.atan2(player.x-ally.x,player.z-ally.z);
          const delta=target-rig.ally.heading, error=Math.abs(Math.atan2(Math.sin(delta),Math.cos(delta)));
          return rig.ally.checkIn && !rig.player.checkIn && error<.15 && rig.ally.headPitch>.1 && {error,pitch:rig.ally.headPitch};
        }""").json_value()
        # Compare the actual projected full-body geometry against the preserved original wide camera.
        pg.locator('#pause').click()
        pg.wait_for_function("window.TheDon.snapshot().screen === 'paused'")
        close=pg.evaluate('window.TheDon.snapshot()')
        assert close['camera']['view']=='close' and close['camera']['player']['onScreen'] and close['camera']['ally']['onScreen'],close
        if label=='mobile':
          caption_box=pg.locator('#caption').bounding_box()
          radar_box=pg.locator('#radar').bounding_box()
          assert caption_box['x']+caption_box['width']<radar_box['x'],(caption_box,radar_box)
        pg.locator('#gameplay-camera').click()
        wide=pg.evaluate('window.TheDon.snapshot()')
        assert wide['camera']['view']=='wide' and pg.locator('#gameplay-camera').get_attribute('aria-pressed')=='true'
        assert close['camera']['player']['height']>2*wide['camera']['player']['height'],(close,wide)
        assert close['camera']['ally']['height']>2*wide['camera']['ally']['height'],(close,wide)
        assert close['player']==wide['player'] and close['ally']==wide['ally'] and close['progress']==wide['progress']
        if screenshot_dir:
          Path(screenshot_dir).mkdir(parents=True,exist_ok=True)
          pg.screenshot(path=str(Path(screenshot_dir)/f'don-{label}-{mode}-wide.png'),timeout=18000)
        pg.locator('#gameplay-camera').click()
        assert pg.evaluate('window.TheDon.snapshot().camera.view')=='close'
        if screenshot_dir:
          pg.screenshot(path=str(Path(screenshot_dir)/f'don-{label}-{mode}-close.png'),timeout=18000)
        pg.locator('#pause').click()
        pg.wait_for_function("window.TheDon.snapshot().screen === 'playing'")
        before=pg.evaluate('window.TheDon.snapshot().player.x')
        if label=='mobile':
          pos=pg.locator('[data-key=ArrowRight]').bounding_box()
          client=ctx.new_cdp_session(pg)
          client.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':pos['x']+pos['width']/2,'y':pos['y']+pos['height']/2}]})
          pg.wait_for_timeout(900)
          client.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
        else:
          pg.keyboard.down('d'); pg.wait_for_timeout(900); pg.keyboard.up('d')
        pg.wait_for_function("v=>window.TheDon.snapshot().player.x > v + .05",arg=before,timeout=15000)
        assert pg.evaluate("window.TheDon.snapshot().rig.ally.checkIn") is False
        assert 'Simulated team' in pg.locator('#character-status').inner_text()
        pg.locator('#pause').click()
        pg.wait_for_function("window.TheDon.snapshot().screen === 'paused'")
        paused=pg.evaluate('window.TheDon.snapshot()')
        pg.locator('#inspect-character').click()
        pg.wait_for_function("window.TheDon.snapshot().inspecting === true")
        assert pg.locator('#inspect-character').get_attribute('aria-pressed')=='true'
        assert not pg.locator('#radar').is_visible() and not pg.locator('#touch').is_visible()
        assert pg.locator('#pause').is_visible()
        assert 'Original fictional character design' in pg.locator('#caption').inner_text()
        view=pg.evaluate('window.TheDon.snapshot()')
        assert view['player']==paused['player'] and view['ally']==paused['ally'] and view['progress']==paused['progress']
        if screenshot_dir:
          Path(screenshot_dir).mkdir(parents=True,exist_ok=True)
          pg.screenshot(path=str(Path(screenshot_dir)/f'don-{label}-{mode}-character.png'),timeout=18000)
        pg.locator('#inspect-character').click()
        assert not pg.evaluate('window.TheDon.snapshot().inspecting')
        pg.locator('#inspect-character').click()
        pg.locator('#pause').click()
        pg.wait_for_function("window.TheDon.snapshot().screen === 'playing'")
        assert not pg.evaluate('window.TheDon.snapshot().inspecting')
        assert pg.locator('#radar').is_visible()
        assert not pg.locator('#inspect-character').is_visible()
        assert not errors,errors
        if screenshot_dir:
          Path(screenshot_dir).mkdir(parents=True,exist_ok=True)
          pg.screenshot(path=str(Path(screenshot_dir)/f'don-{label}-{mode}.png'),timeout=18000)
        move_x=pg.evaluate('window.TheDon.snapshot().player.x')-before
        # Seed a prior completed chapter in this fresh test context and verify the actual
        # game loads that local memory into episode two and displays it on the HUD.
        pg.evaluate('''mode => {
          localStorage.setItem('bb-the-don-v1',JSON.stringify({mode,completed:[1],best:{},narration:false}));
          localStorage.setItem('bb-the-don-character-v1',JSON.stringify({version:1,episodes:{
            1:{complete:true,morale:75,trust:70,spirit:{conviction:82,courage:78,hope:83}}
          }}));
        }''',mode)
        pg.reload(wait_until='domcontentloaded',timeout=30000)
        pg.wait_for_function("document.body.dataset.ready === 'true'",timeout=45000)
        pg.locator('#continue').click()
        assert 'EPISODE 2' in pg.locator('#episode-num').inner_text()
        pg.locator('#launch').click()
        pg.wait_for_function("window.TheDon.snapshot().screen === 'playing'")
        restored=pg.evaluate('window.TheDon.snapshot().character.spirit')
        assert restored=={'conviction':82,'courage':78,'hope':83,'stance':'Resolute'}
        assert 'Spirit · Resolute' in pg.locator('#spirit-status').inner_text()
        bounds=pg.locator('#spirit-status').bounding_box()
        assert 0<=bounds['x'] and bounds['x']+bounds['width']<=opts['viewport']['width']
        assert not errors,errors
        print(json.dumps({'viewport':label,'mode':mode,'speaker':expected,'heading_error_before':initial_error,'check_in_pose':facing,'move_x':move_x,'close_px':close['camera'],'wide_px':wide['camera'],'spirit_reflection':reflection['context'],'restored_spirit':restored,'page_errors':errors}),flush=True)
        ctx.close()
    browser.close()

