import os, json, pathlib, threading, http.server, functools, collections
from playwright.sync_api import sync_playwright
root=pathlib.Path(__file__).resolve().parents[2]/'public'
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a): pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(root)))
threading.Thread(target=srv.serve_forever,daemon=True).start()
base=f'http://127.0.0.1:{srv.server_port}/the-don-saga'
games=sorted(p.parent.name for p in (root/'the-don-saga').glob('*/config.js'))
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),headless=True,args=['--no-sandbox','--autoplay-policy=no-user-gesture-required'])
 for game in games:
  page=browser.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True)
  errors=[];page.on('pageerror',lambda e: errors.append(str(e)))
  page.goto(f'{base}/{game}/index.html?audit=1')
  page.locator('#voiceSetting').uncheck()
  page.locator('#reduceSetting').check()
  page.locator('#start').click()
  page.wait_for_timeout(1300)
  first=page.evaluate('window.__DON_SAGA_AUDIT__.get()')
  assert first['audioState']=='running' and first['guideUsed']>=1,(game,first['audioState'],first['guideUsed'])
  result=page.evaluate('''() => {
    const a=window.__DON_SAGA_AUDIT__, all=a.scenes(), results=[];
    function bfs(m,x,y,tx,ty){let q=[[x,y]],prev=new Map([[x+','+y,null]]); for(let n=0;n<q.length;n++){let [i,j]=q[n];if(i===tx&&j===ty){let out=[],k=i+','+j;while(prev.get(k)){out.unshift(k.split(',').map(Number));k=prev.get(k)}return out} for(let [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){let u=i+dx,v=j+dy,k=u+','+v;if(m[v]?.[u]===0&&!prev.has(k)){prev.set(k,i+','+j);q.push([u,v])}}}throw Error('unreachable objective')}
    for(let i=0;i<all.length;i++){
      a.enter(i);const scene=all[i];a.render();let attempts=0;
      while(a.get().scene===i&&!a.get().complete){
        if(++attempts>5)throw Error('too many objectives '+i+' '+JSON.stringify(a.get()));
        const st=a.get(),g=st.goalPoint;if(!g)throw Error('missing goal');
        let route=bfs(st.map,Math.floor(st.x),Math.floor(st.y),Math.floor(g.x),Math.floor(g.y));
        for(const [x,y] of route){
          for(let n=0;n<3;n++){let v=a.get(),dx=x+.5-v.x,dy=y+.5-v.y,d=Math.hypot(dx,dy);if(d<.09)break;
            const crouch=g.require==='crouch',run=scene.mode==='chase',speed=(scene.mode==='swim'||scene.mode==='wade'?.72:1)*(scene.mode==='escort'?1.9:crouch?1.55:run?4.1:2.65);
            a.look(Math.atan2(dy,dx));a.drive(['w',...(crouch?['c']:[]),...(run?['shift']:[])],Math.max(.025,d/speed-.015));
            if(a.get().paused) throw Error('unexpected pause during '+i+' '+scene.mode)
          }
        }
        if(g.require==='crouch')a.drive(['c'],.05);
        if(scene.mode==='listen')a.drive([],2.65);
        if(scene.mode==='repair'){a.use();a.use();}
        a.use();
        if(a.get().paused&&!a.get().complete){let choices=[...document.querySelectorAll('#dialogButtons button')];let good=window.DON_GAME.data[i].choice?.good;let b=choices.find(x=>x.textContent===good);if(b)b.click();else throw Error('unexpected modal '+i+' '+document.querySelector('#dialogTitle').textContent);}
      }
      results.push(scene.title);
    }
    return {count:results.length,last:a.get().complete};
  }''')
  assert result=={'count':13,'last':True},(game,result)
  assert not errors,(game,errors)
  print(game,'PASS 13 sequences; mobile viewport, Web Audio cue, actual collision routing and objective interactions',flush=True)
  page.close()
 browser.close()
srv.shutdown()
