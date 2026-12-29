#!/usr/bin/env python3
"""Read-only triage of inconsistent static asset versions. Never log bodies or identifiers."""
import hashlib, json, re, sys, datetime
from pathlib import Path
from urllib.request import Request, build_opener, HTTPRedirectHandler
from urllib.error import HTTPError, URLError
from urllib.parse import urlsplit
ORIGIN='https://bluebackgaming.com'
MAX=3*1024*1024
class SameOrigin(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        if urlsplit(newurl).scheme!='https' or urlsplit(newurl).netloc!='bluebackgaming.com':
            raise HTTPError(req.full_url,code,'External redirect held',headers,fp)
        return super().redirect_request(req,fp,code,msg,headers,newurl)
opener=build_opener(SameOrigin())
def digest(data): return hashlib.sha256(data).hexdigest()
def fetch(path):
    result={'path':path,'utc':datetime.datetime.now(datetime.timezone.utc).isoformat()}
    try:
        req=Request(ORIGIN+path,method='GET',headers={'User-Agent':'Blueback public read-only release QA/1.0','Accept':'*/*','Cache-Control':'no-cache'})
        try: r=opener.open(req,timeout=12)
        except HTTPError as e: r=e
        with r:
            data=r.read(MAX+1)
            h=r.headers
            result.update(status=r.code,bytes=len(data),cache=h.get('CF-Cache-Status',''),age=h.get('Age',''),content_type=h.get('Content-Type',''),ray_colo=h.get('CF-Ray','').rsplit('-',1)[-1][:4],mitigated=h.get('CF-Mitigated',''),cache_control=h.get('Cache-Control',''))
            if len(data)>MAX:return result,b''
            result['sha256']=digest(data)
            return result,data
    except (URLError,TimeoutError,OSError) as e:
        result.update(status=None,error=type(e).__name__)
        return result,b''
STAMP = re.compile(
    rb'^// Blueback Gaming build ([a-f0-9]{12}) \| '
    rb'(\d{4}-\d{2}-\d{2}T\d\d:\d\d:\d\d\.\d{3}Z) \| /build\.json\n'
)

def stamp_fields(data):
    match = STAMP.match(data)
    if not match:
        return None
    return {'id': match[1].decode('ascii'), 'builtAt': match[2].decode('ascii')}

def remove_stamp(data):
    if re.match(rb'^// Blueback Gaming build [a-f0-9]{12} \| [^\n]+ \| /build\.json\n',data):
        return data.partition(b'\n')[2]
    return data
def html_delta(expected, served):
    """Only log sizes and known marker counts. No script bodies, identifiers or URLs."""
    tags = re.compile(rb'<script\b[^>]*>.*?</script\s*>', re.I | re.S)
    def scripts(data):
        return [m.group() for m in tags.finditer(data)]
    original = scripts(expected)
    actual = scripts(served)
    inserted = []
    remaining = original.copy()
    for tag in actual:
        if tag in remaining:
            remaining.remove(tag)
        else:
            inserted.append(tag)
    delta = b'\n'.join(inserted).lower()
    # Diagnostics never affect the strict release predicate.
    without_added = served
    for tag in inserted:
        without_added = without_added.replace(tag, b'', 1)
    return dict(local_bytes=len(expected),served_bytes=len(served),
                original_scripts_missing_or_changed=len(remaining),additional_scripts=len(inserted),
                insights=delta.count(b'cloudflareinsights.com'),beacons=delta.count(b'data-cf-beacon'),
                challenge_platform=delta.count(b'challenge-platform'),email_decode=delta.count(b'email-decode'),
                exact_after_additional_script_removal=without_added==expected,
                only_whitespace_elsewhere=b' '.join(without_added.split())==b' '.join(expected.split()))

fixture = b'<body><script src="game.js"></script></body>'
sample = html_delta(fixture,fixture.replace(b'</body>',b'<script data-cf-beacon="fixture"></script></body>'))
assert sample['exact_after_additional_script_removal'] and sample['beacons']==1 and sample['additional_scripts']==1
assert not html_delta(fixture,fixture.replace(b'game.js',b'other.js'))['exact_after_additional_script_removal']
assert not html_delta(fixture,fixture+b'changed')['only_whitespace_elsewhere']

local=Path(sys.argv[1])
built=json.loads((local/'build.json').read_bytes())
first,raw=fetch('/build.json')
try: live=json.loads(raw)
except (ValueError,TypeError): live={}
same=first.get('status')==200 and live.get('commit')==built.get('commit') and live.get('id')==built.get('id')
report={'manifest_before':first,'pinned_commit':built.get('commit'),'public_commit':live.get('commit'),'public_build_time':live.get('builtAt'),'same_pinned_commit':same,'rows':[],'read_only':True}
if same:
    for name in (n for n in built['controls'] if n.endswith('.js')):
        path='/'+name
        expected=(local/name).read_bytes()
        for variant in (path,path+'?build='+live['id']):
            result,data=fetch(variant)
            result.update(local_raw_sha256=digest(expected),expected_public_sha256=live['sha256'].get(path),strict_manifest_match=result.get('sha256')==live['sha256'].get(path),local_payload_match_ignoring_stamp=bool(data) and remove_stamp(data)==remove_stamp(expected),served_stamp_present=bool(data.startswith(b'// Blueback Gaming build ')),local_asset_exists=True)
            result['parsed_served_build'] = stamp_fields(data)
            manifest_fields = {'id': live['id'], 'builtAt': live.get('builtAt')}
            if stamp_fields(expected) and stamp_fields(data) and isinstance(manifest_fields['builtAt'], str):
                header = ('// Blueback Gaming build ' + manifest_fields['id'] + ' | '
                          + manifest_fields['builtAt'] + ' | /build.json\n').encode('ascii')
                if STAMP.fullmatch(header):
                    result['manifest_header_reconstruction_matches_sha'] = (
                        digest(header + remove_stamp(expected)) == live['sha256'].get(path)
                    )
                    result['served_header_differs_from_manifest'] = stamp_fields(data) != manifest_fields
            report['rows'].append(result)
    for name in ('the-don-saga/index.html','the-don-saga/cuban-smoke/index.html','the-don-saga/truth-after-cuba/index.html','the-don-saga/cuban-smoke/config.js','the-don-saga/truth-after-cuba/config.js','the-don-saga/engine.js','the-don-saga/game.css'):
        path='/'+name; file=local/name
        result,data=fetch(path)
        result.update(local_asset_exists=file.is_file(),local_raw_sha256=digest(file.read_bytes()) if file.is_file() else None,local_payload_match=bool(data) and file.is_file() and data==file.read_bytes())
        if file.is_file() and name.endswith('.html') and result.get('status')==200 and data and not result['local_payload_match']:
            result['html_diagnostic']=html_delta(file.read_bytes(),data)
        report['rows'].append(result)
last,last_raw=fetch('/build.json')
report['manifest_after']=last
report['same_manifest_bytes']=bool(raw) and last_raw==raw
report['release_ready']=bool(same and report['same_manifest_bytes'] and len(report['rows'])==23 and all(r.get('status')==200 and r.get('local_asset_exists') and not r.get('mitigated') and (r.get('strict_manifest_match') if 'strict_manifest_match' in r else r.get('local_payload_match')) for r in report['rows']))
Path('casino-public-readonly-evidence').mkdir(exist_ok=True)
Path('casino-public-readonly-evidence/static-lane-comparison.json').write_text(json.dumps(report,indent=2))
for row in report['rows']:print('STATIC_LANE',json.dumps(row),flush=True)
print('MANIFEST_BRACKET',json.dumps({k:v for k,v in report.items() if k!='rows'}),flush=True)
raise SystemExit(0 if report['release_ready'] else 1)
