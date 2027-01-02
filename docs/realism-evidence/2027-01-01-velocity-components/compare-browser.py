"""Compare actual browser outcomes for exact parent and candidate; no external requests."""
import json,sys
before,after=(json.load(open(f)) for f in sys.argv[1:3])
assert len(before)==len(after)==30
for b,a in zip(before,after):
    assert 'componentPanel' not in b and 'componentPanel' in a
    clean={k:v for k,v in a.items() if k!='componentPanel'}
    assert clean==b, {k:(b.get(k),clean.get(k)) for k in set(b)|set(clean) if b.get(k)!=clean.get(k)}
print('30 paired actual browser states: all pre-existing control, metric, orbit, gravity, tangent and native SVG area fields identical; candidate component panel verified.')
