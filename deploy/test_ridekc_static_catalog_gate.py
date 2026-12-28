"""Fictional minimal static packages for the fixed KCATA diagnostic profile."""
import copy
import csv
import io
import unittest
import warnings
import zipfile
from unittest.mock import patch

from ridekc_static_catalog_gate import qualified_catalog, Rejected, REQUIRED, clock


def fixture():
    return {
        "agency.txt": [{"agency_id": "KCATA", "agency_name": "Kansas City Area Transportation Authority",
                        "agency_timezone": "America/Chicago"}],
        "feed_info.txt": [{"feed_publisher_name": "Kansas City Area Transportation Authority",
                           "feed_start_date": "20270103", "feed_end_date": "20270403",
                           "feed_version": "fictional-test"}],
        "calendar.txt": [{"service_id": "fictional-service", "start_date": "20270103",
                          "end_date": "20270403", **{d: "1" for d in ("monday","tuesday","wednesday",
                          "thursday","friday","saturday","sunday")}}],
        "routes.txt": [{"route_id": "fictional-bus", "agency_id": "KCATA", "route_type": "3",
                        "route_short_name": "229"}],
        "trips.txt": [{"route_id": "fictional-bus", "trip_id": "t", "service_id": "fictional-service",
                       "shape_id": "sh"}],
        "stops.txt": [{"stop_id": "a"}, {"stop_id": "b"}],
        "shapes.txt": [{"shape_id": "sh", "shape_pt_sequence": "1"},
                       {"shape_id": "sh", "shape_pt_sequence": "2"}],
        "stop_times.txt": [{"trip_id": "t", "stop_id": "a", "stop_sequence": "1",
                            "arrival_time": " 4:19:00", "departure_time": " 4:20:00"},
                           {"trip_id": "t", "stop_id": "b", "stop_sequence": "2",
                            "arrival_time": "25:05:00", "departure_time": "25:06:00"}]
    }


def encode(tables, extra=None):
    b = io.BytesIO()
    with warnings.catch_warnings():
        warnings.simplefilter("ignore", UserWarning)
        with zipfile.ZipFile(b, "w", zipfile.ZIP_DEFLATED) as z:
            for name, rows in tables.items():
                if isinstance(rows, str):
                    z.writestr(name, rows)
                    continue
                f = io.StringIO(newline="")
                w = csv.DictWriter(f, fieldnames=list(rows[0]))
                w.writeheader()
                w.writerows(rows)
                z.writestr(name, f.getvalue())
            if extra:
                z.writestr(*extra)
    return b.getvalue()


class GateTests(unittest.TestCase):
    def result(self, tables=None, query="20261228"):
        return qualified_catalog(encode(tables if tables is not None else fixture()), query)

    def invalid(self, name, field, value, reason, index=0):
        data = fixture()
        data[name][index][field] = value
        with self.assertRaisesRegex(Rejected, reason):
            self.result(data)

    def test_future_catalog_not_current_or_live(self):
        x = self.result()
        self.assertEqual(x["coverage"], "FUTURE_ONLY")
        self.assertEqual(x["sourceClass"], "STATIC_SCHEDULE")
        self.assertEqual(x["catalogBusRoutes"], 1)
        self.assertEqual(x["catalogRailRoutes"], 0)
        self.assertTrue(x["airportBusRoute229Listed"])
        self.assertEqual(x["observedPositions"], 0)
        self.assertIsNone(x["observedAt"])
        self.assertFalse(x["productionAdmitted"])
        self.assertFalse(x["scheduleImportApproved"])

    def test_boundaries_and_unknown(self):
        for query, expected in [("20270102","FUTURE_ONLY"),("20270103","DATE_RANGE_COVERED"),
                                ("20270403","DATE_RANGE_COVERED"),("20270404","EXPIRED")]:
            self.assertEqual(self.result(query=query)["coverage"], expected)
        data = fixture()
        data["calendar.txt"][0]["start_date"] = "20270104"
        self.assertEqual(self.result(data,"20270103")["coverage"], "NO_CALENDAR_RANGE")

    def test_invalid_date(self):
        for value in ("20270230", "2027-01-03", "2027013", "00000000"):
            with self.subTest(value=value), self.assertRaisesRegex(Rejected, "date"):
                self.result(query=value)

    def test_covered_not_observed(self):
        x = self.result(query="20270103")
        self.assertEqual(x["coverage"], "DATE_RANGE_COVERED")
        self.assertFalse(x["productionAdmitted"])
        self.assertFalse(x["scheduleImportApproved"])
        self.assertEqual(x["observedPositions"], 0)
        self.assertIsNone(x["observedAt"])

    def test_mode_guard(self):
        for mode in ("0", "2", "4", " 3", ""):
            self.invalid("routes.txt","route_type",mode,"mode-or-agency")

    def test_wrong_route_agency(self):
        self.invalid("routes.txt","agency_id","x","mode-or-agency")

    def test_agency_timezone(self):
        self.invalid("agency.txt","agency_timezone","UTC","agency")

    def test_wrong_publisher(self):
        self.invalid("feed_info.txt","feed_publisher_name","fake","publisher")

    def test_feed_version_guard(self):
        self.invalid("feed_info.txt","feed_version","<script>","publisher")

    def test_reverse_date(self):
        self.invalid("feed_info.txt","feed_end_date","20270102","feed-range")

    def test_calendar_range(self):
        self.invalid("calendar.txt","end_date","20270404","calendar")

    def test_calendar_flags(self):
        self.invalid("calendar.txt","monday","2","calendar")

    def test_wrong_trip_route(self):
        self.invalid("trips.txt","route_id","missing","trip-reference")

    def test_wrong_trip_service(self):
        self.invalid("trips.txt","service_id","missing","trip-reference")

    def test_wrong_trip_shape(self):
        self.invalid("trips.txt","shape_id","missing","trip-reference")

    def test_wrong_stop_time_trip(self):
        self.invalid("stop_times.txt","trip_id","missing","stop-time-reference")

    def test_wrong_stop_time_stop(self):
        self.invalid("stop_times.txt","stop_id","missing","stop-time-reference")

    def test_duplicate_stop(self):
        data = fixture()
        data["stops.txt"].append(copy.deepcopy(data["stops.txt"][0]))
        with self.assertRaisesRegex(Rejected,"duplicate-or-empty-id"):
            self.result(data)

    def test_duplicate_sequence(self):
        self.invalid("stop_times.txt","stop_sequence","1","trip-stop-order",1)

    def test_invalid_sequence(self):
        self.invalid("shapes.txt","shape_pt_sequence","-1","sequence")

    def test_duplicate_shape_point(self):
        self.invalid("shapes.txt","shape_pt_sequence","01","shape-key",1)

    def test_clock_padding_and_extended_hours(self):
        self.assertEqual(clock(" 4:19:00"), 15540)
        self.assertEqual(clock("25:06:00"), 90360)
        for value in ("-1:00:00","4:60:00","48:00:00","4:1:00",""):
            with self.assertRaises(Rejected):
                clock(value)

    def test_departure_before_arrival(self):
        self.invalid("stop_times.txt","departure_time","04:18:00","stop-time-order")

    def test_next_stop_arrival_before_prior_departure(self):
        self.invalid("stop_times.txt","arrival_time","04:18:00","trip-stop-order",1)

    def test_missing_trip_stop_times(self):
        data = fixture()
        data["trips.txt"].append(dict(data["trips.txt"][0],trip_id="without-stops"))
        with self.assertRaisesRegex(Rejected,"missing-stop-times"):
            self.result(data)

    def test_missing_column(self):
        data = fixture(); data["stops.txt"] = [{"not_stop_id":"a"}]
        with self.assertRaisesRegex(Rejected,"columns"):
            self.result(data)

    def test_duplicate_header_and_malformed_csv(self):
        for sample in ("stop_id,stop_id\na,b\n", 'stop_id\n"unclosed\n', "stop_id\na,b\n"):
            data = fixture();data["stops.txt"] = sample
            with self.assertRaises(Rejected):
                self.result(data)

    def test_unexpected_member_or_exception(self):
        for member in ("calendar_dates.txt", "frequencies.txt", "../stops.txt", "stops.txt", "vehicle_positions.pb"):
            with self.assertRaisesRegex(Rejected,"unexpected-profile"):
                qualified_catalog(encode(fixture(), (member, "not reviewed")), "20261228")

    def test_missing_member(self):
        data = fixture();del data["feed_info.txt"]
        with self.assertRaisesRegex(Rejected,"unexpected-profile"):
            self.result(data)

    def test_invalid_zip_and_archive_limit(self):
        with self.assertRaisesRegex(Rejected,"archive-or-csv"):
            qualified_catalog(b"bad", "20261228")
        with patch("ridekc_static_catalog_gate.MAX_ARCHIVE",3):
            with self.assertRaisesRegex(Rejected,"archive-size"):
                self.result()

    def test_uncompressed_limit(self):
        with patch("ridekc_static_catalog_gate.MAX_EXPANDED",3):
            with self.assertRaisesRegex(Rejected,"archive-member"):
                self.result()

    def test_row_limit(self):
        with patch("ridekc_static_catalog_gate.MAX_ROWS",1):
            with self.assertRaisesRegex(Rejected,"row-limit"):
                self.result()

    def test_output_no_ids_or_track_fields(self):
        x = self.result()
        self.assertNotIn("trips", x)
        self.assertNotIn("tracks", x)
        self.assertNotIn("coordinates", x)
        self.assertEqual(x["catalogTrips"],1)
        self.assertEqual(x["catalogStopTimes"],2)
        self.assertEqual(x["catalogShapes"],1)
        self.assertEqual(x["catalogStops"],2)
        self.assertEqual(len(x["sha256"]),64)


if __name__ == "__main__":
    unittest.main()
