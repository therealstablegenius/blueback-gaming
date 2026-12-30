import json
from pathlib import Path
for row in json.loads(Path(__file__).with_name("results.json").read_text()):
    r=row["record"]
    e=r["events"]
    def t(action, detail=None):
        matches=[x["tick"] for x in e if x["action"]==action and x["detail"]==detail]
        assert len(matches)==1,(action,detail,matches)
        return matches[0]
    assert r["completed"]==["A","B","C"] and r["recoveries"]==1 and r["dropped"]==0
    assert t("pause")==t("resume")
    for bay in ("A","B","C"):
        assert t("dock",bay)-t("inbound",bay)==45
        assert t("delivered",bay)-t("outbound",bay)==45
    assert t("work-complete","A")-t("dock","A")==120
    assert t("work-complete","C")-t("dock","C")==100
    assert t("fault","B")-t("dock","B")==45
    assert t("recovered","B")-t("repair","B")==60
    assert t("work-complete","B")-t("recovered","B")==115
    assert row["contextLossBlocked"] and row["reloadFresh"] and row["pauseFrozen"] and row["stationInput"]
    assert not row["errors"] and not row["external"]
    print(row["profile"],"PASS","ticks",r["ticks"],"all 3 pallets; inbound/outbound 45; repair 60; work A120 B45+115 C100; pause frozen; zero dropped")
