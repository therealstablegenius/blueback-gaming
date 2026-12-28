import { test } from "node:test";
import assert from "node:assert/strict";
import { qualifyWaterTemperature, META_URL, OBS_URL, SITE, PARAMETER, STATISTIC } from "./st-joseph-water-temperature.mjs";
const f = properties => ({type:"FeatureCollection",numberMatched:1,numberReturned:1,links:[],features:[{type:"Feature",properties}]});
const checkedAt = "2026-12-28T19:05:00Z";
function fixture() {
  const p={monitoring_location_id:SITE,parameter_code:PARAMETER,statistic_id:STATISTIC,unit_of_measure:"degC",time_series_id:"synthetic.series"};
  const receipt=url=>({url,status:200,redirected:false,contentType:"application/geo+json",cacheControl:"no-store",receivedAt:checkedAt});
  return {checkedAt,metadata:f({monitoring_location_id:SITE,parameter_code:PARAMETER,statistic_id:STATISTIC,unit_of_measure:"degC",id:p.time_series_id,computation_identifier:"Instantaneous"}),
    observation:f({...p,approval_status:"Provisional",qualifier:null,time:"2026-12-28T18:30:00Z",last_modified:"2026-12-28T18:45:00Z",value:"0.8"}),
    metaReceipt:receipt(META_URL),obsReceipt:receipt(OBS_URL)};
}
const p = (x,k) => x[k].features[0].properties;
test("fresh fixture only candidate, sanitized exact fields",()=>{
  assert.deepEqual(qualifyWaterTemperature(fixture()),{status:"candidate-only",sourceClass:"USGS provisional observation candidate",ageMs:2100000,valueC:0.8,approval:"Provisional",measuredAt:"2026-12-28T18:30:00Z"});
});
const cases=[
  ["stale original time despite recent modification",x=>p(x,"observation").time="2026-12-28T07:00:00Z","stale"],
  ["future measurement",x=>p(x,"observation").time="2026-12-28T19:10:00Z","timestamp-unverified"],
  ["modified before measurement",x=>p(x,"observation").last_modified="2026-12-28T18:20:00Z","timestamp-unverified"],
  ["modified after receipt",x=>p(x,"observation").last_modified="2026-12-28T19:06:00Z","timestamp-unverified"],
  ["invalid calendar date",x=>p(x,"observation").time="2026-11-31T18:30:00Z","timestamp-unverified"],
  ["not UTC",x=>p(x,"observation").time="2026-12-28T12:30:00-06:00","timestamp-unverified"],
  ["invalid clock",x=>x.checkedAt="yesterday","invalid-clock"],
  ["wrong station",x=>p(x,"observation").monitoring_location_id="USGS-06818500","series-unverified"],
  ["wrong variable",x=>p(x,"metadata").parameter_code="00060","series-unverified"],
  ["wrong statistic",x=>p(x,"metadata").statistic_id="00003","series-unverified"],
  ["wrong units",x=>p(x,"observation").unit_of_measure="degF","series-unverified"],
  ["missing series",x=>delete p(x,"metadata").id,"series-unverified"],
  ["different series",x=>p(x,"observation").time_series_id="different","series-unverified"],
  ["mean instead of instantaneous",x=>p(x,"metadata").computation_identifier="Mean","series-unverified"],
  ["next page",x=>x.observation.links.push({rel:"next"}),"series-unverified"],
  ["multiple matches",x=>x.observation.numberMatched=2,"series-unverified"],
  ["empty collection",x=>x.observation.features=[],"series-unverified"],
  ["unknown approval",x=>p(x,"observation").approval_status="Unknown","quality-unverified"],
  ["missing qualifier",x=>delete p(x,"observation").qualifier,"quality-unverified"],
  ["qualified result",x=>p(x,"observation").qualifier="Ice","quality-unverified"],
  ["empty value",x=>p(x,"observation").value="","value-unverified"],
  ["non-string value",x=>p(x,"observation").value=0.8,"value-unverified"],
  ["nonfinite value",x=>p(x,"observation").value="NaN","value-unverified"],
  ["out of screening range",x=>p(x,"observation").value="78","value-unverified"],
  ["rate limited",x=>x.obsReceipt.status=429,"transport-unverified"],
  ["redirect",x=>x.obsReceipt.redirected=true,"transport-unverified"],
  ["wrong endpoint",x=>x.obsReceipt.url=META_URL,"transport-unverified"],
  ["HTML response",x=>x.obsReceipt.contentType="text/html","transport-unverified"],
  ["cache directive absent",x=>delete x.obsReceipt.cacheControl,"transport-unverified"],
  ["receipt stale",x=>x.metaReceipt.receivedAt="2026-12-28T18:00:00Z","transport-unverified"]
];
for (const [name,change,reason] of cases) test(name,()=>{
  const x=fixture();change(x);
  const result=qualifyWaterTemperature(x);
  assert.equal(result.status,"unavailable");assert.equal(result.reason,reason);
  assert.equal("valueC" in result,false);
});
test("exact max age accepted",()=>{const x=fixture();p(x,"observation").time="2026-12-28T18:05:00Z";assert.equal(qualifyWaterTemperature(x).status,"candidate-only");});
test("one second older rejected",()=>{const x=fixture();p(x,"observation").time="2026-12-28T18:04:59Z";assert.equal(qualifyWaterTemperature(x).reason,"stale");});
test("approved data still not live",()=>{const x=fixture();p(x,"observation").approval_status="Approved";assert.equal(qualifyWaterTemperature(x).status,"candidate-only");});

test("metadata feature id supported",()=>{const x=fixture();x.metadata.features[0].id=p(x,"metadata").id;delete p(x,"metadata").id;assert.equal(qualifyWaterTemperature(x).status,"candidate-only");});
test("conflicting feature and property ids rejected",()=>{const x=fixture();x.metadata.features[0].id="conflicting";assert.equal(qualifyWaterTemperature(x).reason,"series-unverified");});
test("malformed input fails closed",()=>assert.equal(qualifyWaterTemperature(null).reason,"invalid-input"));
