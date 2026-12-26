"""Bounded public read-only KC street sampling; discard non-road records.
Run from repository root; output is a disposable pre-decoder sample, not a new identity ledger.
"""
import csv,json,math,collections,subprocess,concurrent.futures,time,sys
from pathlib import Path
root=Path('docs/street-atlas')
rows={r['street_key']:r for v in (29,30) for f in (root/f'kc-metro-v{v}').glob('identities-*.csv') for r in csv.DictReader(f.open())}
known={r['street_key'] for r in rows.values() if not r['mapping'].startswith('Identified only')}
for v in range(30,39):known.update(r['street_key'] for r in csv.DictReader((root/f'kc-metro-v{v}/mapping-updates.csv').open()))
def tile(r):
 return (math.floor((float(r['longitude'])+94.784)/.005+1e-9),math.floor((float(r['latitude'])-38.82)/.004+1e-9))
groups=collections.defaultdict(list)
for k,r in rows.items():
 if k not in known:groups[tile(r)].append(r)
cached={}
for v in range(29,39):
 for t in json.loads((root/f'kc-metro-v{v}/tile-samples.json').read_text()):
  if not t.get('error') and t.get('roads') and 'streets' not in t.get('sourceMissing',[]):
   key=tuple(t['tile'])
   if key not in cached or len(t['roads'])>len(cached[key]['roads']):
    cached[key]={'tile':list(key),'url':t['url'],'roads':t['roads'],'sourceMissing':t.get('sourceMissing',[]),'priorVersion':v}
fresh=sorted((t for t in groups if t not in cached),key=lambda t:(-len(groups[t]),t))[:72]
def retrieve(t):
 c,r=t;url=f'https://bluebackgaming.com/api/kc/tile/{c}/{r}'
 for i in range(2):
  try:
   p=subprocess.run(['curl','-fsSL','--connect-timeout','6','--max-time','18',url],capture_output=True)
   d=json.loads(p.stdout)
   assert p.returncode==0 and (d['c'],d['r'])==t and d['v']==1 and d['s'] and 'streets' not in d.get('missing',[])
   return {'tile':list(t),'url':url,'roads':d['s'],'sourceMissing':d.get('missing',[]),'priorVersion':None}
  except Exception as e:
   time.sleep(0.5)
 return {'tile':list(t),'url':url,'priorVersion':None,'matches':[],'missingReferenceKeys':[r['street_key'] for r in groups[t]],'error':'source unavailable or no roads'}
# independent projection in tangent plane at the reference coordinate (short distances)
def match(t,r):
 c,rr=t['tile'];lon=float(r['longitude']);lat=float(r['latitude'])
 kx=111320*math.cos(math.radians(lat));ky=111132
 def p(x,y):return ((-94.784+c*.005+x/1e6-lon)*kx,(38.82+rr*.004+y/1e6-lat)*ky)
 dist=math.inf;name=''
 for n,cls,coords in t['roads']:
  for i in range(0,len(coords)-2,2):
   a,b=p(*coords[i:i+2]),p(*coords[i+2:i+4]);dx=b[0]-a[0];dy=b[1]-a[1];den=dx*dx+dy*dy
   if not den:continue
   u=max(0,min(1,-(a[0]*dx+a[1]*dy)/den))
   d=math.hypot(a[0]+u*dx,a[1]+u*dy)
   if d<dist:dist=d;name=n
 return {'key':r['street_key'],'street':r['street'],'geoid':r['municipality_geoid'],'municipality':r['municipality'],'point':[lon,lat],'offsetM':round(dist,4) if math.isfinite(dist) else None,'nearest':name,'passed':dist<2 and name.casefold()==r['street'].casefold()}
tiles=[]
for k,t in cached.items():
 if k in groups:
  t['matches']=[match(t,r) for r in groups[k]]
  if any(q['passed'] for q in t['matches']):tiles.append(t)
print('cached tiles with new matches',len(tiles),'matched',sum(q['passed'] for t in tiles for q in t['matches']),'fresh candidate tiles',len(fresh),'references',sum(len(groups[k]) for k in fresh),flush=True)
with concurrent.futures.ThreadPoolExecutor(3) as pool:
 for t in pool.map(retrieve,fresh):
  if not t.get('error'):
   t['matches']=[match(t,r) for r in groups[tuple(t['tile'])]]
  tiles.append(t)
  if len(tiles)%10==0:print('tiles processed',len(tiles),flush=True)
Path(sys.argv[1] if len(sys.argv)>1 else '/tmp/street-v39-tiles.json').write_text(json.dumps(tiles,separators=(',',':'))+'\n')
print('total independent matches',sum(q['passed'] for t in tiles for q in t.get('matches',[])),'attempts',sum(len(t.get('matches',[])) for t in tiles),'failed tiles',sum('error'in t for t in tiles))
