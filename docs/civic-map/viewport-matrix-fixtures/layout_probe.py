"""Real Chromium CSS/DOM hit-test only. Exact source HTML and styles; no app code, routes,
network or WebGL. Set the same hidden/label state as kc-3d.js setMode for each input mode.
This diagnostic never claims actual gameplay or recovery."""
import json,pathlib,re,hashlib
from playwright.sync_api import sync_playwright
root=pathlib.Path(__file__).resolve().parent
stylefiles=['kc-enforcement.css','kc-honk.css','kc-civic.css','homes.css']
pins={'kc-3d.html':'af4a73cfb5e1cd77eddf4681891a66b140f5cc5e','baseline.css':'5890cff4342ef5fdf38a445743a0a47638c98702','candidate.css':'37442948054a292ab731db288e1aa928f69202c4','kc-enforcement.css':'02024aab74f884806c6c25abb046699ab5fc1b2f','kc-honk.css':'eeca4cc2223573301c43b3207587969506133c0d','kc-civic.css':'f4823aadb231dc6f67dc7827607ffbc4ed16f4e7','homes.css':'a6e73fed1d2422940de2bfd50355c1d366a9413e'}
def gh(p):
 b=p.read_bytes();return hashlib.sha1(f'blob {len(b)}\0'.encode()+b).hexdigest()
assert all(gh(root/k)==v for k,v in pins.items())
html=re.sub(r'<script\b[^>]*>.*?</script>','', (root/'kc-3d.html').read_text(),flags=re.S|re.I)
profiles=[(320,568),(360,640),(375,667),(390,844),(412,915),(430,932),(568,320),(640,360),(667,375),(844,390),(915,412),(768,1024)]
modefn="""mode=>{
document.querySelector('#pad').hidden=mode==='orbit';
for(const e of document.querySelectorAll('#pad [data-for]'))e.hidden=!e.dataset.for.split(' ').includes(mode);
for(const e of document.querySelectorAll('[data-mode]'))e.setAttribute('aria-pressed',String(e.dataset.mode===mode));
const a=document.querySelector('#pad [data-k="Space"]');a.textContent=mode==='drive'?'BRAKE':mode==='walk'?'JUMP':mode==='balloon'?'BURN':'UP';
const s=document.querySelector('#pad [data-k="ShiftLeft"]');s.textContent=mode==='walk'?'RUN':'JET';
document.querySelector('#flight').hidden=!['fly','balloon','boat','hover'].includes(mode);
}"""
measure="""()=>{
const desc=e=>e?(e.id||e.getAttribute('data-mode')||e.getAttribute('data-k')||e.tagName):null;
const row=e=>{const r=e.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2,onscreen=x>=0&&y>=0&&x<innerWidth&&y<innerHeight;
const hit=onscreen?document.elementFromPoint(x,y):null;
return {target:desc(e),box:[r.x,r.y,r.width,r.height].map(v=>Math.round(v*10)/10),centerHit:!!hit&&(hit===e||e.contains(hit)),interceptor:desc(hit),onscreen}};
const live=e=>!e.hidden&&e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden';
return {travel:[...document.querySelectorAll('#tools [data-mode]')].filter(live).map(row),
pad:[...document.querySelectorAll('#pad button')].filter(live).map(row),header:[...document.querySelectorAll('#find input,#find button')].filter(live).map(row),viewport:[innerWidth,innerHeight]};
}"""
records=[]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
 for variant in ('baseline','candidate'):
  for w,h in profiles:
   c=b.new_context(viewport={'width':w,'height':h},device_scale_factor=1,is_mobile=True,has_touch=True,reduced_motion='reduce',service_workers='block')
   def route(r):
    path=r.request.url.split('/')[-1]
    if path=='kc-3d.html':r.fulfill(status=200,body=html,content_type='text/html')
    elif path=='kc-3d.css':r.fulfill(status=200,body=(root/(variant+'.css')).read_bytes(),content_type='text/css')
    elif path in stylefiles:r.fulfill(status=200,body=(root/path).read_bytes(),content_type='text/css')
    else:r.abort()
   c.route('**/*',route);page=c.new_page();page.goto('http://localhost/kc-3d.html',wait_until='load')
   assert page.locator('#tools').count()==1
   for mode in ('orbit','walk','fly','drive','balloon','boat','hover'):
    page.evaluate(modefn,mode);x=page.evaluate(measure);x.update(variant=variant,mode=mode,profile=[w,h]);records.append(x)
   c.close()
 b.close()
(root/'layout-results.json').write_text(json.dumps(dict(source_pins=pins,scope='Layout-only exact DOM/CSS hit test, source hidden-state replay, no map, actual movement, context loss or production request',records=records),indent=2)+'\n')
for variant in ('baseline','candidate'):
 for w,h in profiles:
  rr=[r for r in records if r['variant']==variant and r['profile']==[w,h]]
  bad={group:sorted(set(a['target'] for r in rr for a in r[group] if not a['centerHit'])) for group in ('travel','pad','header')}
  print(variant,w,h,bad)
