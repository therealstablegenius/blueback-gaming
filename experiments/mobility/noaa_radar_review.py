"""Offline WMS capabilities qualification, not a radar or forecast service.

Pinned public station metadata only; no HTTP client, image fetch, UI, location
input or gameplay integration. A capabilities time is not proof of the time of
a returned image (especially when nearestValue=1).
"""
from datetime import datetime, timezone
import math
import re
from urllib.parse import urlencode
from xml.etree import ElementTree as ET

ROOT = "https://opengeo.ncep.noaa.gov/geoserver/"
WMS = "{http://www.opengis.net/wms}"
SCOPES = {
    # CRS:84 lon/lat WGS84 degrees; fictional map review envelopes, not
    # municipal limits, operational weather coverage or player positions.
    "KEAX": (-94.85, 38.85, -94.20, 39.35),
    "KLSX": (-90.55, 38.38, -90.05, 38.90),
}
MAX_BYTES = 262_144
MAX_ELEMENTS = 4096
FRESH_S = 15 * 60
EXPIRE_S = 45 * 60
METADATA_AGE_S = 5 * 60
UTC = re.compile(r"\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z", re.ASCII)

def source_url(station):
    if station not in SCOPES:
        raise ValueError("station not approved for review")
    return ROOT + station.lower() + "/ows?request=GetCapabilities&service=wms&version=1.3.0"

def utc(text):
    if not isinstance(text, str) or not UTC.fullmatch(text):
        raise ValueError("time syntax")
    return datetime.fromisoformat(text[:-1] + "+00:00")

def iso(t):
    return t.isoformat(timespec="milliseconds").replace("+00:00", "Z")

def check(raw, *, station, source, received_at, now):
    """Return sanitized metadata, not weather data or an authorized request.

    received_at is a trusted local UTC receipt timestamp; now is delivery
    clock. The supplied source must be the exact successful HTTPS endpoint;
    callers must separately validate status/media type/redirect and byte cap.
    """
    out = {"state": "UNAVAILABLE", "reason": None,
           "sourceClass": "RADAR_CAPABILITIES_METADATA_ONLY",
           "station": station if isinstance(station, str) and station in SCOPES else None,
           "advertisedTime": None, "advertisedAgeSeconds": None,
           "nearestValue": None, "candidateRequest": None,
           "imageTimestampVerified": False, "publicDisplayEligible": False}
    def reject(reason):
        return {**out, "reason": reason}
    if out["station"] is None or source != source_url(station):
        return reject("fixed source required")
    try:
        receipt, current = utc(received_at), utc(now)
    except (ValueError, TypeError):
        return reject("invalid clock")
    age = (current - receipt).total_seconds()
    if age < 0 or age > METADATA_AGE_S:
        return reject("stale metadata receipt or clock rollback")
    if not isinstance(raw, bytes) or not (0 < len(raw) <= MAX_BYTES):
        return reject("invalid body size")
    try:
        # Strict UTF-8 plus no entity or doctype declarations. Do not load
        # external DTDs/XSDs, schemaLocation, XLinks or advertised URLs.
        xml = raw.decode("utf-8", errors="strict")
        if "\x00" in xml or re.search(r"<!\s*(?:DOCTYPE|ENTITY)", xml, re.I):
            return reject("prohibited XML declaration")
        root = ET.fromstring(xml)
    except (UnicodeError, ET.ParseError, ValueError):
        return reject("malformed XML")
    if sum(1 for _ in root.iter()) > MAX_ELEMENTS:
        return reject("too many elements")
    if root.tag != WMS+"WMS_Capabilities" or root.get("version") != "1.3.0":
        return reject("not WMS 1.3.0 capabilities")
    capability = root.findall(WMS+"Capability")
    if len(capability) != 1:
        return reject("missing or ambiguous capability")
    cap = capability[0]
    target = station.lower()+"_sr_bref"
    layers = [l for l in cap.iter(WMS+"Layer") if l.findtext(WMS+"Name")==target]
    if len(layers) != 1:
        return reject("missing or ambiguous reflectivity layer")
    layer=layers[0]
    if len(layer.findall(WMS+"Name"))!=1:
        return reject("ambiguous layer name")
    if "image/png" not in [f.text for f in cap.findall(WMS+"Request/"+WMS+"GetMap/"+WMS+"Format")]:
        return reject("PNG not advertised")
    if "CRS:84" not in [c.text for c in layer.findall(WMS+"CRS")]:
        return reject("explicit CRS:84 required")
    boxes=[b for b in layer.findall(WMS+"BoundingBox") if b.get("CRS")=="CRS:84"]
    try:
        if len(boxes)!=1:
            raise ValueError()
        a,b,c,d=(float(boxes[0].get(k)) for k in ("minx","miny","maxx","maxy"))
        x0,y0,x1,y1=SCOPES[station]
        if not all(math.isfinite(n) for n in (a,b,c,d)) or not (-180<=a<=x0<x1<=c<=180 and -90<=b<=y0<y1<=d<=90):
            raise ValueError()
    except (ValueError,TypeError):
        return reject("scope outside advertised CRS:84 envelope")
    dims=[d for d in layer.findall(WMS+"Dimension") if d.get("name")=="time"]
    if len(dims)!=1 or dims[0].get("units")!="ISO8601":
        return reject("missing or ambiguous time dimension")
    dim=dims[0]
    nearest=dim.get("nearestValue")
    if nearest not in ("0","1"):
        return reject("unknown nearest-value policy")
    # Only explicit timestamp lists; reject interval/current expressions,
    # duplicate or unordered values, missing/default mismatches and future times.
    tokens=(dim.text or "").split(",")
    if not 1<=len(tokens)<=256 or len(dim)!=0:
        return reject("unbounded or nested time dimension")
    try:
        times=[utc(t.strip()) for t in tokens]
        default=utc(dim.get("default"))
    except (ValueError,TypeError):
        return reject("non-explicit or invalid advertised time")
    if any(a>=b for a,b in zip(times,times[1:])) or times[-1]!=default or default>receipt:
        return reject("ambiguous, future or non-latest default")
    elapsed=(current-default).total_seconds()
    if elapsed>EXPIRE_S:
        return reject("advertised frame expired")
    fresh=elapsed<=FRESH_S
    result={**out,"state":"FRESH_METADATA_REVIEW" if fresh else "DELAYED_METADATA_REVIEW",
            "advertisedTime":iso(default),"advertisedAgeSeconds":round(elapsed,3),
            "nearestValue":nearest=="1",
            "reason":"image time not independently verified"}
    if fresh:
        # Fixed endpoint, exact layer, explicit TIME and fixed lon/lat envelope.
        # NOT fetched or accepted for display; the provider may choose nearest.
        query={"SERVICE":"WMS","VERSION":"1.3.0","REQUEST":"GetMap",
               "LAYERS":target,"STYLES":"","CRS":"CRS:84",
               "BBOX":",".join(map(str,SCOPES[station])),"WIDTH":"512","HEIGHT":"512",
               "FORMAT":"image/png","TRANSPARENT":"TRUE","TIME":iso(default)}
        result["candidateRequest"]=ROOT+station.lower()+"/ows?"+urlencode(query)
    return result
