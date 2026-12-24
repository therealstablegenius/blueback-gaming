"""Offline browser regression for Video Poker holds and Hold'em action UI.
Run: python deploy/test-video-poker-ui.py --root . --chromium /path/to/chromium --output /tmp/poker-ui
Real room.html, room.js, parlor-room.js and CSS; mocked state transport (no real play/accounts).
"""
import argparse, json, re
from pathlib import Path
from playwright.sync_api import sync_playwright

p=argparse.ArgumentParser()
p.add_argument('--root',type=Path,default=Path(__file__).resolve().parents[1])
p.add_argument('--chromium',required=True)
p.add_argument('--output',type=Path,required=True)
args=p.parse_args()
args.output.mkdir(parents=True,exist_ok=True)
public=args.root/'public'
html=re.sub(r'<script\b[^>]*>.*?</script>','',(public/'room.html').read_text(),flags=re.S|re.I)
html=re.sub(r'<link\b[^>]*>','',html,flags=re.I)
# Only the network and auth/stage entry points are stubbed. Execute actual room renderer, poll and send.
mock="""
window.calls=[];window.nextResponse=null;window.fixtureFailure=false;
const BB={names:{holdem:'Texas Hold’em','video-poker':'Video poker'},text(t,x,c){const e=document.createElement(t);e.textContent=x;if(c)e.className=c;return e},button(label,fn,cls){const b=document.createElement('button');b.className=cls;b.textContent=label;b.onclick=fn;return b},key:()=> 'fixture-idempotency-key',auth:()=>({guest:()=>{throw Error('no guest calls permitted')}}),api:async(path,method,body)=>{if(path!=='/rooms/fixture-room'&&path!=='/rooms/fixture-room/action')throw Error('unexpected API');if(method==='POST'){calls.push(JSON.parse(JSON.stringify(body)));if(window.fixtureFailure)throw Error('fixture interrupted')}return structuredClone(nextResponse)}};
window.setInterval=()=>0;
"""
fixture="""
window.install=(v)=>{user={fixture:true};roomId='fixture-room';room=structuredClone(v);game=v.game;selection=[];source=null;pending=null;sending=false;paused=false;refreshing=false;calls.length=0;window.fixtureFailure=false;render()};
window.poll=async(v)=>{window.nextResponse=structuredClone(v);await pollRoom()};
window.setNext=v=>window.nextResponse=structuredClone(v);
window.snapshot=()=>({selection:[...selection],pending:!!pending,version:room.version,focus:document.activeElement?.getAttribute('aria-label')});
window.busy=()=>{pending={key:'pending',version:room.version,action:{type:'draw',hold:[0]}};render()};
window.setSelection=v=>{selection=[...v];render()};
"""
def vp(version=1,hand=None,played=0,opponent=0,phase='draw',legal=None,**changes):
    hand=[0,13,10,27,42] if hand is None else hand
    if legal is None: legal=[{'type':'draw','hold':[0,1]}] if phase=='draw' else [{'type':'deal'}]
    state=dict(game='video-poker',rounds=10,finished=False,machine=dict(phase=phase,hand=hand,played=played,credits=195,last=None),opponent=dict(credits=195,played=opponent),legal=legal)
    return dict(id='fixture-room',game='video-poker',status='active',seat=0,version=version,players=['You','Fixture opponent'],solo=False,state=state,**changes)

def holdem(version=1,street=0,board=None,legal=None):
    return dict(id='fixture-room',game='holdem',status='active',seat=0,version=version,players=['You','Fixture opponent'],solo=False,state=dict(game='holdem',street=street,board=board or [],hand=[0,13],button=0,handNo=1,maxHands=12,bets=[10,20],chips=[990,980],pot=30,finished=False,turn=0,legal=legal if legal is not None else [{'type':'call'},{'type':'fold'},{'type':'raise'}]))

def run_vp(page,touch,label):
    checks={}
    def check(name,condition): checks[name]=bool(condition)
    def install(v): page.evaluate('v=>install(v)',v)
    def poll(v): page.evaluate('v=>poll(v)',v)
    def snap():return page.evaluate('snapshot()')
    def press(el): el.tap() if touch else el.click()
    def draw(): return page.locator('#game-controls button').first
    cards=page.locator('#game-area .playing-card')
    install(vp())
    check('five actionable cards',cards.count()==5 and page.locator('#game-area .playing-card:not(:disabled)').count()==5)
    check('explicit zero held and five new', '0 of 5 held' in page.locator('.hand-label').inner_text() and '5 new cards' in draw().inner_text())
    check('all five unpressed',cards.evaluate_all('a=>a.map(b=>b.getAttribute("aria-pressed"))')==['false']*5)
    cards.nth(0).focus()
    page.keyboard.press('Space')
    check('keyboard hold exact card',snap()['selection']==[0])
    check('focus retained after rerender',snap()['focus']=='Ace of spades')
    check('native toggle state and unchanged name',cards.nth(0).get_attribute('aria-pressed')=='true' and cards.nth(0).get_attribute('aria-label')=='Ace of spades')
    # Actual browser UI accessibility tree, beyond DOM attributes.
    cdp=page.context.new_cdp_session(page)
    node=cdp.send('DOM.querySelector',{'nodeId':cdp.send('DOM.getDocument')['root']['nodeId'],'selector':'#game-area .playing-card'})['nodeId']
    ax=cdp.send('Accessibility.getPartialAXTree',{'nodeId':node,'fetchRelatives':False})['nodes'][0]
    check('AX pressed state',ax['role']['value']=='button' and any(p['name']=='pressed' and p['value']['value']=='true' for p in ax.get('properties',[])))
    cdp.detach()
    press(cards.nth(1))
    check('second card held with pointer/touch',snap()['selection']==[0,1])
    check('visible two holds and three replacements',page.locator('.held-tag').count()==2 and '2 of 5 held' in page.locator('.hand-label').inner_text() and '3 new cards' in draw().inner_text())
    page.locator('#room-play').screenshot(path=str(args.output/f'video-poker-{label}.jpg'),type='jpeg',quality=82,animations='disabled')
    check('no viewport horizontal overflow',page.evaluate('document.documentElement.scrollWidth<=innerWidth'))
    cards.nth(1).focus()
    poll(vp(version=2,opponent=1))
    check('opponent update keeps same hand holds',snap()['selection']==[0,1] and page.locator('.held-tag').count()==2)
    check('focused held card survives opponent update',snap()['focus']=='Ace of hearts')
    # Verify exact action after poll, no real endpoint.
    page.evaluate('v=>setNext(v)',vp(version=3,played=1,opponent=1,phase='deal'))
    press(draw())
    page.wait_for_function('calls.length===1')
    check('draw submits exact held indices and latest version',page.evaluate('calls[0].version===2 && JSON.stringify(calls[0].action)===JSON.stringify({type:"draw",hold:[0,1]})'))
    check('successful draw clears holds',snap()['selection']==[] and snap()['version']==3)

    install(vp());page.evaluate('setSelection([0,1,2,3,4])')
    check('all five held clearly stated','keep all 5' in draw().inner_text())
    press(cards.nth(4))
    check('one replacement singular','1 new card' in draw().inner_text() and snap()['selection']==[0,1,2,3])
    install(vp());press(page.get_by_role('button',name='Oracle’s hold'))
    check('Oracle choice unchanged',snap()['selection']==[0,1])
    poll(vp(version=2,hand=[0,13,10,27,43]))
    check('changed cards drop stale holds',snap()['selection']==[])
    install(vp());page.evaluate('setSelection([0,1])');poll(vp(version=2,played=1))
    check('changed hand number drops stale holds',snap()['selection']==[])
    install(vp());page.evaluate('setSelection([0])');poll(vp(version=2,phase='deal'))
    check('phase change drops holds',snap()['selection']==[])
    install(vp());page.evaluate('setSelection([0])');page.evaluate('busy()')
    check('pending action cannot change hold',page.locator('#game-area .playing-card:not(:disabled)').count()==0 and draw().is_disabled())
    cards.nth(1).evaluate('b=>b.click()')
    check('pending hold state intact',snap()['selection']==[0])
    check('pending held state remains visible',page.locator('.held-tag').count()==1 and cards.nth(0).get_attribute('aria-pressed')=='true')
    install(vp());page.evaluate('setSelection([0,1])')
    changed=vp(version=2);changed['seat']=1;poll(changed)
    check('seat change drops stale holds',snap()['selection']==[])
    install(vp());page.evaluate('setSelection([0,1])')
    done=vp(version=2,legal=[]);done['state']['finished']=True;done['state']['winner']=0;poll(done)
    check('finished state drops stale holds',snap()['selection']==[] and draw().is_disabled())
    install(vp());page.evaluate('setSelection([0,1])')
    press(page.get_by_role('button',name='Pause',exact=True))
    check('pause blocks card interactions',page.locator('#game-area .playing-card:not(:disabled)').count()==0)
    press(page.locator('.pause-veil').get_by_role('button',name='Resume'))
    check('resume restores allowed inputs',page.locator('#game-area .playing-card:not(:disabled)').count()==5)
    install(vp());page.evaluate('setSelection([0,1]);fixtureFailure=true')
    press(draw());page.wait_for_function('calls.length===1 && !document.getElementById("retry-action").hidden')
    check('interrupted send retains original hold indices',snap()['pending'] and snap()['selection']==[0,1])
    page.evaluate('v=>{fixtureFailure=false;setNext(v)}',vp(version=2,played=1,phase='deal'))
    press(page.get_by_role('button',name='Retry same action'))
    page.wait_for_function('calls.length===2')
    check('retry submits identical idempotent action',page.evaluate('JSON.stringify(calls[0])===JSON.stringify(calls[1])') and not snap()['pending'] and snap()['selection']==[])
    install(vp(phase='deal',legal=[]))
    check('unavailable deal disabled',draw().is_disabled())
    install(vp(phase='deal'))
    check('available deal enabled',draw().is_enabled())
    page.evaluate('v=>setNext(v)',vp(version=2))
    press(draw());page.wait_for_function('calls.length===1')
    check('deal action unchanged',page.evaluate('calls[0].action.type==="deal"'))
    install(vp(legal=[]))
    check('unavailable draw disables card input and draw/oracle',page.locator('#game-area .playing-card:not(:disabled)').count()==0 and page.locator('#game-controls button:not(:disabled)').count()==0)
    return checks

def run_holdem(page,touch,label):
    checks={}
    def check(n,v):checks[n]=bool(v)
    page.evaluate('v=>install(v)',holdem())
    check('preflop guidance','flop comes after' in page.locator('#game-area').inner_text())
    check('exact action labels',page.locator('#game-controls button').all_inner_texts()==['Call 10','Fold','Raise to 40'])
    check('opponent cards hidden',page.locator('.playing-card.back').count()==2)
    page.evaluate('v=>install(v)',holdem(street=1,board=[1,14,28]))
    check('flop has three visible board cards',page.locator('.hand-panel').first.locator('.playing-card:not(.back)').count()==3)
    check('no overflow',page.evaluate('document.documentElement.scrollWidth<=innerWidth'))
    page.locator('#room-play').screenshot(path=str(args.output/f'holdem-{label}.jpg'),type='jpeg',quality=82,animations='disabled')
    page.evaluate('v=>setNext(v)',holdem(version=2,street=1,board=[1,14,28],legal=[]))
    target=page.get_by_role('button',name='Call 10')
    target.tap() if touch else target.click()
    page.wait_for_function('calls.length===1')
    check('call sends exact legal action',page.evaluate('calls[0].action.type==="call"'))
    check('no actions when waiting',page.locator('#game-controls button').count()==0)
    return checks

report=[]
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=args.chromium,headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--disable-gpu'])
    version=b.version
    for label,w,h,touch in [('desktop',1280,720,False),('phone',390,844,True)]:
        ctx=b.new_context(viewport=dict(width=w,height=h),device_scale_factor=1,has_touch=touch,is_mobile=touch,reduced_motion='reduce')
        page=ctx.new_page()
        page.route('**/*',lambda route: route.abort())
        page.set_content(html)
        for css in ['lobby.css','room.css']:page.add_style_tag(content=(public/css).read_text())
        page.add_script_tag(content=mock)
        page.add_script_tag(content=(public/'parlor-room.js').read_text())
        page.add_script_tag(content=(public/'room.js').read_text()+'\n'+fixture)
        for game,fn in [('video-poker',run_vp),('holdem',run_holdem)]:
            checks=fn(page,touch,label)
            print(game,label,sum(checks.values()),'/',len(checks),[k for k,v in checks.items() if not v],flush=True)
            report.append(dict(game=game,viewport=label,css_pixels=[w,h],checks=checks,passed=sum(checks.values()),total=len(checks)))
        ctx.close()
    b.close()
(args.output/'results.json').write_text(json.dumps(dict(browser=version,method='offline full room DOM; mocked transport; no real accounts, play, network or GPU measurement; DPR 1; reduced motion',results=report),indent=2)+'\n')
raise SystemExit(0 if all(r['passed']==r['total'] for r in report) else 1)
