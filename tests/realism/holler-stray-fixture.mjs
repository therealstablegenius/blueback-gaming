import * as T from '../../public/the-holler/vendor/three.module.js';
import {dog} from '../../public/the-holler/art.js';
const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(1);
renderer.setClearColor(0x1a1e20);renderer.shadowMap.enabled=true;
renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.outputColorSpace=T.SRGBColorSpace;
document.body.append(renderer.domElement);
const scene=new T.Scene(),m={ash:new T.MeshStandardMaterial({color:0x79766b,roughness:.8}),black:new T.MeshStandardMaterial({color:0x141616,roughness:.47,metalness:.12})};
const g=dog(scene,m,0,0,0);
const ground=new T.Mesh(new T.PlaneGeometry(8,8),new T.MeshStandardMaterial({color:0x383c36,roughness:.95}));
ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;scene.add(ground);
scene.add(new T.HemisphereLight(0xc8d8e2,0x4e463e,2.2));
const key=new T.DirectionalLight(0xffdfb9,2.5);key.position.set(2,3,1.3);key.castShadow=true;key.shadow.mapSize.set(1024,1024);key.shadow.camera.left=-2;key.shadow.camera.right=2;key.shadow.camera.top=2;key.shadow.camera.bottom=-2;key.shadow.bias=-.0004;scene.add(key);
const camera=new T.PerspectiveCamera(36,innerWidth/innerHeight,.05,25);
// Same close, low comparison camera. Pull back on narrow portrait to retain whole dog.
camera.position.set(1.8,.74,2.4).multiplyScalar(innerWidth/innerHeight<1?1.65:1);camera.lookAt(0,.43,0);
scene.updateMatrixWorld(true);renderer.render(scene,camera);
window.__STRAY_FIXTURE__={projection:camera.projectionMatrix.toArray(),matrix:camera.matrixWorld.toArray(),
 minY:new T.Box3().setFromObject(g,true).min.y,meshCount:g.children.length,draws:renderer.info.render.calls,triangles:renderer.info.render.triangles,
 width:innerWidth,height:innerHeight,revision:T.REVISION};
