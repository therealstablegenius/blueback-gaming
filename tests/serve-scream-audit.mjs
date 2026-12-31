import {build} from 'esbuild';
import {createServer} from 'node:http';
import {resolve} from 'node:path';
const bundle=await build({entryPoints:['tests/scream-audit-entry.mjs'],bundle:true,format:'esm',write:false,plugins:[{name:'single-three',setup(b){b.onResolve({filter:/vendor\/three\.module\.js$/},()=>({path:resolve('node_modules/three/build/three.module.js')}));}}]});
createServer((req,res)=>{
 if(req.url==='/audit.js'){res.setHeader('Content-Type','text/javascript');res.end(bundle.outputFiles[0].contents);}
 else if(req.url==='/favicon.ico'){res.writeHead(204);res.end();}
 else res.end('<!doctype html><title>Scream WebGL audit</title><script type="module" src="/audit.js"></script>');
}).listen(5173,'127.0.0.1');
