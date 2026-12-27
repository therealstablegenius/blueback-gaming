"""Reacquire pinned official Missouri raw county archives only because saved geometry pack is unavailable here."""
import concurrent.futures,hashlib,json,pathlib,subprocess,time,zipfile
source=pathlib.Path('repo/docs/street-atlas/us-regions/mo-county-roads-v1-manifest.json')
out=pathlib.Path('v91/mo/raw');d=json.loads(source.read_text()); out.mkdir(exist_ok=True)
def get(item):
 key,url,expected=item; path=out/url.split('/')[-1]; tmp=path.with_suffix('.part')
 for n in range(2):
  if not path.exists():
   r=subprocess.run(['curl','-fsSL','--max-time','60','--max-filesize','40000000','-o',str(tmp),url],capture_output=True)
   if r.returncode or not zipfile.is_zipfile(tmp):tmp.unlink(missing_ok=True);time.sleep(1);continue
   tmp.rename(path)
  h=hashlib.file_digest(path.open('rb'),'sha256').hexdigest()
  with zipfile.ZipFile(path) as z: bad=z.testzip()
  if bad or (expected and h!=expected):return dict(key=key,url=url,status='hold checksum/CRC',sha256=h,expected=expected,bytes=path.stat().st_size)
  return dict(key=key,url=url,status='verified ZIP',sha256=h,expected=expected,bytes=path.stat().st_size)
 return dict(key=key,url=url,status='hold fetch')
items=[('place','https://www2.census.gov/geo/tiger/TIGER2026/PLACE/tl_2026_29_place.zip',None),('county',d['boundary_url'],d['boundary_sha256'])]
# Corridor counties first, then largest counties, with bounded concurrency.
priority=set(['29019','29027','29047','29053','29095','29107','29139','29183','29189','29195','29219','29510'])
items += [(k,v['source_url'],v['source_sha256']) for k,v in sorted(d['counties'].items(),key=lambda kv:(kv[0] not in priority,-kv[1]['source_bytes']))]
with concurrent.futures.ThreadPoolExecutor(max_workers=2) as ex,open('v91/mo/fetch.jsonl','w') as log:
 for r in ex.map(get,items):
  log.write(json.dumps(r)+'\n');log.flush();print(r['key'],r['status'],r.get('bytes',0),flush=True)
