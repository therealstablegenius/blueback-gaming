// Reuses the versions already specified by engine/axiom/package.json.
// Usage: node compress-lro.mjs asset-dir [engine-or-isolated-dependency-root]
import {createRequire} from 'node:module';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {rename} from 'node:fs/promises';
const root=resolve(process.argv[3]||'engine/axiom'), dir=resolve(process.argv[2]);
const req=createRequire(join(root,'package.json'));
const load=async id=>import(pathToFileURL(req.resolve(id)).href);
const {NodeIO}=await load('@gltf-transform/core');
const {ALL_EXTENSIONS,EXTMeshoptCompression}=await load('@gltf-transform/extensions');
const {dedup,prune,weld,reorder,quantize}=await load('@gltf-transform/functions');
const {MeshoptDecoder,MeshoptEncoder}=await load('meshoptimizer');
await Promise.all([MeshoptDecoder.ready,MeshoptEncoder.ready]);
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder,'meshopt.encoder':MeshoptEncoder});
for(const tier of ['high','medium','low']){
 const file=join(dir,tier+'.glb'),doc=await io.read(file);
 if(doc.getRoot().listExtensionsUsed().some(e=>e.extensionName===EXTMeshoptCompression.EXTENSION_NAME))throw Error('Use freshly baked tiers');
 await doc.transform(dedup(),prune({keepAttributes:false,keepExtras:true}),weld(),reorder({encoder:MeshoptEncoder,target:'size'}),quantize({quantizePosition:14,quantizeNormal:10,quantizeTexcoord:14}));
 doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({method:EXTMeshoptCompression.EncoderMethod.FILTER});
 const out=file+'.tmp.glb';await io.write(out,doc);await rename(out,file);
}
