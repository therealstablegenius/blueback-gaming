"""Extract only source road-name relationships; omit address and personal data."""
import csv,gzip,hashlib,json,shapefile,zipfile,pathlib,collections,io
import sys
p=pathlib.Path(sys.argv[1]) if len(sys.argv)>1 else pathlib.Path(__file__).parent
def sha(f):return hashlib.sha256(f.read_bytes()).hexdigest()
def main():
 out=p/'names/relations';out.mkdir(exist_ok=True)
 records=[]
 for pin in json.loads((p/'source-pins.json').read_text()):
  if pin['kind']!='FEATNAMES':continue
  c=pin['fips'];src=p/'names/raw'/f'tl_2026_{c}_featnames.zip'
  assert sha(src)==pin['sha256']
  with zipfile.ZipFile(src) as z:
   assert z.testzip() is None
   r=shapefile.Reader(dbf=z.open(next(n for n in z.namelist() if n.endswith('.dbf'))),encoding='latin1')
   rows=set()
   for record in r.iterRecords():
    a=record.as_dict();i,n,label,cl=map(str,(a['TLID'],a['LINEARID'],a['FULLNAME'],a['MTFCC']))
    if cl.startswith('S1') and i.isdigit() and n.isdigit() and label.strip():rows.add((i,n,label,cl))
   count=r.numRecords
  target=out/(c+'.csv.gz')
  with target.open('wb') as raw,gzip.GzipFile(fileobj=raw,mode='wb',mtime=0) as gz,io.TextIOWrapper(gz,encoding='utf-8',newline='') as t:
   w=csv.writer(t);w.writerow(('TLID','LINEARID','FULLNAME','MTFCC'));w.writerows(sorted(rows))
  ids=collections.Counter(x[0] for x in rows)
  records.append(dict(fips=c,source_url=pin['url'],source_sha256=pin['sha256'],source_bytes=pin['bytes'],dbf_records=count,output=target.name,output_sha256=sha(target),road_name_relations=len(rows),distinct_edge_ids=len(ids),distinct_linear_ids=len({x[1] for x in rows}),multi_name_edges=sum(v>1 for v in ids.values()),classes=dict(collections.Counter(x[3] for x in rows))))
 (p/'names/manifest.json').write_text(json.dumps(dict(county_records=records),indent=2)+'\n')
 print('name sources validated:',len(records),'relations:',sum(r['road_name_relations'] for r in records))
if __name__=='__main__':main()
