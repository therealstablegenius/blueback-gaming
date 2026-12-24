"""Disposable browser exercise of the real Prospect target, HUD and decoded public road fixture."""
import functools,json,math,pathlib,threading,sys,os
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from playwright.sync_api import sync_playwright
candidate=pathlib.Path(sys.argv[1]); source=pathlib.Path(sys.argv[2]); baseline='--baseline' in sys.argv
rows=json.loads(source.read_text())['corrections']
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
h=functools.partial(Quiet,directory=str(candidate/'dist-casino'))
server=ThreadingHTTPServer(('127.0.0.1',0),h); threading.Thread(target=server.serve_forever,daemon=True).start()
origin=f'http://127.0.0.1:{server.server_port}'
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/tmp/chromium'),args=['--no-sandbox'])
 for touch in (False,True):
  ctx=b.new_context(viewport={'width':390,'height':844} if touch else {'width':1280,'height':800},has_touch=touch,is_mobile=touch,service_workers='block')
  page=ctx.new_page()
  def local(route):
   if route.request.url==origin+'/casino-floor/street-test': route.fulfill(content_type='text/html',body='<!doctype html><meta name=viewport content="width=device-width,initial-scale=1"><body></body>')
   elif route.request.url.startswith(origin+'/'):route.continue_()
   else:route.abort()
  page.route('**/*',local)
  page.goto(origin+'/casino-floor/street-test')
  res=page.evaluate(r"""async ({rows,baseline}) => {
    const path='/casino-floor/';
    const [T,P,M,G,K]=await Promise.all(['three.module.js','prospect-core.js','prospect-mission.js','truth-ave-core.js','kc-grid.js'].map(f=>import(path+f)));
    const geo=G.makeGeodesic(), project=(lat,lon)=>geo.toMeters(lat,lon);
    const jobs={'002':'ep002-closed-loop','003':'ep003-dead-wire','005':'ep005-uncollected'};
    const norm=s=>s.toLowerCase().replace(/(\d+)(st|nd|rd|th)\b/g,'$1').replace(/\b(east|west|north|south|avenue|street|boulevard|road)\b/g,w=>({east:'e',west:'w',north:'n',south:'s',avenue:'ave',street:'st',boulevard:'blvd',road:'rd'})[w]);
    const d=(line,x,z)=> Math.min(...line.slice(1).map((q,i)=>{const p=line[i],dx=q.x-p.x,dz=q.z-p.z,a=Math.max(0,Math.min(1,((x-p.x)*dx+(z-p.z)*dz)/(dx*dx+dz*dz||1)));return Math.hypot(x-p.x-a*dx,z-p.z-a*dz)}));
    return rows.map(row=>{
      const id=jobs[row.file.slice(8,11)],job=P.STREET_JOBS.find(x=>x.id===id);
      const n=job.steps.findIndex(x=>x.label===(baseline?row.label:row.correctedLabel));
      const save={};if(!P.startStreetJob(save,id,'van1'))throw Error('job unavailable');
      save.prospect.mission.step=n;
      const scene=new T.Scene(),m=new M.ProspectMission({scene,atlas:{latLonToMeters:project},save,persist(){},caption(){},toast(){},police(){return null}});
      const old=project(row.previous[1],row.previous[0]),[lon,lat]=row.point,correct=project(lat,lon),target=m.target();
      const expected=baseline?old:correct, rejected=baseline?correct:old;
      if(Math.hypot(target.x-expected.x,target.z-expected.z)>0.1)throw Error('unexpected target '+row.key);
      m.update(1/60,rejected);
      if(m.step!==n)throw Error('incorrect location completes '+row.key);
      if(!m.box.textContent.includes((baseline?row.label:row.correctedLabel).toUpperCase()))throw Error('wrong HUD label '+row.key);
      if(Math.hypot(m.beam.position.x-target.x,m.beam.position.z-target.z)>0.1)throw Error('beam not at target');
      const [c,r]=row.tile,t=K.decodeTile({c,r,s:row.tileRoads,b:[],a:[],n:[],missing:[]},project);
      const nearest=t.streets.filter(w=>d(w.pts,correct.x,correct.z)<.2).map(w=>w.name);
      for(const w of row.ways)if(!nearest.some(name=>norm(name)===norm(w.name)))throw Error('named road centerline missing '+row.key+': '+w.name);
      const round=geo.toLatLon(correct.x,correct.z), offset=Math.hypot(round.lat-lat,round.lon-lon);
      if(offset>1e-7)throw Error('bad roundtrip '+offset);
      m.update(1/60,expected);
      if(m.step!==n+1)throw Error('expected location did not complete '+row.key);
      m.box?.remove();document.querySelector('.pm-end')?.remove();
      return {key:row.key,step:n+1,oldDistanceM:Math.hypot(old.x-correct.x,old.z-correct.z),nearest,roundTrip:offset};
    })
  }""",dict(rows=rows,baseline=baseline))
  print(('baseline' if baseline else 'corrected'),('touch' if touch else 'desktop'),json.dumps(res),flush=True)
  ctx.close()
 b.close()
server.shutdown()
