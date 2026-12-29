import json,hashlib,re,urllib.request,urllib.parse,time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from html import unescape
def read(url,expected):
    result={'url':url,'ok':False}
    for i in range(2):
        try:
            req=urllib.request.Request(url,headers={'User-Agent':'Blueback-Civic-Directory-ReadOnly-QA/1.0'})
            with urllib.request.urlopen(req,timeout=15) as r:
                body=r.read(2_000_001)
                if len(body)>2_000_000:raise ValueError('bounded response exceeded')
                title=re.search(r'<title[^>]*>(.*?)</title>',body.decode('utf8','replace'),re.I|re.S)
                title=unescape(title.group(1)).strip() if title else ''
                if expected=='PDF' and body.startswith(b'%PDF-') and 'pdf' in r.headers.get('Content-Type','').lower():title='PDF'
                final=urllib.parse.urlparse(r.url);original=urllib.parse.urlparse(url)
                result.update(status=r.status,final_url=r.url,title=title,sha256=hashlib.sha256(body).hexdigest(),bytes=len(body))
                result['ok']=r.status==200 and final.scheme=='https' and final.hostname==original.hostname and bool(title) and (not expected or expected.casefold() in title.casefold()) and not re.search(r'one moment|access denied|captcha|just a moment|forbidden|page not found',title,re.I)
                if result['ok']:break
        except Exception as e:result.update(error=str(e),status=getattr(e,'code',None))
        if i==0:time.sleep(2)
    return result
import html.parser
class Links(html.parser.HTMLParser):
    def handle_starttag(self,tag,attrs):
        url=dict(attrs).get('href','')
        if tag=='a' and re.search('techaccess|print|wifi|internet|tutor|homework|youth|school|kid|student|comput|learning|educat|teen|literacy|bookmobile|outreach|policies',url,re.I) and url.startswith('/'):
            links.add(url)
links=set()
for path in ['locations/bluford','techaccess','policies']:
    url='https://kclibrary.org/'+path
    result=read(url,'')
    print('PUBLISHER',json.dumps(result))
    if result['ok'] and path!='policies':
        data=urllib.request.urlopen(urllib.request.Request(url,headers={'User-Agent':'Blueback-Civic-Directory-ReadOnly-QA/1.0'}),timeout=15).read(2000000).decode('utf8','replace')
        Links().feed(data)
print('LINKS',sorted(links))
for key in ['UNSD','ELSD','SCSD']:
    print('PUBLISHER',json.dumps(read('https://www2.census.gov/geo/tiger/TIGER2026/'+key+'/',key)))
print('PUBLISHER',json.dumps(read('https://www2.census.gov/geo/pdfs/maps-data/data/tiger/tgrshp2026/TGRSHP2026_TechDoc_Ch1.pdf','PDF')))
for path in sorted(links)[:24]:
    if re.fullmatch(r'/[a-zA-Z0-9/-]+',path):
        print('CANDIDATE',json.dumps(read('https://kclibrary.org'+path,'')),flush=True)
        time.sleep(0.5)
