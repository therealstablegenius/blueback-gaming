"""Offline fixture tests for NOAA radar qualification."""

import struct
import unittest
from urllib.parse import parse_qs, urlsplit

from qualify_nws_radar import check_image_header, qualify_scan, utc


SCAN = '2026-12-26T18:53:00Z'


def capabilities(station='keax', scan=SCAN, times=None):
    times = times if times is not None else scan.replace('Z', '.000Z')
    return f'''<WMS_Capabilities xmlns="http://www.opengis.net/wms" version="1.3.0">
  <Capability><Layer><Layer><Name>{station}_sr_bref</Name>
    <Dimension name="time" units="ISO8601" nearestValue="1" default="{scan}">{times}</Dimension>
  </Layer></Layer></Capability>
</WMS_Capabilities>'''.encode()


class RadarSourceTest(unittest.TestCase):
    def test_requests_fixed_bbox_and_exact_observation_frame(self):
        for station, bbox in [('keax', '-95.1,38.6,-94.1,39.5'), ('ktwx', '-96.6,38.6,-94.8,39.5')]:
            with self.subTest(station=station):
                result = qualify_scan(station, capabilities(station), utc('2026-12-26T19:03:14Z'))
                url = urlsplit(result['requested_image_url'])
                query = parse_qs(url.query)
                self.assertEqual((url.scheme, url.netloc), ('https', 'opengeo.ncep.noaa.gov'))
                self.assertEqual(query['bbox'], [bbox])
                self.assertEqual(query['crs'], ['CRS:84'])
                self.assertEqual(query['time'], [SCAN])
                self.assertEqual(result['age_seconds'], 614)
                self.assertEqual(result['category'], 'observed reflectivity')
                self.assertTrue(result['server_can_substitute_nearest_time'])

    def test_rejects_cross_station_and_unexpected_layer(self):
        for station, payload in [('kxyz', capabilities()), ('ktwx', capabilities()),
                                 ('keax', capabilities().replace(b'sr_bref', b'sr_bvel'))]:
            with self.subTest(station=station), self.assertRaises(ValueError):
                qualify_scan(station, payload, utc(SCAN))

    def test_rejects_replaced_namespace_doctype_and_large_payload(self):
        for payload in [capabilities().replace(b'www.opengis.net/wms', b'example.org/wms'),
                        b'<!DOCTYPE anything>' + capabilities(), capabilities().decode().encode('utf-16'),
                        capabilities() + b' ' * (128 * 1024)]:
            with self.subTest(size=len(payload)), self.assertRaises(ValueError):
                qualify_scan('keax', payload, utc(SCAN))

    def test_requires_default_to_match_latest_advertised_time(self):
        for times in ['2026-12-26T18:52:00Z', SCAN + ',2026-12-26T18:54:00Z', 'P1D']:
            with self.subTest(times=times), self.assertRaises(ValueError):
                qualify_scan('keax', capabilities(times=times), utc(SCAN))

    def test_rejects_unlabeled_invalid_future_and_expired_scan(self):
        for text in ['2026-12-26T18:53:00', '2026-02-30T18:53:00Z', '2026-12-26T18:53:00+01:00']:
            with self.subTest(text=text), self.assertRaises(ValueError):
                qualify_scan('keax', capabilities(scan=text), utc(SCAN))
        for checked_at in ['2026-12-26T18:52:59Z', '2026-12-26T19:23:00Z']:
            with self.subTest(checked_at=checked_at), self.assertRaises(ValueError):
                qualify_scan('keax', capabilities(), utc(checked_at))

    def test_delay_threshold_uses_scan_date(self):
        for checked_at, status in [('2026-12-26T19:07:59Z', 'recent'), ('2026-12-26T19:08:00Z', 'delayed')]:
            self.assertEqual(qualify_scan('keax', capabilities(), utc(checked_at))['status'], status)

    def test_rejects_non_png_oversize_and_wrong_dimensions(self):
        signature = b'\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR'
        header = signature + struct.pack('>II', 256, 256) + b'\x00' * 9
        check_image_header(header)
        for image in [b'<ServiceException/>', header[:25], header + b'\0' * (1024 * 1024),
                      signature + struct.pack('>II', 512, 256) + b'\x00' * 9]:
            with self.subTest(size=len(image)), self.assertRaises(ValueError):
                check_image_header(image)


if __name__ == '__main__':
    unittest.main()
