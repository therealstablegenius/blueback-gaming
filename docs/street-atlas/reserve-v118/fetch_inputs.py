"""Bounded public official ZIP acquisition for v119. Never call live game."""
import pathlib,subprocess,sys,zipfile
from atlas119 import NAME_PINS, PINS, sha, ROOT, require
p=pathlib.Path(sys.argv[1]);p.mkdir(parents=True,exist_ok=True)
for c in sorted(NAME_PINS):
 for kind,pin in [('edges',PINS[c]),('featnames',NAME_PINS[c])]:
  f=p/f'tl_2026_{c}_{kind}.zip'
  if not f.exists():
   tmp=f.with_suffix('.part');subprocess.run(['curl','-fLsS','--retry','1','--connect-timeout','10','--max-time','100','--max-filesize','100000000','-o',str(tmp),ROOT+kind.upper()+'/'+f.name],check=True)
   require(sha(tmp)==pin,'download mismatch');tmp.rename(f)
  require(sha(f)==pin,'source file pin')
  with zipfile.ZipFile(f) as z:require(z.testzip() is None,'ZIP integrity')
  print(f.name,pin)
