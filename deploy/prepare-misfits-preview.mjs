import { readFileSync, writeFileSync, readdirSync, mkdirSync, statSync, existsSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { gzipSync } from 'node:zlib';
import assert from 'node:assert/strict';
const src=resolve(process.argv[2]||'');
const dst=resolve('public/hooligan-kc');
assert.ok(process.argv[2] && src!==dst, 'Use the verified standalone Godot export directory');
mkdirSync(dst,{recursive:true});
assert.ok(!existsSync(join(dst,'index.html')), 'Refuse to overwrite an existing game export');
const entries=readdirSync(src,{withFileTypes:true}).filter(e=>e.isFile() && /^index\.[a-z0-9.-]+$/i.test(e.name));
assert.ok(entries.some(e=>e.name==='index.html')&&entries.some(e=>e.name==='index.wasm')&&entries.some(e=>e.name==='index.pck')&&entries.some(e=>e.name==='index.js'), 'Incomplete Godot release');
const limit=25*1024*1024-1024;
let html=readFileSync(join(src,'index.html'),'utf8');
function output(name,content) {
  const bytes=Buffer.isBuffer(content)?content:Buffer.from(content);
  assert.ok(bytes.length<=limit, 'Static asset exceeds upload ceiling: '+name+' '+bytes.length);
  writeFileSync(join(dst,name),bytes,{flag:'wx'});
  console.log(name,bytes.length);
}
const wasm=readFileSync(join(src,'index.wasm'));
const compressed=wasm.length>limit;
for(const e of entries){
  if(e.name==='index.html'||e.name==='index.wasm')continue;
  output(e.name,readFileSync(join(src,e.name)));
}
if(compressed){
  output('index.wasm.gz',gzipSync(wasm,{level:9}));
  const loader=`(() => {
    const target=new URL("./index.wasm",location.href);
    const packed=new URL("./index.wasm.gz",location.href);
    const original=globalThis.fetch.bind(globalThis);
    globalThis.fetch=async (input,init)=>{
      const url=new URL(input instanceof Request?input.url:String(input),location.href);
      if(url.origin!==target.origin||url.pathname!==target.pathname)return original(input,init);
      if(typeof DecompressionStream!=="function")throw Error("This browser does not support the compressed Hooligan KC WebAssembly preview.");
      const response=await original(packed.href,init);
      if(!response.ok||!response.body)throw Error("Hooligan KC WebAssembly download failed: "+response.status);
      return new Response(response.body.pipeThrough(new DecompressionStream("gzip")),{status:200,headers:{"Content-Type":"application/wasm","Content-Length":"${wasm.length}"}});
    };
  })();`;
  output('wasm-loader.js',loader);
  html=html.replace(/(<head[^>]*>)/i,'$1\n<script src="./wasm-loader.js"></script>');
}else output('index.wasm',wasm);
let script=0,style=0;
html=html.replace(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi,(all,attrs,code)=>{
  if(/\bsrc\s*=/i.test(attrs)||!code.trim())return all;
  const name='boot-'+(++script)+'.js';
  output(name,code);
  return '<script'+attrs+' src="./'+name+'"></script>';
});
html=html.replace(/<style\b[^>]*>([\s\S]*?)<\/style>/gi,(_all,css)=>{
  const name='boot-'+(++style)+'.css';
  output(name,css);
  return '<link rel="stylesheet" href="./'+name+'">';
});
output('index.html',html);
output('build-info.json',JSON.stringify({wasmOriginalBytes:wasm.length,wasmPacked:compressed,sourceCommit:'3893406ecd32cf0febae190e0c0fbdcbf0a73b1f',engine:'Godot 4.3 stable',releaseMode:true},null,2)+'\n');
