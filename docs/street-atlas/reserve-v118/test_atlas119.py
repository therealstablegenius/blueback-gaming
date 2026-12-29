import unittest
from atlas119 import keyedge,components,quantiles,measure
from shapely.geometry import LineString
from shapely.ops import unary_union
class TestReference(unittest.TestCase):
 def test_reverse_orientation(self):
  self.assertEqual(keyedge('1','2',(1,2),(2,3)),keyedge('2','1',(2,3),(1,2)))
 def test_not_weld_equal_coordinate(self):
  self.assertNotEqual(keyedge('1','2',(1,2),(2,3)),keyedge('3','4',(1,2),(2,3)))
  self.assertEqual(components([('1','2'),('3','4')]),[1,1])
 def test_component_edge_counts(self):
  self.assertEqual(components([('1','2'),('2','3'),('2','2'),('4','5'),('2','1')]),[4,1])
 def test_invalid_source_id(self):
  for a in ['', '0','fake','-1']:
   with self.assertRaises(ValueError):keyedge(a,'2',(1,2),(2,3))
 def test_coordinate_range(self):
  with self.assertRaises(ValueError):keyedge('1','2',(181,2),(2,3))
 def test_bidirectional_length(self):
  a=LineString([(0,0),(10,0)]);b=LineString([(0,0),(30,0)])
  self.assertEqual(max(measure(a,b)),0)
  self.assertEqual(max(measure(b,a)),20)
 def test_union_no_false_identity_credit(self):
  a=LineString([(0,0),(30,0)]);b=LineString([(0,0),(10,0)]);c=LineString([(10,0),(30,0)])
  self.assertGreater(max(measure(a,b)),8);self.assertEqual(max(measure(a,unary_union([b,c]))),0)
 def test_percentile_and_threshold(self):
  self.assertEqual(quantiles([0,1,8,9]),dict(samples=4,max_m=9,p95_m=9,median_m=4.5,over8=1))
if __name__=='__main__':unittest.main()
