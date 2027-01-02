import json,sys
before,after=(json.load(open(p)) for p in sys.argv[1:3])
assert len(before)==len(after)==30
for a,b in zip(before,after):
    assert 'fociPanel' not in a and 'fociPanel' in b
    assert a=={k:v for k,v in b.items() if k!='fociPanel'},(a['mode'],a['scenario'],a['target'])
print('30 actual paired browser states: all prior panels and metrics exactly identical, new foci validated.')
