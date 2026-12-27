#!/usr/bin/env python3
"""Revalidate or resumably acquire the pinned official Missouri 2026 county ZIP set."""
import concurrent.futures as cf,hashlib,json,pathlib as P,re,subprocess,sys,time,zipfile
root=P.Path(sys.argv[1]);raw=root/'raw';raw.mkdir(exist_ok=True)
base='https://www2.census.gov/geo/tiger/TIGER2026/LINEARWATER/'
index=root/'linearwater-index.html'
entries={fips:(fn,date.strip(),size.strip()) for fn,fips,date,size in re.findall(r'href="(tl_2026_(29\d{3})_linearwater.zip)".*?<td align="right">(.*?)</td><td align="right">(.*?)</td>',index.read_text())}
expected=set(json.load((root/'county-fips.json').open()));assert len(expected)==115 and set(entries)==expected
previous={r['fips']:r for r in json.load((root/'fetch.json').open())} if (root/'fetch.json').exists() else {}
offline='--offline' in sys.argv
def sha(p):
 with p.open('rb') as f:return hashlib.file_digest(f,'sha256').hexdigest()
def valid(p):
 with zipfile.ZipFile(p) as z:return z.testzip() is None and any(q.endswith('.shp') for q in z.namelist())
def fetch(fips):
 fn,date,size=entries[fips];p=raw/fn;url=base+fn;old=previous.get(fips,{})
 try:
  if old.get('status')=='zip-ok' and old['url']==url and p.exists() and sha(p)==old['sha256'] and valid(p):return dict(old,cache_revalidated=True)
 except (OSError,zipfile.BadZipFile):pass
 if offline:return dict(fips=fips,filename=fn,url=url,status='held',reason='offline cache missing or checksum failed')
 temp=p.with_suffix('.partial')
 for attempt in range(2):
  proc=subprocess.run(['curl','-fsSL','--max-time','45','--max-filesize','24000000','-w','%{http_code}\t%{content_type}','-o',str(temp),url],capture_output=True)
  try:
   assert proc.returncode==0 and valid(temp)
   data=dict(fips=fips,filename=fn,url=url,archive_date=date,index_size=size,received=temp.stat().st_size,sha256=sha(temp),status='zip-ok',http=proc.stdout.decode(),cache_revalidated=False);temp.replace(p);return data
  except (AssertionError,OSError,zipfile.BadZipFile):temp.unlink(missing_ok=True);time.sleep(2)
 return dict(fips=fips,filename=fn,url=url,archive_date=date,status='held',reason='bounded retries exhausted')
with cf.ThreadPoolExecutor(max_workers=4) as ex: rows=list(ex.map(fetch,sorted(expected)))
tmp=root/'fetch-resume.partial';tmp.write_text(json.dumps(rows,indent=2)+'\n');tmp.replace(root/'fetch-resume.json')
print(json.dumps({'acquired':sum(r['status']=='zip-ok' for r in rows),'cache_revalidated':sum(bool(r.get('cache_revalidated')) for r in rows),'held':sum(r['status']!='zip-ok' for r in rows),'offline':offline}))
assert all(r['status']=='zip-ok' for r in rows)
