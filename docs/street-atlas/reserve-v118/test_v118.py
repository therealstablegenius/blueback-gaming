import pathlib,tempfile,unittest
from shapely.geometry import LineString
from london_offsets import distances, parts
from corridor import component_sizes,reconcile,I70
from pack import geomkey

def row(tlid,n1,n2,a,b,county='29019',name='I- 70'):
    return dict(TLID=tlid,TNIDF=n1,TNIDT=n2,from_wgs84=a,to_wgs84=b,county_fips=county,
                feature=dict(geometry=dict(type='LineString',coordinates=[a,b]),properties=dict(MTFCC='S1100',exact_name_relationships=[['10',name,'S1100']])))

class ReviewTests(unittest.TestCase):
    def test_positive_offset_and_sampling_endpoints(self):
        a=LineString([(0,0),(11,0)]);b=LineString([(0,3),(11,3)])
        values=distances(a,b)
        self.assertEqual(len(values),4)
        self.assertEqual([v for v,p in values],[3]*4)
        self.assertEqual(values[0][1].x,0)
        self.assertEqual(values[-1][1].x,11)
    def test_partial_overlap_endpoint_is_not_minimum(self):
        a=LineString([(0,0),(20,0)]);b=LineString([(0,0),(10,0)])
        values=distances(a,b)
        self.assertEqual(min(v for v,p in values),0)
        self.assertEqual(max(v for v,p in values),10)
    def test_reverse_county_duplicate_preserved(self):
        a=[-94,39];b=[-93.99,39];c=[-93.98,39]
        q={'1':[row('1','A','B',a,b),row('1','B','A',b,a,'29027')],'2':[row('2','B','C',b,c)]}
        kept,held,bad=reconcile(q)
        self.assertEqual(len(kept),2);self.assertEqual(len(held),0);self.assertEqual(len(bad),0)
        self.assertEqual(kept[0]['county_fips'],['29019','29027'])
        self.assertEqual(component_sizes(kept),[2])
        self.assertTrue(all(r['i70_exact_name_class'] for r in kept))
    def test_coincident_distinct_nodes_not_connected(self):
        a=[-94,39];b=[-93.99,39];c=[-93.98,39]
        q={'1':[row('1','A','B',a,b)],'2':[row('2','X','C',b,c,name='I- 70 Frontage Rd')]}
        kept,held,bad=reconcile(q)
        self.assertEqual(component_sizes(kept),[1,1])
        self.assertFalse(kept[1]['i70_exact_name_class'])
    def test_global_node_disagreement_is_held(self):
        q={'1':[row('1','A','B',[-94,39],[-93.99,39])],
           '2':[row('2','B','C',[-93.99,39.001],[-93.98,39])]}
        kept,held,bad=reconcile(q)
        self.assertEqual(len(kept),0);self.assertEqual(len(held),2);self.assertEqual(bad,{'B'})
    def test_same_tlid_conflict_is_held(self):
        q={'1':[row('1','A','B',[-94,39],[-93.99,39]),row('1','A','C',[-94,39],[-93.98,39],'29027')]}
        kept,held,bad=reconcile(q)
        self.assertEqual(len(kept),0);self.assertEqual(len(held),1)
    def test_route_pattern(self):
        self.assertTrue(I70.fullmatch('I- 70'))
        self.assertTrue(I70.fullmatch('Interstate Highway 70 West'))
        self.assertFalse(I70.fullmatch('I-70 Business'))
        self.assertFalse(I70.fullmatch('I-170'))
    def test_geometry_key_retains_actual_vertices(self):
        g=dict(type='LineString',coordinates=[[-94,39],[-93.99,39],[-93.98,39]])
        self.assertEqual(geomkey(g),geomkey(dict(type='LineString',coordinates=g['coordinates'][::-1])))
        self.assertNotEqual(geomkey(g),geomkey(dict(type='LineString',coordinates=[g['coordinates'][0],g['coordinates'][-1]])))
if __name__=='__main__':unittest.main()
