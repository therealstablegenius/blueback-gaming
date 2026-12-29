import unittest,math,sys
from shapely.geometry import LineString
from shapely.ops import unary_union
from atlas119 import keyedge,components,quantiles
from london120 import normalize
from london_offsets import distances
class TestReference(unittest.TestCase):
 def test_directionals_preserved(self):
  self.assertNotEqual(normalize('North Main Street'),normalize('South Main Street'))
  self.assertEqual(normalize('  London  Bridge '),'london bridge')
 def test_name_alias_not_assumed(self):
  self.assertNotEqual(normalize('St John Street'),normalize('Saint John Street'))
 def test_complete_union_resolves_extent(self):
  g=LineString([(0,0),(20,0)]);h=LineString([(0,0),(10,0)]);j=LineString([(10,0),(20,0)])
  self.assertEqual(max(a for a,_ in distances(g,h)),10)
  self.assertEqual(max(a for a,_ in distances(g,unary_union([h,j]))),0)
 def test_parallel_offset_held(self):
  g=LineString([(0,0),(20,0)]);h=LineString([(0,9),(20,9)])
  self.assertGreater(quantiles([a for a,_ in distances(g,h)])['max_m'],8)
 def test_exact_source_node_direction_invariant(self):
  self.assertEqual(keyedge('1','2',(0,0),(1,1)),keyedge('2','1',(1,1),(0,0)))
 def test_distinct_source_nodes_never_weld_equal_position(self):
  self.assertNotEqual(keyedge('1','2',(0,0),(1,1)),keyedge('3','2',(0,0),(1,1)))
  self.assertEqual(components([('1','2'),('3','4')]),[1,1])
 def test_invalid_node_held(self):
  with self.assertRaises(Exception):keyedge('0','2',(0,0),(1,1))
 def test_exact_components(self):
  self.assertEqual(components([('1','2'),('2','3'),('4','5')]),[2,1])
if __name__=='__main__':unittest.main()
