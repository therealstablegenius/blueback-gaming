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
for count,t in ((5,0),(10,900000000)):
    try:
        db.execute("INSERT INTO ems_call_waves VALUES(?,?,?,?,?,?)",("hist","HISTORICAL","CALL_WAVES",cell,t,count))
        raise AssertionError("unsafe input admitted")
    except sqlite3.IntegrityError:pass
db.execute("INSERT INTO ems_datasets VALUES(?,?,?,?,?,?,?,?)",("live","AUTHORIZED_LIVE","CITY_AGGREGATE","AUTHORIZED_TELEMETRY","https://example.test","2026-12-25",0,"test-authorization"))
try:
    replay(db,"live","r",{},{});raise AssertionError("live mixed into replay")
except ValueError:pass
print("EMS replay: provenance separation, suppression, coverage bands, staffing, diversion and congestion passed")
