"""Download only specified immutable sources and reject any changed bytes."""
import hashlib,json,pathlib,subprocess,sys,zipfile,concurrent.futures
from acquire import BASE
ROOT=pathlib.Path(__file__).resolve().parent.parent
s=json.loads((ROOT/'output/mo120-summary.json').read_text())
cache=pathlib.Path(sys.argv[1]);names=ROOT/'names'/'raw';cache.mkdir(parents=True,exist_ok=True);names.mkdir(parents=True,exist_ok=True)
tasks=[(r['url'],cache/f"tl_2026_{r['fips']}_edges.zip",r['sha256'],60000000) for r in s['source_archive_pins'] if 'sha256'in r]+[(r['source_url'],names/f"tl_2026_{r['fips']}_featnames.zip",r['source_sha256'],10000000) for r in s['name_relation_sources']]
l=json.loads((ROOT/'output/london120-summary.json').read_text());tasks.append((l['source'],cache/'london.pbf',l['source_sha256'],150000000))
def f(t):
 url,p,pin,cap=t
 def hashfile(q):
  with q.open('rb') as f:return hashlib.file_digest(f,'sha256').hexdigest()
 if not p.exists():
  tmp=p.with_suffix('.part')
  subprocess.run(['curl','-fsSL','--retry','1','--max-time','180','--max-filesize',str(cap),'-o',str(tmp),url],check=True)
  if hashfile(tmp)!=pin:raise ValueError('Source pin changed: '+url)
  tmp.replace(p)
 if hashfile(p)!=pin:raise ValueError('Source pin changed: '+url)
 print(p.name,'OK',flush=True)
with concurrent.futures.ThreadPoolExecutor(max_workers=3) as ex:list(ex.map(f,tasks))
