import json, hashlib, re, urllib.request, urllib.parse, time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from html import unescape
rows=json.loads(Path('docs/civic-map/sources/civic-boulevards-upper-midwest-reserve-20261229.json').read_text())['entries']
def check(row):
    result={'url':row['url'],'name':row['name'],'ok':False}
    for i in range(2):
        try:
            req=urllib.request.Request(row['url'],headers={'User-Agent':'Blueback-Civic-Directory-ReadOnly-QA/1.0'})
            with urllib.request.urlopen(req,timeout=15) as r:
                body=r.read(2_000_001)
                if len(body)>2_000_000: raise ValueError('response exceeded bounded size')
                title=re.search(r'<title[^>]*>(.*?)</title>',body.decode('utf8','replace'),re.I|re.S)
                title=unescape(title.group(1)).strip() if title else ''
                result.update(status=r.status, final_url=r.url, title=title, sha256=hashlib.sha256(body).hexdigest(), bytes=len(body))
                result['ok']=r.status==200 and row['expected_title'].casefold() in title.casefold() and r.url.startswith('https://') and urllib.parse.urlparse(r.url).hostname==urllib.parse.urlparse(row['url']).hostname
                if result['ok']: break
        except Exception as e:
            result.update(error=str(e),status=getattr(e,'code',None))
        if i==0: time.sleep(2)
    return result
with ThreadPoolExecutor(max_workers=3) as pool: results=list(pool.map(check,rows))
out=Path('civic-boulevards-upper-midwest-evidence');out.mkdir(exist_ok=True)
(out/'publisher-http.json').write_text(json.dumps(results,indent=2))
for row in results: print('CIVIC_SOURCE_RESULT',json.dumps(row))
print('CIVIC_SOURCE_SUMMARY',sum(r['ok'] for r in results),len(results))
if not all(r['ok'] for r in results): raise SystemExit('Hold unverified publisher URLs; provider restrictions are not game defects')
