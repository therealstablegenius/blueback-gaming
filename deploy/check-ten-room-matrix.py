"""Ten base rooms, actual Chromium/loopback DEMO only. No production calls or real funds."""
import json, pathlib, subprocess, re, traceback, os
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright, expect
SERVER="""import {localServer,openStore} from './local.mjs';import {MachineCore} from './src/machine.ts';const server=localServer(new MachineCore(openStore(':memory:')),{assetsDir:'dist-casino'});server.listen(0,'127.0.0.1',()=>console.log('http://127.0.0.1:'+server.address().port));"""
ROOT=pathlib.Path(__file__).resolve().parents[1]
OUT=ROOT/'casino-ten-room-evidence'; OUT.mkdir(exist_ok=True)
GAMES={
 'solitaire':('stock',r'^Stock \d+|Recycle stock'),
 'blackjack':('stand',r'^Stand$'),
 'tunk':('draw',r'^Draw stock$'),
 'pitty-pat':('turn',r'^Turn stock card$'),
 'slots':('spin',r'^Spin the reels$'),
 'craps':('ready',r'^Ready to roll$'),
 'dominoes':('play',r'^Play (left|right)$'),
 'poker':('draw',r'^Stand pat$'),
 'baccarat':('pick',r'^PLAYER$'),
 'roulette':('pick',r'^RED$')
}
# Regex escaping in dictionary is tested by the real button locators.
def activate(locator,mobile,trial=False):
    (locator.tap if mobile else locator.click)(trial=trial)
def context(browser,origin,mobile):
    c=browser.new_context(viewport={'width':390,'height':844} if mobile else {'width':1280,'height':800},has_touch=mobile,is_mobile=mobile,service_workers='block',reduced_motion='reduce')
    page=c.new_page(); page.set_default_timeout(10000)
    errors=[]; external=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    requests=[]
    page.on('request',lambda r:requests.append([r.method,urlsplit(r.url).path]) if r.url.startswith(origin+'/') and r.method=='POST' else None)
    page._qa_requests=requests
    def route(r):
        if r.request.url.startswith(origin+'/'): r.continue_()
        else: external.append(urlsplit(r.request.url).hostname); r.abort()
    page.route('**/*',route)
    return c,page,errors,external
def response_match(r, suffix):
    return r.request.method=='POST' and urlsplit(r.url).path.endswith(suffix)
def open_room(page,origin,game,mobile,solo=True):
    page.goto(origin+'/room?game='+game,wait_until='domcontentloaded')
    selector='#solo-table' if solo else '#create-table'
    # Wait for actual room handler and initial session response before the first tap.
    page.wait_for_function("(sel)=>typeof document.querySelector(sel)?.onclick==='function' && document.querySelector('#setup-message')?.textContent!=='Play instantly — no account needed.'",arg=selector,timeout=15000)
    print('ROOM_PHASE',game,mobile,'create',flush=True)
    with page.expect_response(lambda r: response_match(r,'/rooms')) as got:
        activate(page.locator('#solo-table' if solo else '#create-table'),mobile)
    res=got.value
    assert res.ok,(res.status,res.text()[:160])
    first=res.json(); assert first['game']==game and first['solo']==solo
    expect(page.locator('#room-play')).to_be_visible()
    return first
def first_match(cards,upcard):
    # Standard deck, suit-major representation. Take the first legal rank match.
    assert len(cards)==5 and all(type(x) is int and 0<=x<52 for x in [*cards,upcard])
    return next((i for i,c in enumerate(cards) if c%13==upcard%13),None)

def action_button(page,game,mobile,state=None):
    if game=='pitty-pat':
        assert state['phase']=='draw'
        index=first_match(state['hand'],state['upcard'])
        if index is not None:
            hand=page.locator('#game-area .hand-panel .cards .playing-card:not(:disabled)')
            expect(hand).to_have_count(len(state['hand']))
            activate(hand.nth(index),mobile)
            button=page.locator('#game-controls').get_by_role('button',name='Match selected rank',exact=True)
            expect(button).to_be_enabled()
            return button,'pair'
        # No match. Use the original stock button and all original response checks.
    _,pat=GAMES[game]
    if game=='dominoes':
        hand=page.locator('#game-area .cards .domino')
        for i in range(hand.count()):
            activate(hand.nth(i),mobile)
            for label in ['Play left','Play right']:
                b=page.locator('#game-controls').get_by_role('button',name=label,exact=True)
                if b.is_enabled(): return b,'play'
        for label, typ in [('Draw tile','draw'),('Pass','pass')]:
            b=page.locator('#game-controls').get_by_role('button',name=label,exact=True)
            if b.is_enabled():return b,typ
        raise AssertionError('No permitted domino action after actual tile selection')
    scope=page.locator('#game-area' if game=='solitaire' else '#game-controls')
    b=scope.get_by_role('button',name=re.compile(pat)).first
    expect(b).to_be_enabled()
    return b,GAMES[game][0]
def room_case(browser,origin,game,mobile):
    c,page,errors,external=context(browser,origin,mobile)
    try:
        # Random deals can end before the first action; at most 3 disposable fresh deals.
        for attempt in range(3):
            prev=open_room(page,origin,game,mobile)
            if prev['status']=='active' and not prev['state'].get('finished'):break
        else:raise AssertionError('No active starting deal after three tries')
        expect(page.locator('#game-area')).to_be_visible()
        if game!='slots':
            activate(page.locator('#pause-game'),mobile)
            expect(page.locator('.pause-veil')).to_be_visible()
            activate(page.locator('.pause-veil').get_by_role('button',name='Resume'),mobile)
            expect(page.locator('.pause-veil')).to_have_count(0)
        button,kind=action_button(page,game,mobile,prev['state'])
        activate(button,mobile,trial=True)
        # Actual accepted action against temporary SQLite memory store, not a fixture reply.
        print('ROOM_PHASE',game,mobile,'action',kind,flush=True)
        with page.expect_response(lambda r:response_match(r,'/action')) as got:
            activate(button,mobile)
        res=got.value; assert res.ok,(res.status,res.text()[:180])
        body=res.request.post_data_json; assert body['action']['type']==kind and body['key']
        if game=='pitty-pat' and kind=='pair':
            assert body['action']['index']==first_match(prev['state']['hand'],prev['state']['upcard'])
        next_=res.json(); assert next_['id']==prev['id'] and next_['version']>prev['version']
        expect(page.locator('#game-area')).to_be_visible()
        if game in ('dominoes','poker') and mobile:page.screenshot(path=str(OUT/(game+'-mobile.png')))
        page.reload(wait_until='domcontentloaded')
        expect(page.locator('#room-play')).to_be_visible()
        assert 'id='+prev['id'] in page.url
        assert not errors,errors
        return {'game':game,'mobile':mobile,'action':kind,'before_version':prev['version'],'after_version':next_['version'],'reload_same_room':True,'external_requests_blocked':sorted(set(external))}
    except Exception:
        print('ROOM_DIAGNOSTIC',json.dumps({'game':game,'mobile':mobile,'trace':traceback.format_exc(),'posts':page._qa_requests,'status':page.locator('#table-status').text_content(),'message':page.locator('#setup-message').text_content(),'errors':errors}),flush=True)
        page.screenshot(path=str(OUT/(game+'-held.png')))
        raise
    finally:c.close()
def loss_retry(browser,origin):
    c,page,errors,external=context(browser,origin,False)
    try:
        room=open_room(page,origin,'solitaire',False); captured=[]
        def lose(r):
            if r.request.method!='POST':return r.continue_()
            body=r.request.post_data_json
            if not captured:
                reply=r.fetch(); assert reply.ok
                captured.append({'request':body,'committed':reply.json()})
                r.abort()
            else:
                captured.append({'request':body});r.continue_()
        page.route('**/rooms/*/action',lose)
        b,_=action_button(page,'solitaire',False);b.click()
        retry=page.locator('#retry-action');expect(retry).to_be_visible(timeout=15000)
        with page.expect_response(lambda r:response_match(r,'/action')) as got:retry.click()
        response=got.value;assert response.ok
        result=response.json()
        assert len(captured)==2 and captured[0]['request']==captured[1]['request'],captured
        assert result['version']==captured[0]['committed']['version'] and result['state']['board']['moves']==captured[0]['committed']['state']['board']['moves']
        assert result['id']==room['id'];expect(retry).to_be_hidden()
        return {'same_request_key':True,'same_version':True,'same_move_count':True}
    finally:c.close()
def multiplayer(browser,origin):
    c,p,errors,_=context(browser,origin,False)
    d,k,other,_=context(browser,origin,True)
    held_polls=[]
    evidence=[]
    try:
        room=open_room(p,origin,'poker',False,False)
        path='/casino/rooms/'+room['id']
        k.goto(origin+'/room?id='+room['id'],wait_until='domcontentloaded')
        k.wait_for_function("typeof document.querySelector('#join-table')?.onclick==='function' && !document.querySelector('#join-table').hidden && document.querySelector('#setup-message').textContent!=='Play instantly — no account needed.'",timeout=15000)
        print('ROOM_PHASE','multiplayer','join',flush=True)
        with k.expect_response(lambda r:response_match(r,'/join')) as got:k.locator('#join-table').tap()
        join=got.value
        assert join.ok,(join.status,join.text()[:180])
        guest_join=join.json()
        assert guest_join['id']==room['id'] and guest_join['seat']==1
        assert guest_join['state']['hand'] and len(guest_join['state']['hand'])==5 and not guest_join['state'].get('hands')
        expect(k.locator('#room-play')).to_be_visible()
        expect(p.locator('#table-status')).to_have_text('TWO PLAYERS CONNECTED',timeout=15000)
        # Model a stale guest viewport, not an illegal request. Block only its GET
        # for this disposable room; all writes still reach the real loopback engine.
        def hold_guest_poll(route):
            if route.request.method=='GET' and urlsplit(route.request.url).path==path:
                held_polls.append('GET')
                route.abort()
            else:
                route.fallback()
        k.route(origin+path,hold_guest_poll)
        button,_=action_button(p,'poker',False)
        with p.expect_response(lambda r:response_match(r,'/action')) as got:activate(button,False)
        host=got.value
        evidence.append({'seat':'host','status':host.status,'request_version':host.request.post_data_json['version']})
        assert host.ok,(host.status,host.text()[:180])
        host_view=host.json()
        assert host_view['id']==room['id'] and host_view['seat']==0
        assert host_view['version']==guest_join['version']+1
        assert host_view['state']['locked']==[True,False] and not host_view['state'].get('hands')
        # Existing version guard must reject the still-visible stale guest action.
        button,_=action_button(k,'poker',True)
        with k.expect_response(lambda r:response_match(r,'/action')) as got:activate(button,True)
        stale=got.value
        stale_body=stale.request.post_data_json
        evidence.append({'seat':'guest-stale','status':stale.status,'request_version':stale_body['version'],'message':stale.text()[:160]})
        assert stale_body['version']==guest_join['version'],evidence
        assert stale.status==409 and 'Table updated; refresh and try again' in stale.text(),evidence
        expect(k.locator('#game-status')).to_contain_text('Table updated; refresh and try again',timeout=15000)
        # Clear the injected loss and allow the existing 1.25 s poll to catch up.
        k.unroute(origin+path,hold_guest_poll)
        expect(k.locator('#game-status')).to_contain_text('One seat locked. Waiting for the other player.',timeout=15000)
        button,_=action_button(k,'poker',True)
        with k.expect_response(lambda r:response_match(r,'/action')) as got:activate(button,True)
        accepted=got.value
        request=accepted.request.post_data_json
        evidence.append({'seat':'guest-after-poll','status':accepted.status,'request_version':request['version']})
        assert request['version']==host_view['version'] and request['key']!=stale_body['key'],evidence
        assert accepted.ok,(accepted.status,accepted.text()[:180],evidence)
        result=accepted.json()
        assert result['id']==room['id'] and result['version']==host_view['version']+1 and result['state']['finished']
        assert result['state']['locked']==[True,True] and len(result['state']['hands'])==2
        # A fresh page load on both independent cookie jars returns the same
        # completed room. The stale action never incremented the version.
        for page in [p,k]:
            with page.expect_response(lambda r:r.request.method=='GET' and urlsplit(r.url).path==path and r.ok,timeout=15000) as got:
                page.reload(wait_until='domcontentloaded')
            fresh=got.value.json()
            assert fresh['id']==room['id'] and fresh['version']==result['version'] and fresh['state']['finished']
            expect(page.locator('#room-play')).to_be_visible()
            expect(page.locator('#table-status')).to_have_text('SESSION COMPLETE',timeout=15000)
        assert not errors and not other,(errors,other)
        return {'two_contexts':True,'two_accepted_actions':True,'stale_conflict_explicit_409':True,'no_version_advance_on_rejected_action':True,'poll_then_user_retry_accepted':True,'private_hands_until_finish':True,'both_reconnect_same_room_complete':True,'guest_poll_drop_count':len(held_polls),'evidence':evidence}
    except Exception:
        print('ROOM_DIAGNOSTIC',json.dumps({'game':'multiplayer','trace':traceback.format_exc(),'evidence':evidence,'guest_poll_drop_count':len(held_polls),'host_posts':p._qa_requests,'guest_posts':k._qa_requests,'host_status':p.locator('#table-status').text_content(),'guest_status':k.locator('#table-status').text_content(),'host_errors':errors,'guest_errors':other}),flush=True)
        p.screenshot(path=str(OUT/'multiplayer-host-held.png'));k.screenshot(path=str(OUT/'multiplayer-guest-held.png'))
        raise
    finally:c.close();d.close()
if __name__=='__main__':
    assert first_match([1,2,13,12,39],0)==2
    assert first_match([1,2,3,4,5],0) is None
    assert first_match([12,3,4,5,6],51)==0
    focused=os.getenv('ROOM_MATRIX_PITTY_ONLY')=='1'
    report={'cases':[],'failures':[]}
    assert (ROOT/'dist-casino/build.json').exists()
    with subprocess.Popen(['node','--input-type=module','-e',SERVER],cwd=ROOT,stdout=subprocess.PIPE,text=True) as server:
        try:
            origin=server.stdout.readline().strip()
            assert re.fullmatch(r'http://127\.0\.0\.1:\d+',origin)
            with sync_playwright() as pw:
                browser=pw.chromium.launch()
                try:
                    for mobile in [False,True]:
                        for game in (['pitty-pat']*4 if focused else GAMES):
                            if os.getenv('ROOM_MATRIX_HELD_ONLY')=='1' and (not mobile or game not in ('solitaire','blackjack')):continue
                            try:
                                result=room_case(browser,origin,game,mobile);report['cases'].append(result);print('ROOM_CASE',json.dumps(result),flush=True)
                            except Exception as e:
                                result={'case':game,'mobile':mobile,'error':str(e)};report['failures'].append(result);print('ROOM_FAILURE',json.dumps(result),flush=True)
                    for name,fn in [('same_key_after_lost_committed_response',loss_retry),('two_player_reconnect',multiplayer)]:
                        if focused:continue
                        if os.getenv('ROOM_MATRIX_HELD_ONLY')=='1' and name!='two_player_reconnect':continue
                        try:report[name]=fn(browser,origin);print('ROOM_EXTRA',name,json.dumps(report[name]),flush=True)
                        except Exception as e:report['failures'].append({'case':name,'error':str(e)});print('ROOM_FAILURE',name,str(e),flush=True)
                finally:browser.close()
        finally:
            server.terminate()
            (OUT/'matrix.json').write_text(json.dumps(report,indent=2))
            print('ROOM_MATRIX',json.dumps({'passed':len(report['cases']),'failed':len(report['failures'])}),flush=True)
    if report['failures']:raise SystemExit(1)
    if focused:assert len(report['cases'])==8
