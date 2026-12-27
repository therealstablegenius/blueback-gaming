import {build} from 'esbuild';
await build({entryPoints:['graphics/AxiomHighFidelityPipeline.js'],bundle:true,format:'esm',minify:true,outfile:'public/no-one-can-hear-you-scream/src/graphics/Cinematic.js',plugins:[{name:'reuse-three',setup(b){b.onResolve({filter:/^three$/},()=>({path:'../../vendor/three.module.js',external:true}));}}]});
