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
assert reviewed[0]["wave_source_vintage"]=="2026-12-25" and reviewed[0]["route_version"]=="fixture"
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
# Legacy reviews predate the explicit source binding, so they fail closed.
try:
    replay(mismatch,"hist","r",{},{});raise AssertionError("unbound legacy review was accepted")
except ValueError as err:
    assert "review required" in str(err)
mismatch.execute("DELETE FROM ems_wave_source_reviews WHERE dataset_id='hist'")
mismatch.execute(review_sql,("hist","EMS","EMS_AGGREGATE","fixture-reuse","fixture-aggregate",today))
mismatch.commit()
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
# Keep the mismatched p-bad regression testing route provenance, not just
# its newly required explicit reuse/model review.
route_review_sql="INSERT INTO ems_route_source_reviews VALUES(?,?,?,?)"
route_db.execute(route_review_sql,("p-bad","fixture-reuse","fixture-model",today))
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
# Public GIS provenance alone is not a reuse/model approval. Legacy rows
# are retained but cannot supply estimates until separately reviewed.
try:
    replay(route_db,"waves","r-good",{"s":4},{"h":4})
    raise AssertionError("unreviewed historical route accepted")
except ValueError as err:
    assert "route" in str(err).lower() and "review" in str(err).lower()
route_db.execute(route_review_sql,("r-good","fixture-reuse","fixture-model",today))
valid=replay(route_db,"waves","r-good",{"s":4},{"h":4})[0]
assert valid["route_source"]=="HISTORICAL" and valid["source_tag"]=="SIM" and valid["modeled_served"]==4
route_db.commit()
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

# Regression: INSERT OR REPLACE bypassed UPDATE immutability and could silently
# rebind an old review to changed source metadata on a connection with FKs off.
identity=sqlite3.connect(":memory:")
identity.executescript(Path(__file__).with_name("ems_context.sql").read_text())
identity.executescript(full_sql)
for facility,kind in (("s","station"),("h","hospital")):
    identity.execute("INSERT INTO ems_facilities VALUES(?,?,?,?,?,?,?,?)",
                     (facility,"Fixture",kind,39.1,-94.5,"8928308280fffff","https://example.test","2026-12-25"))
dataset_sql="INSERT INTO ems_datasets VALUES(?,?,?,?,?,?,?,?)"
source=("hist","HISTORICAL","CALL_WAVES","AGENCY_AGGREGATE","https://example.test/original","fixture-a",900000000,None)
changed=("hist","HISTORICAL","CALL_WAVES","AGENCY_AGGREGATE","https://example.test/changed","fixture-b",900000000,None)
identity.execute(dataset_sql,source)
identity.execute(dataset_sql,("r","SIM","CELL_ROUTES","SYNTHETIC",None,"fixture",0,None))
identity.execute(dataset_sql,("p","SIM","PARCEL_ROUTES","SYNTHETIC",None,"fixture",0,None))
review=("hist","EMS","EMS_AGGREGATE","fixture-reuse","fixture-aggregate",today)
identity.execute(review_sql,review)
identity.execute(wave_sql,("hist","HISTORICAL","CALL_WAVES",cell,0,10))
identity.execute(cell_sql,("r","SIM","CELL_ROUTES",cell,"s","STATION_TO_CELL",100,"fixture"))
identity.execute(cell_sql,("r","SIM","CELL_ROUTES",cell,"h","CELL_TO_HOSPITAL",200,"fixture"))
identity.execute(parcel_sql,("p","SIM","PARCEL_ROUTES","parcel","s","fixture",350))
identity.commit()

def refused(conn,sql,args=()):
    try:
        conn.execute(sql,args)
    except sqlite3.IntegrityError:
        return
    raise AssertionError("unsafe revision admitted: "+sql)

for fks in (0,1):
    identity.execute("PRAGMA foreign_keys="+str(fks))
    identity.execute("PRAGMA recursive_triggers=OFF")
    assert identity.execute("PRAGMA foreign_keys").fetchone()[0]==fks
    for sql,row in (
        (dataset_sql,changed),
        (review_sql,("hist","EMS","EMS_AGGREGATE","changed-review","fixture-aggregate",today)),
        (wave_sql,("hist","HISTORICAL","CALL_WAVES",cell,0,11)),
        (cell_sql,("r","SIM","CELL_ROUTES",cell,"s","STATION_TO_CELL",999,"changed")),
        (parcel_sql,("p","SIM","PARCEL_ROUTES","parcel","s","changed",999)),
    ):
        refused(identity,sql.replace("INSERT INTO","INSERT OR REPLACE INTO",1),row)
    refused(identity,"DELETE FROM ems_datasets WHERE dataset_id='hist'")
    refused(identity,"DELETE FROM ems_datasets WHERE dataset_id='r'")
    refused(identity,"DELETE FROM ems_datasets WHERE dataset_id='p'")
    identity.commit()
    assert identity.execute("SELECT source_url,source_vintage FROM ems_datasets WHERE dataset_id='hist'").fetchone()==(source[4],source[5])
    assert replay(identity,"hist","r",{"s":10},{"h":10})[0]["demand"]==10
    assert coverage_bands(identity,"p")[0]["drive_sec_est"]==350

# Explicit revocation removes the source binding even when foreign keys are off;
# no historical output, or new rows, until a new human review is recorded.
identity.execute("PRAGMA foreign_keys=OFF")
identity.execute("DELETE FROM ems_wave_source_reviews WHERE dataset_id='hist'")
assert identity.execute("SELECT count(*) FROM ems_wave_review_bindings").fetchone()[0]==0
try:
    replay(identity,"hist","r",{},{});raise AssertionError("revoked binding replayed")
except ValueError:pass
refused(identity,wave_sql,("hist","HISTORICAL","CALL_WAVES",cell2,0,10))
identity.execute(review_sql,review)
assert replay(identity,"hist","r",{"s":10},{"h":10})[0]["demand"]==10
# Register a distinct source version; it does not inherit an earlier review.
identity.execute(dataset_sql,("hist-new",*changed[1:]))
refused(identity,wave_sql,("hist-new","HISTORICAL","CALL_WAVES",cell,0,10))
assert identity.execute("SELECT count(*) FROM ems_bound_wave_reviews WHERE dataset_id='hist-new'").fetchone()[0]==0
# Direct replacement/update of an existing binding is not ordinary review.
bound=identity.execute("SELECT * FROM ems_wave_review_bindings WHERE dataset_id='hist'").fetchone()
refused(identity,"INSERT OR REPLACE INTO ems_wave_review_bindings VALUES(?,?,?,?,?,?,?,?,?)",bound)
refused(identity,"UPDATE ems_wave_review_bindings SET source_vintage='changed' WHERE dataset_id='hist'")
# Exercise the defensive read check for a corrupt source record, without
# weakening any deployed schema. This is a disposable fictional database.
identity.execute("DROP TRIGGER ems_dataset_immutable")
identity.execute("UPDATE ems_datasets SET source_vintage='corrupt-fixture' WHERE dataset_id='hist'")
try:
    replay(identity,"hist","r",{},{});raise AssertionError("mismatched bound source replayed")
except ValueError as err:
    assert "source-bound historical EMS review required" in str(err)
refused(identity,wave_sql,("hist","HISTORICAL","CALL_WAVES",cell2,0,10))


# Simulate the earlier schema: the unbound review actually survived a source
# replacement. Migration does not guess that it reviewed the changed version,
# alter any historical records, or manufacture license evidence.
old_identity=sqlite3.connect(":memory:")
old_identity.executescript(Path(__file__).with_name("ems_context.sql").read_text())
old_identity.executescript(full_sql.split("-- Dataset identity must not be silently replaced.",1)[0])
old_identity.execute(dataset_sql,source)
old_identity.execute(dataset_sql,("r","SIM","CELL_ROUTES","SYNTHETIC",None,"fixture",0,None))
old_identity.execute(review_sql,review)
old_identity.execute(wave_sql,("hist","HISTORICAL","CALL_WAVES",cell,0,10))
old_identity.commit()
old_identity.execute("PRAGMA foreign_keys=OFF")
old_identity.execute("PRAGMA recursive_triggers=OFF")
old_identity.execute(dataset_sql.replace("INSERT INTO","INSERT OR REPLACE INTO",1),changed)
# Also model a pre-migration orphan, then refuse to reattach its records to a
# newly registered source with the same ID.
old_identity.execute(dataset_sql,("orphan","HISTORICAL","CALL_WAVES","AGENCY_AGGREGATE","https://example.test/orphan","fixture",900000000,None))
old_identity.execute(review_sql,("orphan",*review[1:]))
old_identity.execute(wave_sql,("orphan","HISTORICAL","CALL_WAVES",cell,0,10))
old_identity.execute("DELETE FROM ems_datasets WHERE dataset_id='orphan'")
old_identity.commit()
old_identity.executescript(full_sql);old_identity.executescript(full_sql)
assert old_identity.execute("SELECT count(*) FROM ems_wave_review_bindings").fetchone()[0]==0
assert old_identity.execute("SELECT count(*) FROM ems_call_waves").fetchone()[0]==2
try:
    replay(old_identity,"hist","r",{},{});raise AssertionError("stale legacy review replayed")
except ValueError:pass
refused(old_identity,wave_sql,("hist","HISTORICAL","CALL_WAVES",cell2,0,10))
refused(old_identity,dataset_sql,("orphan","HISTORICAL","CALL_WAVES","AGENCY_AGGREGATE","https://example.test/different","fixture",900000000,None))
print("EMS source identity: replacement, orphan rebinding and unbound legacy review refused; explicit revocation/re-review preserved")

# Route estimates are only comparable within the same documented model.
# SQLite INTEGER affinity by itself admits text, fractional and infinite values.
validation=sqlite3.connect(":memory:")
validation.executescript(Path(__file__).with_name("ems_context.sql").read_text())
validation.executescript(full_sql)
for facility,kind in (("s","station"),("h","hospital")):
    validation.execute("INSERT INTO ems_facilities VALUES(?,?,?,?,?,?,?,?)",
                       (facility,"Fixture",kind,39.1,-94.5,"8928308280fffff","https://example.test","2026-12-25"))
for id,kind,vintage in (("p","PARCEL_ROUTES","fixture-parcel-vintage"),
                        ("r","CELL_ROUTES","fixture-route-vintage"),
                        ("w","CALL_WAVES","fixture-wave-vintage"),
                        ("empty","CELL_ROUTES","fixture-empty"),
                        ("blank","CALL_WAVES"," \t")):
    validation.execute(dataset_sql,(id,"SIM",kind,"SYNTHETIC",None,vintage,0,None))
validation.execute(parcel_sql,("p","SIM","PARCEL_ROUTES","p1","s","model-1",350))
validation.execute(cell_sql,("r","SIM","CELL_ROUTES",cell,"s","STATION_TO_CELL",100,"model-1"))
validation.execute(cell_sql,("r","SIM","CELL_ROUTES",cell,"h","CELL_TO_HOSPITAL",200,"model-1"))
validation.execute(wave_sql,("w","SIM","CALL_WAVES",cell,0,12))
validation.execute(wave_sql,("w","SIM","CALL_WAVES",cell2,0,None))
validation.execute(wave_sql,("blank","SIM","CALL_WAVES",cell,0,12))
validation.commit()
for fks in (0,1):
    validation.execute("PRAGMA foreign_keys="+str(fks))
    for bad_sec,bad_model in ((1.5,"model-1"),("not a duration","model-1"),(float("inf"),"model-1"),
                              (0," \t"),(0,"model-2")):
        refused(validation,parcel_sql,("p","SIM","PARCEL_ROUTES","p2","s",bad_model,bad_sec))
        refused(validation,cell_sql,("r","SIM","CELL_ROUTES",cell2,"s","STATION_TO_CELL",bad_sec,bad_model))
    validation.commit()
row=coverage_bands(validation,"p")[0]
assert row["source_vintage"]=="fixture-parcel-vintage" and row["route_version"]=="model-1"
rows=replay(validation,"w","r",{"s":8},{"h":8})
assert rows[0]["modeled_served"]==8 and rows[0]["mean_route_sec_est"]==300
for row in rows:
    assert row["source_tag"]=="SIM" and row["wave_source_vintage"]=="fixture-wave-vintage"
    assert row["route_source_vintage"]=="fixture-route-vintage" and row["route_version"]=="model-1"
assert rows[1]["status"]=="SUPPRESSED_OR_UNKNOWN" and rows[1]["demand"] is None
assert rows[1]["mean_route_sec_est"] is None
empty_rows=replay(validation,"w","empty",{"s":8},{"h":8})
assert empty_rows[0]["status"]=="NO_ROUTE" and empty_rows[0]["route_version"] is None
assert empty_rows[0]["route_source_vintage"]=="fixture-empty" and empty_rows[0]["mean_route_sec_est"] is None
try:
    replay(validation,"blank","r",{},{});raise AssertionError("missing source vintage replayed")
except ValueError:pass

# Emulate existing invalid rows from before the additive route checks. The
# migration must retain those rows but refuse partial or misleading estimates.
invalid=sqlite3.connect(":memory:")
invalid.executescript(Path(__file__).with_name("ems_context.sql").read_text())
invalid.executescript(full_sql.split("-- Route duration and model integrity",1)[0])
for facility,kind in (("s","station"),("h","hospital")):
    invalid.execute("INSERT INTO ems_facilities VALUES(?,?,?,?,?,?,?,?)",
                    (facility,"Fixture",kind,39.1,-94.5,"8928308280fffff","https://example.test","2026-12-25"))
for id,kind in (("p","PARCEL_ROUTES"),("r","CELL_ROUTES"),("w","CALL_WAVES")):
    invalid.execute(dataset_sql,(id,"SIM",kind,"SYNTHETIC",None,"fixture",0,None))
invalid.execute(parcel_sql,("p","SIM","PARCEL_ROUTES","parcel","s","model-1","bad"))
invalid.execute(cell_sql,("r","SIM","CELL_ROUTES",cell,"s","STATION_TO_CELL",100,"model-1"))
invalid.execute(cell_sql,("r","SIM","CELL_ROUTES",cell,"h","CELL_TO_HOSPITAL",200,"model-2"))
invalid.execute(wave_sql,("w","SIM","CALL_WAVES",cell,0,12))
invalid.executescript(full_sql);invalid.executescript(full_sql)
assert invalid.execute("SELECT count(*) FROM ems_parcel_routes").fetchone()[0]==1
assert invalid.execute("SELECT count(*) FROM ems_cell_routes").fetchone()[0]==2
for action in (lambda:coverage_bands(invalid,"p"),lambda:replay(invalid,"w","r",{"s":8},{"h":8})):
    try:
        action();raise AssertionError("invalid legacy route dataset produced estimates")
    except ValueError:pass
print("EMS route model: invalid/mixed estimates rejected, version and vintage propagated, suppression preserved")

# The same hypothetical closure applies for every independent hour, even if
# the caller supplies a one-shot iterable. It must not depend on dictionary
# insertion order or allow a misspelled facility to quietly change the result.
db.execute(wave_sql,("w","SIM","CALL_WAVES",cell,3600000,20))
for closed in ("h","h2"):
    expected=replay(db,"w","r",{"s":15},{"h":10,"h2":20},diverted=(closed,))
    assert expected == replay(db,"w","r",{"s":15},{"h":10,"h2":20},diverted=iter([closed]))
    assert expected == replay(db,"w","r",{"s":15},{"h2":20,"h":10},diverted=iter([closed]))
    modeled=[row for row in expected if row["demand"] is not None]
    assert len(modeled)==2 and all(row["source_tag"]=="SIM" for row in modeled)
    assert modeled[0]["modeled_served"]==modeled[1]["modeled_served"]
    assert modeled[0]["mean_route_sec_est"]==modeled[1]["mean_route_sec_est"]
    assert all(row["demand"] is None and row["modeled_served"] is None for row in expected if row["status"]=="SUPPRESSED_OR_UNKNOWN")

def invalid_scenario(stations={"s":15},hospitals={"h":10,"h2":20},**options):
    try:
        replay(db,"w","r",stations,hospitals,**options)
        raise AssertionError("invalid hypothetical capacity or diversion admitted")
    except ValueError:pass

for bad in (True,False,None,"2",float("inf"),float("nan"),0.9,5.1,10**1000):
    invalid_scenario(traffic_factor=bad)
for bad in ("h",None,7,["missing"],["s"],[["h"]]):
    invalid_scenario(diverted=bad)
for bad in (None,[],{"missing":1},{"h":1},{"s":True},{"s":1.5},{"s":-1}):
    invalid_scenario(stations=bad)
for bad in (None,[],{"missing":1},{"s":1},{"h":True},{"h":1.5},{"h":-1}):
    invalid_scenario(hospitals=bad)
invalid_scenario(hospitals={"h":10},diverted=("h2",))
# A zero capacity or omitted resource is a valid explicit SIM condition.
assert all(row["modeled_served"]==0 for row in replay(db,"w","r",{},{"h":10}) if row["demand"] is not None)
print("EMS scenario integrity: stable multi-hour fictional diversion, typed capacity and traffic, correct facility roles, suppressed rows preserved")

# Coarse-grid and whole-hour contract: a hex-looking string can contain a
# different H3 resolution, and SQLite modulo truncates fractional timestamps.
bad_cells=("8928308280fffff","8f28308280fffff","8728308281fffff",
           "8828308280fffff","8828308281ffffe","8828308281ffffg",
           "8828308281FFFFF","8828308281fffff\x00")
for foreign_keys in (0,1):
    validation.execute("PRAGMA foreign_keys="+str(foreign_keys))
    for bad_cell in bad_cells:
        refused(validation,wave_sql,("w","SIM","CALL_WAVES",bad_cell,7200000,12))
        refused(validation,cell_sql,("r","SIM","CELL_ROUTES",bad_cell,"s","STATION_TO_CELL",100,"model-1"))
    for bad_bucket in (7200000.5,7200001,-3600000,"not-hour"):
        refused(validation,wave_sql,("w","SIM","CALL_WAVES",cell,bad_bucket,12))
    validation.commit()

# Previously admitted precision violations are retained, never rewritten or
# returned by replay. Test SIM, reviewed historical, and route rows separately.
for invalid_kind in ("sim-cell","hist-cell","sim-bucket","hist-bucket","route-cell"):
    grid=sqlite3.connect(":memory:")
    grid.executescript(Path(__file__).with_name("ems_context.sql").read_text())
    grid.executescript(full_sql.split("-- Wave/cell resolution and time integrity",1)[0])
    grid.execute("INSERT INTO ems_facilities VALUES(?,?,?,?,?,?,?,?)",
                 ("s","Fixture","station",39.1,-94.5,cell,"https://example.test","2026-12-25"))
    tag="HISTORICAL" if invalid_kind.startswith("hist") else "SIM"
    grid.execute(dataset_sql,("w",tag,"CALL_WAVES","AGENCY_AGGREGATE" if tag=="HISTORICAL" else "SYNTHETIC",
                              "https://example.test/fixture" if tag=="HISTORICAL" else None,"fixture",900000000,None))
    grid.execute(dataset_sql,("r","SIM","CELL_ROUTES","SYNTHETIC",None,"fixture",0,None))
    if tag=="HISTORICAL":
        grid.execute(review_sql,("w","EMS","EMS_AGGREGATE","fixture-reuse","fixture-aggregate",today))
        refused_grid=lambda row: refused(grid,wave_sql,row)
    grid.execute(wave_sql,("w",tag,"CALL_WAVES",cell,0,12))
    if invalid_kind=="route-cell":
        grid.execute(cell_sql,("r","SIM","CELL_ROUTES",bad_cells[0],"s","STATION_TO_CELL",100,"fixture"))
    else:
        grid.execute(wave_sql,("w",tag,"CALL_WAVES",
                              bad_cells[0] if invalid_kind.endswith("cell") else cell,
                              3600000.5 if invalid_kind.endswith("bucket") else 3600000,12))
    grid.commit()
    grid.executescript(full_sql);grid.executescript(full_sql)
    assert grid.execute("SELECT count(*) FROM ems_call_waves").fetchone()[0]==(1 if invalid_kind=="route-cell" else 2)
    try:
        replay(grid,"w","r",{},{});raise AssertionError("legacy invalid grid or bucket produced estimates")
    except ValueError as err:
        assert "resolution-8" in str(err) or "whole-hour" in str(err)
    if tag=="HISTORICAL":
        refused_grid(("w",tag,"CALL_WAVES",bad_cells[0],7200000,12))
        refused_grid(("w",tag,"CALL_WAVES",cell,7200000.5,12))
    grid.close()
print("EMS grid integrity: non-r8, noncanonical and fractional-hour records refused; migrated legacy records retained but unavailable to replay")

# Historical route reuse/model-review gating is independent of wave licensing.
# Use only synthetic fixture rows and documentation placeholders.
reviewed_routes=sqlite3.connect(":memory:")
reviewed_routes.executescript(Path(__file__).with_name("ems_context.sql").read_text())
# Model a database from the preceding schema, before route reviews existed.
reviewed_routes.executescript(full_sql.split("-- Historical route networks need",1)[0])
for facility,kind in (("s","station"),("h","hospital")):
    reviewed_routes.execute("INSERT INTO ems_facilities VALUES(?,?,?,?,?,?,?,?)",
                            (facility,"Fixture",kind,39.1,-94.5,"8928308280fffff","https://example.test","2026-12-25"))
for ident,kind in (("p","PARCEL_ROUTES"),("r","CELL_ROUTES")):
    reviewed_routes.execute(dataset_sql,(ident,"HISTORICAL",kind,"OFFICIAL_GIS","https://example.test/route-model","fixture",0,None))
reviewed_routes.execute(dataset_sql,("w","SIM","CALL_WAVES","SYNTHETIC",None,"fixture",0,None))
reviewed_routes.execute(wave_sql,("w","SIM","CALL_WAVES",cell,0,12))
parcel_row=("p","HISTORICAL","PARCEL_ROUTES","legacy","s","fixture",350)
station_row=("r","HISTORICAL","CELL_ROUTES",cell,"s","STATION_TO_CELL",100,"fixture")
hospital_row=("r","HISTORICAL","CELL_ROUTES",cell,"h","CELL_TO_HOSPITAL",200,"fixture")
reviewed_routes.execute(parcel_sql,parcel_row)
reviewed_routes.execute(cell_sql,station_row)
reviewed_routes.execute(cell_sql,hospital_row)
reviewed_routes.executescript(full_sql)
reviewed_routes.executescript(full_sql)
for action in (lambda:coverage_bands(reviewed_routes,"p"),
               lambda:replay(reviewed_routes,"w","r",{"s":8},{"h":8})):
    try:
        action();raise AssertionError("unreviewed historical route produced estimates")
    except ValueError as err:
        assert "route reuse and model review" in str(err)
assert reviewed_routes.execute("SELECT count(*) FROM ems_parcel_routes").fetchone()[0]==1
assert reviewed_routes.execute("SELECT count(*) FROM ems_cell_routes").fetchone()[0]==2
new_parcel=("p","HISTORICAL","PARCEL_ROUTES","new","s","fixture",250)
new_cell=("r","HISTORICAL","CELL_ROUTES",cell2,"s","STATION_TO_CELL",100,"fixture")
for fks in (0,1):
    reviewed_routes.commit()
    reviewed_routes.execute("PRAGMA foreign_keys="+str(fks))
    refused(reviewed_routes,parcel_sql,new_parcel)
    refused(reviewed_routes,cell_sql,new_cell)
    for bad_ref in (("","fixture-model"),("fixture-reuse"," \t")):
        refused(reviewed_routes,route_review_sql,("r",*bad_ref,today))
    refused(reviewed_routes,route_review_sql,("r","reuse","model",tomorrow))
    refused(reviewed_routes,route_review_sql,("w","reuse","model",today))
for name,url,vintage,published in (
    ("no-url",None,"fixture",0),("empty-host","https:///","fixture",0),
    ("police","https://data.kcmo.org/dataset/911-Calls-For-Service/4cef-rqti","fixture",0),
    ("stations","https://data.kcmo.org/Public-Safety/Fire-Stations/H3F8-CPR4","fixture",0),
    ("future-route","https://example.test/route","fixture",future_ms),
    ("undated-route","https://example.test/route"," \t",0),
):
    reviewed_routes.execute(dataset_sql,(name,"HISTORICAL","CELL_ROUTES","OFFICIAL_GIS",url,vintage,published,None))
    refused(reviewed_routes,route_review_sql,(name,"reuse","model",today))
reviewed_routes.execute(route_review_sql,("p","fixture-reuse","fixture-model",today))
reviewed_routes.execute(route_review_sql,("r","fixture-reuse","fixture-model",today))
reviewed_routes.execute(parcel_sql,new_parcel)
reviewed_routes.execute(cell_sql,new_cell)
band=coverage_bands(reviewed_routes,"p")[0]
assert band["source_tag"]=="SIM" and band["input_source"]=="HISTORICAL"
scenario=replay(reviewed_routes,"w","r",{"s":8},{"h":8})[0]
assert scenario["source_tag"]=="SIM" and scenario["route_source"]=="HISTORICAL" and scenario["modeled_served"]==8
reviewed_routes.commit()
reviewed_routes.execute("PRAGMA foreign_keys=OFF")
reviewed_routes.execute("PRAGMA recursive_triggers=OFF")
refused(reviewed_routes,"INSERT OR REPLACE INTO ems_route_source_reviews VALUES(?,?,?,?)",("r","replacement","model",today))
refused(reviewed_routes,"UPDATE ems_route_source_reviews SET reuse_review_ref='different' WHERE dataset_id='r'")
refused(reviewed_routes,"INSERT OR REPLACE INTO ems_datasets VALUES(?,?,?,?,?,?,?,?)",
        ("r","HISTORICAL","CELL_ROUTES","OFFICIAL_GIS","https://example.test/different","fixture",0,None))
# Review-only source deletion does not silently discard/rebind evidence.
reviewed_routes.execute(dataset_sql,("review-only","HISTORICAL","CELL_ROUTES","OFFICIAL_GIS","https://example.test/route","fixture",0,None))
reviewed_routes.execute(route_review_sql,("review-only","reuse","model",today))
refused(reviewed_routes,"DELETE FROM ems_datasets WHERE dataset_id='review-only'")
reviewed_routes.execute("DELETE FROM ems_route_source_reviews WHERE dataset_id='review-only'")
reviewed_routes.execute("DELETE FROM ems_datasets WHERE dataset_id='review-only'")
# Revocation leaves rows in place but blocks future inserts and all estimates.
for dataset in ("p","r"):
    reviewed_routes.execute("DELETE FROM ems_route_source_reviews WHERE dataset_id=?",(dataset,))
assert reviewed_routes.execute("SELECT count(*) FROM ems_parcel_routes").fetchone()[0]==2
assert reviewed_routes.execute("SELECT count(*) FROM ems_cell_routes").fetchone()[0]==3
refused(reviewed_routes,parcel_sql,("p","HISTORICAL","PARCEL_ROUTES","later","s","fixture",250))
refused(reviewed_routes,cell_sql,("r","HISTORICAL","CELL_ROUTES",cell2,"h","CELL_TO_HOSPITAL",200,"fixture"))
for action in (lambda:coverage_bands(reviewed_routes,"p"),
               lambda:replay(reviewed_routes,"w","r",{"s":8},{"h":8})):
    try:
        action();raise AssertionError("revoked historical route produced estimates")
    except ValueError:pass
# A new documented review restores only the reviewed model, never live inputs.
reviewed_routes.execute(route_review_sql,("r","new-fixture-reuse","fixture-model",today))
assert replay(reviewed_routes,"w","r",{"s":8},{"h":8})[0]["modeled_served"]==8
reviewed_routes.close()
print("EMS route source review: license/model evidence, legacy and revocation gates, immutable source identity and SIM-only estimates passed")

# Explicitly aggregate only provided buckets; missing and withheld inputs
# are not zero. No geography or facility identifiers in the summary.
from ems_replay import replay_hourly_summary
summary_db=sqlite3.connect(":memory:")
summary_db.executescript(Path(__file__).with_name("ems_context.sql").read_text())
summary_db.executescript(full_sql)
for id,kind in (("s","station"),("h","hospital")):
    summary_db.execute("INSERT INTO ems_facilities VALUES(?,?,?,?,?,?,?,?)",
                       (id,"Fixture",kind,39.1,-94.5,"8928308280fffff","https://example.test","2026-12-25"))
for id,kind in (("r","CELL_ROUTES"),("w","CALL_WAVES"),("empty","CALL_WAVES")):
    summary_db.execute(dataset_sql,(id,"SIM",kind,"SYNTHETIC",None,"fixture-v2",0,None))
for facility,direction in (("s","STATION_TO_CELL"),("h","CELL_TO_HOSPITAL")):
    summary_db.execute(cell_sql,("r","SIM","CELL_ROUTES",cell,facility,direction,100,"fixture-route-v2"))
hour=3600000
for bucket,h,n in ((0,cell,12),(0,cell2,None),(hour,cell,10),(hour,cell2,8),
                   (3*hour,cell,None),(4*hour,cell,0),(5*hour,cell2,11)):
    summary_db.execute(wave_sql,("w","SIM","CALL_WAVES",h,bucket,n))
def summary_for(waves):
    return replay_hourly_summary(summary_db,waves,"r",{"s":8},{"h":9})
rows=summary_for("w")
assert rows==summary_for("w")
assert [r["bucket_ms"] for r in rows]==[0,hour,3*hour,4*hour,5*hour]
partial,known,unknown,zero,unrouted=rows
assert partial["provided_demand_status"]=="WITHHELD_OR_UNKNOWN_PRESENT"
assert partial["known_demand"]==12 and partial["modeled_served_known"]==8 and partial["modeled_unserved_known"]==4
assert partial["within_modeled_capacity_percent"] is None
assert partial["estimate_scope"]=="KNOWN_COUNTS_ONLY_OMITS_UNKNOWN_COMPETITION"
assert known["provided_demand_status"]=="ALL_PROVIDED_COUNTS_KNOWN"
assert known["known_demand"]==18 and known["modeled_served_known"]==8 and known["modeled_unserved_known"]==10
assert known["within_modeled_capacity_percent"]==44.4
# Separate missing route inputs from competition for modeled capacity.
assert known["known_demand_with_route_pair"]==10
assert known["known_demand_without_route_pair"]==8
assert known["modeled_unserved_with_route_pair"]==2
assert known["route_pair_demand_share_percent"]==55.6
assert partial["known_demand_with_route_pair"]==12
assert partial["known_demand_without_route_pair"]==0
assert partial["modeled_unserved_with_route_pair"]==4
assert partial["route_pair_demand_share_percent"] is None
for field in ("known_demand_with_route_pair","known_demand_without_route_pair",
              "modeled_unserved_with_route_pair","route_pair_demand_share_percent"):
    assert unknown[field] is None
assert zero["known_demand_with_route_pair"]==0 and zero["known_demand_without_route_pair"]==0
assert zero["route_pair_demand_share_percent"] is None
assert unrouted["known_demand_without_route_pair"]==11
assert unrouted["modeled_unserved_with_route_pair"]==0
assert unrouted["route_pair_demand_share_percent"]==0
# A route pair can exist even when hypothetical capacity is zero. This is
# input completeness, not a promise of service or geographic coverage.
none_capacity=replay_hourly_summary(summary_db,"w","r",{"s":0},{"h":0})[1]
assert none_capacity["known_demand_with_route_pair"]==10
assert none_capacity["modeled_unserved_with_route_pair"]==10
assert none_capacity["route_pair_demand_share_percent"]==55.6
assert none_capacity["within_modeled_capacity_percent"]==0

assert unknown["known_demand"] is None and unknown["modeled_served_known"] is None and unknown["modeled_unserved_known"] is None
assert unknown["within_modeled_capacity_percent"] is None
assert zero["known_demand"]==0 and zero["modeled_served_known"]==0 and zero["within_modeled_capacity_percent"] is None
assert unrouted["known_demand"]==11 and unrouted["modeled_served_known"]==0 and unrouted["within_modeled_capacity_percent"]==0
assert summary_for("empty")==[]
for row in rows:
    assert row["source_tag"]=="SIM" and row["wave_source"]=="SIM" and row["route_source"]=="SIM"
    assert row["wave_source_vintage"]=="fixture-v2" and row["route_version"]=="fixture-route-v2"
    assert row["coverage_scope"]=="PROVIDED_ROWS_ONLY_NOT_GEOGRAPHIC_COVERAGE"
    assert not ({"h3_r8","station_id","hospital_id","parcel_id","facility_id"} & row.keys())
# Actual review gates still apply; test evidence never grants actual reuse.
summary_db.execute(dataset_sql,("historic","HISTORICAL","CALL_WAVES","AGENCY_AGGREGATE","https://example.test/fixture","fixture-v2",900000000,None))
try:
    summary_for("historic");raise AssertionError("unreviewed historical summary accepted")
except ValueError:pass
summary_db.execute(review_sql,("historic","EMS","EMS_AGGREGATE","fixture-reuse","fixture-aggregate",today))
summary_db.execute(wave_sql,("historic","HISTORICAL","CALL_WAVES",cell,0,10))
summary_db.execute(wave_sql,("historic","HISTORICAL","CALL_WAVES",cell2,0,None))
historic=summary_for("historic")[0]
assert historic["source_tag"]=="SIM" and historic["wave_source"]=="HISTORICAL"
assert historic["within_modeled_capacity_percent"] is None
summary_db.execute("DELETE FROM ems_wave_source_reviews WHERE dataset_id='historic'")
try:
    summary_for("historic");raise AssertionError("revoked historical summary accepted")
except ValueError:pass
summary_db.close()
print("EMS aggregate summary: provided-hour accounting, unknown/zero/missing separation, withheld rates, provenance and review gates passed")

# The historical KCPD 2023 catalog is police, not EMS. No source records
# are downloaded: this regression uses only fictional rows and review refs.
legacy_police_url="https://data.kcmo.org/Public-Safety/KCPD-Calls-for-Service-2023/ICGU-NQMT"
exclusion_marker="-- Legacy KCPD 2023 catalog exclusion"
for migrate in (False,True):
    q=sqlite3.connect(":memory:")
    q.executescript(Path(__file__).with_name("ems_context.sql").read_text())
    q.executescript(full_sql.split(exclusion_marker,1)[0] if migrate else full_sql)
    for ident,kind in (("q-wave","CALL_WAVES"),("q-cell","CELL_ROUTES"),("q-parcel","PARCEL_ROUTES")):
        q.execute(dataset_sql,(ident,"HISTORICAL",kind,"AGENCY_AGGREGATE" if kind=="CALL_WAVES" else "OFFICIAL_GIS",legacy_police_url,"fixture",900000000,None))
    for ident,kind in (("s","station"),("h","hospital")):
        q.execute("INSERT INTO ems_facilities VALUES(?,?,?,?,?,?,?,?)",(ident,"Synthetic",kind,39.1,-94.5,"8928308280fffff","https://example.test","2026-12-25"))
    q.execute(dataset_sql,("sim-wave","SIM","CALL_WAVES","SYNTHETIC",None,"fixture",0,None))
    q.execute(dataset_sql,("sim-route","SIM","CELL_ROUTES","SYNTHETIC",None,"fixture",0,None))
    q.execute(wave_sql,("sim-wave","SIM","CALL_WAVES",cell,0,10))
    q.execute(cell_sql,("sim-route","SIM","CELL_ROUTES",cell,"s","STATION_TO_CELL",100,"fixture"))
    q.execute(cell_sql,("sim-route","SIM","CELL_ROUTES",cell,"h","CELL_TO_HOSPITAL",200,"fixture"))
    wave_review=("q-wave","EMS","EMS_AGGREGATE","fictional-reuse","fictional-aggregate",today)
    route_reviews=[(ident,"fictional-reuse","fictional-model",today) for ident in ("q-cell","q-parcel")]
    old_rows=[(wave_sql,("q-wave","HISTORICAL","CALL_WAVES",cell,0,10)),
              (cell_sql,("q-cell","HISTORICAL","CELL_ROUTES",cell,"s","STATION_TO_CELL",100,"fixture")),
              (parcel_sql,("q-parcel","HISTORICAL","PARCEL_ROUTES","fictional-parcel","s","fixture",350))]
    if migrate:
        q.execute(review_sql,wave_review)
        for review in route_reviews:q.execute(route_review_sql,review)
        for stmt,row in old_rows:q.execute(stmt,row)
        # Existing evidence and rows must remain stored, not deleted.
        q.executescript(full_sql)
        q.executescript(full_sql)
        assert q.execute("SELECT count(*) FROM ems_wave_source_reviews").fetchone()[0]==1
        assert q.execute("SELECT count(*) FROM ems_route_source_reviews").fetchone()[0]==2
        assert q.execute("SELECT count(*) FROM ems_call_waves WHERE dataset_id='q-wave'").fetchone()[0]==1
        assert q.execute("SELECT count(*) FROM ems_cell_routes WHERE dataset_id='q-cell'").fetchone()[0]==1
        assert q.execute("SELECT count(*) FROM ems_parcel_routes WHERE dataset_id='q-parcel'").fetchone()[0]==1
    else:
        refused(q,review_sql,wave_review)
        for review in route_reviews:refused(q,route_review_sql,review)
    for fks in (0,1):
        q.commit()
        q.execute("PRAGMA foreign_keys="+str(fks))
        refused(q,wave_sql,("q-wave","HISTORICAL","CALL_WAVES",cell2,0,10))
        refused(q,cell_sql,("q-cell","HISTORICAL","CELL_ROUTES",cell2,"h","CELL_TO_HOSPITAL",200,"fixture"))
        refused(q,parcel_sql,("q-parcel","HISTORICAL","PARCEL_ROUTES","another-fictional-parcel","s","fixture",250))
        for action in (lambda:replay(q,"q-wave","sim-route",{"s":10},{"h":10}),
                       lambda:replay(q,"sim-wave","q-cell",{"s":10},{"h":10}),
                       lambda:coverage_bands(q,"q-parcel")):
            try:
                action();raise AssertionError("incompatible police catalog admitted to EMS model")
            except ValueError:pass
        assert replay(q,"sim-wave","sim-route",{"s":10},{"h":10})[0]["modeled_served"]==10
    q.close()
print("EMS legacy police catalog: fresh and migrated reviews/rows rejected, stored evidence retained, SIM unaffected")
