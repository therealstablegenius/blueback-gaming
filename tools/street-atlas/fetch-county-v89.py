from pathlib import Path
import concurrent.futures,subprocess,zipfile,time
out=Path(__file__).parent
def fetch(n):
 p=out/n; tmp=p.with_suffix('.part')
 if p.exists() and zipfile.is_zipfile(p): return n,'cached',p.stat().st_size
 for i in range(1):
  r=subprocess.run(['curl','-sS','-L','--max-time','55','--max-filesize','30000000','--fail','-o',str(tmp),'https://www2.census.gov/geo/tiger/TIGER2026/ROADS/'+n],capture_output=True)
  if r.returncode==0 and zipfile.is_zipfile(tmp):
   with zipfile.ZipFile(tmp) as z:
    if z.testzip() is None:
     tmp.rename(p);return n,'verified ZIP',p.stat().st_size
  tmp.unlink(missing_ok=True);time.sleep(2)
 return n,'held: fetch failed or not ZIP',0
with concurrent.futures.ThreadPoolExecutor(max_workers=2) as e:
 for row in e.map(fetch,(out/'files.txt').read_text().splitlines()): print(*row,flush=True)
