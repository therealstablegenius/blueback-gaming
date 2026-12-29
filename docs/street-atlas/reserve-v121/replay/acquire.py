"""Bounded official Census bulk acquisition from an explicit county allow-list."""
import concurrent.futures, hashlib,json, pathlib, subprocess, sys, zipfile
TARGETS=['29099', '29097', '29029', '29021', '29145', '29031', '29023', '29009', '29225', '29187', '29213', '29161', '29207', '29215', '29091', '29109', '29015', '29217', '29167', '29105', '29007', '29169', '29083', '29069']
BASE='https://www2.census.gov/geo/tiger/TIGER2026/EDGES/'
def sha(p): return hashlib.file_digest(open(p,'rb'),'sha256').hexdigest()
def download(c):
 p=cache/f'tl_2026_{c}_edges.zip';u=BASE+p.name
 try:
  if not p.exists():
   t=p.with_suffix('.tmp')
   subprocess.run(['curl','-fsSL','--max-time','75','--retry','1','--max-filesize','60000000','-o',str(t),u],check=True)
   with zipfile.ZipFile(t) as z:
    assert len(z.infolist())<=20 and sum(i.file_size for i in z.infolist())<=500_000_000 and z.testzip() is None
   t.replace(p)
  with zipfile.ZipFile(p) as z:
   assert len(z.infolist())<=20 and sum(i.file_size for i in z.infolist())<=500_000_000 and z.testzip() is None
  result=dict(fips=c,url=u,sha256=sha(p),bytes=p.stat().st_size)
 except Exception as e: result=dict(fips=c,url=u,held=str(e))
 print(result,flush=True);return result
if __name__=='__main__':
 cache=pathlib.Path(sys.argv[1]);cache.mkdir(parents=True,exist_ok=True)
 with concurrent.futures.ThreadPoolExecutor(max_workers=3) as pool: r=list(pool.map(download,TARGETS))
 pathlib.Path(sys.argv[2]).write_text(json.dumps(r,indent=2)+'\n')
