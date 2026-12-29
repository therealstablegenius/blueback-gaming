import {readFileSync,mkdtempSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import assert from 'node:assert/strict';
const code=readFileSync(new URL('./kc-wssi-review.mjs',import.meta.url),'utf8');
const tests=readFileSync(new URL('./kc-wssi-review.test.mjs',import.meta.url),'utf8');
const mutants=[
  [
    "receipt expiry",
    "||now-received>p.receiptMaxAgeMs",
    ""
  ],
  [
    "issuer expiry",
    "||now-issue>p.sourceMaxAgeMs",
    ""
  ],
  [
    "issuer future",
    "||issue>received",
    ""
  ],
  [
    "redirect rejection",
    "||m.redirected!==false",
    ""
  ],
  [
    "fixed scope",
    "||m.longitude!==p.longitude",
    ""
  ],
  [
    "mixed cycle",
    "if(accepted&&(accepted.issueUtc!==row.issueUtc||accepted.startUtc!==row.startUtc||accepted.endUtc!==row.endUtc))",
    "if(false)"
  ],
  [
    "point ambiguity",
    "if(accepted&&accepted.impact!==row.impact)",
    "if(false)"
  ],
  [
    "valid end",
    "||now>=end",
    ""
  ],
  [
    "display authority",
    "publicDisplayEligible:false,gameplayAuthority:false});\n}",
    "publicDisplayEligible:true,gameplayAuthority:false});\n}"
  ],
  [
    "synthetic only",
    "m.synthetic!==true||",
    ""
  ],
  [
    "completeness",
    "||m.complete!==true",
    ""
  ],
  [
    "category allowlist",
    "||!impacts.has(row.impact)",
    ""
  ]
];
let rejected=0;
const dir=mkdtempSync(join(tmpdir(),'blueback-wssi-'));
try{
 writeFileSync(join(dir,'kc-wssi-review.test.mjs'),tests);
 for(const [label,a,b] of mutants){
  assert(code.includes(a),'Missing mutation anchor '+label);
  const m=code.replace(a,b);assert.notEqual(m,code);
  writeFileSync(join(dir,'kc-wssi-review.mjs'),m);
  const r=spawnSync(process.execPath,['--test',join(dir,'kc-wssi-review.test.mjs')],{encoding:'utf8',timeout:20000});
  assert(!r.error,r.error?.message);
  assert.equal(r.status,1,label+' unexpectedly passed or failed to launch');
  // Require actual failed test, not syntax/process crash.
  assert.match(r.stdout,/fail [1-9][0-9]*/,label+' no failed native assertions');
  console.log('MUTANT_REJECTED',label);rejected++;
 }
}finally{rmSync(dir,{recursive:true,force:true})}
console.log('WSSI_MUTANTS_REJECTED',rejected,'/',mutants.length);
