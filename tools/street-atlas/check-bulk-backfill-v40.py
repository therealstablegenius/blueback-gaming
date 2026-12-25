"""Validate the v40 source-only cache against immutable v39 identity keys."""
import csv,json,math,collections,sys
from pathlib import Path
from importlib.util import spec_from_file_location,module_from_spec
HERE=Path(__file__).resolve().parent
spec=spec_from_file_location('bulk',HERE/'bulk-backfill-v40.py')
b=module_from_spec(spec);spec.loader.exec_module(b)
base=b.BASE;out=Path(sys.argv[1])
assert b.norm('N Main St')==b.norm('North Main Street')
assert b.norm('Main St N')==b.norm('Main Street North')
assert b.norm('Main St N')!=b.norm('Main St S')
assert b.norm('St Paul Street')!=b.norm('Street Paul Street')
assert b.norm('''St. Paul's Rd''')==b.norm("St Paul's Road")
rows={r['street_key']:r for v in (29,30) for f in (base/f'kc-metro-v{v}').glob('identities-*.csv') for r in b.readcsv(f)}
already={k for k,r in rows.items() if not r['mapping'].startswith('Identified only')}
for v in range(30,40):already.update(r['street_key'] for r in b.readcsv(base/f'kc-metro-v{v}/mapping-updates.csv'))
london={r['street_key']:r for r in b.readcsv(base/'ldn.csv')}
metrics={}
for city,prior,box,limit in [('kc',rows,b.KC_BOX,2),('london',london,b.LDN_BOX,20)]:
    cache=json.loads((out/f'{city}-source-backfill.json').read_text())
    m=json.loads((out/(('ldn' if city=='london' else city)+'-manifest.json')).read_text())
    seen=set();source_keys={};segments=0; multi=0; maxoff=0
    for rec in cache:
        key=rec['street_key'];assert key not in seen;seen.add(key)
        old=prior[key]
        for field in ('street','municipality','game_spaces'):assert rec[field]==old[field]
        assert rec['reference']==[float(old['longitude']),float(old['latitude'])]
        assert 'runtime and gameplay status unchanged' in rec['mapping']
        if city=='kc':assert key not in already
        else:assert not old['mapping'].startswith(('Local ','Bundled '))
        refs={v.strip() for v in old['all_source_ids'].split('|')}
        names={b.norm(s) for s in [old['street'],*old['source_spellings'].split('|')]}
        allparts=[]
        for s in rec['segments']:
            source=s['county']+':'+s['source_id'] if city=='kc' else s['source_id']
            assert source in refs or (city=='london' and source==old['source_id'])
            assert b.norm(s['source_name']) in names
            assert s['source_url'].startswith('https://') and s['source_date']
            assert s['geometry']['type']=='MultiLineString'
            for line in s['geometry']['coordinates']:
                assert len(line)>=2 and any(p!=q for p,q in zip(line,line[1:]))
                assert all(box[0]-1e-7<=p[0]<=box[2]+1e-7 and box[1]-1e-7<=p[1]<=box[3]+1e-7 for p in line)
                allparts.append(line)
            segments+=1
            source_keys.setdefault(source,set()).add(key)
        assert allparts
        off=b.distance_m(rec['reference'],allparts)
        assert off<=limit and abs(round(off,3)-rec['reference_offset_m'])<.0011
        maxoff=max(maxoff,off);multi+=len(rec['segments'])>1
    assert len(cache)==m['backfilled'] and segments==m['segments']
    if city=='kc':assert set(rows)-already==seen|set(json.loads((out/'kc-unresolved.json').read_text()))
    else:
        held=json.loads((out/'london-new-name-holds.json').read_text())
        assert all('not counted' in r['verification'] for r in held)
        assert len(held)==m['new_name_holds']
    metrics[city]={'backfilled':len(seen),'segments':segments,'multi_segment_identities':multi,
                   'max_reference_offset_m':round(maxoff,3),'shared_source_ids':sum(len(k)>1 for k in source_keys.values())}
assert sum(v['backfilled'] for v in metrics.values())==3014
print(json.dumps(metrics,indent=2))
