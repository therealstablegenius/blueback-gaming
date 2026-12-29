"""Actual AXIOM/Three component qualification, loopback only. Not whole-game certification."""
import argparse, functools, http.server, json, os, pathlib, threading
from playwright.sync_api import sync_playwright
parser=argparse.ArgumentParser()
parser.add_argument('--three',required=True,type=pathlib.Path)
parser.add_argument('--chromium',required=True)
parser.add_argument('--out',required=True,type=pathlib.Path)
args=parser.parse_args()
root=pathlib.Path(__file__).resolve().parents[2]; args.out.mkdir(parents=True,exist_ok=True)
class Handler(http.server.SimpleHTTPRequestHandler):
    def translate_path(self,path):
        if path.startswith('/three/'):return str(args.three / path[7:].split('?')[0])
        return super().translate_path(path)
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=str(root)))
threading.Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_port}/tools/aerospace-assets/lro-fixture.html'
results=[]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=args.chromium,args=['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--disable-dev-shm-usage'])
    for form,width,height,tier in [('desktop',1060,720,'source'),('desktop',1060,720,'high'),('desktop',1060,720,'medium'),('touch',390,844,'source'),('touch',390,844,'low')]:
        page=b.new_page(viewport={'width':width,'height':height},has_touch=form=='touch',is_mobile=form=='touch',device_scale_factor=1)
        errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
        page.route('**/*',lambda route:route.continue_() if route.request.url.startswith(f'http://127.0.0.1:{server.server_port}/') or route.request.url.startswith('blob:') else route.abort())
        page.goto(url+'?tier='+tier);page.wait_for_function('window.ready===true',timeout=90000)
        r=page.evaluate('window.results');page.screenshot(path=str(args.out/f'{form}-{tier}.jpg'),type='jpeg',quality=85)
        page.evaluate('window.reverse()');page.screenshot(path=str(args.out/f'{form}-{tier}-reverse.jpg'),type='jpeg',quality=85)
        page.evaluate('window.restore()')
        start=page.evaluate('window.pose()')
        if form=='desktop':
            page.mouse.move(width/2,height/2);page.mouse.down();page.mouse.move(width/2+75,height/2+25,steps=6);page.mouse.up()
        else:
            cdp=page.context.new_cdp_session(page)
            x,y=width//2,height//2
            for event,pts in [('touchStart',[{'x':x,'y':y}]),('touchMove',[{'x':x+68,'y':y+35}]),('touchEnd',[])]:
                cdp.send('Input.dispatchTouchEvent',{'type':event,'touchPoints':pts})
        changed=page.evaluate('window.pose()')!=start
        assert changed, (form,tier,'orbit input did not move camera')
        r['inputChangedCamera']=changed;r['form']=form;r['errors']=errors
        assert not errors, errors
        if tier=='source':
            assert 'DRACOLoader' in r['sourceRejected'],r
        else:
            assert r['stats']['loaded']==1 and r['stats']['textureGpuBytes']==0,r
            assert abs(max(r['solar'])-4.2)<.025,r
            reference=next(x for x in results if x['form']==form and x['tier']=='source')
            assert max(abs(a-b) for a,b in zip(r['bounds'],reference['bounds']))<.05,r
            assert r['triangles'] <= reference['triangles'] and r['draws'] <= reference['draws'],r
            r['maxBoundsDeltaM']=max(abs(a-b) for a,b in zip(r['bounds'],reference['bounds']))
        r['denseFixture']=page.evaluate('window.dense()')
        r['released']=page.evaluate('window.release()')
        assert r['released']['loaded']==0,r
        results.append(r);print(form,tier,r['triangles'],r['draws'],r['bounds'],flush=True)
        (args.out/'browser-results.json').write_text(json.dumps(results,indent=2)+'\n')
        page.close()
    b.close()
server.shutdown()
