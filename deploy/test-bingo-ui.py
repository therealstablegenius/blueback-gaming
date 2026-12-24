"""Bingo renderer regression in a real browser with mocked room state and no live play.
Run: python deploy/test-bingo-ui.py --root . --chromium /path/to/chromium --output /tmp/bingo --profile desktop
"""
import argparse,json,re
from pathlib import Path
from playwright.sync_api import sync_playwright

p=argparse.ArgumentParser()
p.add_argument('--root',type=Path,default=Path(__file__).resolve().parents[1])
p.add_argument('--chromium',required=True)
p.add_argument('--output',type=Path,required=True)
p.add_argument('--profile',choices=['desktop','phone','small'],required=True)
p.add_argument('--benchmark',action='store_true')
p.add_argument('--low-memory',action='store_true',help='single-process Chromium fallback for constrained runners; not hardware representative')
p.add_argument("--game",choices=["bingo","trucker-bingo"])
a=p.parse_args()
a.output.mkdir(parents=True,exist_ok=True)
public=a.root/'public'
html=re.sub(r'<script\b[^>]*>.*?</script>','',(public/'room.html').read_text(),flags=re.S|re.I)
html=re.sub(r'<link\b[^>]*>','',html,flags=re.I)
mock="""
window.calls=[];window.nextResponse=null;window.fixtureFailure=false;
const BB={names:{bingo:'Bingo','trucker-bingo':'Trucker Bingo'},text(t,x,c){const e=document.createElement(t);e.textContent=x;if(c)e.className=c;return e},button(label,fn,cls){const b=document.createElement('button');b.className=cls;b.textContent=label;b.onclick=fn;return b},key:()=>'fixture-key',auth:()=>({guest:()=>{throw Error('no guest calls permitted')}}),api:async(path,method,body)=>{if(path!=='/rooms/fixture-room'&&path!=='/rooms/fixture-room/action')throw Error('unexpected API');if(method==='POST'){calls.push(JSON.parse(JSON.stringify(body)));if(window.fixtureFailure)throw Error('fixture interrupted')}return structuredClone(nextResponse)}};
window.setInterval=()=>0;
"""
fixture="""
window.install=v=>{user={fixture:true};roomId='fixture-room';room=structuredClone(v);game=v.game;selection=[];source=null;pending=null;sending=false;paused=false;refreshing=false;calls.length=0;window.fixtureFailure=false;render()};
window.poll=async v=>{window.nextResponse=structuredClone(v);await pollRoom()};
window.setNext=v=>window.nextResponse=structuredClone(v);
window.busy=()=>{pending={key:'fixture-key',version:room.version,action:{type:'call'}};render()};
window.snap=()=>({version:room.version,pending:!!pending,focus:document.activeElement?.dataset.bingoFocus,actionFocus:document.activeElement?.id});
"""
road_names=['Weigh station','30-minute break','11-hour rule','14-hour window','ELD','Runaway truck ramp','Jake brake','CB channel 19','10-4','Diesel pump','Pre-trip inspection','Air brakes','Fifth wheel','Kingpin','18 wheeler','Reefer','Flatbed','Tanker','Hazmat placard','13 ft 6 in','Black ice','Chain law','No-zone','Wide right turn','Deadhead','Bobtail','Bill of lading','Load board','Owner-operator','CDL Class A','I-70','I-35','Mile marker','Work zone','Rumble strip','Mud flaps','Truck stop','Dispatch','Double clutch','Sleeper berth']
road=[[name,'Fixture lesson for '+name+'.'] for name in road_names]
classic=[1,16,31,46,61,2,17,32,47,62,3,18,0,48,63,4,19,34,49,64,5,20,35,50,65]
trucker=list(range(1,13))+[0]+list(range(13,25))
def state(game,called=None,version=1,finished=False,winner=0,lines=None,legal=None,seat=0,room_id='fixture-room'):
    card=trucker if game=='trucker-bingo' else classic
    called=[] if called is None else called
    marks=[v==0 or v in called for v in card]
    s=dict(game=game,called=called,card=card,marks=marks,opponentMarks=4,finished=finished,legal=([{'type':'call'}] if not finished else []) if legal is None else legal,message='Fixture status',winner=winner if finished else None)
    if lines is not None:s['lines']=lines
    if game=='trucker-bingo':s['road']=road
    return dict(id=room_id,game=game,seat=seat,version=version,status='active',players=['You','Fixture opponent'],solo=False,state=s)
def label(game,x):
    return road_names[x-1] if game=='trucker-bingo' else 'BINGO'[(x-1)//15]+'-'+str(x)
def run(page,game,touch):
    c={}
    def check(name,value):c[name]=bool(value)
    def install(v):page.evaluate('v=>install(v)',v)
    def poll(v):page.evaluate('v=>poll(v)',v)
    def snap():return page.evaluate('snap()')
    def press(e):e.tap() if touch else e.click()
    is_trucker=game=='trucker-bingo'
    first=6 if is_trucker else 1
    nonmatch=40 if is_trucker else 75
    other=2 if is_trucker else 16
    first_label=label(game,first)
    call=page.locator('#game-controls button').first
    cells=page.locator('.bingo-cell')
    hist=page.locator('.bingo-history')
    summary=page.locator('.bingo-history summary')
    install(state(game))
    check('25 card cells',cells.count()==25)
    check('free only marked initially',page.locator('.bingo-cell.marked').count()==1)
    check('initial clear call prompt','Ready to call' in page.locator('#game-area').inner_text())
    check('explicit automatic mark instruction','automatic' in page.locator('#game-area').inner_text().lower())
    check('call button at least 44 CSS px',call.bounding_box()['height']>=44)
    check('call ready at start',call.is_enabled())
    check('primary call beside current call before card',page.evaluate("document.querySelector('#game-controls button').getBoundingClientRect().bottom<=document.querySelector('.bingo-card').getBoundingClientRect().top"))
    check('native semantic table with five rows',page.locator('table.bingo-card tbody tr').count()==5 and page.locator('table.bingo-card caption').count()==1)
    check('correct header count',page.locator('table.bingo-card th[scope=col]').count()==(0 if is_trucker else 5))
    # Native accessibility tree row/cell, not a keyboard grid.
    tree=page.locator('.bingo-card').aria_snapshot()
    check('native accessible table and row children','table' in tree and 'row' in tree and 'cell' in tree)
    install(state(game,[first,nonmatch,other],2))
    check('no horizontal page overflow',page.evaluate('document.documentElement.scrollWidth<=innerWidth'))
    check('no tile content clipping',page.locator('.bingo-cell').evaluate_all('els=>els.every(e=>e.scrollWidth<=e.clientWidth+1 && e.scrollHeight<=e.clientHeight+1)'))
    check('marked state matches server exactly',page.locator('.bingo-cell.marked').count()==3)
    check('noncolor mark indicator',page.locator('.bingo-mark').count()==3)
    check('latest cell identified',page.locator('.bingo-cell.latest').count()==1 and 'latest call' in page.locator('.bingo-cell.latest').get_attribute('aria-label'))
    check('latest visible call label',label(game,other) in page.locator('.bingo-call').inner_text())
    check('latest match disclosed','On your card' in page.locator('.bingo-call').inner_text())
    check('accessible call status',label(game,other) in page.locator('#game-status').inner_text() and '3 of 25' in page.locator('#game-status').inner_text())
    check('full chronological history',hist.locator('li').all_text_contents()==[first_label,label(game,nonmatch),label(game,other)])
    if summary.count():press(summary)
    check('call history can be opened',hist.count()==1 and hist.evaluate('e=>e.open'))
    if summary.count():summary.focus()
    poll(state(game,[first,nonmatch,other],3))
    check('opponent update preserves open history',hist.count()==1 and hist.evaluate('e=>e.open'))
    check('history retains keyboard focus',snap().get('focus')=='history')
    if summary.count() and hist.evaluate('e=>e.open'):press(summary)
    call.focus();poll(state(game,[first,nonmatch,other],4))
    check('opponent update retains call focus',snap().get('focus')=='call')
    check('no simulated actions on poll',page.evaluate('calls.length===0'))
    # Matched visual state before own action. No browser screenshot wait on a tall full-page.
    page.locator('#room-play').screenshot(path=str(a.output/f'{game}-{a.profile}.jpg'),type='jpeg',quality=82,animations='disabled',timeout=8000)
    layout=page.evaluate("""()=>{const area=document.getElementById('game-area'),room=document.getElementById('room-play'),c=document.querySelector('#game-controls button');return {areaHeight:area.getBoundingClientRect().height,callTopFromRoom:c.getBoundingClientRect().top-room.getBoundingClientRect().top,callHeight:c.getBoundingClientRect().height,cardWidth:document.querySelector('.bingo-card').getBoundingClientRect().width,minRoadFont:getComputedStyle(document.querySelector('.bingo-cell')).fontSize}}""")
    page.evaluate('v=>setNext(v)',state(game,[first,nonmatch,other,nonmatch-1],5))
    if call.is_enabled():
        if touch:press(call)
        else:call.focus();page.keyboard.press('Space')
        page.wait_for_function('calls.length===1')
    check('exact single call action and version',page.evaluate('calls.length===1 && calls[0].version===4 && JSON.stringify(calls[0].action)===JSON.stringify({type:"call"})'))
    check('own action updates displayed version',snap()['version']==5)
    check('own call keyboard/pointer focus recovers',snap().get('focus')=='call')
    check('latest nonmatch explicitly shown','Not on your card' in page.locator('.bingo-call').inner_text())
    install(state(game,[first],2));page.evaluate('busy()')
    check('pending call disabled',call.is_disabled())
    install(state(game,[first],2,legal=[]))
    check('no legal action disabled',call.is_disabled())
    install(state(game,[first],2));press(page.get_by_role('button',name='Pause',exact=True))
    check('pause disables call',call.is_disabled())
    press(page.locator('.pause-veil').get_by_role('button',name='Resume'))
    check('resume restores eligible call',call.is_enabled())
    install(state(game,[first],2))
    page.evaluate('fixtureFailure=true');call.focus();press(call)
    check('interrupted request remains pending and guarded',snap()['pending'] and call.is_disabled())
    check('retry action available',page.locator('#retry-action').is_visible())
    page.evaluate('v=>{fixtureFailure=false;setNext(v)}',state(game,[first,other],3))
    press(page.locator('#retry-action'))
    check('retry resends exact existing idempotent envelope',page.evaluate('calls.length===2 && JSON.stringify(calls[0])===JSON.stringify(calls[1]) && !snap().pending'))
    # Final wins come only from reconciled snapshot, never client-computed.
    winners=trucker[:5] if is_trucker else classic[:5]
    install(state(game,winners,6,True,0,[list(range(5)),None]))
    check('finished marks exact authoritative line',page.locator('.bingo-cell.win').count()==5)
    check('winning line is textual for AT','winning line' in (page.locator('.bingo-cell.win').first.get_attribute('aria-label') or ''))
    check('completion practice-only summary',page.locator('.bingo-result').count()==1 and 'no wager' in page.locator('.bingo-result').inner_text())
    check('finished cannot call',call.is_disabled())
    install(state(game,winners,7,True,1,[None,list(range(5))]))
    check('opponent line not painted onto your card',page.locator('.bingo-cell.win').count()==0)
    check('opponent result truthful',page.locator('.bingo-result').count()==1 and 'Opponent won' in page.locator('.bingo-result').inner_text())
    install(state(game,winners,8,True,None,[list(range(5)),list(range(5))]))
    check('tie result truthful',page.locator('.bingo-result').count()==1 and 'tied' in page.locator('.bingo-result').inner_text())
    install(state(game,[first,other],2))
    if summary.count():press(summary)
    poll(state(game,[first,other],3,room_id='other'))
    check('new room does not inherit history state',hist.count()==1 and not hist.evaluate('e=>e.open'))
    if is_trucker:
        check('existing trucker links preserved',page.locator('#game-area a[href="/start-yo-diesel"]').count()==1 and page.locator('#game-area a[href="https://truckitup.io/"]').count()==1)
    synthetic=None
    if a.benchmark:
        synthetic=page.evaluate("""v=>{install(v);const samples=[];for(let i=0;i<26;i++){const t=performance.now();render();document.querySelector('.bingo-card').getBoundingClientRect();if(i>=6)samples.push(+(performance.now()-t).toFixed(3))}return {samples,heapBytes:performance.memory?.usedJSHeapSize??null}}""",state(game,[first,other,nonmatch],1))
    return dict(game=game,profile=a.profile,passed=sum(c.values()),total=len(c),checks=c,layout=layout,syntheticDom=synthetic)
profiles={'desktop':(1280,720,False),'phone':(390,844,True),'small':(320,568,True)}
w,h,touch=profiles[a.profile]
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=a.chromium,headless=True,args=['--no-sandbox','--disable-gpu','--disable-dev-shm-usage','--enable-precise-memory-info']+(['--single-process','--no-zygote'] if a.low_memory else []))
    ctx=browser.new_context(viewport=dict(width=w,height=h),device_scale_factor=1,has_touch=touch,is_mobile=touch,reduced_motion='reduce')
    out=[]
    for game in ([a.game] if a.game else ['bingo','trucker-bingo']):
        page=ctx.new_page()
        page.route('**/*',lambda r:r.abort())
        page.set_content(html)
        for css in ['lobby.css','room.css']:page.add_style_tag(content=(public/css).read_text())
        page.add_script_tag(content=mock)
        page.add_script_tag(content=(public/'parlor-room.js').read_text())
        page.add_script_tag(content=(public/'room.js').read_text()+'\n'+fixture)
        row=run(page,game,touch);out.append(row)
        print(game,a.profile,row['passed'],'/',row['total'],[k for k,v in row['checks'].items() if not v],flush=True)
        page.close()
    (a.output/'results.json').write_text(json.dumps(dict(browser=browser.version,css_pixels=[w,h],method='offline actual DOM; mock transport; software rendering; DPR1; reduced motion',singleProcess=a.low_memory,results=out),indent=2)+'\n')
    browser.close()
raise SystemExit(0 if all(r['passed']==r['total'] for r in out) else 1)
