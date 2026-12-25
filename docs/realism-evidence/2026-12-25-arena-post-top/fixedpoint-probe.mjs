// Read-only probe against current main engine/axiom/src/fixedpoint.js. Failure cases
// are observed, not fixed here; this game-specific branch does not edit engine code.
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const f=await import(pathToFileURL(resolve(process.argv[2])).href);
for(const [a,b] of [[-2,.5],[2,-.5],[-2,-.5],[2,.5]]){
 const product=f.fromFixed(f.mul(f.toFixed(a),f.toFixed(b)));
 const quotient=f.fromFixed(f.div(f.toFixed(a),f.toFixed(b)));
 console.log(JSON.stringify({a,b,product,expectedProduct:a*b,quotient,expectedQuotient:a/b,pass:product===a*b&&quotient===a/b}));
}
