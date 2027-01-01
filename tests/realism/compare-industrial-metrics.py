"""Compare exact paired native suite logs for all nine original fictional chapters."""
import argparse, hashlib, json, pathlib
parser=argparse.ArgumentParser()
parser.add_argument('baseline');parser.add_argument('candidate');parser.add_argument('output')
args=parser.parse_args()
def metrics(path):
 return [json.loads(x.split('INDUSTRIAL_METRICS ',1)[1]) for x in pathlib.Path(path).read_text().splitlines() if x.startswith('INDUSTRIAL_METRICS ')]
a,b=map(metrics,[args.baseline,args.candidate])
assert len(a)==len(b)==9
for x,y in zip(a,b):
 assert x['chapter']==y['chapter']
 for k in ('obstacles','markers','moving','existing'):assert x[k]==y[k],(x['chapter'],k)
 affected=x['chapter'] in (6,8)
 assert y['meshObjects']-x['meshObjects']==(1 if affected else 0)
 assert y['triangles']-x['triangles']==(864 if affected else 0)
 assert x['unsupported']==(6 if affected else 0) and y['unsupported']==0
 assert y['standPieces']==(18 if affected else 0)
 for z in (x,y):
  z['existingObjectsVerified']=len(z['existing'])
  z['existingDescriptorSha256']=hashlib.sha256(json.dumps(z.pop('existing'),sort_keys=True,separators=(',',':')).encode()).hexdigest()
 print(x['chapter'],x['meshObjects'],y['meshObjects'],x['triangles'],y['triangles'],x['unsupported'],y['unsupported'])
pathlib.Path(args.output).write_text(json.dumps({'baseline':a,'candidate':b},indent=2)+'\n')
