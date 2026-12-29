import unittest
from london121 import topology, in_box, bounds_positive, is_structure
from mo_ledger_links import ids,norm
from atlas119 import keyedge,components
def way(i,n,xy,name=None,bridge=None,layer=None):
 t={'highway':'secondary'}
 if name:t['name']=name
 if bridge:t['bridge']=bridge
 if layer:t['layer']=layer
 return {'id':i,'nodes':n,'coordinates':xy,'tags':t}
A=(-.10,51.505);B=(-.101,51.505);C=(-.099,51.505)
class T(unittest.TestCase):
 def test_shared_node_unnamed_approach(self):
  j,a,c,n=topology({'1':way('1',[1,2],[A,B],'Bridge','yes'),'2':way('2',[1,3],[A,C])})
  self.assertEqual((len(j),len(a),len(c),n),(1,1,0,3));self.assertFalse(a[0]['turn_or_grade_verified'])
 def test_name_change_exact_node(self):
  j,a,c,n=topology({'1':way('1',[1,2],[A,B],'Old Name','yes','1'),'2':way('2',[1,3],[A,C],'New Name',layer='0')})
  self.assertEqual(len(a),1);self.assertEqual(len(c),1);self.assertEqual(a[0]['source_layers'],['1','0'])
 def test_distinct_nodes_same_coordinate_not_welded(self):
  j,a,c,n=topology({'1':way('1',[1,2],[A,B],'A','yes'),'2':way('2',[8,3],[A,C],'B')})
  self.assertEqual((len(j),len(a),len(c)),(0,0,0))
 def test_conflicting_source_node_held(self):
  with self.assertRaises(Exception):topology({'1':way('1',[1,2],[A,B],'A'),'2':way('2',[1,3],[B,C],'B')})
 def test_interior_node_is_not_endpoint(self):
  j,*_=topology({'1':way('1',[2,1,3],[B,A,C],'A'),'2':way('2',[1,4],[A,(-.1,51.506)],'B')})
  self.assertFalse(next(x for x in j[0]['incidences'] if x['way']=='1')['endpoint'])
 def test_positive_overlap_and_outside(self):
  self.assertTrue(bounds_positive([(-.14,51.505),(-.06,51.505)]));self.assertFalse(bounds_positive([(-.14,51.505),(-.135,51.505)]))
  self.assertFalse(bounds_positive([A,A]))
 def test_structure_only_actual_tags(self):
  self.assertFalse(is_structure({'bridge':'no','tunnel':'no'}));self.assertTrue(is_structure({'tunnel':'building_passage'}))
 def test_source_lineid_guard(self):
  v={'source_id':'OSM way 110123456789','all_source_ids':'TIGER LINEARID 110123456789 | 29095:110456789012 | 20091:110999999999','source_url':'https://www.openstreetmap.org'}
  self.assertEqual(ids(v),{'110123456789','110456789012'})
  self.assertNotEqual(norm('North Main St'),norm('South Main St'));self.assertNotEqual(norm('Main St'),norm('Main Street'))
 def test_exact_tiger_graph(self):
  self.assertEqual(components([('1','2'),('2','3'),('4','5')]),[2,1])
  self.assertNotEqual(keyedge('1','2',A,B),keyedge('8','2',A,B))
if __name__=='__main__':unittest.main()
