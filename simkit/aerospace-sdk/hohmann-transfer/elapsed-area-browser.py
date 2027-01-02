"""Paired local accumulated-area gate. No external requests or production writes."""
import argparse, asyncio, contextlib, hashlib, http.server, json, math, os, pathlib, threading
from playwright.async_api import async_playwright

parser=argparse.ArgumentParser()
parser.add_argument('--root', type=pathlib.Path, required=True)
parser.add_argument('--out',type=pathlib.Path,required=True)
parser.add_argument('--expect-sectors', action='store_true')
parser.add_argument('--expect-elapsed', action='store_true')
parser.add_argument('--expect-flight-path', action='store_true')
parser.add_argument('--expect-components', action='store_true')
parser.add_argument('--expect-energy', action='store_true')
parser.add_argument('--expect-momentum', action='store_true')
parser.add_argument('--expect-foci', action='store_true')
args=parser.parse_args()
args.out.mkdir(parents=True,exist_ok=True)
class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self,*a,**kw): super().__init__(*a,directory=str(args.root.resolve()),**kw)
    def log_message(self,*a): pass
async def main():
    profiles=[('desktop',{'viewport':{'width':1000,'height':750}}),
              ('touch',{'viewport':{'width':390,'height':844},'is_mobile':True,'has_touch':True,'device_scale_factor':1})]
    rows=[]
    server=http.server.ThreadingHTTPServer(('127.0.0.1',0),Handler)
    threading.Thread(target=server.serve_forever,daemon=True).start()
    url=f'http://127.0.0.1:{server.server_port}/'
    try:
        async with async_playwright() as pw:
            opts={'headless':True}
            if os.getenv('CHROMIUM'): opts['executable_path']=os.environ['CHROMIUM']
            browser=await pw.chromium.launch(**opts)
            for mode,profile in profiles:
                page=await browser.new_page(**profile)
                errors=[]; failed=[]; external=[]
                page.on('pageerror',lambda e: errors.append(str(e)))
                page.on('response',lambda r: failed.append(f'{r.status} {r.url}') if r.status>=400 and not r.url.endswith('/favicon.ico') else None)
                page.on('requestfailed',lambda r: failed.append(r.url))
                async def route(r):
                    if not r.request.url.startswith(url):
                        external.append(r.request.url);await r.abort()
                    else:await r.continue_()
                await page.route('**/*',route)
                await page.goto(url);await page.locator('#diagram svg').wait_for()
                for scenario in ['out','in','same']:
                    await page.locator('#direction').select_option(scenario)
                    for percent in [0,20,50,80,100]:
                        slider=page.locator('#time')
                        if mode=='desktop':
                            await slider.focus()
                            await page.keyboard.press('Home')
                            if percent==100: await page.keyboard.press('End')
                            elif percent>0:
                                for _ in range(percent//10): await page.keyboard.press('PageUp')
                        else:
                            await slider.scroll_into_view_if_needed()
                            box=await slider.bounding_box()
                            x=box['x']+(2 if percent==0 else box['width']-2 if percent==100 else 8+(box['width']-16)*percent/100)
                            await page.touchscreen.tap(x,box['y']+box['height']/2)
                        actual=int(await slider.input_value())
                        assert abs(actual-percent)<=1,(mode,percent,actual)
                        assert f'{actual}%'==await page.locator('#percent').inner_text()
                        info=await page.evaluate("""async ({scenario,actual})=>{
                          const sdk=await import('./transfer.mjs'),ri=scenario==='in'?16e6:8e6,rf=scenario==='out'?16e6:8e6,
                            t=sdk.circularTransfer(4e14,ri,rf), frac=actual/100, p=sdk.atFraction(t,frac);
                          // Independent finite difference, one-sided only at the two endpoints.
                          const f0=Math.max(0,frac-1e-6),f1=Math.min(1,frac+1e-6),r0=sdk.atFraction(t,f0),r1=sdk.atFraction(t,f1);
                          const d=t.coastSeconds*(f1-f0),k=32/Math.sqrt(t.mu/Math.min(ri,rf)),
                            expected=[(r1.x-r0.x)/d*k,-(r1.y-r0.y)/d*k];
                          const svg=document.querySelector('#diagram svg'),v=svg.querySelector('#velocity-vector'),g=svg.querySelector('#gravity-vector'),
                           n=(el,a)=>Number(el.getAttribute(a)),dot=svg.querySelector('circle[stroke="#f6bd64"]'),
                           base=[n(dot,'cx'),n(dot,'cy')],arc=svg.querySelector('polyline').getAttribute('points'),
                           orbits=Array.from(svg.querySelectorAll('circle[fill="none"]'),x=>n(x,'r'));
                          const paths=Array.from(svg.querySelectorAll('#equal-time-sectors path'));
                          // Actual browser-native path metric; integrate the full closed SVG boundaries.
                          const sectors=paths.map(path=>{
                            const n=1024,L=path.getTotalLength();
                            let prev=path.getPointAtLength(0),sum=0;
                            for(let i=1;i<=n;i++){
                              const next=path.getPointAtLength(L*i/n);
                              sum+=prev.x*next.y-prev.y*next.x;prev=next;
                            }
                            return {quarter:path.dataset.quarter,d:path.getAttribute('d'),area:Math.abs(sum/2)};
                          });
                          const sk=143/Math.max(ri,rf),expectedArea=Math.PI*t.a*t.a*Math.sqrt(1-t.e*t.e)*sk*sk/8;
                          const swept=svg.querySelector('#elapsed-swept-area'),label=svg.querySelector('#elapsed-area-label');
                          let sweptArea=0;
                          if(swept){const L=swept.getTotalLength(),N=4096;let prev=swept.getPointAtLength(0);
                            for(let i=1;i<=N;i++){const next=swept.getPointAtLength(L*i/N);sweptArea+=prev.x*next.y-prev.y*next.x;prev=next;}
                            sweptArea=Math.abs(sweptArea/2);}
                          const tangent=svg.querySelector('#local-tangent-guide'),angleLabel=svg.querySelector('#flight-path-angle');
                          const tx=-p.y/p.radius,ty=-p.x/p.radius;
                          const rad=actual===0||actual===100||ri===rf?0:(r1.radius-r0.radius)/d;
                          const trans=Math.sqrt(t.mu*t.a*(1-t.e*t.e))/p.radius;
                          const angle=Math.atan2(rad,trans)*180/Math.PI;
                          return {angle,angleLabel:angleLabel?.getAttribute('aria-label')??null,tangent:tangent?[n(tangent,'x2')-n(tangent,'x1'),n(tangent,'y2')-n(tangent,'y1')]:null,
                            tangentOrigin:tangent?[n(tangent,'x1'),n(tangent,'y1')]:null,expectedTangent:[34*tx,34*ty],
                            swept:!!swept,sweptFraction:sweptArea/(4*expectedArea),areaLabel:label?.textContent??null,sectors,expectedArea,legend:svg.textContent.includes('4 equal-time sectors'),
                            metrics:document.querySelector('#metrics').innerText,viewBox:svg.getAttribute('viewBox'),arc,orbits,base,expected,
                            expectedLength:p.speed*k,speed:p.speed,
                            gravity:g?[n(g,'x2')-n(g,'x1'),n(g,'y2')-n(g,'y1')]:null,
                            gravityOrigin:g?[n(g,'x1'),n(g,'y1')]:null,
                            expectedGravity:[-p.x/p.radius*56*(Math.min(ri,rf)/p.radius)**2,p.y/p.radius*56*(Math.min(ri,rf)/p.radius)**2],
                            gravityMetric:(t.mu/p.radius**2).toFixed(2)+' m/s²',vector:v?[n(v,'x2')-n(v,'x1'),n(v,'y2')-n(v,'y1')]:null,
                            origin:v?[n(v,'x1'),n(v,'y1')]:null,svgElements:svg.querySelectorAll('*').length,
                            frame:[svg.getBoundingClientRect().width,svg.getBoundingClientRect().height],overflow:document.body.scrollWidth>innerWidth};
                        }""",{'scenario':scenario,'actual':actual})
                        assert not info['overflow'];assert info['viewBox']=='0 0 400 332'
                        assert info['vector'] is not None and info['origin']==info['base']
                        assert math.dist(info['vector'],info['expected'])<.002
                        assert abs(math.hypot(*info['vector'])-info['expectedLength'])<.002
                        assert info['gravity'] is not None and info['gravityOrigin']==info['base']
                        assert math.dist(info['gravity'],info['expectedGravity'])<.002
                        assert 'Gravity toward focus' in info['metrics'] and info['gravityMetric'] in info['metrics']
                        if args.expect_sectors:
                            assert len(info['sectors'])==4 and info['legend']
                            assert [s['quarter'] for s in info['sectors']]==['1','2','3','4']
                            for s in info['sectors']:
                                assert abs(s['area']/info['expectedArea']-1)<.002,(mode,scenario,actual,s,info['expectedArea'])
                        else: assert not info['sectors'] and not info['legend']
                        if args.expect_elapsed:
                            assert info['areaLabel']==f'Area swept: {actual:.1f}%'
                            assert info['swept']==(actual>0)
                            assert abs(info['sweptFraction']-actual/100)<.002,(mode,scenario,actual,info['sweptFraction'])
                        else: assert not info['swept'] and info['areaLabel'] is None
                        if args.expect_flight_path:
                            angle=info['angle']
                            if abs(angle)<.05:
                                assert info['angleLabel']=='Flight-path angle: 0.0° (tangential)' and info['tangent'] is None
                            else:
                                sign='+' if angle>0 else '−'
                                direction='outward' if angle>0 else 'inward'
                                assert info['angleLabel']==f'Flight-path angle: {sign}{abs(angle):.1f}° ({direction})'
                                assert info['tangentOrigin']==info['base']
                                assert math.dist(info['tangent'],info['expectedTangent'])<.0015
                        else:
                            assert info['angleLabel'] is None and info['tangent'] is None
                        panel=page.locator('#velocity-components svg')
                        if args.expect_components:
                            assert await panel.count()==1
                            comp=await panel.evaluate("""svg=>{
                              const point=(id)=>{const l=svg.querySelector('#'+id);return ['x1','y1','x2','y2'].map(a=>Number(l.getAttribute(a)))};
                              const text=id=>svg.querySelector('#'+id).textContent;
                              return {tr:point('component-transverse'),ra:point('component-radial'),ve:point('component-resultant'),radial:text('radial-value'),transverse:text('transverse-value'),resultant:text('resultant-value'),label:svg.getAttribute('aria-label'),frame:svg.getBoundingClientRect().width};
                            }""")
                            assert comp['tr'][2:]==comp['ra'][:2] and comp['ve'][:2]==comp['tr'][:2] and comp['ve'][2:]==comp['ra'][2:]
                            assert comp['tr'][1]==comp['tr'][3] and comp['ra'][0]==comp['ra'][2]
                            k=120/math.sqrt(4e14/8e6)
                            assert abs(math.dist(comp['ve'][:2],comp['ve'][2:])-info['speed']*k)<.002
                            expected_radial=info['speed']*math.sin(math.radians(info['angle']))
                            expected_transverse=info['speed']*math.cos(math.radians(info['angle']))
                            assert abs(float(comp['radial'].replace('−','-').split()[0])-expected_radial)<.015
                            assert abs(float(comp['transverse'].split()[0])-expected_transverse)<.015
                            assert abs(float(comp['resultant'].split()[0])-info['speed'])<.015
                            assert comp['frame']>0 and 'Local velocity components' in comp['label']
                            info['componentPanel']=comp
                        else: assert await panel.count()==0
                        energy=page.locator('#coast-energy svg')
                        if args.expect_energy:
                            assert await energy.count()==1
                            e=await energy.evaluate("""async (svg, {scenario,actual})=>{
                              const {circularTransfer,atFraction}=await import('./transfer.mjs');
                              const ri=scenario==='in'?16e6:8e6,rf=scenario==='out'?16e6:8e6,mu=4e14;
                              const t=circularTransfer(mu,ri,rf),p=atFraction(t,actual/100);
                              const total=-mu/(ri+rf),potential=-mu/p.radius;
                              const rows=['kinetic','potential','total'].map(id=>{
                                const r=svg.querySelector('#energy-'+id+'-bar'),label=svg.querySelector('#energy-'+id+'-value');
                                return {id,x:Number(r.getAttribute('x')),width:Number(r.getAttribute('width')),text:label.textContent};
                              });
                              return {rows,expected:[total-potential,potential,total],scale:155/(mu/Math.min(ri,rf)),label:svg.getAttribute('aria-label'),frame:svg.getBoundingClientRect().width};
                            }""",{'scenario':scenario,'actual':actual})
                            assert e['frame']>0 and 'Coast energy per kilogram' in e['label']
                            for row,expected in zip(e['rows'],e['expected']):
                                delta=expected*e['scale']
                                assert abs(row['x']-min(200,200+delta))<.000501
                                assert abs(row['width']-abs(delta))<.000501
                                assert abs(float(row['text'].replace('−','-').split()[0])*1e6-expected)<5000.001
                            info['energyPanel']=e
                        else: assert await energy.count()==0
                        mom=page.locator('#coast-momentum svg')
                        if args.expect_momentum:
                            assert await mom.count()==1
                            mm=await mom.evaluate("""(svg)=>{
                              const read=id=>{const r=svg.querySelector('#momentum-'+id+'-rect');return ['width','height'].map(a=>Number(r.getAttribute(a)))};
                              const text=id=>svg.querySelector('#momentum-'+id+'-value').textContent;
                              return {departure:read('departure'),current:read('current'),departureText:text('departure'),currentText:text('current'),label:svg.getAttribute('aria-label'),frame:svg.getBoundingClientRect().width};
                            }""")
                            ri=16e6 if scenario=='in' else 8e6
                            rf=16e6 if scenario=='out' else 8e6
                            expected=math.sqrt(4e14*2*ri*rf/(ri+rf))
                            assert abs(mm['departure'][0]*mm['departure'][1]-mm['current'][0]*mm['current'][1])<.026
                            for label in [mm['departureText'],mm['currentText']]:
                                assert abs(float(label.split()[0])*1e9-expected)<5.001e6
                            assert mm['frame']>0 and 'Specific angular momentum during coast' in mm['label']
                            info['momentumPanel']=mm
                        else: assert await mom.count()==0
                        focus=page.locator('#ellipse-foci svg')
                        if args.expect_foci:
                            assert await focus.count()==1
                            fg=await focus.evaluate("""svg=>{
                              const get=id=>svg.querySelector('#'+id), n=(id,a)=>Number(get(id).getAttribute(a)),
                                p=id=>[n(id,'cx'),n(id,'cy')],line=id=>['x1','y1','x2','y2'].map(a=>n(id,a));
                              return {a:p('gravitational-focus'),b:p('geometric-focus'),q:p('foci-current'),
                                d1:line('foci-distance-1'),d2:line('foci-distance-2'),rx:n('foci-ellipse','rx'),ry:n('foci-ellipse','ry'),
                                label:svg.getAttribute('aria-label'),sum:get('foci-sum').textContent,
                                eccentricity:get('foci-eccentricity').textContent,frame:svg.getBoundingClientRect().width};
                            }""")
                            ri=16e6 if scenario=='in' else 8e6
                            rf=16e6 if scenario=='out' else 8e6
                            major=ri+rf
                            eccentricity=abs(ri-rf)/major
                            assert fg['d1']==fg['a']+fg['q'] and fg['d2']==fg['b']+fg['q']
                            assert abs(math.dist(fg['a'],fg['q'])+math.dist(fg['b'],fg['q'])-272)<.00025
                            assert abs(math.dist(fg['a'],fg['b'])-272*eccentricity)<.00012
                            assert fg['sum']==f'Sum: {major/1000:.2f} km'
                            assert fg['eccentricity']==f'Eccentricity: {eccentricity:.3f}'
                            assert fg['rx']==136 and abs(fg['ry']-136*math.sqrt(1-eccentricity**2))<.00006
                            assert fg['frame']>0 and 'Ellipse geometry' in fg['label']
                            assert ('Both foci coincide' in fg['label'])==(scenario=='same')
                            info['fociPanel']=fg
                        else: assert await focus.count()==0
                        info['arcSha256']=hashlib.sha256(info.pop('arc').encode()).hexdigest()
                        info.update(mode=mode,scenario=scenario,target=percent,actual=actual)
                        rows.append(info)
                        if percent==50:
                            await page.locator('#diagram svg').screenshot(path=str(args.out/f'{mode}-{scenario}-50.png'))
                            if args.expect_components: await panel.screenshot(path=str(args.out/f'{mode}-{scenario}-50-components.png'))
                            if args.expect_energy: await energy.screenshot(path=str(args.out/f'{mode}-{scenario}-50-energy.png'))
                            if args.expect_momentum: await mom.screenshot(path=str(args.out/f'{mode}-{scenario}-50-momentum.png'))
                            if args.expect_foci: await focus.screenshot(path=str(args.out/f'{mode}-{scenario}-50-foci.png'))
                            await page.screenshot(path=str(args.out/f'{mode}-{scenario}-50-page.png'),full_page=True)
                assert not (errors or failed or external),(errors,failed,external)
                await page.close()
            await browser.close()
        print(json.dumps(rows,indent=2))
    finally:server.shutdown();server.server_close()
asyncio.run(main())
