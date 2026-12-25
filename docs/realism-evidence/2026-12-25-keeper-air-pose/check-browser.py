import argparse, json, pathlib, time
from playwright.sync_api import sync_playwright
p=argparse.ArgumentParser();p.add_argument('--chromium',default='/tmp/chromium');p.add_argument('--base',default='http://127.0.0.1:8765');p.add_argument('--candidate',default='http://127.0.0.1:8766');p.add_argument('--output',default='work/browser-results.json');p.add_argument('--mobile-only',action='store_true');p.add_argument('--desktop-only',action='store_true');p.add_argument('--three-only',action='store_true');p.add_argument('--candidate-only',action='store_true');p.add_argument('--quality',default='low');a=p.parse_args();results=[]
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=a.chromium,headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader','--autoplay-policy=user-gesture-required'])
 for name,url in [('after',a.candidate)] if a.candidate_only else [('before',a.base),('after',a.candidate)]:
  for mobile,flat,calm in [(False,False,False),(True,False,True),(False,True,False),(True,True,True)]:
   if (a.mobile_only and not mobile) or (a.desktop_only and mobile) or (a.three_only and flat):continue
   row={'version':name,'mobile':mobile,'drawn':flat,'reducedMotion':calm};results.append(row)
   ctx=browser.new_context(viewport={'width':390,'height':844} if mobile else {'width':1000,'height':650},has_touch=mobile,is_mobile=mobile,device_scale_factor=1,reduced_motion='reduce' if calm else 'no-preference')
   ctx.add_init_script(f"localStorage.setItem('keeper_flat','{int(flat)}');localStorage.setItem('keeper_mute','1');")
   ctx.route('**/*',lambda route: route.continue_() if route.request.url.startswith(url) else route.abort())
   page=ctx.new_page();errors=[];failed=[];page.on('pageerror',lambda e: errors.append(str(e)));page.on('response',lambda r: failed.append([r.status,r.url.split('/')[-1]]) if r.status>=400 else None)
   try:
    page.goto(url+'/casino-floor/keeper.html?quality='+a.quality,wait_until='domcontentloaded',timeout=30000)
    page.locator('#go').click(timeout=15000);page.locator('#skip').click(timeout=15000);page.get_by_role('button',name='Skip ahead').click(timeout=15000);page.wait_for_function('keeper.view && (keeper.view.solid ? keeper.view.k : true)',timeout=30000)
    row['renderer']='3d' if page.evaluate('keeper.view.solid === true') else 'drawn';assert row['renderer']==('drawn' if flat else '3d'),str(row)
    if not flat and a.quality=='high':
     page.wait_for_function('keeper.view.k.userData.rig.body',timeout=60000);row['skinnedBody']=page.evaluate('keeper.view.k.userData.rig.body')
    # Record actual rendered state, not wall-clock performance. 2D records the exact options sent to person().
    page.evaluate('''()=>{const v=keeper.view;window.flightRows=[];const draw=v.draw;let drawn=null;if(!v.solid){const person=v.person;v.person=function(x,y,o){if(o?.hat&&o?.case)drawn={walk:o.walk,flight:o.flight||null};return person.call(this,x,y,o)}} v.draw=function(r,dt){draw.call(this,r,dt);const p=r.p;const row={ground:p.ground,x:p.x,y:p.y,vy:p.vy,t:r.t};if(v.solid){const h=v.k.userData.rig;Object.assign(row,{phase:h.phase,hips:h.legs.map(l=>l.hip.rotation.x),knees:h.legs.map(l=>l.knee.rotation.x),body:h.body||null});}else Object.assign(row,drawn);if(keeper.mode==='run')flightRows.push(row);};}''')
    page.get_by_role('button',name='Begin',exact=True).click(timeout=15000)
    page.wait_for_function('flightRows.length>1',timeout=30000)
    # One direct input event, then follow the existing replay API with a fixed control tape.
    if mobile:
     loc=page.locator('[data-k=j]');loc.wait_for();rect=loc.bounding_box();cdp=ctx.new_cdp_session(page);point={'x':rect['x']+rect['width']/2,'y':rect['y']+rect['height']/2};cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[point]});page.wait_for_function('flightRows.some(x=>!x.ground)',timeout=12000);cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
    else:page.keyboard.down('Space');page.wait_for_function('flightRows.some(x=>!x.ground)',timeout=20000);page.keyboard.up('Space')
    page.wait_for_function('flightRows.some(x=>!x.ground)',timeout=20000)
    page.evaluate('''()=>keeper.replay([...Array.from({length:48},()=>({})),...Array.from({length:28},()=>({j:true,r:true})),...Array.from({length:65},()=>({}))])''')
    page.wait_for_function('flightRows.filter(x=>!x.ground).length>=5 && flightRows.some((x,i,a)=>x.ground&&i>0&&!a[i-1].ground)',timeout=60000)
    page.locator('#pause').click(timeout=15000);row['paused']=page.evaluate("keeper.mode==='paused'")
    rows=page.evaluate('flightRows');air=[x for x in rows if not x['ground']];row['samples']=len(rows);row['airSamples']=len(air);row['landed']=any(x['ground'] and i>0 and not rows[i-1]['ground'] for i,x in enumerate(rows));row['pauseUI']=row['paused'] and page.get_by_role('button',name='Keep walking').is_visible();row['air']=air
    if not flat:
     row['maxAirPhaseStep']=max([abs(y['phase']-x['phase']) for x,y in zip(rows,rows[1:]) if not x['ground'] and not y['ground']] or [0]);row['airPhaseChanges']=sum(abs(y['phase']-x['phase'])>1e-10 for x,y in zip(rows,rows[1:]) if not x['ground'] and not y['ground'])
    else:row['airWalkNonzero']=sum(x.get('walk',0)>0 for x in air);row['articulatedAirSamples']=sum(bool(x.get('flight')) for x in air)
    row['pass']=row['landed'] and row['pauseUI'] and not errors and (name=='before' or (row['airWalkNonzero']==0 and row['articulatedAirSamples']==len(air) if flat else row['airPhaseChanges']==0));
   except Exception as e:row['pass']=False;row['error']=str(e)[:1200]
   row['pageErrors']=errors;row['httpErrors']=failed;print(json.dumps({k:v for k,v in row.items() if k!='air'}),flush=True);ctx.close();pathlib.Path(a.output).write_text(json.dumps(results,indent=2)+'\n')
 browser.close()
