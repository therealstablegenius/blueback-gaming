import unittest
from datetime import datetime, timedelta, timezone
from urllib.parse import parse_qs, urlparse
from noaa_radar_review import check, source_url, SCOPES, MAX_BYTES

RECEIPT="2026-12-27T15:00:00Z"

def fixture(station="KEAX", default="2026-12-27T14:58:00Z", values="2026-12-27T14:52:00.000Z,2026-12-27T14:58:00.000Z", nearest="1", crs="CRS:84", bbox='minx="-99" miny="33" maxx="-85" maxy="44"', extra=""):
    layer=station.lower()+"_sr_bref"
    return f'''<?xml version="1.0" encoding="UTF-8"?>
<WMS_Capabilities version="1.3.0" xmlns="http://www.opengis.net/wms">
 <Service><Name>WMS</Name></Service>
 <Capability><Request><GetMap><Format>image/png</Format></GetMap></Request>
  <Layer><Layer><Name>{layer}</Name><CRS>{crs}</CRS>
  <BoundingBox CRS="CRS:84" {bbox}/>
  <Dimension name="time" units="ISO8601" default="{default}" nearestValue="{nearest}">{values}</Dimension>
  </Layer>{extra}</Layer>
 </Capability>
</WMS_Capabilities>'''.encode()

def later(sec):
    return (datetime.fromisoformat(RECEIPT.replace("Z","+00:00"))+timedelta(seconds=sec)).isoformat().replace("+00:00","Z")

def run(raw=None, station="KEAX", source=None, received_at=RECEIPT, now=RECEIPT):
    return check(fixture(station) if raw is None else raw,station=station,source=source_url(station) if source is None else source,received_at=received_at,now=now)

class ReviewTests(unittest.TestCase):
    def assertReject(self,r):
        self.assertEqual(r["state"],"UNAVAILABLE")
        self.assertIsNone(r["advertisedTime"])
        self.assertIsNone(r["advertisedAgeSeconds"])
        self.assertIsNone(r["candidateRequest"])
        self.assertFalse(r["publicDisplayEligible"])
        self.assertFalse(r["imageTimestampVerified"])

    def test_fixed_areas_no_cross_station(self):
        for s in SCOPES:
            r=run(station=s)
            self.assertEqual(r["state"],"FRESH_METADATA_REVIEW")
            self.assertEqual(r["advertisedAgeSeconds"],120)
            u=urlparse(r["candidateRequest"])
            q=parse_qs(u.query,keep_blank_values=True)
            self.assertEqual(u.netloc,"opengeo.ncep.noaa.gov")
            self.assertEqual(u.path,"/geoserver/"+s.lower()+"/ows")
            self.assertEqual(q["BBOX"],[",".join(map(str,SCOPES[s]))])
            self.assertEqual(q["CRS"],["CRS:84"])
            self.assertEqual(q["TIME"],["2026-12-27T14:58:00.000Z"])
            self.assertEqual(q["WIDTH"],["512"])
            self.assertEqual(q["HEIGHT"],["512"])
            self.assertEqual(q["LAYERS"],[s.lower()+"_sr_bref"])
            self.assertFalse(r["publicDisplayEligible"])
            self.assertFalse(r["imageTimestampVerified"])
        self.assertReject(run(fixture("KEAX"),station="KLSX"))
    def test_nearest_does_not_verify_image(self):
        for flag in ("0","1"):
            r=run(fixture(nearest=flag))
            self.assertEqual(r["nearestValue"],flag=="1")
            self.assertFalse(r["imageTimestampVerified"])
            self.assertFalse(r["publicDisplayEligible"])
        self.assertReject(run(fixture(nearest="true")))
    def test_exact_source_required(self):
        for source in ("https://other.test",source_url("KEAX")+"&a=1",source_url("KLSX")):
            self.assertReject(run(source=source))
        self.assertReject(check(fixture(),station="other",source="",received_at=RECEIPT,now=RECEIPT))
    def test_clock_boundaries(self):
        self.assertEqual(run(now=later(300))["state"],"FRESH_METADATA_REVIEW")
        for now in (later(301),later(-1),"bad","2026-12-27T15:00:00+00:00"):
            self.assertReject(run(now=now))
    def test_age_boundaries_and_receipt_not_frame(self):
        for secs,state in ((900,"FRESH_METADATA_REVIEW"),(901,"DELAYED_METADATA_REVIEW"),(2700,"DELAYED_METADATA_REVIEW"),(2701,"UNAVAILABLE")):
            t=(datetime.fromisoformat(RECEIPT.replace("Z","+00:00"))-timedelta(seconds=secs)).isoformat().replace("+00:00","Z")
            r=run(fixture(default=t,values=t))
            self.assertEqual(r["state"],state)
            if state!="FRESH_METADATA_REVIEW": self.assertIsNone(r["candidateRequest"])
            if state=="UNAVAILABLE": self.assertReject(r)
    def test_default_must_be_last_and_not_future(self):
        self.assertReject(run(fixture(default="2026-12-27T14:52:00Z")))
        t="2026-12-27T15:00:01Z"
        self.assertReject(run(fixture(default=t,values=t)))
    def test_reject_duplicate_or_out_of_order_times(self):
        for v in ("2026-12-27T14:58:00Z,2026-12-27T14:58:00.000Z","2026-12-27T14:58:00Z,2026-12-27T14:52:00Z"):
            self.assertReject(run(fixture(values=v)))
    def test_reject_interval_current_and_bad_date(self):
        for v in ("current","2026-12-27T14:52:00Z/2026-12-27T14:58:00Z/PT6M","2026-02-30T14:58:00Z","2026-12-27T14:58:00+00:00"):
            self.assertReject(run(fixture(values=v)))
    def test_reject_cross_axis_or_inadequate_extent(self):
        for bbox in ('minx="33" miny="-99" maxx="44" maxy="-85"', 'minx="-94.7" miny="38.9" maxx="-94.3" maxy="39.3"','minx="NaN" miny="33" maxx="-85" maxy="44"'):
            self.assertReject(run(fixture(bbox=bbox)))
        self.assertReject(run(fixture(crs="EPSG:4326")))
    def test_require_png_and_exact_version_namespace(self):
        for xml in (fixture().replace(b"image/png",b"image/svg+xml"),fixture().replace(b'1.3.0',b'1.1.1'),fixture().replace(b'http://www.opengis.net/wms',b'http://other.invalid'),b"<ServiceExceptionReport/>"):
            self.assertReject(run(xml))
    def test_duplicate_layer_dimension_and_box(self):
        self.assertReject(run(fixture(extra="<Layer><Name>keax_sr_bref</Name></Layer>")))
        self.assertReject(run(fixture().replace(b"</Dimension>",b'</Dimension><Dimension name="time" units="ISO8601"/>')))
        self.assertReject(run(fixture().replace(b"<Dimension",b'<BoundingBox CRS="CRS:84"/><Dimension',1)))
    def test_utf8_entity_size_and_xml_element_limits(self):
        for raw in (b"",b"x"*(MAX_BYTES+1),b"\xff",b"<bad>",b'<!DOCTYPE x [<!ENTITY ext SYSTEM "file:///etc/passwd">]><x>&ext;</x>',fixture().replace(b"</Capability>",b"<x/>"*4100+b"</Capability>"),
                    fixture().replace(b"</Dimension>",b"<x/></Dimension>")):
            self.assertReject(run(raw))
    def test_no_returned_provider_urls(self):
        raw=fixture(extra='<Layer><Name>unrelated</Name><OnlineResource href="https://not-provider.example"/></Layer>')
        r=run(raw)
        self.assertNotIn("not-provider",str(r))
        self.assertFalse(r["publicDisplayEligible"])
    def test_future_or_stale_metadata_not_rescued_by_http(self):
        self.assertReject(run(received_at=later(1)))
        self.assertReject(run(now=later(301)))
    def test_no_raw_content_or_exception_leak(self):
        self.assertNotIn("SECRET_UNTRUSTED_STRING",str(run(b"<SECRET_UNTRUSTED_STRING>")))
        self.assertReject(run(b"<SECRET_UNTRUSTED_STRING>"))
if __name__=="__main__":
    unittest.main()
