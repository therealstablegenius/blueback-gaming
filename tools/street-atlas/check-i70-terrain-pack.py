#!/usr/bin/env python3
"""Validate each registered I-70 terrain chunk and every game-spine checkpoint offline."""

import gzip
from importlib import import_module
import json
import math
from pathlib import Path
import re

import numpy as np
from osgeo import osr


compiler = import_module("build-i70-terrain-pack")
roads = compiler.roads
ROOT = Path(__file__).resolve().parents[2]
REGIONS = ROOT / "docs/street-atlas/us-regions"
PACK = REGIONS / "mo-i70-terrain-v1"
ROUTE = ROOT / "axiom0-casino/floor/i70-route.js"


def check():
    gate_bytes = (PACK / "gate.json").read_bytes()
    gate = json.loads(gate_bytes)
    counts = gate["counts"]
    rows, line, route_hash = roads.route_spine(ROUTE)
    assert gate["routeSourceSHA256"] == route_hash
    assert gate["gameMileRange"] == [rows[0][0], rows[-1][0]]
    assert counts["runtimeMapped"] == counts["gameplayVerified"] == counts["playableIdentitiesAdded"] == 0
    assert gate["status"] == "geometry-ready-bare-earth-reference"
    size, cell = compiler.SIZE, compiler.CELL_METRES
    assert gate["format"]["width"] == gate["format"]["height"] == size
    assert gate["format"]["horizontalCRS"] == "EPSG:26915" and gate["format"]["cellMetres"] == cell
    assert gate["format"]["noData"] == compiler.NODATA
    transform = osr.CoordinateTransformation(roads.projection(4326), roads.projection(26915))
    line.Transform(transform)
    buffer = line.Buffer(roads.CORRIDOR_METRES)
    expected_tiles = dict(compiler.grid(buffer))
    grids = {}
    valid_cells = 0
    for tile in gate["chunks"]:
        name = tile["file"]
        assert re.fullmatch(r"utm15-\d+-\d+\.i16\.gz", name)
        key = name.removesuffix(".i16.gz")
        west, south, east, north = tile["bounds"]
        assert expected_tiles[key] == tile["bounds"] and key not in grids
        assert tile["sourceURL"] == compiler.request_url(tile["bounds"])
        assert re.fullmatch(r"[0-9a-f]{64}", tile["sourceSHA256"])
        assert 0 < tile["sourceBytes"] <= compiler.MAX_BYTES
        assert tile["geoTransform"] == [west, cell, 0, north, 0, -cell]
        data = (PACK / name).read_bytes()
        assert tile["bytes"] == len(data) and tile["sha256"] == roads.digest(data)
        raw = gzip.decompress(data)
        assert len(raw) == size * size * 2
        pixels = np.frombuffer(raw, dtype="<i2").reshape(size, size)
        selected = pixels != compiler.NODATA
        expected = compiler.corridor_mask(buffer, tile["geoTransform"])
        assert np.array_equal(selected, expected)
        cells = int(selected.sum())
        assert cells == tile["validCells"] == tile["corridorCells"]
        assert int(pixels[selected].min()) == tile["minDecimetres"]
        assert int(pixels[selected].max()) == tile["maxDecimetres"]
        grids[key] = pixels
        valid_cells += cells

    assert set(expected_tiles) == set(grids)
    assert {path.name for path in PACK.glob("*.gz")} == {t["file"] for t in gate["chunks"]}
    assert len(grids) == counts["chunks"]
    assert valid_cells == counts["validCells"] == counts["corridorCells"]
    spacing = compiler.TILE_METRES
    for mile, lon, lat in rows:
        x, y, _ = transform.TransformPoint(lon, lat)
        i, j = math.floor(x / spacing), math.floor(y / spacing)
        col = math.floor((x - i * spacing) / cell)
        row = size - 1 - math.floor((y - j * spacing) / cell)
        assert grids[f"utm15-{i}-{j}"][row, col] != compiler.NODATA, f"Missing terrain at game mile {mile}"

    ledger = json.loads((REGIONS / "coverage-v3.json").read_bytes())
    entry = ledger["pilotPacks"][PACK.name]
    assert entry["manifestSHA256"] == roads.digest(gate_bytes)
    assert entry["status"] == gate["status"] and entry["validCells"] == valid_cells
    assert not entry["contributesToPlayableInventory"]
    print(f"{len(grids)} terrain chunks, {valid_cells:,} unmasked cells, {len(rows)}/{len(rows)} route checkpoints")


if __name__ == "__main__":
    check()
