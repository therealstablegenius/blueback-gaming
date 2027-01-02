// Local reviewed KC v1 JSON only. Prints aggregate QA, not raw source records.
import {readFile, stat} from 'node:fs/promises';
import {auditLegacyTile} from './building-audit.mjs';
const [path,...rest]=process.argv.slice(2);
if(!path||rest.length) {
  console.error('Usage: node gis/geotwin/audit-file.mjs <authorized-local-tile.json>');
  process.exitCode=2;
} else {
  try {
    const info=await stat(path);
    if(!info.isFile()||info.size>8_000_000)throw Error('unsupported input');
    const report=auditLegacyTile(JSON.parse(await readFile(path,'utf8')));
    console.log(JSON.stringify(report,null,2));
  } catch {
    console.error('Unable to audit: expected a bounded local KC v1 JSON tile.');
    process.exitCode=1;
  }
}
