// Original Blueback acquisition adapter. Uses the Draco decoder distributed by three@0.170.0.
// Usage: node decode-lro.cjs SOURCE.glb OUTPUT.glb /path/to/draco_decoder.js
const fs=require('node:fs'), os=require('node:os'), path=require('node:path'), assert=require('node:assert/strict');
async function run(){
 const [input,output,decoderPath]=process.argv.slice(2);
 const temp=fs.mkdtempSync(path.join(os.tmpdir(),'lro-decoder-'));
 try {
  const modulePath=path.join(temp,'decoder.cjs');fs.copyFileSync(decoderPath,modulePath);
  const draco=await require(modulePath)({});const decoder=new draco.Decoder();
  const data=fs.readFileSync(input), jsonSize=data.readUInt32LE(12);
  assert.equal(data.toString('ascii',0,4),'glTF'); assert.equal(data.readUInt32LE(4),2);
  const g=JSON.parse(data.subarray(20,20+jsonSize));const bin=data.subarray(28+jsonSize);
  assert.equal(g.images,undefined);assert.deepEqual(g.extensionsRequired,['KHR_draco_mesh_compression']);
  const oldViews=g.bufferViews;g.bufferViews=[];let size=0;const chunks=[];
  function add(a, accessor, target){
   assert.equal(a.length,accessor.count*(accessor.type==='SCALAR'?1:3));
   const b=Buffer.from(a.buffer,a.byteOffset,a.byteLength),padding=(4-b.length%4)%4;
   accessor.bufferView=g.bufferViews.length;g.bufferViews.push({buffer:0,byteOffset:size,byteLength:b.length,target});
   chunks.push(b,Buffer.alloc(padding));size+=b.length+padding;
  }
  for(const mesh of g.meshes)for(const p of mesh.primitives){
   const extension=p.extensions.KHR_draco_mesh_compression, view=oldViews[extension.bufferView];
   const buffer=new draco.DecoderBuffer();buffer.Init(new Int8Array(bin.subarray(view.byteOffset||0,(view.byteOffset||0)+view.byteLength)),view.byteLength);
   const geom=new draco.Mesh(),status=decoder.DecodeBufferToMesh(buffer,geom);assert.ok(status.ok(),status.error_msg());
   for(const [key,unique] of Object.entries(extension.attributes)){
    const a=g.accessors[p.attributes[key]], attribute=decoder.GetAttributeByUniqueId(geom,unique);
    assert.equal(a.componentType,5126);assert.equal(attribute.num_components(),3);assert.equal(geom.num_points(),a.count);
    const bytes=a.count*12, ptr=draco._malloc(bytes);assert.ok(decoder.GetAttributeDataArrayForAllPoints(geom,attribute,draco.DT_FLOAT32,bytes,ptr));
    const values=new Float32Array(draco.HEAPF32.buffer,ptr,a.count*3).slice();draco._free(ptr);assert.ok(values.every(Number.isFinite));
    if(key==='POSITION'){a.min=[Infinity,Infinity,Infinity];a.max=[-Infinity,-Infinity,-Infinity];for(let i=0;i<values.length;i++){const axis=i%3;a.min[axis]=Math.min(a.min[axis],values[i]);a.max[axis]=Math.max(a.max[axis],values[i]);}}
    add(values,a,34962);
   }
   const a=g.accessors[p.indices],count=geom.num_faces()*3;assert.equal(a.count,count);
   const ptr=draco._malloc(count*4);assert.ok(decoder.GetTrianglesUInt32Array(geom,count*4,ptr));
   const values=new Uint32Array(draco.HEAPU32.buffer,ptr,count).slice();draco._free(ptr);
   assert.ok(values.every(i=>i<geom.num_points()));if(a.componentType===5123){assert.ok(values.every(i=>i<65536));add(Uint16Array.from(values),a,34963);}else{assert.equal(a.componentType,5125);add(values,a,34963);}
   delete p.extensions;draco.destroy(status);draco.destroy(geom);draco.destroy(buffer);
  }
  draco.destroy(decoder);delete g.extensionsRequired;delete g.extensionsUsed;g.buffers=[{byteLength:size}];
  const json=Buffer.from(JSON.stringify(g));const padded=Buffer.concat([json,Buffer.alloc((4-json.length%4)%4,32)]);
  const head=Buffer.alloc(20);head.write('glTF');head.writeUInt32LE(2,4);head.writeUInt32LE(28+padded.length+size,8);head.writeUInt32LE(padded.length,12);head.write('JSON',16);
  const bh=Buffer.alloc(8);bh.writeUInt32LE(size);bh.writeUInt32LE(0x004e4942,4);fs.writeFileSync(output,Buffer.concat([head,padded,bh,...chunks]));
 }finally{fs.rmSync(temp,{recursive:true,force:true})}
}
run().catch(e=>{console.error(e);process.exitCode=1});
