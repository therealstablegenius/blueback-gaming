#!/usr/bin/env python3
"""Compile a bounded, offline bare-earth reference along the existing Missouri I-70 spine."""

import argparse
from concurrent.futures import ThreadPoolExecutor
import gzip
from importlib import import_module
import json
import math
from pathlib import Path
import re
import subprocess
from urllib.parse import urlencode

import numpy as np
from osgeo import gdal, ogr, osr


roads = import_module("build-i70-corridor-pack")
SERVICE = "https://elevation.nationalmap.gov/arcgis/rest/services/3DEPElevation/ImageServer"
TERMS = "https://www.usgs.gov/information-policies-and-instructions/copyrights-and-credits"
SIZE = 600
CELL_METRES = 40
TILE_METRES = SIZE * CELL_METRES
NODATA = -32768
MAX_TILES = 24
MAX_BYTES = 2_500_000


def bbox_polygon(west, south, east, north):
    return ogr.CreateGeometryFromWkt(
        f"POLYGON(({west} {south},{east} {south},{east} {north},{west} {north},{west} {south}))"
    )


def grid(buffer):
    west, east, south, north = buffer.GetEnvelope()
    for x in range(math.floor(west / TILE_METRES), math.floor(east / TILE_METRES) + 1):
        for y in range(math.floor(south / TILE_METRES), math.floor(north / TILE_METRES) + 1):
            bounds = [x * TILE_METRES, y * TILE_METRES, (x + 1) * TILE_METRES, (y + 1) * TILE_METRES]
            if buffer.Intersects(bbox_polygon(*bounds)):
                yield f"utm15-{x}-{y}", bounds


def request_url(bounds):
    query = {
        "bbox": ",".join(map(str, bounds)),
        "bboxSR": "26915",
        "imageSR": "26915",
        "size": f"{SIZE},{SIZE}",
        "format": "tiff",
        "pixelType": "F32",
        "interpolation": "RSP_BilinearInterpolation",
        "renderingRule": '{"rasterFunction":"None"}',
        "f": "image",
    }
    return f"{SERVICE}/exportImage?{urlencode(query)}"


def fetch(url, path, enabled, byte_limit=MAX_BYTES):
    if not path.exists() and enabled:
        temporary = path.with_suffix(path.suffix + ".partial")
        try:
            subprocess.run(
                ["curl", "--fail", "--silent", "--show-error", "--location", "--retry", "1",
                 "--connect-timeout", "12", "--max-time", "45", "--max-filesize", str(byte_limit),
                 "--output", str(temporary), url],
                check=True,
            )
            temporary.replace(path)
        finally:
            temporary.unlink(missing_ok=True)
    if not path.is_file() or not 0 < path.stat().st_size <= byte_limit:
        raise ValueError(f"Missing or oversized source: {path}")
    return path.read_bytes()


def read_tile(path, bounds):
    source = gdal.Open(str(path), gdal.GA_ReadOnly)
    if (source is None or (source.RasterXSize, source.RasterYSize, source.RasterCount) != (SIZE, SIZE, 1)
            or not source.GetSpatialRef().IsSame(roads.projection(26915))):
        raise ValueError(f"Unexpected raster size, band count or horizontal CRS: {path}")
    expected = (bounds[0], CELL_METRES, 0, bounds[3], 0, -CELL_METRES)
    if not np.allclose(source.GetGeoTransform(), expected, rtol=0, atol=1e-6):
        raise ValueError(f"Export is not aligned to the expected grid: {path}")
    band = source.GetRasterBand(1)
    if band.DataType != gdal.GDT_Float32:
        raise ValueError(f"Expected Float32 elevation: {path}")
    values = band.ReadAsArray()
    valid = np.isfinite(values) & (band.GetMaskBand().ReadAsArray() != 0)
    return values, valid, expected


def corridor_mask(buffer, transform):
    memory = ogr.GetDriverByName("Memory").CreateDataSource("")
    layer = memory.CreateLayer("corridor", roads.projection(26915), ogr.wkbPolygon)
    feature = ogr.Feature(layer.GetLayerDefn())
    feature.SetGeometry(buffer)
    layer.CreateFeature(feature)
    raster = gdal.GetDriverByName("MEM").Create("", SIZE, SIZE, 1, gdal.GDT_Byte)
    raster.SetGeoTransform(transform)
    raster.SetSpatialRef(roads.projection(26915))
    if gdal.RasterizeLayer(raster, [1], layer, burn_values=[1]) != 0:
        raise ValueError("Could not rasterize the corridor mask")
    return raster.ReadAsArray().astype(bool)


def pack_tile(cache, out, buffer, tile, allow_fetch):
    key, bounds = tile
    path = cache / f"{key}.tif"
    url = request_url(bounds)
    raw = fetch(url, path, allow_fetch)
    values, valid, transform = read_tile(path, bounds)
    in_corridor = corridor_mask(buffer, transform)
    selected = valid & in_corridor
    quantized = np.rint(values[selected].astype(np.float64) * 10)
    if not quantized.size or np.any((quantized <= NODATA) | (quantized > 32767)):
        raise ValueError(f"Empty or out-of-range elevation samples for {key}")
    pixels = np.full((SIZE, SIZE), NODATA, dtype="<i2")
    pixels[selected] = quantized.astype("<i2")
    filename = f"{key}.i16.gz"
    packed = gzip.compress(pixels.tobytes(order="C"), compresslevel=9, mtime=0)
    (out / filename).write_bytes(packed)
    return {
        "file": filename,
        "bounds": bounds,
        "geoTransform": transform,
        "sourceURL": url,
        "sourceSHA256": roads.digest(raw),
        "sourceBytes": len(raw),
        "sha256": roads.digest(packed),
        "bytes": len(packed),
        "corridorCells": int(in_corridor.sum()),
        "validCells": int(selected.sum()),
        "minDecimetres": int(quantized.min()),
        "maxDecimetres": int(quantized.max()),
    }


def manifest(cache, route, out, retrieved, allow_fetch):
    cache.mkdir(parents=True, exist_ok=True)
    out.mkdir(parents=True, exist_ok=True)
    metadata_raw = fetch(f"{SERVICE}?f=pjson", cache / "service.json", allow_fetch, 500_000)
    metadata = json.loads(metadata_raw)
    description = metadata.get("serviceDescription", "")
    if metadata.get("name") != "3DEPElevation" or "Bare Earth" not in description:
        raise ValueError("Source metadata does not identify the USGS 3DEP Bare Earth service")
    published = re.search(r"published as of ([A-Z][a-z]+ \d+, \d{4})", description)
    rows, spine, route_hash = roads.route_spine(route)
    spine.Transform(osr.CoordinateTransformation(roads.projection(4326), roads.projection(26915)))
    buffer = spine.Buffer(roads.CORRIDOR_METRES)
    tiles = list(grid(buffer))
    if not 0 < len(tiles) <= MAX_TILES:
        raise ValueError("Terrain request exceeds the permitted tile budget")
    # GDAL/OGR geometry stays in the main thread. Fetch two bounded source exports at a time.
    if allow_fetch:
        with ThreadPoolExecutor(max_workers=2) as pool:
            list(pool.map(lambda t: fetch(request_url(t[1]), cache / (t[0] + ".tif"), True), tiles))
    entries = [pack_tile(cache, out, buffer, tile, False) for tile in tiles]
    total = sum(t["corridorCells"] for t in entries)
    valid = sum(t["validCells"] for t in entries)
    if total != valid:
        raise ValueError(f"USGS export left {total - valid} missing corridor pixels")
    gate = {
        "version": 1,
        "status": "geometry-ready-bare-earth-reference",
        "region": "Missouri I-70 Kansas City–St. Louis",
        "routeSourceSHA256": route_hash,
        "gameMileRange": [rows[0][0], rows[-1][0]],
        "corridorMetresEachSide": roads.CORRIDOR_METRES,
        "source": {
            "provider": "U.S. Geological Survey",
            "id": "3DEPElevation/ImageServer",
            "url": SERVICE,
            "termsURL": TERMS,
            "attribution": metadata.get("copyrightText"),
            "serviceDataPublishedThrough": published.group(1) if published else None,
            "serviceMetadataSHA256": roads.digest(metadata_raw),
            "retrieved": retrieved,
            "verticalDatum": "unspecified by these reprojected exports",
        },
        "format": {
            "horizontalCRS": "EPSG:26915",
            "cellMetres": CELL_METRES,
            "width": SIZE,
            "height": SIZE,
            "storage": "gzip; row-major north-to-south, west-to-east, signed little-endian int16",
            "elevationUnits": "decimetres; rounded from source metres",
            "noData": NODATA,
            "cellSelection": "cell center within metric route buffer",
        },
        "counts": {"chunks": len(entries), "corridorCells": total, "validCells": valid,
                   "runtimeMapped": 0, "gameplayVerified": 0, "playableIdentitiesAdded": 0},
        "chunks": entries,
    }
    (out / "gate.json").write_text(json.dumps(gate, ensure_ascii=False, indent=2, sort_keys=True) + "\n")
    print(f"{len(entries)} terrain chunks, {valid:,} valid corridor cells, {sum(t['bytes'] for t in entries):,} bytes")


if __name__ == "__main__":
    gdal.UseExceptions()
    ogr.UseExceptions()
    osr.UseExceptions()
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("cache", type=Path)
    parser.add_argument("route", type=Path)
    parser.add_argument("out", type=Path)
    parser.add_argument("--retrieved", required=True)
    parser.add_argument("--fetch", action="store_true", help="Download missing official source rasters only")
    args = parser.parse_args()
    manifest(args.cache, args.route, args.out, args.retrieved, args.fetch)
