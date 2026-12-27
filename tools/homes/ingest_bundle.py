"""Howard's market-drop importer: one zip of listings -> SQLite -> GeoJSON, plus the feed the live Kansas City map reads.

  python ingest_bundle.py market_drop.zip real_estate.db for_sale_3d.geojson [--feed homes.json] [--partial]

A drop is the whole market: a home missing from the newest one is taken down. Use --partial for a drop of changes only.
--feed is refused unless manifest.json says the listings may be shown in public. See tools/homes/README.md.
"""
import argparse
import base64
import concurrent.futures
import csv
import datetime
import hashlib
import io
import ipaddress
import json
import math
import re
import socket
import sqlite3
import sys
import urllib.parse
import urllib.request
import zipfile
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple


def normalize_address(addr: str) -> str:
    """Basic canonicalization for fallback matching."""
    if not addr:
        return ""
    s = addr.upper().strip()
    s = re.sub(r"[.,#]", " ", s)
    replacements = {
        r"\bSTREET\b": "ST",
        r"\bAVENUE\b": "AVE",
        r"\bBOULEVARD\b": "BLVD",
        r"\bDRIVE\b": "DR",
        r"\bROAD\b": "RD",
        r"\bLANE\b": "LN",
        r"\bCOURT\b": "CT",
        r"\bNORTH\b": "N",
        r"\bSOUTH\b": "S",
        r"\bEAST\b": "E",
        r"\bWEST\b": "W",
    }
    for pattern, repl in replacements.items():
        s = re.sub(pattern, repl, s)
    return re.sub(r"\s+", " ", s).strip()


# Only these are for sale today. Sold, pending, withdrawn and expired homes stay in the database and off the maps.
FOR_SALE = {"ACTIVE", "NEW", "FOR SALE", "BACK ON MARKET", "PRICE CHANGE"}


# Records that sit outside the MLS and the GIS portals. A PUBLIC layer describes the land or the district, and can be shown with
# a home once someone has checked it. A PRIVATE layer is about a household's troubles or where utilities run: it stays in the
# database for your own research and never goes in the public feed. A layer in neither list is refused.
PUBLIC_LAYERS = {
    "plat": "Plat", "survey": "Survey", "easement": "Recorded easement", "rail_corridor": "Rail corridor", "road_condition": "Road condition",
    "tif": "TIF district", "pilot": "PILOT", "tax_abatement": "Tax abatement", "soil": "Soil", "subsidence": "Sinkhole or mine subsidence",
    "historic": "Historic district", "flood": "Flood zone", "environment": "Environmental site",
}
PRIVATE_LAYERS = {"utility_locate", "pipeline", "utility_shutoff", "condemnation", "nuisance", "code_complaint", "probate", "ucc", "lien"}


# CASS/DPV fields from a licensed postal vendor, if the drop has them. Vacancy flags are not read: a public map of empty houses invites break-ins.
# Everything else a listing may say about the house, by our column name or the MLS standard (RESO) one. Only these are read, so
# owner names, lockbox codes, showing notes and agent-only remarks in an export are never picked up.
DETAILS = {
    "property_type": ("PropertySubType", "PropertyType"), "year_built": ("YearBuilt",), "style": ("ArchitecturalStyle",), "condition": ("PropertyCondition",),
    "lot_sqft": ("LotSizeSquareFeet",), "lot_acres": ("LotSizeAcres",), "stories": ("StoriesTotal", "Stories"), "basement": ("Basement",),
    "above_sqft": ("AboveGradeFinishedArea",), "below_sqft": ("BelowGradeFinishedArea",), "half_baths": ("BathroomsHalf",), "rooms": ("RoomsTotal",), "fireplaces": ("FireplacesTotal",),
    "heating": ("Heating",), "cooling": ("Cooling",), "appliances": ("Appliances",), "flooring": ("Flooring",), "laundry": ("LaundryFeatures",), "interior": ("InteriorFeatures",),
    "construction": ("ConstructionMaterials",), "roof": ("Roof",), "foundation": ("FoundationDetails",), "windows": ("WindowFeatures",), "exterior": ("ExteriorFeatures",), "porch": ("PatioAndPorchFeatures",),
    "garage": ("GarageSpaces",), "parking": ("ParkingFeatures",), "fence": ("Fencing",), "pool": ("PoolFeatures",), "water": ("WaterSource",), "sewer": ("Sewer",),
    "tax_year": ("TaxYear",), "annual_tax": ("TaxAnnualAmount",), "hoa_fee": ("AssociationFee",), "hoa_frequency": ("AssociationFeeFrequency",), "original_price": ("OriginalListPrice",),
    "list_date": ("ListingContractDate",), "days_on_market": ("DaysOnMarket",), "subdivision": ("SubdivisionName",), "county": ("CountyOrParish",), "school_district": ("HighSchoolDistrict", "ElementarySchoolDistrict"),
    "accessibility": ("AccessibilityFeatures",), "green": ("GreenEnergyEfficient",), "description": ("PublicRemarks",),
}


def read_details(r: Dict[str, Any]) -> Optional[str]:
    out = {}
    for key, others in DETAILS.items():
        for name in (key, *others):
            v = re.sub(r"\s+", " ", str(r.get(name) or "")).strip()
            if v and v.lower() not in {"none", "null", "nan", "n/a", "unknown"}:
                out[key] = v[:1500] if key == "description" else re.sub(r"\s*,\s*(?=[^\d\s])", ", ", v)[:240]
                break
    return json.dumps(out, ensure_ascii=False) if out else None


POSTAL = ("unit", "zip4", "dpv_status", "rdi_type")
MAIL_DROP = re.compile(r"^\s*(P\.?\s*O\.?\s*BOX|POST OFFICE BOX|PMB)\b", re.I)


def approximate(dpv: Optional[str], confidence: Optional[float]) -> bool:
    """A weak address match can land on the neighbor's lot, so it gets no yard sign."""
    return (dpv or "").upper() == "N" or (confidence is not None and confidence < 0.8)


def parcel_key(val: Any) -> str:
    """'29-440-07-12' and '29440 0712' are the same parcel."""
    return re.sub(r"[^A-Z0-9]", "", str(val or "").upper())


def https_url(val: Any) -> Optional[str]:
    """A plain https link or nothing: these become links on a public page."""
    s = str(val or "").strip()
    return s if re.match(r"^https://[^\s\"'<>]+$", s) else None


def sha256_bytes(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def init_db(db_path: Path) -> sqlite3.Connection:
    conn = sqlite3.connect(db_path)
    conn.execute("PRAGMA journal_mode=WAL;")
    conn.execute("PRAGMA foreign_keys=ON;")

    conn.executescript(
        """
        CREATE TABLE IF NOT EXISTS market_scope (market TEXT PRIMARY KEY CHECK (market IN ('kc','stl')));
        CREATE TABLE IF NOT EXISTS parcels (
            parcel_id      TEXT PRIMARY KEY,
            zoning         TEXT,
            assessed_value REAL,
            geom_json      TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS listings (
            listing_key    TEXT PRIMARY KEY,
            mls_number     TEXT,
            status         TEXT,
            price          REAL,
            beds           REAL,
            baths          REAL,
            sqft           REAL,
            address_raw    TEXT,
            address_norm   TEXT,
            postal_code    TEXT,
            parcel_id      TEXT,
            lat            REAL NOT NULL,
            lng            REAL NOT NULL,
            updated_at     TEXT,
            listing_office TEXT,
            unit           TEXT,
            zip4           TEXT,
            dpv_status     TEXT,
            rdi_type       TEXT,
            postal_match_confidence REAL,
            details        TEXT
        );

        CREATE TABLE IF NOT EXISTS media_3d (
            listing_key    TEXT PRIMARY KEY,
            parcel_id      TEXT,
            tour_url       TEXT,
            model_3d_url   TEXT,
            height_m       REAL,
            floors         INTEGER,
            license_type   TEXT
        );

        CREATE TABLE IF NOT EXISTS records (
            record_id      TEXT PRIMARY KEY,
            layer          TEXT NOT NULL,
            book_page      TEXT,
            parcel_key     TEXT,
            address_norm   TEXT,
            postal_code    TEXT,
            summary        TEXT NOT NULL,
            expires        TEXT,
            source_agency  TEXT NOT NULL,
            source_ref     TEXT,
            doc_date       TEXT NOT NULL,
            ocr_confidence REAL,
            verified_bool  INTEGER NOT NULL DEFAULT 0
        );
        CREATE TABLE IF NOT EXISTS looks (
            listing_key TEXT PRIMARY KEY, wall TEXT, roof TEXT
        );
        CREATE TABLE IF NOT EXISTS photos (
            listing_key TEXT NOT NULL, position INTEGER NOT NULL, photo_id TEXT NOT NULL,
            label TEXT NOT NULL DEFAULT '', inside INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (listing_key, position)
        );
        CREATE TABLE IF NOT EXISTS pins (
            listing_key TEXT PRIMARY KEY, lat REAL NOT NULL, lng REAL NOT NULL, updated_by TEXT NOT NULL, updated_at TEXT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS audit_log (
            id INTEGER PRIMARY KEY, actor TEXT NOT NULL, action TEXT NOT NULL, target_id TEXT NOT NULL, before_json TEXT, after_json TEXT, created_at TEXT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS overlays (
            layer TEXT NOT NULL, summary TEXT NOT NULL, source_agency TEXT NOT NULL, doc_date TEXT NOT NULL,
            west REAL, south REAL, east REAL, north REAL, geom_json TEXT NOT NULL
        );
        CREATE INDEX IF NOT EXISTS records_parcel  ON records(parcel_key);
        CREATE INDEX IF NOT EXISTS records_address ON records(address_norm);
        CREATE INDEX IF NOT EXISTS records_book    ON records(book_page);
        """
    )
    have = {c[1] for c in conn.execute("PRAGMA table_info(listings)")}
    for col, kind in (("listing_office", "TEXT"), *((c, "TEXT") for c in POSTAL), ("postal_match_confidence", "REAL"), ("details", "TEXT")):
        if col not in have:
            conn.execute(f"ALTER TABLE listings ADD COLUMN {col} {kind}")  # databases made before this column
    return conn


def verify_manifest(zf: zipfile.ZipFile) -> Dict[str, Any]:
    if "manifest.json" not in zf.namelist():
        print("[info] No manifest.json found; skipping checksum verification.")
        return {}

    manifest = json.loads(zf.read("manifest.json").decode("utf-8"))
    checksums: Dict[str, str] = manifest.get("checksums", {})
    for filename, expected_hash in checksums.items():
        if filename not in zf.namelist():
            raise FileNotFoundError(f"Manifest lists '{filename}', missing from zip.")
        actual_hash = sha256_bytes(zf.read(filename))
        if actual_hash.lower() != expected_hash.lower():
            raise ValueError(
                f"Checksum mismatch for {filename}: expected {expected_hash}, got {actual_hash}"
            )
    print(f"[ok] Verified {len(checksums)} file checksum(s) from manifest.json.")
    return manifest


def load_parcels(conn: sqlite3.Connection, zf: zipfile.ZipFile) -> int:
    if "parcels.geojson" not in zf.namelist():
        print("[info] No parcels.geojson found; skipping parcel load.")
        return 0

    fc = json.loads(zf.read("parcels.geojson").decode("utf-8"))
    rows: List[Tuple[Any, ...]] = []
    for feat in fc.get("features", []):
        props = feat.get("properties") or {}
        geom = feat.get("geometry")
        parcel_id = str(props.get("parcel_id") or props.get("apn") or "").strip()
        if not parcel_id or not geom:
            continue
        rows.append(
            (
                parcel_id,
                props.get("zoning"),
                _to_float(props.get("assessed_value")),
                json.dumps(geom),
            )
        )

    conn.executemany(
        """
        INSERT INTO parcels (parcel_id, zoning, assessed_value, geom_json)
        VALUES (?, ?, ?, ?)
        ON CONFLICT(parcel_id) DO UPDATE SET
            zoning = excluded.zoning,
            assessed_value = excluded.assessed_value,
            geom_json = excluded.geom_json
        """,
        rows,
    )
    return len(rows)


def _to_float(val: Any) -> Optional[float]:
    try:
        if val is None or str(val).strip() == "":
            return None
        f = float(str(val).replace(",", "").replace("$", "").strip())
        return f if math.isfinite(f) else None  # "nan" and "inf" parse as numbers and break the JSON
    except ValueError:
        return None


def _to_int(val: Any) -> Optional[int]:
    f = _to_float(val)
    return int(f) if f is not None else None


# An MLS export uses the RESO standard names. Ours come first when a file has both.
RESO = {
    "listing_key": ("ListingKey",), "mls_number": ("ListingId",), "status": ("StandardStatus", "MlsStatus"), "price": ("ListPrice",), "beds": ("BedroomsTotal",),
    "baths": ("BathroomsTotalDecimal", "BathroomsTotalInteger"), "sqft": ("LivingArea", "BuildingAreaTotal"), "address": ("UnparsedAddress",), "postal_code": ("PostalCode",),
    "parcel_id": ("ParcelNumber",), "lat": ("Latitude",), "lng": ("Longitude",), "updated_at": ("ModificationTimestamp",), "listing_office": ("ListOfficeName",), "unit": ("UnitNumber",), "zip4": ("PostalCodePlus4",),
}
NO = {"n", "no", "false", "0"}


def our_names(r: Dict[str, Any]) -> Dict[str, Any]:
    out = dict(r)
    for ours, theirs in RESO.items():
        if not str(r.get(ours) or "").strip():
            out[ours] = next((r[t] for t in theirs if str(r.get(t) or "").strip()), r.get(ours))
    if not str(out.get("address") or "").strip():
        out["address"] = " ".join(str(r.get(k) or "").strip() for k in ("StreetNumber", "StreetDirPrefix", "StreetName", "StreetSuffix", "StreetDirSuffix")).replace("  ", " ").strip()
    return out


def load_listings(conn: sqlite3.Connection, zf: zipfile.ZipFile, partial: bool = False, market: str = 'kc') -> Tuple[int, int, int]:
    if "listings.csv" not in zf.namelist():
        raise FileNotFoundError("listings.csv is required inside the zip bundle.")

    raw_text = zf.read("listings.csv").decode("utf-8-sig")
    reader = csv.DictReader(io.StringIO(raw_text, newline=""))

    valid_rows: List[Tuple[Any, ...]] = []
    skipped = 0
    for r in map(our_names, reader):
        listing_key = (r.get("listing_key") or r.get("mls_number") or "").strip()
        lat = _to_float(r.get("lat"))
        lng = _to_float(r.get("lng"))
        why = (
            "no listing_key or mls_number" if not listing_key
            else "no lat/lng" if lat is None or lng is None
            else "lat/lng is not a place on Earth" if not (-90 <= lat <= 90 and -180 <= lng <= 180) or (lat == 0 and lng == 0)
            else "the seller said not to show it online" if any(str(r.get(k) or "").strip().lower() in NO for k in ("InternetEntireListingDisplayYN", "InternetAddressDisplayYN"))
            else "market not explicitly active or inactive" if market == "stl" and not str(r.get("status") or "").strip()
            else "outside St. Louis map envelope" if market == "stl" and not (STL["south"] <= lat < STL["north"] and STL["west"] <= lng < STL["east"])
            else "a mail drop, not a building" if MAIL_DROP.match(r.get("address") or "") or (r.get("rdi_type") or "").strip().upper() in {"CMRA", "PO BOX"}
            else ""
        )
        if why:
            skipped += 1
            print(f"[skip] line {reader.line_num}: {why} ({(r.get('address') or listing_key or 'no address').strip()})")
            continue

        address_raw = (r.get("address") or "").strip()
        valid_rows.append(
            (
                listing_key,
                (r.get("mls_number") or "").strip(),
                (r.get("status") or "ACTIVE").strip().upper(),
                _to_float(r.get("price")),
                _to_float(r.get("beds")),
                _to_float(r.get("baths")),
                _to_float(r.get("sqft")),
                address_raw,
                normalize_address(address_raw),
                (r.get("postal_code") or "").strip(),
                (r.get("parcel_id") or r.get("apn") or "").strip() or None,
                lat,
                lng,
                (r.get("updated_at") or "").strip(),
                (r.get("listing_office") or "").strip() or None,
                *((r.get(c) or "").strip() or None for c in POSTAL),
                _to_float(r.get("postal_match_confidence")),
                read_details(r),
            )
        )

    if not valid_rows:
        raise ValueError("listings.csv has no usable rows. Nothing was changed.")
    conn.executemany(
        """
        INSERT INTO listings (
            listing_key, mls_number, status, price, beds, baths, sqft,
            address_raw, address_norm, postal_code, parcel_id, lat, lng, updated_at, listing_office,
            unit, zip4, dpv_status, rdi_type, postal_match_confidence, details
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(listing_key) DO UPDATE SET
            mls_number   = excluded.mls_number,
            status       = excluded.status,
            price        = excluded.price,
            beds         = excluded.beds,
            baths        = excluded.baths,
            sqft         = excluded.sqft,
            address_raw  = excluded.address_raw,
            address_norm = excluded.address_norm,
            postal_code  = excluded.postal_code,
            parcel_id    = excluded.parcel_id,
            lat          = excluded.lat,
            lng          = excluded.lng,
            updated_at   = excluded.updated_at,
            listing_office = excluded.listing_office,
            unit         = excluded.unit,
            zip4         = excluded.zip4,
            dpv_status   = excluded.dpv_status,
            rdi_type     = excluded.rdi_type,
            postal_match_confidence = excluded.postal_match_confidence,
            details      = excluded.details
        """,
        valid_rows,
    )
    gone = 0
    if not partial:
        keep = {row[0] for row in valid_rows}
        old = [(k,) for (k,) in conn.execute("SELECT listing_key FROM listings") if k not in keep]
        conn.executemany("DELETE FROM listings WHERE listing_key = ?", old)
        conn.executemany("DELETE FROM media_3d WHERE listing_key = ?", old)
        conn.executemany("DELETE FROM photos WHERE listing_key = ?", old)
        conn.executemany("DELETE FROM looks WHERE listing_key = ?", old)
        gone = len(old)
    return len(valid_rows), skipped, gone


def load_media_3d(conn: sqlite3.Connection, zf: zipfile.ZipFile) -> int:
    if "media_and_3d.csv" not in zf.namelist():
        print("[info] No media_and_3d.csv found; skipping 3D link load.")
        return 0

    raw_text = zf.read("media_and_3d.csv").decode("utf-8-sig")
    reader = csv.DictReader(io.StringIO(raw_text, newline=""))

    rows: List[Tuple[Any, ...]] = []
    for r in reader:
        listing_key = (r.get("listing_key") or "").strip()
        if not listing_key:
            continue
        rows.append(
            (
                listing_key,
                (r.get("parcel_id") or "").strip() or None,
                https_url(r.get("tour_url")),
                https_url(r.get("model_3d_url")),
                _to_float(r.get("height_m")),
                _to_int(r.get("floors")),
                (r.get("license_type") or "").strip() or None,
            )
        )

    conn.executemany(
        """
        INSERT INTO media_3d (
            listing_key, parcel_id, tour_url, model_3d_url, height_m, floors, license_type
        )
        VALUES (?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(listing_key) DO UPDATE SET
            parcel_id    = excluded.parcel_id,
            tour_url     = excluded.tour_url,
            model_3d_url = excluded.model_3d_url,
            height_m     = excluded.height_m,
            floors       = excluded.floors,
            license_type = excluded.license_type
        """,
        rows,
    )
    return len(rows)


def load_records(conn: sqlite3.Connection, zf: zipfile.ZipFile) -> int:
    """records.csv: filings, plats, districts and conditions, each with where it came from and how sure we are of it."""
    if "records.csv" not in zf.namelist():
        return 0
    rows: List[Tuple[Any, ...]] = []
    reader = csv.DictReader(io.StringIO(zf.read("records.csv").decode("utf-8-sig"), newline=""))
    for r in reader:
        get = lambda k: (r.get(k) or "").strip()
        layer, book, parcel, addr = get("layer").lower(), parcel_key(get("book_page")), parcel_key(get("apn")), normalize_address(get("address"))
        conf = _to_float(get("ocr_confidence"))
        why = (
            f"unknown layer '{layer}'" if layer not in PUBLIC_LAYERS and layer not in PRIVATE_LAYERS
            else "needs source_agency and doc_date" if not get("source_agency") or not re.match(r"^\d{4}-\d\d-\d\d$", get("doc_date"))
            else "needs a book_page, apn or address" if not (book or parcel or addr)
            else "needs a summary" if not get("summary")
            else "ocr_confidence must be 0 to 1" if conf is not None and not 0 <= conf <= 1
            else ""
        )
        if why:
            print(f"[skip] records.csv line {reader.line_num}: {why}")
            continue
        rid = get("record_id") or sha256_bytes("|".join([layer, book, parcel, addr, get("source_agency"), get("source_ref"), get("doc_date"), get("summary")]).encode())[:16]
        rows.append((rid, layer, book or None, parcel or None, addr or None, get("postal_code") or None, get("summary"), get("expires") or None,
                     get("source_agency"), get("source_ref") or None, get("doc_date"), conf, int(get("verified_bool").lower() in {"1", "true", "yes"})))
    conn.executemany(f"INSERT OR REPLACE INTO records VALUES ({','.join('?' * 13)})", rows)
    return len(rows)


def records_for(conn: sqlite3.Connection, parcel: Any, address: str, postal: str) -> List[sqlite3.Row]:
    """Every record for one home: by parcel, by address, or by a book and page that another filing ties to that parcel or address."""
    direct = "((parcel_key IS NOT NULL AND parcel_key = :p) OR (address_norm = :a AND :a != '' AND (postal_code IS NULL OR :z = '' OR postal_code = :z)))"
    cur = conn.cursor()
    cur.row_factory = sqlite3.Row
    return cur.execute(
        f"SELECT * FROM records WHERE {direct} OR (parcel_key IS NULL AND address_norm IS NULL AND book_page IN "
        f"(SELECT book_page FROM records WHERE book_page IS NOT NULL AND {direct})) ORDER BY layer, doc_date DESC",
        {"p": parcel_key(parcel), "a": normalize_address(address), "z": postal or ""},
    ).fetchall()


def polygons(geom: Dict[str, Any]) -> List[Any]:
    return {"Polygon": [geom.get("coordinates")], "MultiPolygon": geom.get("coordinates")}.get((geom or {}).get("type"), [])


def inside(polys: List[Any], x: float, y: float) -> bool:
    """Even-odd over every ring, so a hole in a flood zone is outside it."""
    for poly in polys:
        odd = False
        for ring in poly:
            for (x1, y1, *_), (x2, y2, *_) in zip(ring, ring[1:]):
                if (y1 > y) != (y2 > y) and x < (x2 - x1) * (y - y1) / (y2 - y1) + x1:
                    odd = not odd
        if odd:
            return True
    return False


def load_overlays(conn: sqlite3.Connection, zf: zipfile.ZipFile) -> int:
    """overlays.geojson: areas from FEMA, EPA, USGS or the city, clipped to the metro. A layer in this file replaces the old copy of that layer."""
    if "overlays.geojson" not in zf.namelist():
        return 0
    rows = []
    for n, feat in enumerate(json.loads(zf.read("overlays.geojson").decode("utf-8")).get("features", []), 1):
        p, polys = feat.get("properties") or {}, polygons(feat.get("geometry") or {})
        layer, words = str(p.get("layer") or "").lower(), [str(p.get(k) or "").strip() for k in ("summary", "source_agency", "source_vintage")]
        if layer not in PUBLIC_LAYERS or not polys or not all(words) or not re.match(r"^\d{4}-\d\d-\d\d$", words[2]):
            print(f"[skip] overlays.geojson feature {n}: needs a polygon, a public layer, summary, source_agency and source_vintage (YYYY-MM-DD)")
            continue
        pts = [c for poly in polys for c in poly[0]]
        rows.append((layer, *words, min(c[0] for c in pts), min(c[1] for c in pts), max(c[0] for c in pts), max(c[1] for c in pts), json.dumps(feat["geometry"])))
    conn.executemany("DELETE FROM overlays WHERE layer = ?", {(r[0],) for r in rows})
    conn.executemany("INSERT INTO overlays VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)", rows)
    return len(rows)


def overlay_notes(areas: List[Tuple[Any, ...]], lat: float, lon: float) -> List[List[str]]:
    return [[PUBLIC_LAYERS[a[0]], a[1][:200], a[2][:80], a[3]] for a in areas if a[4] <= lon <= a[6] and a[5] <= lat <= a[7] and inside(a[8], lon, lat)]


def public_notes(rows: List[sqlite3.Row], today: str) -> List[List[str]]:
    """Checked, current, about the place and not the people: the only records that leave the database."""
    return [[PUBLIC_LAYERS[r["layer"]], r["summary"][:200], r["source_agency"][:80], r["doc_date"]] for r in rows
            if r["layer"] in PUBLIC_LAYERS and r["verified_bool"] and (not r["expires"] or r["expires"] >= today)][:8]


KINDS = ("grocery", "shopping", "school", "hospital")


def load_places(zf: zipfile.ZipFile, saved: Path) -> List[Tuple[str, str, float, float]]:
    """places.json from places.py, plus any places.csv in the drop (kind, name, lat, lng)."""
    out: List[Tuple[str, str, float, float]] = []
    if saved.exists():
        out += [tuple(p) for p in json.loads(saved.read_text(encoding="utf-8"))["places"]]
    if "places.csv" in zf.namelist():
        reader = csv.DictReader(io.StringIO(zf.read("places.csv").decode("utf-8-sig"), newline=""))
        for r in reader:
            kind, name, lat, lng = (r.get("kind") or "").strip().lower(), (r.get("name") or "").strip(), _to_float(r.get("lat")), _to_float(r.get("lng"))
            if kind not in KINDS or not name or lat is None or lng is None:
                print(f"[skip] places.csv line {reader.line_num}: needs a kind ({', '.join(KINDS)}), name, lat and lng")
                continue
            out.append((kind, name[:80], lat, lng))
    return out


def nearest(places: List[Tuple[str, str, float, float]], lat: float, lng: float) -> List[List[Any]]:
    """The closest of each kind in a straight line: [kind, name, miles]."""
    best: Dict[str, Tuple[float, str]] = {}
    k = math.cos(math.radians(lat))
    for kind, name, y, x in places:
        d = math.hypot(y - lat, (x - lng) * k) * 69.09
        if d < best.get(kind, (30.0, ""))[0]:
            best[kind] = (d, name)
    return [[kind, best[kind][1], round(best[kind][0], 2)] for kind in KINDS if kind in best]


MAX_PHOTOS = 12
OUTSIDE = re.compile(r"\b(front|rear|back|exterior|outside|yard|street|curb|aerial|drone|deck|patio|porch|garage|driveway|pool|view|lot|plan|floorplan|map)\b", re.I)


def photo_label(name: str) -> str:
    """'photos/S-1/03-living_room.jpg' is 'Living room'. A name that is only a number has no label."""
    words = re.sub(r"^[\d\s._-]+", "", name.rsplit("/", 1)[-1].rsplit(".", 1)[0])
    return re.sub(r"[\s._-]+", " ", words).strip().capitalize()[:40]


def house_colors(img: Any) -> Tuple[Optional[str], Optional[str]]:
    """The wall and roof color in a front photo: the commonest color where walls and roofs usually are, leaving out sky, lawn and trees.
    A photo with no clear answer gives none, and the 3D house keeps the colors it had."""
    small = img.resize((120, 80))

    def common(box: Tuple[int, int, int, int], roof: bool) -> Optional[str]:
        bins: Dict[Tuple[int, int, int], List[Tuple[int, int, int]]] = {}
        px = list(small.crop(box).convert("RGB").get_flattened_data()) if hasattr(small, "get_flattened_data") else list(small.crop(box).getdata())
        for r, g, b in px:
            sky = b > r + 12 and b >= g and b > 120
            leaf = g > r + 6 and g > b + 12
            if sky or leaf or max(r, g, b) < 24 or (roof and min(r, g, b) > 205):
                continue
            bins.setdefault((r // 32, g // 32, b // 32), []).append((r, g, b))
        best = max(bins.values(), key=len, default=[])
        if len(best) < len(px) * 0.12:
            return None
        return "".join(f"{sum(c[i] for c in best) // len(best):02x}" for i in range(3))

    return common((26, 34, 94, 60), False), common((34, 12, 86, 32), True)


class PublicOnly(urllib.request.HTTPRedirectHandler):
    """Photo links come from a file somebody else wrote, so they may only lead to public https addresses, however they redirect."""

    @staticmethod
    def check(url: str) -> None:
        u = urllib.parse.urlsplit(url)
        if u.scheme != "https" or not u.hostname or u.username or u.port not in (None, 443):
            raise ValueError("not a plain https link")
        for info in socket.getaddrinfo(u.hostname, 443, type=socket.SOCK_STREAM):
            if not ipaddress.ip_address(info[4][0]).is_global:
                raise ValueError("not a public address")

    def redirect_request(self, req, fp, code, msg, headers, newurl):
        self.check(newurl)
        return super().redirect_request(req, fp, code, msg, headers, newurl)


def download_photo(url: str) -> bytes:
    PublicOnly.check(url)
    with urllib.request.build_opener(PublicOnly).open(urllib.request.Request(url, headers={"User-Agent": "BluebackHomes/1.0"}), timeout=30) as r:
        data = r.read(40_000_001)
    if len(data) > 40_000_000:
        raise ValueError("over 40 MB")
    return data


def photo_links(zf: zipfile.ZipFile) -> Dict[str, List[Tuple[str, str]]]:
    """The pictures an MLS export attaches to each address: {listing: [(what it shows, link)]}, in the MLS's own order.
    Read from media.csv (RESO Media: ResourceRecordKey, MediaURL, Order, ShortDescription), or from listings.csv itself: a Media column of
    JSON, a photos or PhotoURL column with several links, or numbered columns such as photo_1, photo_2."""
    out: Dict[str, List[Tuple[float, str, str]]] = {}
    keys: Dict[str, str] = {}

    def add(key: str, order: Any, words: Any, url: Any, kind: Any = "") -> None:
        url, words = str(url or "").strip(), re.sub(r"[^\w ,&'-]", " ", str(words or ""))[:60]
        if url.startswith("https://") and not re.search(r"video|document|virtual|pdf", str(kind or ""), re.I):
            rows = out.setdefault(key, [])
            n = _to_float(order)
            rows.append((n if n is not None else len(rows), words, url))

    for r in csv.DictReader(io.StringIO(zf.read("listings.csv").decode("utf-8-sig"), newline="")):
        o = our_names(r)
        key = (o.get("listing_key") or o.get("mls_number") or "").strip()
        if not key:
            continue
        keys[key] = key
        if (o.get("mls_number") or "").strip():
            keys.setdefault(o["mls_number"].strip(), key)
        if (r.get("Media") or "").strip().startswith("["):
            try:
                for m in json.loads(r["Media"]):
                    add(key, m.get("Order"), m.get("ShortDescription") or m.get("LongDescription"), m.get("MediaURL"), m.get("MediaCategory"))
            except (ValueError, AttributeError):
                print("[info] A Media column could not be read.")
        for col in ("photos", "photo_urls", "PhotoURL", "PhotoURLs", "MediaURL", "MediaURLs"):
            for url in re.findall(r"https://[^\s|;\"']+?(?=[\s|;\"']|,\s*https://|,?$)", r.get(col) or ""):
                add(key, None, "", url)
        for col, v in r.items():
            m = re.match(r"^(?:photo|image|picture|media)[ _]?(?:url)?[ _]?(\d+)$", col or "", re.I)
            if m and v:
                add(key, m[1], "", v)
    if "media.csv" in zf.namelist():
        for r in csv.DictReader(io.StringIO(zf.read("media.csv").decode("utf-8-sig"), newline="")):
            key = keys.get((r.get("listing_key") or r.get("ResourceRecordKey") or r.get("ResourceRecordID") or r.get("ListingId") or "").strip())
            if key:
                add(key, r.get("Order") or r.get("order"), r.get("ShortDescription") or r.get("label"), r.get("MediaURL") or r.get("url"), r.get("MediaCategory"))
    return {k: list(dict.fromkeys((w, u) for _, w, u in sorted(v, key=lambda x: x[0]))) for k, v in out.items()}


def load_photos(conn: sqlite3.Connection, zf: zipfile.ZipFile, folder: Path, allowed: bool = True) -> int:
    """photos/<listing_key>/1.jpg, 2.jpg...: the listing's own pictures, front of the house first, or the links an MLS export carries for
    each address. Each is turned upright, shrunk, and saved fresh as WebP, which leaves behind camera data such as GPS and serial numbers."""
    found: Dict[str, List[Tuple[str, Any]]] = {}
    natural = lambda s: [int(t) if t.isdigit() else t.lower() for t in re.split(r"(\d+)", s)]
    for name in sorted(zf.namelist(), key=natural):
        m = re.match(r"^photos/([^/]+)/([^/]+)\.(jpe?g|png|webp)$", name, re.I)
        if m:
            found.setdefault(m[1], []).append((name, None))
    for_sale = {k for (k, st) in conn.execute("SELECT listing_key, status FROM listings") if st in FOR_SALE}
    links = {k: v for k, v in photo_links(zf).items() if k in for_sale and k not in found}
    if links and not allowed:
        print(f"[info] Photos for {len(links)} homes were not fetched: manifest.json does not permit photos.")
        links = {}
    for key, pics in links.items():
        found[key] = [(f"{i}-{words}.jpg", url) for i, (words, url) in enumerate(pics[:MAX_PHOTOS + 4], 1)]
    if not found:
        return 0
    try:
        from PIL import Image, ImageOps
    except ImportError:
        raise ValueError("The zip has photos. Install Pillow first: pip install pillow")
    folder.mkdir(parents=True, exist_ok=True)

    def fetch(pic: Tuple[str, Any]) -> Any:
        try:
            if pic[1]:
                return download_photo(pic[1])
            return zf.read(pic[0]) if zf.getinfo(pic[0]).file_size <= 40_000_000 else ValueError("over 40 MB")
        except Exception as e:
            return ValueError(f"did not download ({type(e).__name__})")

    pool = concurrent.futures.ThreadPoolExecutor(6)
    known, n = {k for (k,) in conn.execute("SELECT listing_key FROM listings")}, 0
    for key, names in found.items():
        if key not in known:
            print(f"[skip] photos/{key}: no such listing")
            continue
        got = pool.map(fetch, names) if names[0][1] else map(fetch, names)
        ids: List[str] = []
        rows: List[Tuple[Any, ...]] = []
        look: Tuple[Optional[str], Optional[str]] = (None, None)
        for (name, _), data in zip(names, got):
            if len(ids) == MAX_PHOTOS:
                break
            try:
                if isinstance(data, Exception):
                    raise data
                with Image.open(io.BytesIO(data)) as raw:
                    if raw.width * raw.height > 80_000_000:
                        raise ValueError("over 80 megapixels")
                    img = ImageOps.exif_transpose(raw).convert("RGB")
                img.thumbnail((1280, 1280))
                out = io.BytesIO()
                img.save(out, "WEBP", quality=76)
            except Exception as e:
                print(f"[skip] {name}: {e}")
                continue
            pid = sha256_bytes(out.getvalue())[:24]
            (folder / f"{pid}.webp").write_bytes(out.getvalue())
            if pid not in ids:
                label = photo_label(name)
                first = not ids
                if first and (not label or OUTSIDE.search(label)):
                    look = house_colors(img)
                rows.append((key, len(ids), pid, label, 0 if OUTSIDE.search(label) or (first and not label) else 1))
                ids.append(pid)
        conn.execute("DELETE FROM photos WHERE listing_key = ?", (key,))
        conn.executemany("INSERT INTO photos VALUES (?, ?, ?, ?, ?)", rows)
        conn.execute("INSERT OR REPLACE INTO looks VALUES (?, ?, ?)", (key, *look))
        n += len(ids)
    pool.shutdown()
    return n


def export_photos(ids: List[str], folder: Path, feed: Path, market: str = 'kc') -> List[Path]:
    """Upload files for `wrangler kv bulk put`, under its 100 MB limit each. A photo leaves the store 30 days after its last upload."""
    for old in feed.parent.glob(feed.stem + "-photos-*.json"):
        old.unlink()
    files, batch, size = [], [], 0
    for i, pid in enumerate(ids):
        data = base64.b64encode((folder / f"{pid}.webp").read_bytes()).decode()
        batch.append({"key": ("photo:stl:" if market == "stl" else "photo:") + pid, "value": data, "base64": True, "expiration_ttl": 2592000})
        size += len(data) + 120
        if size > 80_000_000 or len(batch) == 5000 or i == len(ids) - 1:
            files.append(feed.parent / f"{feed.stem}-photos-{len(files) + 1:03}.json")
            files[-1].write_text(json.dumps(batch), encoding="utf-8")
            batch, size = [], 0
    return files


def export_geojson(conn: sqlite3.Connection, out_path: Path) -> List[Dict[str, Any]]:
    query = """
        SELECT
            l.listing_key, l.mls_number, l.status, l.price, l.beds, l.baths, l.sqft,
            l.address_raw, l.postal_code, l.parcel_id, l.lat, l.lng, l.updated_at,
            m.tour_url, m.model_3d_url, m.height_m, m.floors, m.license_type,
            l.listing_office, m.parcel_id, l.unit, l.zip4, l.dpv_status, l.rdi_type, l.postal_match_confidence, l.details
        FROM listings l
        LEFT JOIN media_3d m ON m.listing_key = l.listing_key
        ORDER BY l.address_norm, l.listing_key
    """
    parcels = {parcel_key(pid): pid for (pid,) in conn.execute("SELECT parcel_id FROM parcels")}
    pins = {k: (lat, lng) for k, lat, lng in conn.execute("SELECT listing_key, lat, lng FROM pins")}  # corrections made with pin.py
    features: List[Dict[str, Any]] = []
    for row in conn.execute(query):
        (
            listing_key, mls_number, status, price, beds, baths, sqft,
            address_raw, postal_code, parcel_id, lat, lng, updated_at,
            tour_url, model_3d_url, height_m, floors, license_type,
            listing_office, media_parcel, unit, zip4, dpv_status, rdi_type, match_confidence, details,
        ) = row
        if status not in FOR_SALE:
            continue
        parcel_id = parcel_id or media_parcel
        if listing_key in pins:
            (lat, lng), dpv_status, match_confidence = pins[listing_key], None, 1.0  # somebody placed it by hand
        zoning, assessed_value, geom_json = conn.execute(
            "SELECT zoning, assessed_value, geom_json FROM parcels WHERE parcel_id = ?",
            (parcels.get(parcel_key(parcel_id)),),
        ).fetchone() or (None, None, None)

        # Use parcel polygon if available; otherwise fall back to Point
        geometry = (
            json.loads(geom_json)
            if geom_json
            else {"type": "Point", "coordinates": [lng, lat]}
        )

        features.append(
            {
                "type": "Feature",
                "id": listing_key,
                "geometry": geometry,
                "properties": {
                    "listing_key": listing_key,
                    "mls_number": mls_number,
                    "status": status,
                    "price": price,
                    "beds": beds,
                    "baths": baths,
                    "sqft": sqft,
                    "address": address_raw,
                    "postal_code": postal_code,
                    "parcel_id": parcel_id,
                    "lat": lat,
                    "lng": lng,
                    "updated_at": updated_at,
                    "tour_url": tour_url,
                    "model_3d_url": model_3d_url,
                    "height_m": height_m if height_m is not None else floors * 3.0 if floors else 6.0,
                    "height_is_estimate": height_m is None,
                    "floors": floors,
                    "license_type": license_type,
                    "listing_office": listing_office,
                    "unit": unit,
                    "zip4": zip4,
                    "dpv_status": dpv_status,
                    "rdi_type": rdi_type,
                    "postal_match_confidence": match_confidence,
                    "details": json.loads(details) if details else None,
                    "zoning": zoning,
                    "assessed_value": assessed_value,
                },
            }
        )

    fc = {"type": "FeatureCollection", "features": features}
    out_path.write_text(json.dumps(fc, allow_nan=False), encoding="utf-8")
    return features


# The live Kansas City map: the same edges as GRID in src/kc-tiles.ts (a test compares them).
KC = {"south": 38.82, "north": 39.40, "west": -94.784, "east": -94.344}
# Same STL neighborhood-search envelope as the continuous Missouri map; not a legal city boundary.
STL = {"south": 38.40, "north": 39.00, "west": -90.75, "east": -90.10}
MARKETS = {"kc": KC, "stl": STL}
COLUMNS = ["id", "mls", "a", "zip", "p", "bd", "ba", "sf", "lat", "lon", "zn", "av", "by", "fl", "tour", "model", "n", "unit", "z4", "x", "ph", "lk", "nr", "dt"]


def slim(v: Any) -> Any:
    return "" if v is None else int(v) if isinstance(v, float) and v.is_integer() else v


def export_feed(conn: sqlite3.Connection, features: List[Dict[str, Any]], manifest: Dict[str, Any], out_path: Path, places: List[Tuple[str, str, float, float]], market: str = 'kc') -> Tuple[int, List[str]]:
    """What the live Kansas City map reads: one short row a home. No owner names, no parcel numbers."""
    show = manifest.get("display") or {}
    if show.get("permitted") is not True or not str(show.get("credit") or "").strip() or not str(show.get("broker") or "").strip():
        raise PermissionError(
            'No feed written. manifest.json needs "display": {"permitted": true, "broker": "...", "credit": "..."}: '
            "the brokerage whose MLS agreement covers this site, and the credit line that MLS requires."
        )
    bounds = MARKETS[market]
    if market == "stl" and (manifest.get("market") != "stl" or show.get("game_map_permitted") is not True):
        raise PermissionError("No feed written. STL requires manifest market=stl and explicit display.game_map_permitted for this site and its 3D map.")
    homes = []
    shown: Dict[str, None] = {}
    photos_ok = show.get("photos_permitted") is True  # photos have their own copyright, apart from the listing facts
    today = datetime.date.today().isoformat()
    areas = [(*r[:8], polygons(json.loads(r[8]))) for r in conn.execute("SELECT * FROM overlays ORDER BY layer")]
    for f in features:
        p = f["properties"]
        if not (bounds["south"] <= p["lat"] < bounds["north"] and bounds["west"] <= p["lng"] < bounds["east"]):
            continue  # off the Kansas City map: still in the database and the GeoJSON
        pics = [list(r) for r in conn.execute("SELECT photo_id, label, inside FROM photos WHERE listing_key = ? ORDER BY position", (p["listing_key"],))] if photos_ok else []
        shown.update(dict.fromkeys(r[0] for r in pics))
        look = conn.execute("SELECT wall, roof FROM looks WHERE listing_key = ?", (p["listing_key"],)).fetchone() if photos_ok else None
        open_link = bool(p["license_type"]) and not re.search(r"private|restrict|internal|no.?display", p["license_type"], re.I)
        homes.append([slim(v) for v in (
            p["listing_key"], p["mls_number"], p["address"], p["postal_code"], p["price"], p["beds"], p["baths"], p["sqft"],
            round(p["lat"], 5), round(p["lng"], 5), p["zoning"], p["assessed_value"], p["listing_office"], p["floors"],
            p["tour_url"] if open_link else None, p["model_3d_url"] if open_link else None,
            ([] if approximate(p["dpv_status"], p["postal_match_confidence"]) else overlay_notes(areas, p["lat"], p["lng"]))
            + public_notes(records_for(conn, p["parcel_id"], p["address"], p["postal_code"]), today),
            p["unit"], p["zip4"], 1 if approximate(p["dpv_status"], p["postal_match_confidence"]) else 0, pics, [c or "" for c in look] if look and any(look) else None,
            nearest(places, p["lat"], p["lng"]), p["details"],
        )])
    updated = str(manifest.get("generated_at") or "") or datetime.datetime.now(datetime.timezone.utc).isoformat(timespec="seconds")
    feed = {"v": 1, "updated": updated, "broker": show["broker"].strip(), "credit": show["credit"].strip(), "sample": show.get("sample") is True, "c": COLUMNS, "homes": homes}
    if market == "stl":
        feed.update(market="stl", game_map_permitted=True, photos_permitted=photos_ok)
    out_path.write_text(json.dumps(feed, separators=(",", ":"), allow_nan=False), encoding="utf-8")
    if not photos_ok and conn.execute("SELECT 1 FROM photos").fetchone():
        print('[info] Photos held back: manifest.json needs "photos_permitted": true inside "display".')
    return len(homes), list(shown)


def main() -> None:
    ap = argparse.ArgumentParser(description="Load a market drop into SQLite and export the homes for sale.")
    ap.add_argument("zip_path", type=Path)
    ap.add_argument("db_path", type=Path, nargs="?", default=Path("real_estate.db"))
    ap.add_argument("out_geojson", type=Path, nargs="?", default=Path("for_sale_3d.geojson"))
    ap.add_argument("--feed", type=Path, help="also write the feed the Kansas City map reads")
    ap.add_argument("--market", choices=tuple(MARKETS), default="kc", help="separate market envelope; use a separate private database and output directory")
    ap.add_argument("--partial", action="store_true", help="this drop holds changes only; keep homes it does not list")
    a = ap.parse_args()

    if a.market == 'stl' and a.partial:
        sys.exit('[stop] STL requires a full market snapshot to remove opt-outs and sold properties.')
    conn = init_db(a.db_path)
    try:
        with zipfile.ZipFile(a.zip_path, "r") as zf:
            manifest = verify_manifest(zf)
            if a.market == "stl":
                show = manifest.get("display") or {}
                if manifest.get("market") != "stl" or show.get("permitted") is not True or show.get("game_map_permitted") is not True or not str(show.get("credit") or "").strip() or not str(show.get("broker") or "").strip():
                    raise PermissionError("No feed written. St. Louis requires express broker authorization for the 3D game map before any photos are fetched.")
            with conn:
                previous = conn.execute("SELECT market FROM market_scope").fetchone()
                legacy = not previous and conn.execute("SELECT 1 FROM listings LIMIT 1").fetchone()
                if (previous and previous[0] != a.market) or (legacy and a.market != "kc"):
                    raise ValueError("Use a separate database for each market. Existing market records were not changed.")
                conn.execute("INSERT OR IGNORE INTO market_scope VALUES (?)", (a.market,))
                n_parcels = load_parcels(conn, zf)
                n_listings, n_skipped, n_gone = load_listings(conn, zf, a.partial, a.market)
                n_media = load_media_3d(conn, zf)
                n_records = load_records(conn, zf)
                n_overlays = load_overlays(conn, zf)
                folder = a.db_path.parent / "photos"
                n_photos = load_photos(conn, zf, folder, (manifest.get("display") or {}).get("photos_permitted") is True)
                places = load_places(zf, a.db_path.parent / "places.json")

        features = export_geojson(conn, a.out_geojson)
        print(
            f"[done] parcels={n_parcels}, listings={n_listings} (skipped={n_skipped}, taken down={n_gone}), "
            f"media_3d={n_media}, records={n_records}, overlays={n_overlays}, photos={n_photos} -> exported {len(features)} homes for sale to {a.out_geojson}"
        )
        if a.feed:
            n, ids = export_feed(conn, features, manifest, a.feed, places, a.market)
            if not places:
                print("[info] No distances to schools, stores or hospitals: run places.py once and keep places.json next to the database.")
            files = export_photos(ids, folder, a.feed, a.market)
            print(f"[done] {n} homes in the map feed {a.feed}" + (f", {len(ids)} photos in {', '.join(f.name for f in files)}" if files else ""))
    except (PermissionError, FileNotFoundError, ValueError) as e:
        sys.exit(f"[stop] {e}")
    finally:
        conn.close()


if __name__ == "__main__":
    main()
