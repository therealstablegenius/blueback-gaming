"""Writes a pretend market_drop.zip for tests. Every listing is made up and says SAMPLE; none of these homes is known to be for sale."""
import csv, hashlib, io, json, sys, zipfile

H = "listing_key mls_number status price beds baths sqft address postal_code parcel_id lat lng updated_at listing_office unit zip4 dpv_status rdi_type postal_match_confidence".split()
R = [
    ["S-1", "SAMPLE-1", "Active", "$185,000", 3, 1.5, "1,420", "SAMPLE 2701 Prospect Ave", "64128", "29-440-01", 39.07677, -94.55227, "2026-12-24", "Sample Realty, not a real broker"],
    ["S-2", "SAMPLE-2", "ACTIVE", 92500, 2, 1, 980, 'SAMPLE 2715 Prospect Ave,\nrear house', "64128", "29 440 02", 39.07640, -94.55230, "2026-12-24", "Sample Realty, not a real broker"],
    ["S-3", "SAMPLE-3", "active", 240000, 4, 2, 2100, "SAMPLE 2700 Montgall Ave", "64128", "", 39.07690, -94.55110, "2026-12-23", ""],
    ["S-4", "SAMPLE-4", "Sold", 150000, 3, 1, 1200, "SAMPLE 2720 Montgall Ave", "64128", "", 39.07620, -94.55110, "2026-12-01", ""],
    ["S-5", "SAMPLE-5", "Active", "nan", 3, 1, 1200, "SAMPLE 100 Nowhere St", "64128", "", "nan", "", "2026-12-01", ""],
    ["S-6", "SAMPLE-6", "Active", "nan", "", "", "", "SAMPLE E 18th St", "64108", "", 39.09123, -94.56336, "2026-12-22", "", "2B", "1234", "D", "Residential", 0.55],
    ["S-7", "SAMPLE-7", "Active", 1, "", "", "", "PO Box 44", "64108", "", 39.09, -94.56, "2026-12-22", ""],
]
M = [["listing_key", "parcel_id", "tour_url", "model_3d_url", "height_m", "floors", "license_type"],
     ["S-1", "", "https://example.com/tour", "javascript:alert(1)", 7.4, 2, "public display"], ["S-3", "", "https://example.com/held", "", "", 2, ""]]

C = ["layer,book_page,apn,address,postal_code,summary,expires,source_agency,source_ref,doc_date,ocr_confidence,verified_bool".split(","),
     ["historic", "", "29-440-01", "", "", "SAMPLE exterior changes need review", "", "Sample preservation office", "", "2026-03-01", "", "true"],
     ["plat", "B12 P40", "", "SAMPLE 2701 Prospect Avenue", "64128", "SAMPLE plat, lot 4", "", "Sample recorder", "B12/P40", "1911-05-02", 0.91, "yes"],
     ["easement", "B12 P40", "", "", "", "SAMPLE ten foot rear easement", "", "Sample recorder", "", "1911-05-02", 0.97, "true"],
     ["soil", "", "2944001", "", "", "SAMPLE unchecked scan", "", "Sample agency", "", "2020-01-01", 0.99, "false"],
     ["tax_abatement", "", "2944001", "", "", "SAMPLE ended abatement", "2020-12-31", "Sample agency", "", "2010-01-01", "", "true"],
     ["probate", "", "2944001", "", "", "SAMPLE estate matter", "", "Sample court", "", "2026-01-01", "", "true"],
     ["gossip", "", "2944001", "", "", "SAMPLE", "", "Nobody", "", "2026-01-01", "", "true"]]

_box = lambda a, b, c, d: [[a, b], [c, b], [c, d], [a, d], [a, b]]
# A flood zone around the first two homes with a hole over the second, and one feature with no source.
OV = {"type": "FeatureCollection", "features": [
    {"type": "Feature", "properties": {"layer": "flood", "summary": "SAMPLE Zone AE at the listing point", "source_agency": "Sample flood map", "source_vintage": "2025-06-01"},
     "geometry": {"type": "Polygon", "coordinates": [_box(-94.5530, 39.0760, -94.5520, 39.0770), _box(-94.5524, 39.0763, -94.5522, 39.0765)]}},
    {"type": "Feature", "properties": {"layer": "flood", "summary": "no source"}, "geometry": {"type": "Polygon", "coordinates": [_box(-95, 39, -94, 40)]}}]}


def lot(pid, lat, lon, zoning):
    a, b = 0.00012, 0.00018
    return {"type": "Feature", "properties": {"parcel_id": pid, "zoning": zoning, "assessed_value": 21000},
            "geometry": {"type": "Polygon", "coordinates": [[[lon - b, lat - a], [lon + b, lat - a], [lon + b, lat + a], [lon - b, lat + a], [lon - b, lat - a]]]}}


def table(rows):
    s = io.StringIO(newline=""); csv.writer(s).writerows(rows); return s.getvalue().encode()


def build(path, permitted=True, rows=R):
    files = {"listings.csv": table([H, *rows]), "media_and_3d.csv": table(M), "records.csv": table(C), "overlays.geojson": json.dumps(OV).encode(),
             "parcels.geojson": json.dumps({"type": "FeatureCollection", "features": [lot("2944001", 39.07677, -94.55227, "R-1.5"), lot("2944002", 39.0764, -94.5523, "R-1.5")]}).encode()}
    man = {"generated_at": "2026-12-25T12:00:00Z", "checksums": {k: hashlib.sha256(v).hexdigest() for k, v in files.items()}}
    if permitted:
        man["display"] = {"permitted": True, "sample": True, "broker": "Sample Realty, not a real broker", "credit": "SAMPLE DATA. These homes are not for sale."}
    with zipfile.ZipFile(path, "w", zipfile.ZIP_DEFLATED) as z:
        for k, v in files.items(): z.writestr(k, v)
        z.writestr("manifest.json", json.dumps(man))


if __name__ == "__main__":
    build(sys.argv[1] if len(sys.argv) > 1 else "market_drop.zip")
