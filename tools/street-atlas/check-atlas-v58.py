"""Check v58 source/centerline/identity consistency, with no new playable count."""
import csv,hashlib,json,re,subprocess,sys
from pathlib import Path
root=Path(__file__).resolve().parents[2];a=root/'docs/street-atlas'
load=lambda p:json.loads(p.read_text())
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
review=a/'sources/london-v58-road-review-2026-12-25.json'
pack=a/'london-v58-integrated.json';gate=load(a/'london-v58-gate.json')
r=load(review);p=load(pack)
assert gate['sourceReviewSha256']==sha(review) and gate['centerlinePackSha256']==sha(pack)
assert len(r['ways'])==562==len({w['source_id'] for w in r['ways']})
eligible=[w for w in r['ways'] if not w['hold']]
assert len(eligible)==482
assert p['ways']==[[w['source_id'],w['street'].upper(),w['geometry'],w['width']] for w in eligible]
assert len({w['street_key'] for w in eligible})==124
assert next(w for w in r['ways'] if w['source_id']==245384520)['hold'].startswith('desktop source-centerline collision')
rows={x['street_key']:x for x in csv.DictReader((a/'ldn.csv').open())}
assert len(rows)==976
assert {k for k,x in rows.items() if 'partial v58' in x['mapping']}==set(gate['newlyMappedStreetKeys'])
assert len(gate['newlyMappedStreetKeys'])==38
code=(root/'axiom0-casino/floor/truth-ave-atlas.js').read_text()
literal=re.search(r'const londonV58Ways = \[\n(.*?)\n\];',code,re.S)[1]
assert [json.loads(l.strip().removesuffix(',')) for l in literal.splitlines()]==p['ways']
for w in eligible:
 assert rows[w['street_key']]['street']==w['street']
 assert w['source_id'] in map(int,rows[w['street_key']]['all_source_ids'].split(' | '))
 assert len(re.findall(r'^\s*\['+str(w['source_id'])+',',code,re.M))==1
 assert all(r['play_box'][0]<=x<=r['play_box'][2] and r['play_box'][1]<=y<=r['play_box'][3] for x,y in w['geometry'])
 assert w['tags']['name'].casefold()==w['street'].casefold()
assert gate['newIdentities']==0
assert gate['candidateNotLive']
for layout in ('desktop','touch'):
 assert gate['layouts'][layout]==dict(total=6210,exact=6210,blocked=0,roundtripFailures=0)
 assert gate['junctionMovementOnlineFilterPassed'][layout] is True
subprocess.run([sys.executable,str(root/'tools/street-atlas/check-atlas-v57.py')],cwd=root,check=True)
print('v58: 482 additional reviewed ways, 38 previously ID-only identities; 9581 distinct identities preserved; candidate only')
