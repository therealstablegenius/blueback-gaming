from unittest import TestCase,main
from shapely.geometry import LineString
from london122 import detail
def way(i,coords,nodes,**tags):
    return dict(id=str(i),coordinates=coords,nodes=nodes,tags={'highway':'residential',**tags},source_url='https://www.openstreetmap.org/way/'+str(i))
def review(a,b):
    return detail(a,b,LineString(a['coordinates']).intersection(LineString(b['coordinates'])))['components']
class Tests(TestCase):
    def setUp(self):
        self.a=way(1,[(-1,0),(0,0),(1,0)],[1,2,3],name='Bridge')
    def test_shared_node(self):
        b=way(2,[(0,-1),(0,0),(0,1)],[4,2,5],layer='2')
        self.assertEqual(review(self.a,b)[0]['classification'],'shared_source_node_reference')
    def test_coincident_different_ids(self):
        b=way(2,[(0,-1),(0,0),(0,1)],[4,99,5])
        self.assertEqual(review(self.a,b)[0]['classification'],'unresolved_xy_only_no_shared_node')
    def test_explicit_layer(self):
        a=way(1,[(-1,0),(1,0)],[1,3],layer='0')
        b=way(2,[(0,-1),(0,1)],[4,5],layer='1',bridge='yes')
        self.assertEqual(review(a,b)[0]['classification'],'different_explicit_layer_no_shared_node')
    def test_missing_layer_not_zero(self):
        b=way(2,[(0,-1),(0,1)],[4,5],layer='1')
        self.assertEqual(review(self.a,b)[0]['classification'],'unresolved_xy_only_no_shared_node')
    def test_bridge_tag_without_explicit_layer(self):
        b=way(2,[(0,-1),(0,1)],[4,5],bridge='yes')
        self.assertEqual(review(self.a,b)[0]['classification'],'structure_flag_no_shared_node')
    def test_overlap_held_even_with_shared_node(self):
        b=way(2,[(0,0),(1,0)],[2,3])
        self.assertTrue(all(x['classification']=='collinear_overlap_hold' for x in review(self.a,b)))
    def test_no_crossing(self):
        b=way(2,[(2,0),(3,0)],[4,5])
        self.assertIsNone(detail(self.a,b,LineString(self.a['coordinates']).intersection(LineString(b['coordinates']))))
    def test_distinct_crossings_not_joined_by_shared_elsewhere(self):
        a=way(1,[(-2,0),(0,0),(2,0)],[1,2,3])
        b=way(2,[(0,0),(0,1),(1,-1)],[2,4,5])
        self.assertEqual({x['classification'] for x in review(a,b)},{'shared_source_node_reference','unresolved_xy_only_no_shared_node'})
    def test_bad_source_node(self):
        b=way(2,[(0,1),(0,-1)],[2,5])
        with self.assertRaises(Exception):review(self.a,b)
if __name__=='__main__':main()
