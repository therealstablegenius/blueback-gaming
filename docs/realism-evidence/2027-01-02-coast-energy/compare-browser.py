"""Compare exact parent and candidate browser evidence; no production requests."""
import json,sys
before,after=(json.load(open(f)) for f in sys.argv[1:3])
assert len(before)==len(after)==30
for b,a in zip(before,after):
    assert 'energyPanel' not in b and 'energyPanel' in a
    clean={k:v for k,v in a.items() if k!='energyPanel'}
    assert clean==b, {k:(b.get(k),clean.get(k)) for k in set(b)|set(clean) if b.get(k)!=clean.get(k)}
print('30 paired actual browser states: every pre-existing control, metric, orbit, component and native SVG field identical; candidate energy panel verified.')
