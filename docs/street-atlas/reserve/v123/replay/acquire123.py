"""Bounded source-only acquisition for previously uncovered Missouri counties."""
import concurrent.futures,hashlib,json,pathlib,subprocess,zipfile,sys
root=pathlib.Path(sys.argv[1]);prior=json.load(open(sys.argv[2]))
(root/'cache').mkdir(parents=True,exist_ok=True);(root/'names/raw').mkdir(parents=True,exist_ok=True)
expected=json.load(open(sys.argv[3])) if len(sys.argv)>3 else None
targets=['29003','29005','29017','29025','29035','29045','29049','29057','29065','29073','29075','29079','29085','29087','29089','29093','29103','29111','29117','29123','29125','29127','29129','29133']
assert len(set(targets))==24 and not set(targets)&set(prior['graph']['by_county'])
base='https://www2.census.gov/geo/tiger/TIGER2026/'
def fetch(job):
 c,kind=job;name=f'tl_2026_{c}_{kind.lower()}.zip';u=base+kind+'/'+name;p=(root/'cache' if kind=='EDGES' else root/'names/raw')/name
 cap=60_000_000 if kind=='EDGES' else 10_000_000
 try:
  if not p.exists():
   t=p.with_suffix('.part')
   subprocess.run(['curl','-fsSL','--max-time','90','--retry','1','--max-filesize',str(cap),'-o',str(t),u],check=True)
   with zipfile.ZipFile(t) as z:assert len(z.infolist())<=20 and sum(i.file_size for i in z.infolist())<=500_000_000 and z.testzip() is None
   t.replace(p)
  with zipfile.ZipFile(p) as z:assert len(z.infolist())<=20 and sum(i.file_size for i in z.infolist())<=500_000_000 and z.testzip() is None
  r=dict(fips=c,kind=kind,url=u,sha256=hashlib.file_digest(p.open('rb'),'sha256').hexdigest(),bytes=p.stat().st_size)
 except Exception as e:r=dict(fips=c,kind=kind,url=u,held=str(e))
 print(r,flush=True);return r
with concurrent.futures.ThreadPoolExecutor(max_workers=3) as p:
 rows=list(p.map(fetch,[(c,k) for c in targets for k in ['EDGES','FEATNAMES']]))
if expected is not None:assert rows==expected,'pinned source differs or failed; hold candidate'
(root/'source-pins.json').write_text(json.dumps(rows,indent=2)+'\n')
