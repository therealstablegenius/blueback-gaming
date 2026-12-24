"""Offline browser regression for Pai Gow splits and Three Card Poker decisions.
Run: python deploy/test-pai-gow-ui.py --root . --chromium /path/to/chromium --output /tmp/poker-ui
Real room.html, room.js, parlor-room.js and CSS; mocked state transport (no real play/accounts).
"""
import argparse, json, re
from pathlib import Path
from playwright.sync_api import sync_playwright

p=argparse.ArgumentParser()
p.add_argument('--root',type=Path,default=Path(__file__).resolve().parents[1])
p.add_argument('--chromium',required=True)
p.add_argument('--output',type=Path,required=True)
p.add_argument('--profile',choices=['desktop','phone','small'],help='run only this viewport if browser memory is constrained')
p.add_argument('--benchmark',action='store_true',help='measure synthetic synchronous DOM render and layout cost after the checks')
args=p.parse_args()
args.output.mkdir(parents=True,exist_ok=True)
public=args.root/'public'
html=re.sub(r'<script\b[^>]*>.*?</script>','',(public/'room.html').read_text(),flags=re.S|re.I)
html=re.sub(r'<link\b[^>]*>','',html,flags=re.I)
# Only the network and auth/stage entry points are stubbed. Execute actual room renderer, poll and send.
mock="""
window.calls=[];window.nextResponse=null;window.fixtureFailure=false;
const BB={names:{'pai-gow':'Pai Gow Poker','three-card':'Three Card Poker'},text(t,x,c){const e=document.createElement(t);e.textContent=x;if(c)e.className=c;return e},button(label,fn,cls){const b=document.createElement('button');b.className=cls;b.textContent=label;b.onclick=fn;return b},key:()=> 'fixture-idempotency-key',auth:()=>({guest:()=>{throw Error('no guest calls permitted')}}),api:async(path,method,body)=>{if(path!=='/rooms/fixture-room'&&path!=='/rooms/fixture-room/action')throw Error('unexpected API');if(method==='POST'){calls.push(JSON.parse(JSON.stringify(body)));if(window.fixtureFailure)throw Error('fixture interrupted')}return structuredClone(nextResponse)}};
window.setInterval=()=>0;
"""
fixture="""
window.install=(v)=>{user={fixture:true};roomId='fixture-room';room=structuredClone(v);game=v.game;selection=[];source=null;pending=null;sending=false;paused=false;refreshing=false;calls.length=0;window.fixtureFailure=false;render()};
window.poll=async(v)=>{window.nextResponse=structuredClone(v);await pollRoom()};
window.setNext=v=>window.nextResponse=structuredClone(v);
window.snapshot=()=>({selection:[...selection],pending:!!pending,version:room.version,focus:document.activeElement?.getAttribute('aria-label')});
window.busy=()=>{pending={key:'pending',version:room.version,action:{type:'set',low:[5,6]}};render()};
window.setSelection=v=>{selection=[...v];render()};
"""
def pg(version=1,hand=None,round_no=1,other=None,own=None,legal=None,finished=False,**changes):
    hand=[0,13,12,25,11,39,1] if hand is None else hand
    state=dict(game='pai-gow',round=round_no,rounds=8,chips=[500,500],finished=finished,winner=0 if finished else None,hand=hand,sets=[own,other],legal=([{'type':'set','low':[5,6]}] if own is None and not finished else []) if legal is None else legal,last=None)
    result=dict(id='fixture-room',game='pai-gow',status='active',seat=0,version=version,players=['You','Fixture opponent'],solo=False,state=state)
    result.update(changes)
    return result

def tc(version=1,rec='play',decision=None,finished=False,last=None):
    return dict(id='fixture-room',game='three-card',status='active',seat=0,version=version,players=['You','Fixture opponent'],solo=False,state=dict(game='three-card',round=2,rounds=10,chips=[520,480],finished=finished,winner=0 if finished else None,hand=[0,13,12],decisions=[decision,None],legal=[] if decision or finished else [{'type':rec}],last=last))

def run_pg(page,touch,label):
    checks={}
    def check(n,v): checks[n]=bool(v)
    def install(v):page.evaluate('v=>install(v)',v)
    def poll(v):page.evaluate('v=>poll(v)',v)
    def snap():return page.evaluate('snapshot()')
    def press(e):e.tap() if touch else e.click()
    hand=page.locator('#game-area .playing-card')
    submit=page.locator('#game-controls button').first
    house=page.get_by_role('button',name='Set it the house way')
    install(pg())
    check('seven own cards available',hand.count()==7 and page.locator('#game-area .playing-card:not(:disabled)').count()==7)
    check('set disabled before selecting two',submit.is_disabled())
    check('explicit 0 of 2', '0 of 2' in page.locator('.hand-label').inner_text())
    hand.nth(5).focus();page.keyboard.press('Space')
    check('keyboard selects exact index',snap()['selection']==[5])
    check('focus remains on selected card',snap()['focus']=='Ace of clubs')
    check('pressed and stable name',hand.nth(5).get_attribute('aria-pressed')=='true' and hand.nth(5).get_attribute('aria-label')=='Ace of clubs')
    cdp=page.context.new_cdp_session(page)
    root=cdp.send('DOM.getDocument')['root']['nodeId']
    node=cdp.send('DOM.querySelector',{'nodeId':root,'selector':'#game-area .playing-card:nth-child(6)'})['nodeId']
    ax=cdp.send('Accessibility.getPartialAXTree',{'nodeId':node,'fetchRelatives':False})['nodes'][0]
    check('actual AX toggle pressed',ax['role']['value']=='button' and any(p['name']=='pressed' and p['value']['value']=='true' for p in ax.get('properties',[])))
    cdp.detach()
    check('clear remaining count','1 of 2' in page.locator('.hand-label').inner_text() and submit.is_disabled())
    press(hand.nth(6))
    check('two selections exact',snap()['selection']==[5,6] and submit.is_enabled())
    check('two low and five high clearly labelled',page.locator('.pg-low-tag').count()==2 and page.locator('.pg-high-tag').count()==5)
    check('no silent unavailable third pick',page.locator('#game-area .playing-card:not(:disabled)').count()==2)
    check('no horizontal overflow',page.evaluate('document.documentElement.scrollWidth<=innerWidth'))
    check('min touch width 44',hand.nth(0).bounding_box()['width']>=44)
    page.locator('#room-play').screenshot(path=str(args.output/f'pai-gow-{label}.jpg'),type='jpeg',quality=84,animations='disabled')
    hand.nth(6).focus();poll(pg(version=2,other=[0,1]))
    check('opponent sets cards without losing exact split',snap()['selection']==[5,6] and submit.is_enabled())
    check('focus survives opponent response',snap()['focus']=='2 of spades')
    # Try sending only if actually enabled: baseline still records the defect.
    page.evaluate('v=>setNext(v)',pg(version=3,round_no=2))
    if submit.is_enabled():press(submit)
    check('send exact low indices at new version',page.evaluate('calls.length===1 && calls[0].version===2 && JSON.stringify(calls[0].action)===JSON.stringify({type:"set",low:[5,6]})'))
    check('successful action clears selection',snap()['selection']==[] and snap()['version']==3)
    install(pg());page.evaluate('setSelection([5,6])');press(hand.nth(5))
    check('deselect permits another choice',snap()['selection']==[6] and submit.is_disabled())
    for name,v in [('changed round',pg(version=2,round_no=2)),('changed hand order',pg(version=2,hand=[13,0,12,25,11,39,1])),('new own committed set',pg(version=2,own=[0,1])),('different seat',pg(version=2,seat=1)),('different room',pg(version=2,id='other-room')),('finished',pg(version=2,finished=True)),('lost action',pg(version=2,legal=[]))]:
        install(pg());page.evaluate('setSelection([5,6])');poll(v)
        check(name+' clears selection',snap()['selection']==[])
    install(pg());page.evaluate('setSelection([0,1]);busy()')
    check('pending disables all card and action input',page.locator('#game-area .playing-card:not(:disabled)').count()==0 and submit.is_disabled() and house.is_disabled())
    check('pending set shows exact submitted low pair',page.locator('.pg-low-tag').count()==2 and hand.nth(5).get_attribute('aria-pressed')=='true')
    install(pg(own=[5,6],legal=[]))
    check('locked split still labelled',page.locator('.pg-low-tag').count()==2 and 'locked' in page.locator('.hand-label').inner_text().lower() and submit.is_disabled())
    check('no player can change a committed pair',page.locator('#game-area .playing-card:not(:disabled)').count()==0)
    install(pg());page.evaluate('setSelection([0,1])')
    press(page.get_by_role('button',name='Pause',exact=True))
    # Exclude the resume button, which is outside the hand.
    check('pause guards both card and set',page.locator('#game-area .playing-card:not(:disabled)').count()==0 and submit.is_disabled())
    press(page.locator('.pause-veil').get_by_role('button',name='Resume'))
    check('resume restores choices empty',page.locator('#game-area .playing-card:not(:disabled)').count()==7 and snap()['selection']==[])
    install(pg());page.evaluate('setSelection([0,1]);fixtureFailure=true')
    press(house)
    page.wait_for_function('calls.length===1 && !document.getElementById("retry-action").hidden')
    check('house way uses exact server suggestion only',page.evaluate('JSON.stringify(calls[0].action)===JSON.stringify({type:"set",low:[5,6]})'))
    check('failed house way pending reflects submitted split',hand.nth(5).get_attribute('aria-pressed')=='true' and house.is_disabled())
    page.evaluate('v=>{fixtureFailure=false;setNext(v)}',pg(version=2,own=[5,6]))
    press(page.get_by_role('button',name='Retry same action'))
    page.wait_for_function('calls.length===2')
    check('retry is identical and locked hand rendered',page.evaluate('JSON.stringify(calls[0])===JSON.stringify(calls[1])') and not snap()['pending'] and page.locator('.pg-low-tag').count()==2)
    return checks

def run_tc(page,touch,label):
    checks={}
    def check(n,v):checks[n]=bool(v)
    def install(v):page.evaluate('v=>install(v)',v)
    def press(e):e.tap() if touch else e.click()
    play=page.locator('#game-controls button').first
    fold=page.get_by_role('button',name='Fold',exact=True)
    last=dict(round=1,dealer=[2,16,29],dealerName='Pair',qualifies=True,results=[dict(hand=[0,13,12],name='Pair',decision='play',net=20),dict(hand=[40,41,42],name='Straight flush',decision='fold',net=-10)])
    install(tc(rec='fold',last=last))
    check('hidden current dealer hand',page.locator('#game-area .playing-card.back').count()==3)
    check('both manual decisions possible even when bot suggests fold',play.is_enabled() and fold.is_enabled())
    check('practice chip unit explicit','practice' in play.inner_text().lower())
    check('last completed hand separated',page.locator('.parlor-receipt').count()==1 and 'Hand 1' in page.locator('.parlor-receipt').inner_text())
    check('completed result shows exact own and dealer cards, outcome and qualifying state',page.locator('.parlor-receipt').count()==1 and all(t in page.locator('.parlor-receipt').inner_text() for t in ['A♠','A♥','K♠','3♠','4♥','4♦','Pair','qualifies','+20']))
    check('other players cards not rendered','2♣' not in page.locator('#game-area').inner_text())
    check('no horizontal overflow',page.evaluate('document.documentElement.scrollWidth<=innerWidth'))
    page.locator('#room-play').screenshot(path=str(args.output/f'three-card-{label}.jpg'),type='jpeg',quality=84,animations='disabled')
    page.evaluate('''()=>{const box=x=>x.getBoundingClientRect(),area=box(document.getElementById('game-area')),play=box(document.getElementById('room-play')),controls=box(document.getElementById('game-controls'));window.layout={gameAreaHeight:area.height,controlsTopFromRoom:controls.top-play.top,controlsHeight:controls.height}}''')
    (args.output/f'three-card-layout-{label}.json').write_text(json.dumps(page.evaluate('layout'))+'\n')
    page.evaluate('v=>setNext(v)',tc(version=2,decision='play'))
    press(play)
    page.wait_for_function('calls.length===1')
    check('exact manual play still accepted',page.evaluate('calls[0].action.type==="play"'))
    check('waiting actions unavailable',play.is_disabled() and fold.is_disabled())
    install(tc(rec='play'));page.evaluate('v=>setNext(v)',tc(version=2,decision='fold'))
    press(fold);page.wait_for_function('calls.length===1')
    check('manual fold not restricted by recommendation',page.evaluate('calls[0].action.type==="fold"'))
    install(tc(last=last,finished=True));check('completed disables all action controls',play.is_disabled() and fold.is_disabled())
    check('finished hand reveals only reconciled dealer and own cards',page.locator('#game-area .playing-card.back').count()==0 and page.locator('#game-area .playing-card').count()==6)
    return checks

def measure_dom(page,game):
    fixture=pg() if game=='pai-gow' else tc(last=dict(round=1,dealer=[2,16,29],dealerName='Pair',qualifies=True,results=[dict(hand=[0,13,12],name='Pair',decision='play',net=20),dict(hand=[40,41,42],name='Straight flush',decision='fold',net=-10)]))
    # Exercise real selection render or room render, with layout flush. No GPU, network, audio or display latency claim.
    return page.evaluate('''v=>{
      install(v);const area=document.getElementById('game-area'),samples=[];
      for(let i=0;i<26;i++){
        const t=performance.now();
        if(v.game==='pai-gow')setSelection(i%2?[5,6]:[0,1]);else install(v);
        area.getBoundingClientRect();
        if(i>=6)samples.push(+(performance.now()-t).toFixed(3));
      }
      return {samples,heapBytes:performance.memory?.usedJSHeapSize??null};
    }''',fixture)

report=[]
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=args.chromium,headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--disable-gpu','--enable-precise-memory-info'])
    version=b.version
    for label,w,h,touch in [('desktop',1280,720,False),('phone',390,844,True),('small',320,568,True)]:
        if args.profile and args.profile!=label:continue
        ctx=b.new_context(viewport=dict(width=w,height=h),device_scale_factor=1,has_touch=touch,is_mobile=touch,reduced_motion='reduce')
        page=ctx.new_page()
        page.route('**/*',lambda route: route.abort())
        page.set_content(html)
        for css in ['lobby.css','room.css']:page.add_style_tag(content=(public/css).read_text())
        page.add_script_tag(content=mock)
        page.add_script_tag(content=(public/'parlor-room.js').read_text())
        page.add_script_tag(content=(public/'room.js').read_text()+'\n'+fixture)
        for game,fn in [('pai-gow',run_pg),('three-card',run_tc)]:
            checks=fn(page,touch,label)
            print(game,label,sum(checks.values()),'/',len(checks),[k for k,v in checks.items() if not v],flush=True)
            row=dict(game=game,viewport=label,css_pixels=[w,h],checks=checks,passed=sum(checks.values()),total=len(checks))
            if args.benchmark:row['syntheticDom']=measure_dom(page,game)
            report.append(row)
        ctx.close()
    b.close()
(args.output/'results.json').write_text(json.dumps(dict(browser=version,method='offline full room DOM; mocked transport; no real accounts, play, network or GPU measurement; DPR 1; reduced motion',results=report),indent=2)+'\n')
raise SystemExit(0 if all(r['passed']==r['total'] for r in report) else 1)
