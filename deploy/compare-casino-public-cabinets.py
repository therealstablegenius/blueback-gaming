#!/usr/bin/env python3
"""Compare exact pinned local cabinet build and public HTML. GET only; never log payloads."""
import hashlib,json,re,sys
from pathlib import Path
from urllib.request import Request, HTTPRedirectHandler, build_opener
from urllib.error import HTTPError
from urllib.parse import urlsplit
ORIGIN='https://bluebackgaming.com'
class SameOrigin(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        parsed = urlsplit(newurl)
        if parsed.scheme != 'https' or parsed.netloc != 'bluebackgaming.com':
            raise HTTPError(req.full_url, code, 'External redirect held', headers, fp)
        return super().redirect_request(req, fp, code, msg, headers, newurl)

opener = build_opener(SameOrigin())
def digest(d): return hashlib.sha256(d).hexdigest()
def fetch(p):
    with opener.open(Request(ORIGIN+p,headers={'User-Agent':'Blueback public read-only cabinet comparison/1.0','Cache-Control':'no-cache'},method='GET'),timeout=15) as r:
        if not r.geturl().startswith(ORIGIN+'/'):raise ValueError('external redirect')
        raw=r.read(3*1024*1024+1)
        assert len(raw)<=3*1024*1024
        return raw
local=Path(sys.argv[1])
manifest=json.loads(fetch('/build.json')); built=json.loads((local/'build.json').read_bytes())
out={'public_id':manifest['id'],'public_commit':manifest.get('commit'),'local_id':built['id'],'local_commit':built.get('commit'),'rows':[]}
if manifest['id']!=built['id'] or manifest.get('commit')!=built.get('commit'):
    out['held']='Live deployment changed; no cross-version diagnosis'
else:
    for name in ('slots.html','orbital.html'):
        raw=fetch('/'+name); expected=(local/name).read_bytes(); key='/'+name
        a=0
        while a<min(len(raw),len(expected)) and raw[a]==expected[a]:a+=1
        b=0
        while b<min(len(raw)-a,len(expected)-a) and raw[-1-b]==expected[-1-b]:b+=1
        served_change=raw[a:len(raw)-b if b else len(raw)]
        local_change=expected[a:len(expected)-b if b else len(expected)]
        def markers(d):return {k:d.lower().count(v) for k,v in {'cf_insights':b'cloudflareinsights.com','cf_beacon':b'data-cf-beacon','cf_email_decode':b'email-decode.min.js','cf_rocket':b'rocket-loader.min.js','build_meta':b'name="blueback-build"','crlf':b'\r\n','lf':b'\n','script_open':b'<script','script_close':b'</script>'}.items()}
        row={'path':key,'local_matches_public_manifest':digest(expected)==manifest['sha256'][key],'local_manifest_matches_bytes':digest(expected)==built['sha256'][key],'raw_matches_manifest':digest(raw)==manifest['sha256'][key],'local_bytes':len(expected),'public_bytes':len(raw),'common_prefix_bytes':a,'common_suffix_bytes':b,'local_diff_bytes':len(local_change),'public_diff_bytes':len(served_change),'local_diff_sha256':digest(local_change),'public_diff_sha256':digest(served_change),'local_markers':markers(expected),'public_markers':markers(raw),'public_changed_markers':markers(served_change),'local_changed_markers':markers(local_change)}
        # Exact equality after purely diagnostic newline normalization, never accepted as a strict integrity pass.
        row['diagnostic_crlf_normalization_exact']=digest(raw.replace(b'\r\n',b'\n'))==manifest['sha256'][key]
        # Recognize provider-injected non-executed marker tags without exposing payload text.
        out['rows'].append(row)
Path('casino-public-readonly-evidence').mkdir(exist_ok=True)
Path('casino-public-readonly-evidence/cabinet-pinned-comparison.json').write_text(json.dumps(out,indent=2))
print('CABINET_PINNED_COMPARISON',json.dumps(out),flush=True)
raise SystemExit(0 if len(out['rows'])==2 and all(r['raw_matches_manifest'] for r in out['rows']) else 1)
