"""Planning-only aggregate EMS replay. No dispatch, live incident, individual or patient records."""
from collections import defaultdict
from collections.abc import Mapping

def _dataset(db, dataset_id, kind):
    row=db.execute("SELECT source_tag,kind,source_vintage FROM ems_datasets WHERE dataset_id=?", (dataset_id,)).fetchone()
    if not row or row[1]!=kind or row[0] not in ("SIM","HISTORICAL"):
        raise ValueError("separate SIM/HISTORICAL dataset required")
    # Earlier draft rows/reviews remain stored after exclusion but must not
    # contribute demand or route estimates, regardless of their source tag.
    if db.execute("SELECT 1 FROM ems_legacy_police_catalog_sources WHERE dataset_id=?", (dataset_id,)).fetchone():
        raise ValueError("KCPD 2023 police catalog is not an EMS model source")
    if not isinstance(row[2],str) or not row[2].strip():
        raise ValueError("documented source vintage required")
    if row[0]=="HISTORICAL" and kind in ("PARCEL_ROUTES","CELL_ROUTES"):
        if not db.execute("SELECT 1 FROM ems_current_route_reviews WHERE dataset_id=?", (dataset_id,)).fetchone():
            raise ValueError("current historical route reuse and model review required")
    return row[0],row[2]

def _require_r8(cell):
    # Structural precision check mirrors the additive SQLite triggers, not
    # full H3 topology validation or geocoding.
    if (not isinstance(cell,str) or len(cell)!=15 or not cell.startswith("88")
            or any(ch not in "0123456789abcdef" for ch in cell)
            or cell[9] not in "13579bdf" or cell[10:]!="fffff"):
        raise ValueError("resolution-8 cell encoding required")

def _route_model(seconds, version, model):
    if type(seconds) is not int or seconds < 0 or not isinstance(version,str) or not version.strip():
        raise ValueError("route requires nonnegative integer seconds and a documented model version")
    if model is not None and version != model:
        raise ValueError("mixed route model versions require separate datasets")
    return version

def coverage_bands(db, dataset_id, bands=(300,600,900)):
    """Per-station network travel estimate bands, NOT actual response times or polygons."""
    tag,vintage=_dataset(db,dataset_id,"PARCEL_ROUTES")
    if not bands or sorted(set(bands))!=list(bands) or any(type(v) is not int or v<=0 for v in bands):
        raise ValueError("strict ascending positive seconds")
    result=[]; model=None
    for p,s,d,row_tag,kind,facility_kind,version in db.execute(
        "SELECT r.parcel_id,r.station_id,r.drive_sec,r.source_tag,r.kind,f.kind,r.route_version "
        "FROM ems_parcel_routes r LEFT JOIN ems_facilities f ON f.facility_id=r.station_id "
        "WHERE r.dataset_id=? ORDER BY r.parcel_id,r.station_id",(dataset_id,)
    ):
        if row_tag!=tag or kind!="PARCEL_ROUTES" or facility_kind!="station":
            raise ValueError("parcel route provenance or facility mismatch")
        model=_route_model(d,version,model)
        result.append({"parcel_id":p,"station_id":s,"drive_sec_est":d,"band_upper_sec":next((b for b in bands if d<=b),None),"source_tag":"SIM","input_source":tag,"dataset_id":dataset_id,"source_vintage":vintage,"route_version":model})
    return result

def replay(db, waves_id, routes_id, station_capacity, hospital_capacity, *, traffic_factor=1.0, diverted=()):
    """Deterministic hourly batch accounting. Capacity means hypothetical calls/hour, not crew dispatch.

    Diversion is a fixed fictional condition across all hours, not actual hospital status.
    """
    wave_tag,wave_vintage=_dataset(db,waves_id,"CALL_WAVES")
    if wave_tag=="HISTORICAL":
        # Fail closed for legacy, revoked, or source-mismatched reviews.
        # Reapply the additive schema and explicitly re-review old sources.
        review=db.execute("SELECT 1 FROM ems_bound_wave_reviews WHERE dataset_id=?", (waves_id,)).fetchone()
        if not review:
            raise ValueError("current source-bound historical EMS review required")
    route_tag,route_vintage=_dataset(db,routes_id,"CELL_ROUTES")
    if type(traffic_factor) not in (int,float) or not 1<=traffic_factor<=5:
        raise ValueError("invalid traffic scenario")
    routes=defaultdict(lambda: [[],[]]); model=None
    for h,f,d,c,row_tag,kind,facility_kind,version in db.execute(
        "SELECT r.h3_r8,r.facility_id,r.direction,r.drive_sec,r.source_tag,r.kind,f.kind,r.route_version "
        "FROM ems_cell_routes r LEFT JOIN ems_facilities f ON f.facility_id=r.facility_id "
        "WHERE r.dataset_id=? ORDER BY r.h3_r8,r.facility_id",(routes_id,)
    ):
        expected_kind={"STATION_TO_CELL":"station","CELL_TO_HOSPITAL":"hospital"}.get(d)
        if (row_tag!=route_tag or kind!="CELL_ROUTES" or expected_kind is None
                or facility_kind!=expected_kind):
            raise ValueError("cell route provenance or facility mismatch")
        _require_r8(h)
        model=_route_model(c,version,model)
        routes[h][0 if d=="STATION_TO_CELL" else 1].append((c,f))
    facilities=dict(db.execute("SELECT facility_id,kind FROM ems_facilities"))
    def capacity_snapshot(cap, expected_kind):
        if not isinstance(cap,Mapping):
            raise ValueError("hypothetical hourly capacity must be a mapping")
        snapshot=dict(cap)
        if any(not isinstance(k,str) or not k.strip() or facilities.get(k)!=expected_kind
               or type(v) is not int or not 0<=v<=100000 for k,v in snapshot.items()):
            raise ValueError("invalid hypothetical hourly capacity or facility role")
        return snapshot
    station_capacity=capacity_snapshot(station_capacity,"station")
    hospital_capacity=capacity_snapshot(hospital_capacity,"hospital")
    if isinstance(diverted,(str,bytes)):
        raise ValueError("diversion must be an iterable of declared hospital IDs")
    try:
        diverted=tuple(diverted)
    except TypeError as exc:
        raise ValueError("diversion must be an iterable of declared hospital IDs") from exc
    if any(not isinstance(k,str) or k not in hospital_capacity for k in diverted):
        raise ValueError("diversion requires declared hospital IDs")
    diverted=frozenset(diverted)
    waves=defaultdict(list)
    for t,h,n,tag,kind,published in db.execute(
        "SELECT w.bucket_ms,w.h3_r8,w.call_count,w.source_tag,w.kind,d.published_at_ms "
        "FROM ems_call_waves w JOIN ems_datasets d USING(dataset_id) "
        "WHERE w.dataset_id=? ORDER BY w.bucket_ms,w.h3_r8",(waves_id,)
    ):
        # Older SQLite connections may have inserted mismatched rows with
        # foreign_keys disabled. Reject the entire dataset, not just the row.
        if tag != wave_tag or kind != "CALL_WAVES":
            raise ValueError("call-wave dataset provenance mismatch")
        _require_r8(h)
        if type(t) is not int or t < 0 or t % 3600000:
            raise ValueError("nonnegative whole-hour bucket required")
        if n is not None and (type(n) is not int or n < 0):
            raise ValueError("nonnegative integer aggregate count or suppression required")
        if wave_tag == "HISTORICAL" and (
            (n is not None and n < 10)
            or published < t + 3600000 + 604800000
        ):
            raise ValueError("historical call-wave privacy constraints not met")
        waves[t].append((h,n))
    result=[]
    for t,cells in sorted(waves.items()):
        stations=dict(station_capacity); hospitals={k:(0 if k in diverted else v) for k,v in hospital_capacity.items()}
        for cell,count in cells:
            base={"bucket_ms":t,"h3_r8":cell,"source_tag":"SIM","wave_source":wave_tag,"route_source":route_tag,"wave_dataset_id":waves_id,"route_dataset_id":routes_id,"wave_source_vintage":wave_vintage,"route_source_vintage":route_vintage,"route_version":model}
            if count is None:
                result.append({**base,"status":"SUPPRESSED_OR_UNKNOWN","demand":None,"modeled_served":None,"modeled_unserved":None,"mean_route_sec_est":None});continue
            station_routes,hospital_routes=routes[cell]
            pairs=sorted((sd+hd,s,h) for sd,s in station_routes for hd,h in hospital_routes)
            remaining=count; total=0
            for seconds,s,h in pairs:
                n=min(remaining,stations.get(s,0),hospitals.get(h,0))
                stations[s]=stations.get(s,0)-n;hospitals[h]=hospitals.get(h,0)-n
                remaining-=n;total+=n*seconds*traffic_factor
                if not remaining:break
            served=count-remaining
            result.append({**base,"status":"MODELED" if pairs else "NO_ROUTE","demand":count,"modeled_served":served,"modeled_unserved":remaining,"mean_route_sec_est":round(total/served) if served else None})
    return result


def replay_hourly_summary(db, waves_id, routes_id, station_capacity, hospital_capacity, *,
                          traffic_factor=1.0, diverted=()):
    """Aggregate the provided replay rows, omitting all geography/facility IDs.

    This is a SIM planning estimate, not measured citywide coverage. Unknown
    counts may compete for the same hypothetical slots, so known-only
    allocations are conditional (potentially optimistic) and a percentage
    for a partially withheld hour is not reported. Missing hours stay absent.
    All source, review, suppression and model checks run in replay first.
    """
    rows = replay(db, waves_id, routes_id, station_capacity, hospital_capacity,
                  traffic_factor=traffic_factor, diverted=diverted)
    hours = defaultdict(list)
    for row in rows:
        hours[row["bucket_ms"]].append(row)
    summary = []
    provenance = ("source_tag", "wave_source", "route_source", "wave_dataset_id",
                  "route_dataset_id", "wave_source_vintage", "route_source_vintage",
                  "route_version")
    for bucket, observed in sorted(hours.items()):
        known = [r for r in observed if r["demand"] is not None]
        withheld = len(known) != len(observed)
        if known:
            demand = sum(r["demand"] for r in known)
            served = sum(r["modeled_served"] for r in known)
            unserved = sum(r["modeled_unserved"] for r in known)
            # NO_ROUTE means the input model lacks at least one required leg,
            # not evidence of insufficient real-world response capacity.
            paired = [r for r in known if r["status"] == "MODELED"]
            with_pair = sum(r["demand"] for r in paired)
            without_pair = sum(r["demand"] for r in known if r["status"] == "NO_ROUTE")
            unserved_with_pair = sum(r["modeled_unserved"] for r in paired)
        else:
            demand = served = unserved = with_pair = without_pair = unserved_with_pair = None
        summary.append({
            **{field: observed[0][field] for field in provenance},
            "bucket_ms": bucket,
            "provided_demand_status": ("WITHHELD_OR_UNKNOWN_PRESENT" if withheld
                                       else "ALL_PROVIDED_COUNTS_KNOWN"),
            "estimate_scope": ("NO_KNOWN_COUNTS" if not known
                               else "KNOWN_COUNTS_ONLY_OMITS_UNKNOWN_COMPETITION" if withheld
                               else "ALL_PROVIDED_COUNTS_ONLY"),
            "coverage_scope": "PROVIDED_ROWS_ONLY_NOT_GEOGRAPHIC_COVERAGE",
            "capacity_model": "INDEPENDENT_HOURS_NO_CARRYOVER_FIXED_CELL_ORDER",
            "known_demand": demand,
            "modeled_served_known": served,
            "modeled_unserved_known": unserved,
            "known_demand_with_route_pair": with_pair,
            "known_demand_without_route_pair": without_pair,
            "modeled_unserved_with_route_pair": unserved_with_pair,
            "route_pair_demand_share_percent": (
                round(100 * with_pair / demand, 1) if not withheld and demand else None
            ),
            "within_modeled_capacity_percent": (
                round(100 * served / demand, 1) if not withheld and demand else None
            ),
        })
    return summary
