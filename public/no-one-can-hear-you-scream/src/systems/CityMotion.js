export const LIMIT=118;
export const ROAD=[-90,-30,30,90];
export const SITES=[
 {x:-30,z:-20,label:'31st & Prospect'},{x:30,z:-80,label:'Boarded rowhouse'},{x:-90,z:20,label:'Cistern entrance'},
 {x:-30,z:80,label:'Rail spur depot'},{x:90,z:-20,label:'Evidence warehouse'},{x:30,z:80,label:'Boiler plant'},
 {x:90,z:80,label:'Flooded chapel'},{x:-90,z:-80,label:'Iron foundry'},{x:30,z:20,label:'Observation annex'}
];
export const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
export function moveCity(body,dx,dz,blocks,r=.5){
 const blocked=(x,z)=>blocks.some(b=>Math.abs(x-b.x)<b.w/2+r&&Math.abs(z-b.z)<b.d/2+r);
 const n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.65));
 let collided=false;
 for(let i=0;i<n;i++){const x=clamp(body.x+dx/n,-LIMIT+r,LIMIT-r),z=clamp(body.z+dz/n,-LIMIT+r,LIMIT-r);
 if(!blocked(x,body.z))body.x=x;else collided=true;
 if(!blocked(body.x,z))body.z=z;else collided=true;}
 return collided;
}
export function stepCar(car,input,dt,blocks){
 dt=clamp(dt,0,.05);const throttle=Number(input.forward)-Number(input.reverse);
 car.speed=clamp(car.speed+throttle*10*dt,-7,24);
 if(!throttle||input.brake)car.speed*=Math.exp(-dt*(input.brake?7:1.6));
 const steer=Number(input.left)-Number(input.right);
 car.heading+=steer*dt*(1.5/(1+Math.abs(car.speed)*.04))*clamp(Math.abs(car.speed)/2,0,1)*Math.sign(car.speed);
 const hit=moveCity(car,-Math.sin(car.heading)*car.speed*dt,-Math.cos(car.heading)*car.speed*dt,blocks,1.7);
 if(hit)car.speed*=.15;
 return car;
}
