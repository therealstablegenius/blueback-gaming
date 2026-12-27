import * as THREE from './three.module.js';
// Blueback courtroom training adapter. Reuses the layout/dimensions of courtroom.js
// (bench, witness box, jury, counsel tables, gallery). No live docket or jail state.
export function buildSchoolCourt(){
 const g=new THREE.Group(),colors={walnut:0x53392d,oak:0x865e40,dark:0x382923,edge:0x6e4934,carpet:0x6c3434,plaster:0xb3aaa0,brass:0xb99c58,leather:0x372a20,paper:0xe6e0cb};const mats=Object.fromEntries(Object.entries(colors).map(([k,c])=>[k,new THREE.MeshStandardMaterial({color:c,roughness:k==='brass'?.39:.75,metalness:k==='brass'?.42:.06})]));
 const B=(w,h,d,m,x,y,z,ry=0)=>{const a=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mats[m]);a.position.set(x,y,z);a.rotation.y=ry;g.add(a);return a;};
 B(26,.12,32,'carpet',0,-.06,0);B(26,6,.25,'plaster',0,3,-15.9);for(const x of [-13,13])B(.25,6,32,'plaster',x,3,0);
 for(const x of [-13,13]){B(.32,3.1,32,'walnut',x,1.55,0);for(let z=-14;z<15;z+=2.35){B(.12,2.52,2.05,'dark',x-Math.sign(x)*.23,1.59,z);B(.14,2.26,1.79,'oak',x-Math.sign(x)*.29,1.59,z);}}
 B(26,3.1,.32,'walnut',0,1.55,-15.75);for(let x=-11.5;x<=12;x+=2.3){B(2.02,2.52,.11,'dark',x,1.59,-15.53);B(1.78,2.26,.14,'oak',x,1.59,-15.45);}
 B(8,.6,4.5,'walnut',0,.3,-13.2);B(8.15,.10,4.62,'oak',0,.57,-13.2);B(5.5,1.4,1.2,'dark',0,1.3,-11.4);B(5.7,.14,1.43,'oak',0,2.03,-11.4);B(5.56,.13,1.28,'edge',0,.67,-11.4);B(.45,.035,.34,'paper',-.47,2.12,-11.5);
 for(const x of [-1.83,0,1.83]){B(1.58,1.01,.09,'walnut',x,1.32,-10.77);B(1.32,.78,.09,'oak',x,1.32,-10.70);}
 B(2.6,.4,2.6,'walnut',-4.6,.2,-10.8);B(2.2,1.1,.2,'oak',-4.6,.95,-9.6);B(2.30,.15,.38,'edge',-4.6,1.54,-9.55);B(.2,1.1,2.2,'walnut',-3.6,.95,-10.6);
 B(2.6,.3,9.5,'walnut',-10.8,.15,-4.5);B(.2,1.1,9.5,'walnut',-9.5,.55,-4.5);
 for(const x of [-3.4,3.4]){B(3.4,.14,1.6,'oak',x,.85,-3.5);B(3.30,.10,1.52,'walnut',x,.76,-3.5);for(const dx of [-1.5,1.5])B(.13,.77,1.4,'walnut',x+dx,.40,-3.5);B(.40,.028,.55,'paper',x-.24,.937,-3.42);}
 for(let row=0;row<4;row++)for(const x of [-5.8,5.8]){const z=4.2+row*2.4;B(8.5,.15,.79,'walnut',x,.50,z);B(8.42,.09,.67,'leather',x,.61,z);B(8.5,.65,.15,'walnut',x,.85,z+.35);}
 const disc=new THREE.Mesh(new THREE.CircleGeometry(.95,48),mats.brass);disc.position.set(0,4.7,-15.4);g.add(disc);
 const roleTargets={judge:[0,2.1,-11.4],witness:[-4.6,1.7,-10.4],counsel:[3.4,1,-3.5],exhibit:[-3.4,1,-3.5]};
 for(const [role,pos] of Object.entries(roleTargets)){const orb=new THREE.Mesh(new THREE.SphereGeometry(.20,14,10),new THREE.MeshBasicMaterial({color:0xf6bd56,depthTest:false}));orb.position.set(...pos);orb.userData.role=role;orb.renderOrder=10;g.add(orb);}
 g.userData.roleTargets=roleTargets;return g;
}
