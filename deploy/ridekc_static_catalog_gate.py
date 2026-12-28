"""Fixed KCATA public static bus-package diagnostic; no runtime, network or live-track output."""
import argparse
import collections
import csv
import datetime as dt
import hashlib
import io
import json
import pathlib
import re
import zipfile

MAX_ARCHIVE = 20_000_000
MAX_EXPANDED = 30_000_000
MAX_ROWS = 300_000
REQUIRED = {"agency.txt", "feed_info.txt", "calendar.txt", "routes.txt",
            "trips.txt", "stops.txt", "stop_times.txt", "shapes.txt"}
WEEKDAYS = ("monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday")
PUBLISHER = "Kansas City Area Transportation Authority"
SOURCE = "https://ridekc.org/static-gtfs"


class Rejected(ValueError):
    """A fixed-profile package needs review. Never expose raw offending rows."""


def require(condition, code):
    if not condition:
        raise Rejected(code)


def date(value):
    require(isinstance(value, str) and re.fullmatch(r"[0-9]{8}", value), "date")
    try:
        return dt.date(int(value[:4]), int(value[4:6]), int(value[6:]))
    except ValueError as exc:
        raise Rejected("date") from exc


def ids(rows, field):
    keys = {r[field] for r in rows}
    require(all(k and k == k.strip() for k in keys) and len(keys) == len(rows),
            "duplicate-or-empty-id")
    return keys


def clock(value):
    # This publisher pads single-digit hours with a leading space.
    m = re.fullmatch(r"([0-9]{1,2}):([0-9]{2}):([0-9]{2})", value.strip())
    require(m is not None, "clock")
    h, minute, sec = map(int, m.groups())
    require(h < 48 and minute < 60 and sec < 60, "clock-range")
    return h * 3600 + minute * 60 + sec


def sequence(value):
    require(bool(re.fullmatch(r"[0-9]{1,9}", value)), "sequence")
    return int(value)


def read_rows(z, filename, required_fields):
    with z.open(filename) as raw, io.TextIOWrapper(raw, encoding="utf-8-sig", newline="") as f:
        reader = csv.DictReader(f, strict=True)
        header = reader.fieldnames or []
        require(len(header) == len(set(header)) and set(required_fields) <= set(header),
                "columns")
        rows = []
        for i, r in enumerate(reader):
            require(i < MAX_ROWS and None not in r and all(v is not None for v in r.values()),
                    "row-limit-or-shape")
            rows.append(r)
        require(bool(rows), "empty-table")
        return rows


def qualified_catalog(blob, query_date):
    """Only aggregate static inventory. Query date is a validated local service-calendar
    date, not an inferred current instant. No trip/position/timing generation or active rail."""
    as_of = date(query_date)
    require(isinstance(blob, bytes) and 0 < len(blob) <= MAX_ARCHIVE, "archive-size")
    try:
        with zipfile.ZipFile(io.BytesIO(blob)) as z:
            members = z.infolist()
            # Current provider has no calendar_dates or frequencies; changes require
            # review rather than silently discarding exceptions or interpolating trips.
            require(len(members) == len(REQUIRED) and {m.filename for m in members} == REQUIRED,
                    "unexpected-profile")
            require(sum(m.file_size for m in members) <= MAX_EXPANDED and
                    all(not m.flag_bits & 1 and not m.is_dir() and
                        m.compress_type in (zipfile.ZIP_STORED, zipfile.ZIP_DEFLATED)
                        for m in members), "archive-member")
            a = read_rows(z, "agency.txt", ("agency_id", "agency_name", "agency_timezone"))
            f = read_rows(z, "feed_info.txt", ("feed_publisher_name", "feed_start_date",
                                               "feed_end_date", "feed_version"))
            c = read_rows(z, "calendar.txt", ("service_id", "start_date", "end_date", *WEEKDAYS))
            r = read_rows(z, "routes.txt", ("route_id", "agency_id", "route_type", "route_short_name"))
            t = read_rows(z, "trips.txt", ("route_id", "service_id", "trip_id", "shape_id"))
            s = read_rows(z, "stops.txt", ("stop_id",))
            h = read_rows(z, "shapes.txt", ("shape_id", "shape_pt_sequence"))
            st = read_rows(z, "stop_times.txt", ("trip_id", "stop_id", "stop_sequence",
                                                 "arrival_time", "departure_time"))
    except (zipfile.BadZipFile, UnicodeError, OSError, csv.Error, RuntimeError, NotImplementedError) as exc:
        raise Rejected("archive-or-csv") from exc
    require(len(a) == 1 and a[0]["agency_id"] == "KCATA" and a[0]["agency_name"] == PUBLISHER
            and a[0]["agency_timezone"] == "America/Chicago", "agency")
    require(len(f) == 1 and f[0]["feed_publisher_name"] == PUBLISHER and
            bool(re.fullmatch(r"[A-Za-z0-9_.-]{1,80}", f[0]["feed_version"])), "publisher")
    start, end = date(f[0]["feed_start_date"]), date(f[0]["feed_end_date"])
    require(start <= end and (end - start).days <= 366, "feed-range")
    services = ids(c, "service_id")
    dates = {}
    for row in c:
        lo, hi = date(row["start_date"]), date(row["end_date"])
        require(start <= lo <= hi <= end and all(row[d] in ("0", "1") for d in WEEKDAYS)
                and any(row[d] == "1" for d in WEEKDAYS), "calendar")
        dates[row["service_id"]] = (lo, hi)
    route_ids, trip_ids, stop_ids = ids(r, "route_id"), ids(t, "trip_id"), ids(s, "stop_id")
    # Reviewed scope is bus only: another mode cannot accidentally authorize streetcar.
    require(all(row["route_type"] == "3" and row["agency_id"] == "KCATA" for row in r),
            "mode-or-agency")
    shapes = set()
    shape_points = set()
    for row in h:
        key = row["shape_id"]
        pair = (key, sequence(row["shape_pt_sequence"]))
        require(bool(key) and pair not in shape_points, "shape-key")
        shapes.add(key)
        shape_points.add(pair)
    require(all(row["route_id"] in route_ids and row["service_id"] in services
                and row["shape_id"] in shapes for row in t), "trip-reference")
    by_trip = collections.defaultdict(list)
    for row in st:
        require(row["trip_id"] in trip_ids and row["stop_id"] in stop_ids, "stop-time-reference")
        arrival, departure = clock(row["arrival_time"]), clock(row["departure_time"])
        require(arrival <= departure, "stop-time-order")
        by_trip[row["trip_id"]].append((sequence(row["stop_sequence"]), arrival, departure))
    require(set(by_trip) == trip_ids, "missing-stop-times")
    for values in by_trip.values():
        values.sort()
        require(len(values) >= 2, "too-few-stops")
        for previous, current in zip(values, values[1:]):
            require(previous[0] < current[0] and previous[2] <= current[1], "trip-stop-order")
    if as_of < start:
        coverage = "FUTURE_ONLY"
    elif as_of > end:
        coverage = "EXPIRED"
    elif not any(lo <= as_of <= hi for lo, hi in dates.values()):
        coverage = "NO_CALENDAR_RANGE"
    else:
        coverage = "DATE_RANGE_COVERED"
    # Calendar-range only: not a service-day scheduler and never evidence that buses ran.
    return {"publisher": PUBLISHER, "sourceUrl": SOURCE, "sourceClass": "STATIC_SCHEDULE",
            "sha256": hashlib.sha256(blob).hexdigest(), "feedVersion": f[0]["feed_version"],
            "feedStart": start.isoformat(), "feedEnd": end.isoformat(),
            "queryDate": as_of.isoformat(), "coverage": coverage,
            "catalogBusRoutes": len(route_ids), "catalogRailRoutes": 0,
            "catalogTrips": len(trip_ids), "catalogStops": len(stop_ids),
            "catalogStopTimes": len(st), "catalogShapes": len(shapes),
            "calendarRows": len(c),
            "airportBusRoute229Listed": any(row["route_short_name"] == "229" for row in r),
            "observedPositions": 0, "productionAdmitted": False,
            "scheduleImportApproved": False, "observedAt": None}


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("archive", type=pathlib.Path)
    p.add_argument("--date", required=True, help="Explicit YYYYMMDD, local KC calendar date")
    args = p.parse_args()
    try:
        with args.archive.open("rb") as f:
            result = qualified_catalog(f.read(MAX_ARCHIVE + 1), args.date)
    except (Rejected, OSError) as exc:
        print(json.dumps({"status": "REJECTED", "reason": str(exc) if isinstance(exc, Rejected)
                          else "file-unavailable", "productionAdmitted": False}))
        return 1
    print(json.dumps(result, indent=2, sort_keys=True))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
