"""Validate every preview triangle/index, exact source IDs, bounds and UV progression."""
import hashlib,json,math,sqlite3,sys
from pathlib import Path
p=Path(sys.argv[1]);db=sqlite3.connect(p/'street-atlas-v40.sqlite')
assert db.execute('PRAGMA integrity_check').fetchone()[0]=='ok'
assert db.execute('SELECT COUNT(*) FROM streets').fetchone()[0]==9581
assert db.execute("SELECT COUNT(*) FROM streets WHERE status='source_geometry_cached_not_runtime'").fetchone()[0]==3014
assert db.execute('SELECT COUNT(*) FROM segments').fetchone()[0]==6673
assert db.execute('SELECT COUNT(*) FROM review_holds').fetchone()[0]==64
for metro in ('london','kc'):
    folder=p/metro;g=json.loads((folder/'gate.json').read_text());catalog=json.loads((folder/'catalog.json').read_text())
    assert g['preview_only'] and g['playable_boundary_verified'] and g['boundary']['actual']==g['boundary']['expected']
    assert len(catalog)==g['counts']['cache_backfilled']
    assert len({r['id'] for r in catalog})==len(catalog)
    for r in catalog:
        assert db.execute('SELECT geom_hash FROM streets WHERE identity_key=?',(r['id'],)).fetchone()[0]==r['geom_hash']
    triangles=vertices=0;seen=set()
    for c in g['chunks']:
        data=(folder/c['file']).read_bytes();assert hashlib.sha256(data).hexdigest()==c['sha256']
        m=json.loads(data);ps,n,uv,idx,ids=(m[x] for x in ('positions','normals','uvs','indices','street_ids'))
        v=len(ps)//3;assert len(ps)==len(n)==3*v and len(uv)==2*v and len(ids)==v and len(idx)%3==0
        assert v==c['vertices'] and len(idx)//3==c['triangles']
        assert all(math.isfinite(q) for q in ps+uv)
        assert all(0<=j<v for j in idx)
        assert n==[0,1,0]*v and all(ps[j]==0 for j in range(1,len(ps),3))
        for a,b,d in zip(idx[::3],idx[1::3],idx[2::3]):
            ax,az=ps[3*a],ps[3*a+2]; bx,bz=ps[3*b],ps[3*b+2];dx,dz=ps[3*d],ps[3*d+2]
            assert (bz-az)*(dx-ax)-(bx-ax)*(dz-az)>0
            assert ids[a]==ids[b]==ids[d]
        for j in range(0,v,4):
            assert uv[2*j+5]>uv[2*j+1] and uv[2*j+1]==uv[2*j+3] and uv[2*j+5]==uv[2*j+7]
            assert math.isclose(math.hypot(ps[3*j]-ps[3*j+3],ps[3*j+2]-ps[3*j+5]),9,abs_tol=1e-6)
        for cat_id,sid,offset,count in m['source_ranges']:
            assert offset+count<=len(idx) and count>0
            assert db.execute('SELECT COUNT(*) FROM segments WHERE identity_key=? AND source_id=?',(catalog[cat_id]['id'],sid)).fetchone()[0]>=1
            assert all(ids[j]==cat_id for j in idx[offset:offset+count])
            seen.add(cat_id)
        triangles+=len(idx)//3;vertices+=v
    assert len(seen)==g['counts']['preview_identities']
    print(metro,len(catalog),'source cached;',len(seen),'preview identities;',len(g['chunks']),'chunks;',vertices,'vertices;',triangles,'positive-winding triangles; verified')
