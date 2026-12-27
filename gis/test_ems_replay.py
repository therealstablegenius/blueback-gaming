import sqlite3
from pathlib import Path
from ems_replay import coverage_bands,replay
db=sqlite3.connect(":memory:")
for filename in ("ems_context.sql","ems_replay.sql","ems_replay.sql"):
    db.executescript(Path(__file__).with_name(filename).read_text())
for id,kind in (("s","station"),("h","hospital"),("h2","hospital")):
    db.execute("INSERT INTO ems_facilities VALUES(?,?,?,?,?,?,?,?)",(id,"Example",kind,39.1,-94.5,"8928308280fffff","https://example.test","2026-12-25"))
for id,kind in (("r","CELL_ROUTES"),("p","PARCEL_ROUTES"),("w","CALL_WAVES")):
    db.execute("INSERT INTO ems_datasets VALUES(?,?,?,?,?,?,?,?)",(id,"SIM",kind,"SYNTHETIC",None,"2026-12-25",900000000,None))
cell="8828308281fffff"; cell2="8828308283fffff"
db.execute("INSERT INTO ems_parcel_routes VALUES(?,?,?,?,?,?,?)",("p","SIM","PARCEL_ROUTES","parcel","s","fixture",350))
assert coverage_bands(db,"p")[0]["band_upper_sec"]==600
for f,d,t in (("s","STATION_TO_CELL",100),("h","CELL_TO_HOSPITAL",200),("h2","CELL_TO_HOSPITAL",400)):
    db.execute("INSERT INTO ems_cell_routes VALUES(?,?,?,?,?,?,?,?)",("r","SIM","CELL_ROUTES",cell,f,d,t,"fixture"))
db.execute("INSERT INTO ems_call_waves VALUES(?,?,?,?,?,?)",("w","SIM","CALL_WAVES",cell,0,20))
db.execute("INSERT INTO ems_call_waves VALUES(?,?,?,?,?,?)",("w","SIM","CALL_WAVES",cell2,0,None))
base=replay(db,"w","r",{"s":15},{"h":10,"h2":20})
assert base[0]["modeled_served"]==15 and base[0]["modeled_unserved"]==5
assert base[1]["demand"] is None and base[1]["modeled_unserved"] is None
divert=replay(db,"w","r",{"s":15},{"h":10,"h2":20},traffic_factor=2,diverted=("h",))
assert divert[0]["mean_route_sec_est"]==1000
db.execute("INSERT INTO ems_datasets VALUES(?,?,?,?,?,?,?,?)",("hist","HISTORICAL","CALL_WAVES","AGENCY_AGGREGATE","https://example.test","2026-12-25",900000000,None))
def reject_sql(sql,args):
    try:
        db.execute(sql,args)
        raise AssertionError("unsafe input admitted")
    except sqlite3.IntegrityError:pass
review_sql="INSERT INTO ems_wave_source_reviews VALUES(?,?,?,?,?,?)"
wave_sql="INSERT INTO ems_call_waves VALUES(?,?,?,?,?,?)"
reject_sql(wave_sql,("hist","HISTORICAL","CALL_WAVES",cell,0,10))
try:
    replay(db,"hist","r",{},{});raise AssertionError("unreviewed source admitted")
except ValueError:pass
for source_id,url in (("police","https://data.kcmo.org/dataset/911-Calls-For-Service/4cef-rqti"),
                      ("fire-stations","https://data.kcmo.org/Public-Safety/Fire-Stations/H3F8-CPR4")):
    db.execute("INSERT INTO ems_datasets VALUES(?,?,?,?,?,?,?,?)",(source_id,"HISTORICAL","CALL_WAVES","AGENCY_AGGREGATE",url,"2026-12-25",900000000,None))
    reject_sql(review_sql,(source_id,"EMS","EMS_AGGREGATE","fixture-reuse","fixture-aggregate","2026-12-25"))
reject_sql(review_sql,("hist","POLICE","EMS_AGGREGATE","fixture-reuse","fixture-aggregate","2026-12-25"))
reject_sql(review_sql,("hist","EMS","EMS_AGGREGATE"," ","fixture-aggregate","2026-12-25"))
reject_sql(review_sql,("hist","EMS","EMS_AGGREGATE","fixture-reuse","\t\n","2026-12-25"))
reject_sql(review_sql,("hist","EMS","EMS_AGGREGATE","fixture-reuse","fixture-aggregate","bad date"))
# Clock/provenance boundaries: a future publication cannot be backdated into
# historical demand, and review cannot predate the publication or lie in the future.
today,tomorrow,future_ms=db.execute("SELECT date('now'),date('now','+1 day'),(CAST(strftime('%s','now') AS INTEGER)+86400)*1000").fetchone()
for source_id,vintage,published in (("future","fixture",future_ms),("undated"," \t",900000000)):
    db.execute("INSERT INTO ems_datasets VALUES(?,?,?,?,?,?,?,?)",(source_id,"HISTORICAL","CALL_WAVES","AGENCY_AGGREGATE","https://example.test/fixture",vintage,published,None))
    reject_sql(review_sql,(source_id,"EMS","EMS_AGGREGATE","fixture-reuse","fixture-aggregate",today))
for invalid_date in (tomorrow,"1970-01-01","2024-02-30"):
    reject_sql(review_sql,("hist","EMS","EMS_AGGREGATE","fixture-reuse","fixture-aggregate",invalid_date))
db.execute(review_sql,("hist","EMS","EMS_AGGREGATE","fixture-reuse","fixture-aggregate",today))
for count,t in ((5,0),(10,900000000)):
    try:
        db.execute("INSERT INTO ems_call_waves VALUES(?,?,?,?,?,?)",("hist","HISTORICAL","CALL_WAVES",cell,t,count))
        raise AssertionError("unsafe input admitted")
    except sqlite3.IntegrityError:pass
db.execute(wave_sql,("hist","HISTORICAL","CALL_WAVES",cell,0,10))
reviewed=replay(db,"hist","r",{"s":10},{"h":10})
assert reviewed[0]["source_tag"]=="SIM" and reviewed[0]["wave_source"]=="HISTORICAL"
assert reviewed[0]["modeled_served"]==10
# Revocation blocks previously stored rows from replay without erasing them.
db.execute("DELETE FROM ems_wave_source_reviews WHERE dataset_id='hist'")
assert db.execute("SELECT count(*) FROM ems_call_waves WHERE dataset_id='hist'").fetchone()[0]==1
try:
    replay(db,"hist","r",{},{});raise AssertionError("unreviewed legacy/revoked rows admitted")
except ValueError:pass
reject_sql(wave_sql,("hist","HISTORICAL","CALL_WAVES",cell2,0,10))
db.execute("INSERT INTO ems_datasets VALUES(?,?,?,?,?,?,?,?)",("live","AUTHORIZED_LIVE","CITY_AGGREGATE","AUTHORIZED_TELEMETRY","https://example.test","2026-12-25",0,"test-authorization"))
try:
    replay(db,"live","r",{},{});raise AssertionError("live mixed into replay")
except ValueError:pass
# Reapply the new migration over a pre-review schema containing a legacy row.
legacy=sqlite3.connect(":memory:")
legacy.executescript(Path(__file__).with_name("ems_context.sql").read_text())
full_sql=Path(__file__).with_name("ems_replay.sql").read_text()
legacy.executescript(full_sql.split("-- Human-reviewed licensing/reuse",1)[0])
legacy.execute("INSERT INTO ems_datasets VALUES(?,?,?,?,?,?,?,?)",("legacy","HISTORICAL","CALL_WAVES","AGENCY_AGGREGATE","https://example.test/legacy","2026-12-25",900000000,None))
legacy.execute("INSERT INTO ems_datasets VALUES(?,?,?,?,?,?,?,?)",("legacy-r","SIM","CELL_ROUTES","SYNTHETIC",None,"2026-12-25",900000000,None))
legacy.execute(wave_sql,("legacy","HISTORICAL","CALL_WAVES",cell,0,10))
legacy.executescript(full_sql)
legacy.executescript(full_sql)
assert legacy.execute("SELECT count(*) FROM ems_call_waves").fetchone()[0]==1
try:
    replay(legacy,"legacy","legacy-r",{},{});raise AssertionError("legacy unreviewed source admitted")
except ValueError:pass
old_review=sqlite3.connect(":memory:")
old_review.executescript(Path(__file__).with_name("ems_context.sql").read_text())
old_review.executescript(full_sql.split("-- Review dates must reflect",1)[0])
old_review.execute("INSERT INTO ems_datasets VALUES(?,?,?,?,?,?,?,?)",("future-reviewed","HISTORICAL","CALL_WAVES","AGENCY_AGGREGATE","https://example.test/future","fixture",future_ms,None))
old_review.execute("INSERT INTO ems_datasets VALUES(?,?,?,?,?,?,?,?)",("fixture-r","SIM","CELL_ROUTES","SYNTHETIC",None,"fixture",0,None))
old_review.execute(review_sql,("future-reviewed","EMS","EMS_AGGREGATE","fixture-reuse","fixture-aggregate",today))
old_review.execute(wave_sql,("future-reviewed","HISTORICAL","CALL_WAVES",cell,0,10))
old_review.executescript(full_sql)
old_review.executescript(full_sql)
assert old_review.execute("SELECT count(*) FROM ems_call_waves WHERE dataset_id='future-reviewed'").fetchone()[0]==1
try:
    replay(old_review,"future-reviewed","fixture-r",{},{});raise AssertionError("future-dated legacy source admitted")
except ValueError:pass
try:
    old_review.execute(wave_sql,("future-reviewed","HISTORICAL","CALL_WAVES",cell2,0,10))
    raise AssertionError("future-dated legacy source extended")
except sqlite3.IntegrityError:pass
print("EMS replay: source review, clock validity, provenance separation, suppression, coverage bands, staffing, diversion and congestion passed")


# Connection-local FK enforcement: an old writer could bypass historical
# privacy triggers by storing a SIM-tagged row under a reviewed dataset ID.
# Reapplying the migration refuses new mismatches and replay rejects old ones,
# including datasets containing both valid reviewed rows and mismatches.
mismatch=sqlite3.connect(":memory:")
mismatch.executescript(Path(__file__).with_name("ems_context.sql").read_text())
mismatch.executescript(full_sql.split("-- Foreign-key enforcement is connection-local",1)[0])
mismatch.execute("INSERT INTO ems_datasets VALUES(?,?,?,?,?,?,?,?)",("hist","HISTORICAL","CALL_WAVES","AGENCY_AGGREGATE","https://example.test/fixture","fixture",900000000,None))
mismatch.execute("INSERT INTO ems_datasets VALUES(?,?,?,?,?,?,?,?)",("r","SIM","CELL_ROUTES","SYNTHETIC",None,"fixture",0,None))
mismatch.execute(review_sql,("hist","EMS","EMS_AGGREGATE","fixture-reuse","fixture-aggregate",today))
mismatch.execute(wave_sql,("hist","HISTORICAL","CALL_WAVES",cell,0,10))
mismatch.commit()
mismatch.execute("PRAGMA foreign_keys=OFF")
assert mismatch.execute("PRAGMA foreign_keys").fetchone()[0] == 0
mismatch.execute(wave_sql,("hist","SIM","CALL_WAVES",cell2,0,1))
mismatch.commit()
mismatch.executescript(full_sql)
mismatch.executescript(full_sql)
assert mismatch.execute("SELECT count(*) FROM ems_call_waves").fetchone()[0]==2
try:
    replay(mismatch,"hist","r",{},{});raise AssertionError("mismatched legacy source was replayed")
except ValueError as err:
    assert str(err)=="call-wave dataset provenance mismatch"
mismatch.execute("PRAGMA foreign_keys=OFF")
assert mismatch.execute("PRAGMA foreign_keys").fetchone()[0]==0
for row in (("hist","SIM","CALL_WAVES",cell2,3600000,2),
            ("r","SIM","CALL_WAVES",cell,0,3),
            ("absent","SIM","CALL_WAVES",cell,0,1)):
    try:
        mismatch.execute(wave_sql,row);raise AssertionError("mismatched wave was accepted")
    except sqlite3.IntegrityError as err:
        assert "provenance" in str(err)
# Rejection is dataset-local; a separate safe fixture can still replay.
mismatch.execute("INSERT INTO ems_datasets VALUES(?,?,?,?,?,?,?,?)",("safe","SIM","CALL_WAVES","SYNTHETIC",None,"fixture",0,None))
mismatch.execute(wave_sql,("safe","SIM","CALL_WAVES",cell,0,1))
assert replay(mismatch,"safe","r",{}, {})[0]["demand"]==1
print("EMS replay: mismatched legacy wave refused; independent synthetic replay preserved")
# Simulate old data written before equivalent constraints existed; historical
# tags alone must not make a small or premature bucket eligible for output.
for invalid_count,invalid_bucket in ((1,0),(10,864000000)):
    invalid=sqlite3.connect(":memory:")
    invalid.executescript(Path(__file__).with_name("ems_context.sql").read_text())
    invalid.executescript(full_sql.split("-- Human-reviewed licensing/reuse",1)[0])
    invalid.execute("INSERT INTO ems_datasets VALUES(?,?,?,?,?,?,?,?)",("hist","HISTORICAL","CALL_WAVES","AGENCY_AGGREGATE","https://example.test/fixture","fixture",900000000,None))
    invalid.execute("INSERT INTO ems_datasets VALUES(?,?,?,?,?,?,?,?)",("r","SIM","CELL_ROUTES","SYNTHETIC",None,"fixture",0,None))
    # Test fixture represents a pre-validation import; do not use on real data.
    invalid.execute("DROP TRIGGER ems_wave_delay_insert")
    invalid.execute("PRAGMA ignore_check_constraints=ON")
    invalid.execute(wave_sql,("hist","HISTORICAL","CALL_WAVES",cell,invalid_bucket,invalid_count))
    invalid.execute("PRAGMA ignore_check_constraints=OFF")
    invalid.commit()
    invalid.executescript(full_sql)
    invalid.execute(review_sql,("hist","EMS","EMS_AGGREGATE","fixture-reuse","fixture-aggregate",today))
    try:
        replay(invalid,"hist","r",{},{});raise AssertionError("legacy privacy check bypassed")
    except ValueError as err:
        assert str(err)=="historical call-wave privacy constraints not met"
    assert invalid.execute("SELECT count(*) FROM ems_call_waves").fetchone()[0]==1
print("EMS replay: legacy unsuppressed or immature historical rows refused")

# Route provenance is independently enforced even on a connection with
# foreign keys disabled; bad legacy routes must not produce coverage estimates.
route_db=sqlite3.connect(":memory:")
route_db.executescript(Path(__file__).with_name("ems_context.sql").read_text())
route_db.executescript(full_sql.split("-- Route provenance is connection-local",1)[0])
for facility,kind in (("s","station"),("h","hospital"),("gone","station")):
    route_db.execute("INSERT INTO ems_facilities VALUES(?,?,?,?,?,?,?,?)",
                     (facility,"Fixture",kind,39.1,-94.5,"8928308280fffff","https://example.test","2026-12-25"))
for dataset,tag,kind in (("p-bad","HISTORICAL","PARCEL_ROUTES"),("r-bad","SIM","CELL_ROUTES"),
                         ("p-good","SIM","PARCEL_ROUTES"),("r-good","HISTORICAL","CELL_ROUTES"),
                         ("p-orphan","SIM","PARCEL_ROUTES"),("r-orphan","SIM","CELL_ROUTES"),
                         ("waves","SIM","CALL_WAVES")):
    route_db.execute("INSERT INTO ems_datasets VALUES(?,?,?,?,?,?,?,?)",
                     (dataset,tag,kind,"SYNTHETIC" if tag=="SIM" else "OFFICIAL_GIS",
                      None if tag=="SIM" else "https://example.test/fixture","fixture",0,None))
route_db.execute(wave_sql,("waves","SIM","CALL_WAVES",cell,0,4))
parcel_sql="INSERT INTO ems_parcel_routes VALUES(?,?,?,?,?,?,?)"
cell_sql="INSERT INTO ems_cell_routes VALUES(?,?,?,?,?,?,?,?)"
route_db.execute(parcel_sql,("p-good","SIM","PARCEL_ROUTES","p","s","fixture",350))
route_db.execute(parcel_sql,("p-orphan","SIM","PARCEL_ROUTES","p","gone","fixture",350))
for dataset,tag in (("r-good","HISTORICAL"),("r-orphan","SIM")):
    route_db.execute(cell_sql,(dataset,tag,"CELL_ROUTES",cell,"h","CELL_TO_HOSPITAL",200,"fixture"))
    route_db.execute(cell_sql,(dataset,tag,"CELL_ROUTES",cell,"s" if dataset=="r-good" else "gone","STATION_TO_CELL",100,"fixture"))
route_db.commit()
route_db.execute("PRAGMA foreign_keys=OFF")
assert route_db.execute("PRAGMA foreign_keys").fetchone()[0]==0
route_db.execute(parcel_sql,("p-bad","SIM","PARCEL_ROUTES","p","s","fixture",350))
route_db.execute(cell_sql,("r-bad","HISTORICAL","CELL_ROUTES",cell,"s","STATION_TO_CELL",100,"fixture"))
route_db.execute(cell_sql,("r-bad","SIM","CELL_ROUTES",cell,"h","CELL_TO_HOSPITAL",200,"fixture"))
route_db.execute("DELETE FROM ems_facilities WHERE facility_id='gone'")
route_db.commit()
route_db.executescript(full_sql)
route_db.executescript(full_sql)
for action in (lambda: coverage_bands(route_db,"p-bad"),
               lambda: coverage_bands(route_db,"p-orphan"),
               lambda: replay(route_db,"waves","r-bad",{"s":4},{"h":4}),
               lambda: replay(route_db,"waves","r-orphan",{"gone":4},{"h":4})):
    try:
        action()
        raise AssertionError("unsafe legacy route was admitted")
    except ValueError as err:
        assert "route" in str(err).lower()
# Existing mismatched and orphan rows are retained for an operator to audit.
assert route_db.execute("SELECT count(*) FROM ems_parcel_routes").fetchone()[0]==3
assert route_db.execute("SELECT count(*) FROM ems_cell_routes").fetchone()[0]==6
assert coverage_bands(route_db,"p-good")[0]["input_source"]=="SIM"
valid=replay(route_db,"waves","r-good",{"s":4},{"h":4})[0]
assert valid["route_source"]=="HISTORICAL" and valid["source_tag"]=="SIM" and valid["modeled_served"]==4
route_db.execute("PRAGMA foreign_keys=OFF")
assert route_db.execute("PRAGMA foreign_keys").fetchone()[0]==0
for sql,args in (
    (parcel_sql,("p-bad","SIM","PARCEL_ROUTES","new","s","fixture",350)),
    (parcel_sql,("waves","SIM","PARCEL_ROUTES","new","s","fixture",350)),
    (parcel_sql,("absent","SIM","PARCEL_ROUTES","new","s","fixture",350)),
    (cell_sql,("r-good","SIM","CELL_ROUTES",cell2,"s","STATION_TO_CELL",100,"fixture")),
    (cell_sql,("p-good","SIM","CELL_ROUTES",cell2,"s","STATION_TO_CELL",100,"fixture")),
    (cell_sql,("absent","SIM","CELL_ROUTES",cell2,"s","STATION_TO_CELL",100,"fixture")),
):
    try:
        route_db.execute(sql,args)
        raise AssertionError("mismatched route write admitted")
    except sqlite3.IntegrityError as err:
        assert "provenance" in str(err)
print("EMS routes: mismatched writes and legacy mislabeled/orphan rows refused; valid mixed-source scenario preserved")
