"""python -m unittest tools/homes/test_worker.py  (the real importer on the pretend drop, with a store kept in memory)"""
import datetime, hashlib, json, shutil, sys, tempfile, unittest
from pathlib import Path

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).parent))
import make_sample, worker  # noqa: E402

T0 = datetime.datetime(2026, 12, 26, 12, tzinfo=datetime.timezone.utc)


class Fake:
    def __init__(self): self.kv, self.ttl, self.order = {}, {}, []
    def get(self, k): return self.kv.get(k)
    def put(self, k, v, ttl=None): self.kv[k] = v; self.ttl[k] = ttl; self.order.append(k)
    def bulk(self, path):
        for p in json.loads(Path(path).read_text()): self.kv[p["key"]] = p["value"]; self.order.append(p["key"])


class Homes(unittest.TestCase):
    def setUp(self):
        self.dir = Path(tempfile.mkdtemp()); self.addCleanup(shutil.rmtree, self.dir); self.store, self.said, self.asked = Fake(), [], 0
        make_sample.build(self.dir / "a.zip", photos=True); make_sample.build(self.dir / "one.zip", rows=make_sample.R[:1]); make_sample.build(self.dir / "no.zip", permitted=False)

    def go(self, name="a.zip", hours=0, url="https://x.test/drop", **o):
        def fetch(u, t, path): shutil.copy(self.dir / name, path); return hashlib.sha256(Path(path).read_bytes()).hexdigest()
        def ask(kind): self.asked += 1; return [[kind, f"{kind} {i}", 39.08 + i / 100, -94.55] for i in range(6)]
        return worker.run(self.store, url, now=T0 + datetime.timedelta(hours=hours), fetch=fetch, ask=o.pop("ask", ask), say=self.said.append, **o)

    def test_a_good_day(self):
        self.assertEqual(self.go(), "updated"); feed = json.loads(self.store.kv["feed"]); self.assertEqual(len(feed["homes"]), 4); self.assertEqual(self.store.ttl["feed"], 259200)
        last_photo = max(i for i, k in enumerate(self.store.order) if k.startswith("photo:")); self.assertLess(last_photo, self.store.order.index("feed"), "pictures before the list")
        self.assertIn("grocery 0", self.store.kv["feed"]); self.store.order.clear(); self.assertEqual(self.go(hours=1), "same"); self.assertNotIn("feed", self.store.order); self.assertEqual(self.asked, 3, "places once a month")
        self.assertNotRegex(" ".join(self.said), r"Prospect|Montgall|x\.test")

    def test_bad_drops_leave_the_good_list_up(self):
        self.go(); good = self.store.kv["feed"]
        for bad in ("one.zip", "no.zip"):
            with self.assertRaises(worker.Problem) as e: self.go(bad, 1)
            self.assertNotIn("Prospect", str(e.exception)); self.assertEqual(self.store.kv["feed"], good); self.assertEqual(self.go(bad, 2), "waiting", "one alert, not one an hour")
        self.assertEqual(self.go("one.zip", 3, force=True), "updated"); self.assertEqual(len(json.loads(self.store.kv["feed"])["homes"]), 1)

    def test_a_dead_source_alerts_once_and_never_renews_old_homes(self):
        self.go(); self.store.order.clear()
        with self.assertRaises(worker.Problem): self.go(hours=49)
        self.assertEqual(self.go(hours=50), "waiting"); self.assertNotIn("feed", self.store.order)

    def test_pins_and_places(self):
        self.store.kv["private:pins"] = json.dumps([["S-6", 39.0915, -94.5631, "Howard", "2026-12-26"]]); def_fail = lambda k: 1 / 0
        self.assertEqual(self.go(ask=def_fail), "updated"); feed = json.loads(self.store.kv["feed"]); row = next(h for h in feed["homes"] if h[0] == "S-6"); self.assertEqual(row[feed["c"].index("lat")], 39.0915)
        self.assertEqual(self.go(url=""), "no source")

    def test_a_key_is_not_carried_to_another_host(self):
        import urllib.request as u
        for to, kept in (("https://x.test/b", True), ("https://y.test/b", False)):
            new = worker.NoRedirect().redirect_request(u.Request("https://x.test/a", headers={"Authorization": "Bearer k"}), None, 302, "", {}, to); self.assertEqual(new.has_header("Authorization"), kept)
        with self.assertRaises(worker.Problem): worker.NoRedirect().redirect_request(u.Request("https://x.test/a"), None, 302, "", {}, "http://x.test/b")


if __name__ == "__main__":
    unittest.main()
