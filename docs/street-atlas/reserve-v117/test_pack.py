import tempfile,unittest,pathlib
from pack import pack,geomkey,cells,feature_rows,require
def feature(i,coords,county):
    return dict(type='Feature',id=i,geometry=dict(type='LineString',coordinates=coords),properties=dict(county_fips=county,reference_only=True))
class PackTests(unittest.TestCase):
    def test_exact_duplicate_conflict_and_crossing(self):
        a=[[-94.02,39.01],[-94.00,39.01]]
        b=[[-94.00,39.00],[-94.00,39.02]]
        c=[[-94.00,39.01],[-93.99,39.011]]
        with tempfile.TemporaryDirectory() as tmp:
            root=pathlib.Path(tmp)
            groups={'1':[feature('1',a,'x'),feature('1',a[::-1],'y')],
                    '2':[feature('2',b,'x')],'3':[feature('3',c,'x')],
                    '4':[feature('4',b,'x'),feature('4',c,'y')]}
            r=pack(groups,root,'test')
            self.assertEqual(r['counts']['packed_source_ids'],3)
            self.assertEqual(r['counts']['held_conflicting_source_ids'],1)
            self.assertEqual(r['counts']['shared_coordinate_candidates'],1)
            self.assertEqual(r['counts']['candidate_components'],2)
            self.assertEqual(r['counts']['new_playable'],0)
            bridge=list(feature_rows(root/'test-shared-endpoints.jsonl.gz',True))
            self.assertEqual(bridge[0]['ids'],['1','3'])
            self.assertEqual(pack(groups,root,'test'),r)
    def test_grid_and_invalid(self):
        self.assertTrue(cells((((-94.02,39.01),(-94.00,39.01)),)))
        with self.assertRaises(ValueError):geomkey(dict(type='LineString',coordinates=[[1000,0],[1,2]]))
        with self.assertRaises(ValueError):geomkey(dict(type='LineString',coordinates=[[1,2],[1,2]]))
if __name__=='__main__':unittest.main()
