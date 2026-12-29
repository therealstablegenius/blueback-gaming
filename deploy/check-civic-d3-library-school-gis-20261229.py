import json,hashlib,re,urllib.request,urllib.parse,time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from html import unescape
d=json.loads(Path('docs/civic-map/sources/civic-d3-library-school-gis-20261229.json').read_text()); rows=d['entries'] or d['candidates']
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
                if result['ok']:
                    if '/TIGER2026/' in url:
                        code=url.rstrip('/').split('/')[-1].lower()
                        result['fips']=sorted(set(re.findall(r'tl_2026_(\d\d)_'+code+r'\.zip',body.decode('utf8','replace'))))
                        result['ok']=bool(result['fips'])
                    if '/locations/' in url:
                        result['public_links']=sorted(set(x for x in re.findall(r'href="(/(?:techaccess|services|learning|library-cards|ask)[a-z0-9/-]*)"',body.decode('utf8','replace'))))[:40]
                    if result['ok']:break
        except Exception as e:result.update(error=str(e),status=getattr(e,'code',None))
        if i==0:time.sleep(2)
    return result
terms_cache={r['terms']:read(r['terms'],r['terms_expected']) for r in {x['terms']:x for x in rows}.values()}
def check(row):
    p=read(row['url'],row['expected_title']); terms=terms_cache[row['terms']]
    return dict(name=row['name'],url=row['url'],ok=p['ok'] and terms['ok'],publisher=p,terms=terms)
with ThreadPoolExecutor(max_workers=3) as pool:results=list(pool.map(check,rows))
out=Path('civic-d3-library-school-gis-20261229-evidence');out.mkdir(exist_ok=True)
(out/'publisher-http.json').write_text(json.dumps({'candidates':results},indent=2)+'\n')
for row in results:print('CIVIC_SOURCE_RESULT '+json.dumps(row))
print('CIVIC_SOURCE_SUMMARY',sum(r['ok'] for r in results),len(results))
if d['entries'] and not all(r['ok'] for r in results):raise SystemExit('Integrated candidate source did not pass current publisher gate')
