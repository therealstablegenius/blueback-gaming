// Compare existing normalized adapter to an independent fictional altitude oracle; no network.
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {cases,validateFixture} from './air-altitude-fixture-gate.mjs';

export function checkAgainst(normalize,AIRPORT){
  if(typeof normalize!=='function'||!AIRPORT)throw new Error('Expected local normalized adapter');
  let expectedEligible=0,adapterAccepted=0,falseAccepted=0,falseRejected=0,oracleErrors=0;
  const falseAcceptReasons={};
  for(const {name,f,expected} of cases()){
    const gate=validateFixture(f);
    if(gate.fixtureEligible!==expected||gate.productionEligible!==false)oracleErrors++;
    if(expected)expectedEligible++;
    // Fictional in-range normalized input; coordinates are static public airport reference,
    // never an aircraft observation. Identifier is fixed synthetic placeholder only.
    const t={public_id:'anon_fixture_altitude00',public_eligible:true,civil:true,
      lat:AIRPORT.lat,lon:AIRPORT.lon,alt_msl_m:f.normalized.altitude,
      heading_deg:90,speed_mps:65,ts_ms:f.normalized.atMs,on_ground:false,kind:'jet'};
    const body=normalize({at:f.receivedAtMs-1000,tracks:[t]},f.receivedAtMs,'FICTIONAL FIXTURE');
    const admitted=body?.state==='AVAILABLE'&&body.tracks.length===1;
    if(admitted)adapterAccepted++;
    if(admitted&&!gate.fixtureEligible){falseAccepted++;falseAcceptReasons[gate.reason]=(falseAcceptReasons[gate.reason]||0)+1;}
    if(!admitted&&gate.fixtureEligible)falseRejected++;
  }
  return {fixtureCases:cases().length,expectedEligible,adapterAccepted,falseAccepted,falseRejected,oracleErrors,falseAcceptReasons,
    strictPass:oracleErrors===0&&falseAccepted===0&&falseRejected===0,
    productionEligible:false};
}

if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
  try{
    const file=process.argv[2];
    if(!file||process.argv.length!==3)throw new Error('Supply exact local adapter path only');
    const m=await import(pathToFileURL(resolve(file)).href);
    const result=checkAgainst(m.normalize,m.AIRPORT);
    console.log(JSON.stringify(result,null,2));
    if(!result.strictPass)process.exitCode=1;
  }catch{
    console.error('Local fixture gate could not execute');
    process.exitCode=2;
  }
}
