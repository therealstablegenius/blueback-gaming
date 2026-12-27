from pathlib import Path
import json,re,subprocess,hashlib,concurrent.futures,sys
from html.parser import HTMLParser
root=Path(sys.argv[1]) if len(sys.argv)>1 else Path("water-v56-evidence")
root.mkdir(parents=True,exist_ok=True)
rows=[
('KC Water education','https://www.kcwater.us/education/','education','Public water education resources; check program details with KC Water'),
('KC Water water quality education','https://www.kcwater.us/education/water-quality/','water quality','Public water education material; not a water-safety assessment'),
('KC Water community outreach','https://www.kcwater.us/education/community-outreach/','community outreach','Public outreach and education information; confirm schedules and availability'),
('KC Water water quality topics','https://www.kcwater.us/water-quality/water-quality-topics/','water quality topics','Publisher water quality information; check current advisories'),
('KC Water water quality concerns','https://www.kcwater.us/water-quality/water-quality-concerns/','water quality concerns','Official information on contacting the utility about water quality; no report submitted from this map'),
('KC Water information about lead','https://www.kcwater.us/kcmo-drinking-water-service-line-inventory/information-about-lead/','lead','Official public information about lead and water service lines; no individual property data retrieved'),
('KC Water service line inventory information','https://www.kcwater.us/servicelineinventory','service line inventory','Publisher program information only; no individual address lookup or private service record collected'),
('KC Water starting and stopping service','https://www.kcwater.us/customer-support/start-and-stop-service/','service','Public information page; no account access or transaction from this map'),
('KC Water contact directory','https://www.kcwater.us/contact-us/','contact','Official utility contact directory; confirm current contacts and hours'),
]
policies=[('Legal notice','https://www.kcwater.us/legal-notice','legal',''),('Privacy policy','https://www.kcwater.us/privacy-policy/','privacy',''),('Terms and conditions','https://www.kcwater.us/terms-and-conditions/','terms','')]
class Title(HTMLParser):
 def __init__(self):super().__init__();self.inTitle=False;self.title=''
 def handle_starttag(self,tag,attrs):
  if tag=='title':self.inTitle=True
 def handle_endtag(self,tag):
  if tag=='title':self.inTitle=False
 def handle_data(self,s):
  if self.inTitle:self.title+=s
def probe(row):
 name,url,want,description=row
 p=root/('water-'+re.sub(r'[^a-z0-9]+','-',name.lower()).strip('-')+'.html')
 cmd=['curl','-fsSL','--max-time','20','--max-filesize','3000000','--retry','1','-o',str(p),'-w','%{http_code}\t%{url_effective}',url]
 r=subprocess.run(cmd,capture_output=True,text=True)
 if r.returncode:return dict(name=name,url=url,ok=False,reason='provider fetch unsuccessful',status=r.stdout)
 code,final=r.stdout.split('\t');raw=p.read_bytes();parser=Title();parser.feed(raw.decode('utf-8','replace'));title=' '.join(parser.title.split())
 ok=code=='200' and want.lower() in title.lower() and final.startswith('https://www.kcwater.us/')
 return dict(name=name,url=url,final_url=final,http=int(code),title=title,sha256=hashlib.sha256(raw).hexdigest(),bytes=len(raw),ok=ok,description=description,source_date='2026-12-26',source_date_type='retrieved',publisher='KC Water',geographic_coverage='Kansas City, Missouri utility service information; individual service area not validated',dataset_id=None,crs=None,source_geometry_imported=False,private_records_imported=False,mode='official link only')
with concurrent.futures.ThreadPoolExecutor(max_workers=2) as ex:
 data=list(ex.map(probe,rows+policies))
for d in data:print(d['ok'],d['name'],d.get('title'),d.get('final_url'),flush=True)
(root/'water-probes.json').write_text(json.dumps(data,indent=2)+'\n')
