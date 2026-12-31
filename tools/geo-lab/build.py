import base64
import csv,json,pathlib
P=pathlib.Path
d=P('../../docs/street-atlas/us-regions')
state=list(csv.DictReader((d/'state-coverage-v31.csv').open()))
js=P('lab.html').read_text().replace('<footer>',P('viewer.html').read_text()+P('lookup.html').read_text()+'<footer>')
for key,val in [('PREVIEW',{p.stem:base64.b64encode(p.read_bytes()).decode() for p in sorted(P('pack').glob('*.glb')) if p.stat().st_size<200000}),('AIRPORTS',json.loads(P('airports.json').read_text())),('ROADS',json.loads(P('roads.json').read_text())),('STATES',state),('ASSETS',json.loads((d/'national-road-assets-v31.json').read_text()))]:
 js=js.replace('__'+key+'__',json.dumps(val,separators=(',',':')).replace('<',r'\u003c'))
P('Blueback-Earth-Geo-Lab.html').write_text(js)
