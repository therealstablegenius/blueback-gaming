export function anatomyParts(type){let items=[];
 function ball(x,y,z,rx,ry,rz,c,label){items.push({x,y,z,rx,ry,rz,c,label})}
 function tube(points,c,w=4,label){for(let i=1;i<points.length;i++){let a=points[i-1],b=points[i];items.push({line:true,a,b,c,w,label,x:(a[0]+b[0])/2,y:(a[1]+b[1])/2,z:(a[2]+b[2])/2})}}
 const skin='#b9876b',bone='#e8d5a3',nerve='#f8d27b',organ='#e67180',blue='#719cfa',teal='#52d8c8';
 function body(kind){let shell=kind==='Skin'||kind==='Whole body', sk=kind==='Skeleton',mus=kind==='Muscle',n=kind==='Nervous',end=kind==='Endocrine';let c=sk?bone:mus?'#c75d6b':shell?skin:'#2c5263';ball(0,1.55,0,.29,.35,.26,c,sk?'Skull':'Head');ball(0,1.13,0,.15,.18,.14,c,'Neck');ball(0,.57,0,.43,.53,.23,c,sk?'Torso framework':mus?'Torso muscles':'Torso');ball(0,-.04,0,.32,.32,.21,c);for(let s of [-1,1]){ball(s*.56,.55,0,.14,.45,.14,c,sk?'Upper arm bones':mus?'Upper arm muscles':'Upper arm');ball(s*.70,-.05,0,.11,.35,.12,c);ball(s*.71,-.47,.03,.12,.16,.08,c);ball(s*.20,-.62,0,.17,.53,.16,c,sk?'Thigh bone':mus?'Thigh muscles':'Thigh');ball(s*.20,-1.36,0,.12,.45,.12,c);ball(s*.20,-1.80,.12,.14,.11,.26,c)}
 if(sk){for(let i=0;i<7;i++){let y=.95-i*.11;for(let s of [-1,1])tube([[0,y,.24],[s*.26,y,.24],[s*.37,y-.06,.07]],bone,5,'Ribs')}tube([[0,1.15,-.19],[0,-.30,-.19]],'#fff1ce',7,'Spine')}
 if(kind==='Whole body'||n||end){ball(0,1.59,.08,.23,.22,.21,'#d6a6cb','Brain');tube([[0,1.30,.24],[0,-.15,.24]],nerve,5,'Spinal cord');if(n)for(let s of [-1,1]){tube([[0,.83,.27],[s*.5,.73,.25],[s*.66,.21,.15],[s*.71,-.45,.13]],nerve,3,'Peripheral nerve');tube([[0,-.1,.25],[s*.2,-.53,.20],[s*.2,-1.75,.13]],nerve,3,'Peripheral nerve')}}
 if(kind==='Whole body'){ball(-.20,.65,.20,.16,.29,.14,'#f4a39f','Right lung');ball(.20,.65,.20,.16,.29,.14,'#f4a39f','Left lung');ball(.04,.43,.38,.14,.19,.12,'#f05871','Heart');ball(-.16,.13,.23,.23,.12,.16,'#c68852','Liver');ball(.12,.05,.27,.15,.2,.12,'#ffc598','Stomach');for(let i=0;i<5;i++)ball(0,-.11-i*.06,.22,.22,.04,.12,'#d7a16c')}
 if(end){ball(0,1.39,.29,.045,.045,.04,teal,'Pituitary');ball(0,1.64,.26,.04,.04,.04,'#ffd080','Pineal');ball(0,1.46,.25,.04,.04,.04,nerve,'Hypothalamus');ball(-.09,1.01,.20,.085,.10,.05,'#eb8cc9');ball(.09,1.01,.20,.085,.10,.05,'#eb8cc9','Thyroid');for(let s of [-1,1])ball(s*.19,.30,.27,.10,.05,.06,'#ffa75c','Adrenal');ball(.04,.12,.29,.27,.05,.06,teal,'Pancreas');for(let s of [-1,1]){ball(s*.075,1.03,.155,.025,.025,.018,'#f2e797','Parathyroid (schematic)');ball(s*.19,.18,.17,.10,.14,.07,'#b95f7c','Kidney (reference)')}for(let s of [-1,1])ball(s*.12,-.33,.19,.06,.07,.06,'#cbb2ee','Gonad (schematic)')}
 }
 if(['Whole body','Skin','Skeleton','Muscle','Nervous','Endocrine'].includes(type))body(type);
 else if(type==='Brain'){for(let i=0;i<15;i++){let a=i*2.399;let y=.65*Math.sin(a),x=.55*Math.cos(a);ball(x,y,.15*Math.sin(i),.33,.28,.45,'#ca88b9','Cerebrum')}ball(0,-.65,-.16,.45,.24,.30,'#9a6aca','Cerebellum');ball(0,-.85,.03,.13,.29,.13,'#e4ae8f','Brainstem');}
 else if(type==='Neuron'){ball(0,.15,0,.50,.42,.35,'#dbad66','Cell body');ball(0,.15,.29,.16,.16,.08,'#8c64cb','Nucleus');for(let i=0;i<9;i++){let a=i*Math.PI*2/9;let x=Math.cos(a),y=Math.sin(a);tube([[x*.3,y*.3,0],[x*.8,y*.8,.12],[x*1.1,y*1.2,0]],nerve,5,'Dendrite');tube([[x*.8,y*.8,.12],[x*.9-y*.26,y*.9+x*.26,.2]],nerve,3)}tube([[.3,-.15,0],[.65,-.65,0],[1.3,-.95,0]],nerve,6,'Axon');ball(1.25,-.91,0,.13,.1,.1,teal,'Axon terminal')}
 else if(type==='Heart'){ball(-.25,.30,0,.58,.66,.47,'#df687e','Right side');ball(.25,.12,.02,.54,.80,.40,'#b44663','Left side');ball(0,-.55,0,.33,.40,.32,'#ca4b64');tube([[.14,.53,.05],[.15,1.03,.05],[-.2,1.12,.05],[-.35,.82,.05]],organ,18,'Aorta');tube([[-.27,.4,-.02],[-.55,.95,-.02],[-.73,1.06,.10]],blue,13,'Pulmonary artery');}
 else if(type==='Lungs'){for(let s of [-1,1]){ball(s*.48,.12,0,.43,.88,.34,'#efa7ad',s<0?'Right lung':'Left lung');tube([[0,.9,.33],[s*.38,.48,.34],[s*.6,-.35,.34]],'#e6d4bf',9,'Bronchus');for(let j=0;j<4;j++)tube([[s*.42,.3-j*.17,.36],[s*.7,.45-j*.22,.37]],'#e6d4bf',4)}tube([[0,1.25,.33],[0,.65,.33]],'#e6d4bf',11,'Trachea');ball(0,-.91,0,.95,.13,.35,'#d07376','Diaphragm')}
 else if(type==='Digestive'){tube([[0,1.2,0],[0,.75,0],[.17,.45,0]],'#e4a283',10,'Esophagus');ball(.25,.45,.02,.48,.43,.31,'#eb9b92','Stomach');ball(-.37,.57,-.1,.52,.25,.36,'#aa654e','Liver');ball(-.32,.36,.23,.10,.13,.12,'#8ec57d','Gallbladder');for(let i=0;i<6;i++)ball(0,.04-i*.18,.16,.43,.09,.22,'#f0bd9c','Small intestine');tube([[-.48,-.87,.20],[-.60,.05,.20],[.60,.05,.20],[.60,-.89,.20],[.10,-.94,.20],[.10,-1.22,.20]],'#b784bf',15,'Large intestine')}
 else if(type==='Kidneys'){for(let s of [-1,1]){ball(s*.57,.55,0,.34,.56,.25,'#bf597a','Kidney');tube([[s*.45,.25,.15],[s*.27,-.55,.17],[0,-.73,.16]],'#e8cfa1',5,'Ureter')}ball(0,-.80,.1,.35,.26,.25,'#e7af8b','Bladder')}
 else if(type==='Cell'){ball(0,0,0,1,1,.6,'#338e99','Cell membrane');ball(0,0,.52,.42,.42,.23,'#8e74d0','Nucleus');for(let i=0;i<7;i++){let a=i*2.4;ball(Math.cos(a)*.7,Math.sin(a)*.7,.42,.12,.08,.10,'#f5bf75','Organelle')}}
 else if(type==='Blood'){for(let i=0;i<15;i++){let a=i*2.399;ball(Math.sin(a)*.9,Math.cos(a*1.4)*.95,Math.sin(a*2)*.38,.18,.13,.08,'#d64f65','Red blood cell')}ball(.15,.15,.55,.27,.27,.25,'#e5e9ef','White blood cell')}
 else if(type==='Eye'){ball(0,0,0,.85,.85,.75,'#dce4e8','Eyeball');ball(0,0,.69,.41,.41,.14,'#4aacb5','Iris');ball(0,0,.82,.18,.18,.07,'#152536','Pupil');ball(0,0,-.68,.55,.55,.10,'#cf8b65','Retina (schematic)');tube([[0,0,-.65],[0,0,-1.1]],nerve,10,'Optic nerve')}
 else if(type==='Ear'){for(let i=0;i<25;i++){let a=i*.26;ball(.68*Math.cos(a),.95*Math.sin(a),0,.19,.18,.16,'#d89d85','Outer ear')}ball(0,-.12,.16,.27,.33,.15,'#b46e61','Ear canal (schematic)');tube([[.1,-.1,0],[.55,-.1,-.25],[.85,-.1,-.25]],nerve,8)}
 else throw new Error('Unsupported anatomy model: '+type);
 return items;
}

// MED-120 / DA-09: deterministic topology model, not measured anatomy or hemodynamics.
// Coordinates are dimensionless scene units. One marker represents a conserved blood parcel.
export const circulationNodes = Object.freeze([
 Object.freeze({id:'ra',label:'Right atrium',position:Object.freeze([-.72,.35,.12]),oxygen:'poorer'}),
 Object.freeze({id:'rv',label:'Right ventricle',position:Object.freeze([-.72,-.40,.12]),oxygen:'poorer'}),
 Object.freeze({id:'lung',label:'Lung capillary exchange',position:Object.freeze([0,1.55,-.18]),oxygen:'richer'}),
 Object.freeze({id:'la',label:'Left atrium',position:Object.freeze([.72,.35,.12]),oxygen:'richer'}),
 Object.freeze({id:'lv',label:'Left ventricle',position:Object.freeze([.72,-.40,.12]),oxygen:'richer'}),
 Object.freeze({id:'body',label:'Body tissue capillary exchange',position:Object.freeze([0,-1.55,.18]),oxygen:'poorer'})
]);
export const circulationEdges = Object.freeze([
 'Across the tricuspid valve to the right ventricle.',
 'Through the pulmonary valve, trunk and pulmonary arteries. In lung capillaries, oxygen enters blood and carbon dioxide leaves it.',
 'Through pulmonary veins to the left atrium.',
 'Across the mitral valve to the left ventricle.',
 'Through the aortic valve, aorta and systemic arteries. At tissue capillaries, oxygen reaches tissues and carbon dioxide enters blood.',
 'Through systemic veins and the venae cavae to the right atrium.'
]);
export const circulationTarget = circulationNodes.length * 2;
export function circulationSnapshot(step=0){
 if(!Number.isInteger(step)||step<0||step>circulationTarget)throw new RangeError('Invalid circulation step');
 const node=circulationNodes[step%circulationNodes.length];
 return Object.freeze({step,node,loops:Math.floor(step/circulationNodes.length),complete:step===circulationTarget,tokenCount:1});
}
export function circulationMove(step,destination){
 const before=circulationSnapshot(step);
 if(before.complete)return {state:before,accepted:false,message:'Two model cycles completed. Reset the model to trace again.'};
 const next=circulationSnapshot(step+1);
 if(destination!==next.node.id)return {state:before,accepted:false,message:'Movement blocked: this connection does not carry blood onward from '+before.node.label+'. Inspect the directed route, then try another connection.'};
 return {state:next,accepted:true,message:circulationEdges[step%circulationNodes.length]};
}
export function circulationParts(){
 const nodes=circulationNodes.map((n,i)=>({x:n.position[0],y:n.position[1],z:n.position[2],rx:i===2||i===5?.30:.32,ry:i===2||i===5?.22:.26,rz:.25,c:i===2?'#d19fba':i===5?'#bba76c':'#ad6070',label:n.label}));
 const paths=[
 [circulationNodes[0].position,circulationNodes[1].position],
 [circulationNodes[1].position,[-1.38,-.45,-.18],[-1.38,1.55,-.18],circulationNodes[2].position],
 [circulationNodes[2].position,[1.16,1.55,-.18],circulationNodes[3].position],
 [circulationNodes[3].position,circulationNodes[4].position],
 [circulationNodes[4].position,[1.38,-.50,.18],[1.38,-1.55,.18],circulationNodes[5].position],
 [circulationNodes[5].position,[-1.16,-1.55,.18],[-1.16,.35,.12],circulationNodes[0].position]
 ];
 const pipes=[];
 for(const [i,path] of paths.entries())for(let j=1;j<path.length;j++){
  const a=path[j-1],b=path[j],center=a.map((v,k)=>(v+b[k])/2);
  pipes.push({line:true,a,b,x:center[0],y:center[1],z:center[2],c:'#8ba6b3',w:7});
  if(j===path.length-1){const vector=b.map((v,k)=>v-a[k]),length=Math.hypot(...vector),u=vector.map(v=>v/length),tip=b.map((v,k)=>v-u[k]*.32),base=tip.map((v,k)=>v-u[k]*.22),m=base.map((v,k)=>(v+tip[k])/2);pipes.push({line:true,arrow:true,a:base,b:tip,x:m[0],y:m[1],z:m[2],c:'#f7e6a3',w:13});}
 }
 return [...nodes,...pipes];
}

// DA-13: dimensionless, discrete display of net transfer directions; not a diffusion solver.
// Bits 0 and 1 represent the individual O2 and CO2 markers' completed transfers.
export function gasExchangeSnapshot(mask=0){
 if(!Number.isInteger(mask)||mask<0||mask>3)throw new RangeError('Invalid gas exchange state');
 return Object.freeze({mask,oxygen:mask&1?'blood':'air',carbonDioxide:mask&2?'air':'blood',oxygenTokens:1,carbonDioxideTokens:1,complete:mask===3});
}
export function gasExchangeMove(mask,gas,destination){
 const before=gasExchangeSnapshot(mask);
 const rule=gas==='oxygen'?{bit:1,target:'blood',label:'Oxygen'}:gas==='carbonDioxide'?{bit:2,target:'air',label:'Carbon dioxide'}:null;
 if(!rule||!['air','blood'].includes(destination))return {state:before,accepted:false,message:'Choose a displayed gas marker and a compartment.'};
 if(mask&rule.bit)return {state:before,accepted:false,message:rule.label+' already crossed in this model. Restart to repeat.'};
 if(destination!==rule.target)return {state:before,accepted:false,message:rule.label+' marker stayed in its starting compartment. Inspect the net transfer directions and move it across the barrier.'};
 return {state:gasExchangeSnapshot(mask|rule.bit),accepted:true,message:rule.label+' moved across the barrier into '+(destination==='air'?'the alveolar air space.':'capillary blood.')};
}
export function gasExchangeParts(mask=0){
 const state=gasExchangeSnapshot(mask);
 const ellipsoid=(x,y,z,rx,ry,rz,c,label)=>({x,y,z,rx,ry,rz,c,label});
 const x=where=>where==='air'?-.84:.84;
 return [
  ellipsoid(-.84,0,-.26,.74,.89,.37,'#76bcb7','Alveolar air space (cutaway)'),
  ellipsoid(.84,0,-.26,.74,.89,.37,'#b46675','Pulmonary capillary blood (cutaway)'),
  ellipsoid(0,0,-.13,.075,.96,.35,'#e9d9ad','Thin exchange barrier (exaggerated)'),
  ellipsoid(x(state.oxygen),.31,.35,.16,.16,.16,'#ffd56b','Oxygen marker (round)'),
  ellipsoid(x(state.carbonDioxide),-.31,.35,.23,.12,.12,'#a5baff','Carbon dioxide marker (oval)')
 ];
}
