import {auditSyntheticZoning} from './parcel-zoning-audit.mjs';
import {pathToFileURL} from 'node:url';
// No geographic transform, real property identifiers or actual zoning codes.
export function toyFixture() {
  return {coordinateSpace:'fictional-integer-grid-v1',
    parcelAsOf:'2026-12-27',zoningAsOf:'2026-12-27',overlayAsOf:'2026-12-27',
    overlaysComplete:true,ruleFrom:'2026-01-01',ruleThrough:'2026-12-31',
    parcels:[0,10,20,30,40,50,60,70].map(x=>[x,0,x+10,10]),
    zones:[
      {code:'DEMO-A',box:[0,0,10,10]},
      {code:'DEMO-A',box:[10,0,15,10]},{code:'DEMO-B',box:[15,0,20,10]},
      {code:'DEMO-A',box:[20,0,25,10]},
      {code:'DEMO-A',box:[30,0,39,10]},{code:'DEMO-B',box:[35,0,40,10]},
      {code:'DEMO-B',box:[50,0,60,10]},
      {code:'DEMO-C',box:[60,0,70,10]},
      {code:'DEMO-B',box:[70,0,80,10]}
    ],overlays:[[52,2,58,8]],
    rules:{'DEMO-A':'example-allowed','DEMO-B':'example-conditional','DEMO-C':'example-not-listed'}};
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href)
  console.log(JSON.stringify(auditSyntheticZoning(toyFixture()),null,2));
