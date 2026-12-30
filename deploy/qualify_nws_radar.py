"""Qualify fixed NOAA WMS radar scans from captured files, without polling."""

import argparse
from datetime import datetime, timezone
import json
from pathlib import Path
import re
import struct
from urllib.parse import urlencode
from xml.etree import ElementTree


WMS = '{http://www.opengis.net/wms}'
STATIONS = {'keax': '-95.1,38.6,-94.1,39.5', 'ktwx': '-96.6,38.6,-94.8,39.5'}
ORIGIN = 'https://opengeo.ncep.noaa.gov/geoserver'
TIME_PATTERN = r'\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,6})?Z'
XML_LIMIT = 128 * 1024
PNG_LIMIT = 1024 * 1024


def utc(text):
    if not re.fullmatch(TIME_PATTERN, text or ''):
        raise ValueError('Expected an ISO 8601 UTC timestamp')
    return datetime.fromisoformat(text.replace('Z', '+00:00'))


def qualify_scan(station, xml, checked_at):
    if station not in STATIONS:
        raise ValueError('Station is outside the fixed radar allowlist')
    if len(xml) > XML_LIMIT:
        raise ValueError('Unsupported WMS document')
    markup = xml.decode('utf-8-sig')
    if '\x00' in markup or re.search(r'<!\s*(?:DOCTYPE|ENTITY)', markup, re.I):
        raise ValueError('Unsupported WMS document')
    root = ElementTree.fromstring(markup)
    if root.tag != WMS + 'WMS_Capabilities' or root.get('version') != '1.3.0':
        raise ValueError('Expected WMS 1.3.0 capabilities')
    name = station + '_sr_bref'
    layers = [layer for layer in root.iter(WMS + 'Layer') if layer.findtext(WMS + 'Name') == name]
    if len(layers) != 1:
        raise ValueError('Expected one fixed reflectivity layer')
    dimensions = [d for d in layers[0].findall(WMS + 'Dimension') if d.get('name') == 'time']
    if len(dimensions) != 1 or dimensions[0].get('units') != 'ISO8601':
        raise ValueError('Expected one ISO 8601 time dimension')
    dimension = dimensions[0]
    requested = dimension.get('default')
    scan = utc(requested)
    advertised = [utc(t.strip()) for t in (dimension.text or '').split(',')]
    if scan != max(advertised):
        raise ValueError('Default scan must be the newest advertised frame')
    age = (checked_at - scan).total_seconds()
    if not 0 <= age < 1800:
        raise ValueError('Radar scan is future-dated or at least 30 minutes old')
    query = urlencode({
        'service': 'WMS', 'version': '1.3.0', 'request': 'GetMap', 'layers': name,
        'styles': '', 'crs': 'CRS:84', 'bbox': STATIONS[station], 'width': 256, 'height': 256,
        'format': 'image/png', 'transparent': 'true', 'time': requested,
    })
    return {
        'station': station.upper(), 'product': name, 'category': 'observed reflectivity',
        'scan_time': scan.isoformat(), 'checked_at': checked_at.isoformat(), 'age_seconds': age,
        'status': 'delayed' if age >= 900 else 'recent', 'attribution': 'NOAA/NWS',
        'requested_image_url': f'{ORIGIN}/{station}/wms?{query}',
        'server_can_substitute_nearest_time': dimension.get('nearestValue') == '1',
    }


def check_image_header(image):
    if not 33 <= len(image) <= PNG_LIMIT or image[:16] != b'\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR':
        raise ValueError('Expected a bounded PNG with an IHDR header')
    if struct.unpack('>II', image[16:24]) != (256, 256):
        raise ValueError('Unexpected radar image dimensions')


def read_bounded(path, limit):
    with path.open('rb') as source:
        data = source.read(limit + 1)
    if len(data) > limit:
        raise ValueError(f'Capture exceeded {limit} bytes')
    return data


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('station', choices=STATIONS)
    cli.add_argument('capabilities', type=Path)
    cli.add_argument('--checked-at', type=utc, default=None)
    cli.add_argument('--image', type=Path)
    args = cli.parse_args()
    try:
        report = qualify_scan(args.station, read_bounded(args.capabilities, XML_LIMIT),
                              args.checked_at or datetime.now(timezone.utc))
        if args.image:
            check_image_header(read_bounded(args.image, PNG_LIMIT))
            report['image_header_verified'] = True
    except (OSError, ValueError, ElementTree.ParseError) as error:
        cli.exit(1, f'{error}\n')
    print(json.dumps(report, indent=2))


if __name__ == '__main__':
    main()
