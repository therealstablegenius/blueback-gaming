import urllib.parse,subprocess,json
q="""select floor(location.latitude*50) as y, floor(location.longitude*50) as x, count(distinct report) as n where report_date >= '2025-01-01T00:00:00' and report_date < '2026-01-01T00:00:00' and within_box(location,39.36,-94.62,38.82,-94.35) group by floor(location.latitude*50), floor(location.longitude*50) having count(distinct report)>=20 limit 1000"""
url='https://data.kcmo.org/resource/dmnp-9ajg.json?'+urllib.parse.urlencode({'$query':q})
raw=subprocess.check_output(['curl','-sSL','--max-time','45','--max-filesize','150000','--retry','1',url])
rows=json.loads(raw)
if not isinstance(rows,list):raise ValueError(str(rows)[:220])
assert 0<len(rows)<1000
cells=[]
for r in rows:
 x,y,n=[int(r[k]) for k in ('x','y','n')]
 assert n>=20 and -4731<=x<=-4718 and 1941<=y<=1968
 cells.append([(x+.5)/50,(y+.5)/50,n])
print(len(cells))
json.dump(dict(query=url,source='KCPD 2025 dmnp-9ajg',units='distinct reports per 0.02 degree cell, minimum 20, centroid longitude/latitude and count',cells=sorted(cells)),open('pack/reports.json','w'))
