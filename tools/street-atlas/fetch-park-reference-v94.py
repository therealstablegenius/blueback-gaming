import argparse,re,subprocess,hashlib,zipfile,pathlib,json,concurrent.futures,time
p=argparse.ArgumentParser();p.add_argument("cache",type=pathlib.Path);root=p.parse_args().cache;root.mkdir(parents=True,exist_ok=True)
base='https://www2.census.gov/geo/tiger/TIGER2026/AREALM/'
states={'01','02','04','05','06','08','09','10','11','12','13','15','16','17','18','19','20','21','22','23','24','25','26','27','28','29','30','31','32','33','34','35','36','37','38','39','40','41','42','44','45','46','47','48','49','50','51','53','54','55','56'}
first=['29','20','17','08','49','18','39','54','42','24','19','31','40','05','47','21','11']
index_path=root/"arealm-index.html"
if not index_path.exists():
 subprocess.run(["curl","-fsSL","--max-time","30","--retry","1",base,"-o",str(index_path)],check=True)
index=index_path.read_text()
entries={fips:(fn,date.strip(),size.strip()) for fn,fips,date,size in re.findall(r'href="(tl_2026_(\d+)_arealm.zip)".*?<td align="right">(.*?)</td><td align="right">(.*?)</td>',index)}
assert states<=entries.keys()
ledger=root/"fetch.json"
prior={r["fips"]:r for r in json.loads(ledger.read_text())} if ledger.exists() else {}
def fetch(fips):
 fn,date,size=entries[fips];path=root/fn;url=base+fn
 previous=prior.get(fips,{})
 if previous.get("status")=="zip-ok" and previous.get("archive_date")==date and previous.get("url")==url and path.exists():
  with zipfile.ZipFile(path) as z:
   if z.testzip() is None and hashlib.file_digest(path.open("rb"),"sha256").hexdigest()==previous.get("sha256"):
    return previous
 for attempt in range(2):
  r=subprocess.run(['curl','-fsSL','--max-time','45','--max-filesize','35000000','-w','%{http_code}\t%{content_type}','-o',str(path),url],capture_output=True)
  try:
   with zipfile.ZipFile(path) as z: assert z.testzip() is None;assert any(p.endswith('.shp') for p in z.namelist())
   return dict(fips=fips,filename=fn,url=url,archive_date=date,index_size=size,received=path.stat().st_size,sha256=hashlib.file_digest(path.open('rb'),'sha256').hexdigest(),status='zip-ok',http=r.stdout.decode())
  except Exception as e:
   if path.exists():path.unlink()
   err=str(e);time.sleep(1)
 return dict(fips=fips,filename=fn,url=url,archive_date=date,status='held',http=r.stdout.decode(),reason=err)
order=first+sorted(states-set(first))
with concurrent.futures.ThreadPoolExecutor(max_workers=4) as ex:
 rows=dict(prior)
 for row in ex.map(fetch,order):
  rows[row['fips']]=row;print(json.dumps(row),flush=True)
  temp=ledger.with_suffix('.tmp');temp.write_text(json.dumps([rows[k] for k in order if k in rows],indent=2)+'\n');temp.replace(ledger)
