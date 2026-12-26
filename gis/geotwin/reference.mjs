// Offline adapter to repository's existing source fixture and browser geometry code.
// Import via disposable .mjs files to avoid the nested CommonJS browser package.
import {mkdtemp,readFile,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {buildTile, GRID as serverGrid} from '../../src/kc-tiles.ts';
import {fakeSources} from '../../deploy/kc-fixture.mjs';
import {auditLegacyTile,GRID} from './building-audit.mjs';
import assert from 'node:assert/strict';
export async function referenceFixture() {
  const dir=await mkdtemp(join(tmpdir(),'kc-geotwin-'));
  try {
    const load=async name=>{
      const src=new URL('../../axiom0-casino/floor/'+name+'.js',import.meta.url);
      const out=join(dir,name+'.mjs');
      await writeFile(out,await readFile(src));
      return import(pathToFileURL(out).href);
    };
    const G=await load('kc-grid'), Core=await load('truth-ave-core');
    assert.deepEqual(serverGrid,GRID);
    assert.deepEqual(G.GRID,GRID);
    const {c,r}=G.tileAt(39.0768,-94.5522);
    const raw=await buildTile(c,r,fakeSources({onlyReal:true}));
    const before=JSON.stringify(raw);
    const geo=Core.makeGeodesic();
    const decoded=G.decodeTile(raw,(lat,lon)=>geo.toMeters(lat,lon));
    const added=G.fillAddresses(decoded);
    const report=auditLegacyTile(raw,{inputClass:'repository-reference-fixture',projectedBuildings:decoded.buildings});
    assert.equal(JSON.stringify(raw),before,'raw tile stays unchanged');
    assert.equal(report.projection.simulatedAddressFillEntries,added);
    return {report,raw,decoded};
  } finally {await rm(dir,{recursive:true,force:true});}
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  console.log(JSON.stringify((await referenceFixture()).report,null,2));
}
