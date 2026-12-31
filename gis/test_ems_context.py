import sqlite3
from pathlib import Path
sql=Path(__file__).with_name("ems_context.sql").read_text()
db=sqlite3.connect(":memory:")
db.executescript(sql)
db.executescript(sql)
db.execute("INSERT INTO ems_facilities VALUES(?,?,?,?,?,?,?,?)",("s","Example agency","station",39.1,-94.5,"8928308280fffff","https://example.test/facilities","2026-12-25"))
db.execute("INSERT INTO ems_facilities VALUES(?,?,?,?,?,?,?,?)",("h","Example agency","hospital",39.1,-94.5,"8928308280fffff","https://example.test/facilities","2026-12-25"))
db.execute("INSERT INTO parcel_ems_metrics VALUES(?,?,?,?,?,?)",("p","s",180,"8828308281fffff",None,"2026-12-25"))
try:
 db.execute("INSERT INTO parcel_ems_metrics VALUES(?,?,?,?,?,?)",("p2","h",10,None,None,"2026-12-25"))
 raise AssertionError("hospital accepted as station")
except sqlite3.IntegrityError: pass
db.execute("DELETE FROM ems_facilities WHERE facility_id='s'")
assert db.execute("SELECT nearest_station_id, drive_sec_est FROM parcel_ems_metrics").fetchone()==(None,None)
print("EMS migration: idempotent, constraints and deletion behavior passed")
