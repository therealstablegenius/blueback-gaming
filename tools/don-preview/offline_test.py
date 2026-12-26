"""Exercise the built file with the network disconnected and a synthetic RAF clock."""
import os,sys,json
from pathlib import Path
from playwright.sync_api import sync_playwright
root = Path(__file__).resolve().parents[2]
path = Path(sys.argv[1]).resolve() if len(sys.argv)>1 else root/'dist/don-preview/the-don-complete.html'
out = Path(os.environ.get('THE_DON_SCREENSHOT_DIR',root/'test-results/don-preview'))
out.mkdir(exist_ok=True,parents=True)
with sync_playwright() as pw:
    launch = {'executable_path': os.environ['CHROMIUM_EXECUTABLE']} if os.environ.get('CHROMIUM_EXECUTABLE') else {}
    browser=pw.chromium.launch(**launch,headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
    print('Chromium',browser.version,flush=True)
    ctx=browser.new_context(viewport={'width':800,'height':500},offline=True,accept_downloads=True)
    pg=ctx.new_page()
    errors=[]; requests=[]
    pg.on('pageerror',lambda err:errors.append(str(err)))
    pg.on('request',lambda req:requests.append(req.url))
    pg.add_init_script("""window.next=[];window.requestAnimationFrame=f=>next.push(f);
    window.advance=(n=1,dt=200)=>{for(let i=0;i<n;i++){window.testTime+=dt;next.splice(0).forEach(fn=>fn(testTime))}};
    window.testTime=100;performance.now=()=>testTime;
    window.pad=[];Object.defineProperty(navigator,'getGamepads',{value:()=>[{id:'Standard',index:0,mapping:'standard',connected:true,axes:[0,0],
      buttons:Array.from({length:16},(_,i)=>({pressed:pad.includes(i)}))}]});
    window.open=(url)=>{window.intent=url};
    Object.defineProperty(navigator,'clipboard',{value:{writeText:async(text)=>window.copied=text}});""")
    pg.goto(path.as_uri()); pg.evaluate('advance()')
    assert pg.locator('body').get_attribute('data-phase')=='ready',errors
    def value(id):return pg.locator('#'+id).text_content()
    def click(id):pg.evaluate("id=>document.getElementById(id).click()",id)
    def tick(n=1):pg.evaluate('n=>advance(n)',n)
    def snap(name):pg.screenshot(path=out/(name+'.png'),timeout=60000)
    print(pg.evaluate("""()=>{const gl=document.getElementById('world').getContext('webgl2');
      return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)}"""),flush=True)
    pg.keyboard.press('v')
    assert pg.locator('#btn-voice').get_attribute('aria-pressed')=='false'
    pg.keyboard.press('m');assert 'Play as' in value('btn-role')
    pg.keyboard.press('m');assert 'Fly with' in value('btn-role')
    pg.keyboard.press('x');assert 'off' in value('btn-lights')
    pg.keyboard.press('l');assert 'on' in value('btn-lights')
    pg.keyboard.down('c');pg.keyboard.down('c');pg.keyboard.up('c')
    assert 'Cockpit' in value('btn-view')
    pg.evaluate('pad=[3];advance(3)');assert 'Chase' in value('btn-view')
    pg.evaluate('pad=[];advance()')
    click('start')
    for n,mode in enumerate(['sub','ground','air']):
        pg.keyboard.press(['2','3','1'][n]);tick(2)
        assert pg.locator('#btn-mode-'+mode).get_attribute('aria-pressed')=='true'
    pg.keyboard.press('Escape');paused=value('timer');tick(4);assert paused==value('timer')
    pg.keyboard.press('Escape')
    pg.keyboard.press('Equal');pg.keyboard.press('Equal');pg.keyboard.press('Equal');tick(4)
    assert value('hud-power')=='90%' and int(value('hud-reserve')[:-1])<100
    pg.keyboard.press('r');tick()
    assert value('hud-power')=='50%' and value('hud-reserve')=='100%'
    click('reset');tick()
    assert value('hud-gates')=='0 / 8' and value('timer')=='00:00.0'
    print('Mode, pad latch, command, power, reserve, rescue and reset checks passed',flush=True)
    click('start')
    tick(30)
    assert value('hud-gates')=='2 / 8' and 'wide' in value('comms-text').lower()
    # Correct the missed approach, steering from the actual guide.
    for i in range(120):
        if pg.locator('#op-overlay').evaluate('e=>e.open'):break
        guide=value('guide')
        key='ArrowRight' if 'Right' in guide else 'ArrowLeft' if 'Left' in guide else None
        if key:pg.keyboard.down(key)
        tick()
        if key:pg.keyboard.up(key)
    assert value('rc-gates')=='8 / 8',(errors,value('hud-gates'),value('guide'))
    assert value('rc-grade')=='S+' and value('rc-time')!='00:00.0'
    assert int(value('score'))>0
    snap('operation-complete')
    click('btn-copy-score');click('btn-share-x')
    assert pg.evaluate("copied.includes('8 / 8') && intent.startsWith('https://x.com/intent/tweet?')")
    with pg.expect_download(timeout=15000) as dl:click('btn-download-card')
    dl.value.save_as(out/'rank-card.png')
    png=(out/'rank-card.png').read_bytes()
    assert png[:8]==b'\x89PNG\r\n\x1a\n' and int.from_bytes(png[16:20],'big')==1200
    print(json.dumps({k:value(k) for k in ['rc-score','rc-time','rc-role','rc-grade','rc-gates']}),flush=True)
    click('btn-hangar');tick()
    assert pg.locator('body').get_attribute('data-phase')=='ready'
    assert not errors and requests==[path.as_uri()],(errors,requests)
    print('Offline file, gate retries, completion, PNG, mocked clipboard and X intent passed',flush=True)
    ctx.close()
    browser.close()
with sync_playwright() as pw:
    browser=pw.chromium.launch(**launch,headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
    ctx=browser.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,
        device_scale_factor=1,reduced_motion='reduce',offline=True)
    pg=ctx.new_page()
    errors=[]; requests=[]
    pg.on('pageerror',lambda err:errors.append(str(err)))
    pg.on('request',lambda req:requests.append(req.url))
    pg.add_init_script("""window.radio=[]; window.calls=0;
      Object.defineProperty(window,'speechSynthesis',{value:{
      getVoices:()=>[{localService:true,lang:'en-US'}],speak:u=>radio.push(u.text),cancel:()=>{}}});
      window.SpeechSynthesisUtterance=class{constructor(t){this.text=t}};
      const sourceStart=AudioBufferSourceNode.prototype.start;
      AudioBufferSourceNode.prototype.start=function(...args){calls++;return sourceStart.apply(this,args)};
    """)
    pg.goto(path.as_uri())
    pg.wait_for_timeout(450)
    snap('mobile-ready')
    pg.locator('#start').tap()
    pg.wait_for_function("document.getElementById('hud-pace').textContent!=='0'")
    assert pg.locator('#touch').is_visible()
    assert pg.locator('#cockpit-comms').is_visible()
    pg.locator('[data-key=Equal]').tap()
    pg.wait_for_function("document.getElementById('hud-power').textContent==='70%'")
    pg.locator('#btn-mode-sub').tap()
    assert pg.locator('#btn-mode-sub').get_attribute('aria-pressed')=='true'
    pg.locator('#btn-mode-ground').tap()
    assert pg.locator('#btn-mode-ground').get_attribute('aria-pressed')=='true'
    pg.locator('#btn-view').tap()
    assert 'Cockpit' in value('btn-view')
    pg.locator('#btn-rescue').tap()
    pg.wait_for_function("document.getElementById('hud-power').textContent==='50%'")
    pg.locator('#pause').tap()
    paused=value('timer')
    pg.wait_for_timeout(250)
    assert value('timer')==paused
    audio=pg.evaluate('({radio,calls})')
    assert len(audio['radio'])>=3 and audio['calls']>0,audio
    pg.locator('#reset').tap()
    assert pg.locator('#intro').is_visible()
    assert not errors and requests==[path.as_uri()],(errors,requests)
    print('Offline touch, reduced motion, camera, power, domain, rescue and reset passed',audio,flush=True)
    ctx.close()
    browser.close()
