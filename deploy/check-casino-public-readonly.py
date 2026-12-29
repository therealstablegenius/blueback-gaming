#!/usr/bin/env python3
"""Public GET-only release diagnosis. Never authenticate, mutate, wager, or bypass access controls."""
from urllib.request import Request, urlopen, HTTPRedirectHandler, build_opener
from urllib.error import HTTPError, URLError
from urllib.parse import urlsplit, quote
import hashlib, re, json, time, datetime
from pathlib import Path
ORIGIN='https://bluebackgaming.com'
MAX=3*1024*1024
class SameOrigin(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        if urlsplit(newurl).scheme != 'https' or urlsplit(newurl).netloc != 'bluebackgaming.com':
            raise HTTPError(req.full_url,code,"External redirect held",headers,fp)
        return super().redirect_request(req,fp,code,msg,headers,newurl)
opener=build_opener(SameOrigin())
def get(path):
    if not path.startswith('/') or path.startswith('//') or any(ch in path for ch in ['\\','\r','\n']):
        raise ValueError('invalid path')
    req=Request(ORIGIN+path,method='GET',headers={'User-Agent':'Blueback public read-only release QA/1.0','Accept':'*/*','Cache-Control':'no-cache'})
    result={'path':path,'utc':datetime.datetime.now(datetime.timezone.utc).isoformat()}
    try:
        try: res=opener.open(req,timeout=12)
        except HTTPError as e: res=e
        with res:
            data=res.read(MAX+1); h=res.headers; status=res.code
            raw=data[:8000].lower()
            kind='cloudflare-challenge' if h.get('CF-Mitigated','').lower()=='challenge' or b'just a moment' in raw or b'cf-chl-' in raw else 'access-denied-page' if status==403 and (b'access denied' in raw or b'forbidden' in raw) else 'http-response'
            result.update(status=status, final_path=urlsplit(res.geturl()).path,content_type=h.get('Content-Type',''),server=h.get('Server',''),cf_cache=h.get('CF-Cache-Status',''),cache_control=h.get('Cache-Control',''),cf_mitigated=h.get('CF-Mitigated',''),kind=kind,bytes=len(data),bounded=len(data)<=MAX,sha256=hashlib.sha256(data).hexdigest() if len(data)<=MAX else None)
            print('PROBE',json.dumps(result),flush=True)
            return result,data if len(data)<=MAX else b''
    except (URLError,TimeoutError,OSError) as exc:
        result.update(status=None,kind=type(exc).__name__,error=str(exc)[:180])
        print('PROBE',json.dumps(result),flush=True);return result,b''
def served_build(data):
    hit=re.match(rb'^// Blueback Gaming build ([a-f0-9]{12}) \| [^\n]+ \| /build\.json\n',data)
    return hit[1].decode('ascii') if hit else None
assert served_build(b'// Blueback Gaming build abcdef123456 | 2026-12-29T14:00:00.000Z | /build.json\n')=='abcdef123456'
assert served_build(b'<html>unavailable</html>') is None
paths=['/health','/build.json','/verify-audio.html','/','/casino-floor/','/kc-3d','/the-don-saga/index.html','/the-don-saga/cuban-smoke/index.html','/the-don-saga/truth-after-cuba/index.html','/casino-floor/floor.js','/casino-audio.js','/voice/welcome.mp3','/voice/classic.mp3']
# Every current lobby room link, intentionally GET-only: no JavaScript is
# executed, no table is created and no game state is requested.
room_paths=["/room?game=blackjack","/room?game=poker","/room?game=baccarat","/room?game=dominoes","/room?game=roulette","/room?game=tunk","/room?game=pitty-pat","/room?game=solitaire","/room?game=slots","/room?game=craps","/room?game=spades","/room?game=bid-whist","/room?game=holdem","/room?game=three-card","/room?game=pai-gow","/room?game=video-poker","/room?game=bingo","/room?game=trucker-bingo"]
paths += room_paths + ['/room.js']
records={p:[get(p)] for p in paths}
failed=[p for p,v in records.items() if v[-1][0].get('status')!=200 or v[-1][0].get('kind')!='http-response']
if failed:
    time.sleep(25)
    for p in failed: records[p].append(get(p))
manifest_result,raw=records['/build.json'][-1]
hash_checks=[]
manifest=None
if manifest_result.get('status')==200:
    try:
        m=json.loads(raw)
        assert isinstance(m['id'],str) and re.fullmatch(r'[A-Za-z0-9._-]{1,80}',m['id'])
        assert isinstance(m['controls'],dict) and len(m['controls'])<=30
        assert isinstance(m['sha256'],dict)
        manifest={k:m.get(k) for k in ('id','commit','builtAt')}
        for file in list(m['controls'])+['voice/welcome.mp3','voice/classic.mp3']:
            if not re.fullmatch(r'[A-Za-z0-9._/-]+',file) or '..' in file.split('/') or file.startswith('/'): raise ValueError('unsafe manifest path')
            path='/'+file; expected=m['sha256'][path]
            assert re.fullmatch('[a-f0-9]{64}',expected)
            served=path+'?build='+quote(m['id']) if file.endswith('.js') else path
            result,data=get(served)
            if result.get('status')!=200:
                time.sleep(1); result,data=get(served)
            stamp=not file.endswith('.js') or data.startswith(('// Blueback Gaming build '+m['id']).encode())
            markers=all(isinstance(marker,str) and marker.encode() in data for marker in m['controls'].get(file,[]))
            check={'path':path,'served_build_id':served_build(data) if file.endswith('.js') else None,'status':result.get('status'),'hash_match':result.get('sha256')==expected,'build_stamp':stamp,'controls':markers}
            # Diagnose (never waive) raw-byte mismatches. Recognize only the documented
            # Cloudflare RUM tag. No external requests, token values, or modified content returned.
            if not check['hash_match'] and file in ('slots.html','orbital.html'):
                tags=[m for m in re.finditer(rb'<script\b[^>]*>\s*</script\s*>',data,re.I)
                      if b'static.cloudflareinsights.com/beacon.min.js' in m.group(0).lower() and b'data-cf-beacon' in m.group(0).lower()]
                check['cf_beacon_count']=len(tags)
                check['diagnostic_only_beacon_removal_exact_match']=False
                if len(tags)==1:
                    a,b=tags[0].span();check['cf_beacon_bytes']=b-a
                    variants={(a,b)}
                    if data[a-2:a]==b'\r\n': variants.add((a-2,b))
                    elif data[a-1:a]==b'\n': variants.add((a-1,b))
                    if data[b:b+2]==b'\r\n': variants.add((a,b+2))
                    elif data[b:b+1]==b'\n': variants.add((a,b+1))
                    check['diagnostic_only_beacon_removal_exact_match']=any(hashlib.sha256(data[:start]+data[end:]).hexdigest()==expected for start,end in variants)
            hash_checks.append(check);print('HASH',json.dumps(check),flush=True)
    except (KeyError,ValueError,TypeError,AssertionError) as exc: manifest={'error':type(exc).__name__+': '+str(exc)[:160]}
health_result,health_data=records['/health'][-1]
health_json=False
if health_result.get('status')==200:
    try: health_json=isinstance(json.loads(health_data),dict)
    except (ValueError,TypeError): pass
pages=['/verify-audio.html','/','/casino-floor/','/kc-3d','/the-don-saga/index.html','/the-don-saga/cuban-smoke/index.html','/the-don-saga/truth-after-cuba/index.html']
page_valid={}
for p in pages:
    r,d=records[p][-1]
    page_valid[p]=r.get('status')==200 and 'html' in r.get('content_type','').lower() and r.get('kind')=='http-response'
room_shells={}
room_shell_markers={}
# deploy/stamp.mjs explicitly stamps room.js with ?build=<manifest id>.
# Require the exact current build URL; never relax to an arbitrary script.
room_script=('src="/room.js?build='+manifest['id']+'"').encode() if isinstance(manifest,dict) and re.fullmatch(r'[A-Za-z0-9._-]{1,80}',manifest.get('id','')) else None
for p in room_paths:
    r,d=records[p][-1]
    markers={'room_main':b'id="room-main"' in d,'solo_control':b'id="solo-table"' in d,'exact_build_script':bool(room_script and room_script in d)}
    room_shell_markers[p]=markers
    room_shells[p]=r.get('status')==200 and r.get('kind')=='http-response' and 'html' in r.get('content_type','').lower() and all(markers.values())
def room_version(data):
    versions=re.findall(rb'\bsrc="/room\.js\?build=([a-f0-9]{12})"',data)
    return versions[0].decode('ascii') if len(versions)==1 else None
sample=b'<script src="/room.js?build=123456abcdef"></script>'
assert room_version(sample)=='123456abcdef'
assert room_version(sample*2) is None and room_version(b'<script src="/other.js?build=123456abcdef"></script>') is None
room_versions={p:room_version(records[p][-1][1]) for p in room_paths}
# A delayed same-URL observation helps diagnose propagation. It never replaces
# the original result or promotes a failure into a release pass.
retry_paths=[p for p in room_paths if room_script and not room_shells[p] and records[p][-1][0].get('status')==200 and room_versions[p]]
retry_versions={}
if retry_paths:
    time.sleep(20)
    for p in retry_paths:
        r,d=get(p)
        retry_versions[p]={'status':r.get('status'),'build':room_version(d),'exact_script':room_script in d}
print('ROOM_VERSIONS',json.dumps({'initial':room_versions,'delayed':retry_versions}),flush=True)
print('ROOM_SHELL_MARKERS',json.dumps(room_shell_markers),flush=True)
print('ROOM_SHELLS',json.dumps(room_shells),flush=True)
after,after_bytes=get('/build.json')
stable=bool(manifest_result.get('sha256')) and after.get('status')==200 and after.get('sha256')==manifest_result['sha256']
print('PUBLIC_MANIFEST_STABLE',stable,flush=True)
summary={'room_versions':room_versions,'room_rechecks':retry_versions,'stable_manifest':stable,'final_manifest_response':after,'room_shells':room_shells,'room_shell_markers':room_shell_markers,'requests':{p:[r for r,d in v] for p,v in records.items()},'manifest':manifest,'health_json':health_json,'html_pages':page_valid,'hash_checks':hash_checks,'hash_passed':sum(all(c[k] for k in ('hash_match','build_stamp','controls')) and c['status']==200 for c in hash_checks),'read_only':True,'release_ready':False}
summary['release_ready']=stable and health_json and all(page_valid.values()) and all(room_shells.values()) and bool(hash_checks) and summary['hash_passed']==len(hash_checks) and manifest and 'error' not in manifest
Path('casino-public-readonly-evidence').mkdir(exist_ok=True)
Path('casino-public-readonly-evidence/report.json').write_text(json.dumps(summary,indent=2))
print('PUBLIC_QA_SUMMARY',json.dumps({k:v for k,v in summary.items() if k!='requests'}))
raise SystemExit(0 if summary['release_ready'] else 1)
