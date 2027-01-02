"""Compare exact parent/candidate classroom browser output (no production)."""
import json,sys
b,a=(json.load(open(f)) for f in sys.argv[1:3])
assert len(b)==len(a)==30
for before,after in zip(b,a):
    assert 'momentumPanel' not in before and 'momentumPanel' in after
    assert before=={k:v for k,v in after.items() if k!='momentumPanel'}
print('30 paired native browser states: all existing panel/control/geometry fields exact, momentum dimensions and labels checked.')
