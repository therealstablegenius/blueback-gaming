"""Review already identified London ways from bounded OSM multi-fetch responses.
No gameplay changes. Inputs: OSM ways JSON, node-ID keyed JSON. Keep only road data.
"""
import csv,json,sys,math
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]
BOX=(-.1300,51.4985,-.0725,51.5145)
def clipped_length(a,b):
 x,y=a; u,v=b; dx=u-x; dy=v-y; low,high=0.,1.
 for p,q in ((-dx,x-BOX[0]),(dx,BOX[2]-x),(-dy,y-BOX[1]),(dy,BOX[3]-y)):
  if p==0:
   if q<0:return 0.
  elif p<0: low=max(low,q/p)
  else:high=min(high,q/p)
 if low>=high:return 0.
 return (high-low)*math.hypot(dx*111320*math.cos(math.radians((y+v)/2)),dy*111132)

def main(ways,nodes,out):
 identities={int(r['source_id']):r for r in csv.DictReader((ROOT/'docs/street-atlas/ldn.csv').open()) if r['source_id'].isdigit() and (r['mapping']=='Identified only' or r['verification'].startswith('v39 desktop and touch'))}
 rows=[]
 for w in sorted(ways['elements'],key=lambda w:w['id']):
  r=identities[w['id']]; tags=w['tags']
  assert r['street'].casefold()==tags['name'].casefold() and tags['highway']
  pts=[[nodes[str(n)]['lon'],nodes[str(n)]['lat']] for n in w['nodes']]
  length=sum(clipped_length(a,b) for a,b in zip(pts,pts[1:]))
  assert length>0
  keep={k:tags[k] for k in ['name','highway','access','layer','bridge','tunnel','covered','area','indoor','service','oneway','motor_vehicle','vehicle','junction','ford','foot','surface','width','ref:GB:usrn','maxweightrating:hgv','maxweightrating:hgv:conditional','lanes','old_name'] if k in tags}
  reasons=[]
  if any(tags.get(k) for k in ['layer','bridge','tunnel','covered','area','indoor']):reasons.append('level_or_covered_review')
  if tags.get('oneway') not in (None,'no'):reasons.append('directionality_review')
  if any(tags.get(k) for k in ('access','motor_vehicle','vehicle','service','junction','ford')) or tags.get('name') == 'Downing Street':reasons.append('access_review')
  if tags.get('note') or tags.get('maxweightrating:hgv') or tags.get('name')=='Leake Street':reasons.append('additional_access_or_grade_review')
  if tags['highway'] not in ('unclassified','residential'):reasons.append('road_class_or_arterial_review')
  if not all(BOX[0]<=p[0]<=BOX[2] and BOX[1]<=p[1]<=BOX[3] for p in pts):reasons.append('boundary_clip_required')
  rows.append(dict(street_key=r['street_key'],street=r['street'],municipality=r['municipality'],game_spaces=r['game_spaces'],source_id=w['id'],source_url='https://www.openstreetmap.org/way/'+str(w['id']),source_date=w['timestamp'],source_version=w['version'],reference=[float(r['longitude']),float(r['latitude'])],tags=keep,geometry=pts,overlap_m=round(length,3),mapping='Identified only; current public source geometry reviewed, not integrated',verification='Gameplay unverified',holds=reasons or ['geometry_clearance_and_gameplay_review']))
 assert len(rows)==50 and len({r['street_key'] for r in rows})==50
 out.write_text(json.dumps(dict(review_date='2026-12-24',terms='https://www.openstreetmap.org/copyright',license='ODbL-1.0',attribution='© OpenStreetMap contributors',source_api='https://api.openstreetmap.org/api/0.6/',playable_bbox=BOX,ways=rows),indent=2)+'\n')
if __name__=='__main__':main(json.load(open(sys.argv[1])),json.load(open(sys.argv[2])),Path(sys.argv[3]))
