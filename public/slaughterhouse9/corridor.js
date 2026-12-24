import {KcmoEnuTransform,KCMO_WAYPOINTS} from './geo.js';

export function corridor({road,terrain}){
  const start=KCMO_WAYPOINTS.INDEPENDENCE_AVE,goal=KCMO_WAYPOINTS.CAVE_95TH_STREET;
  const local=p=>new KcmoEnuTransform({latDeg:p.lat,lonDeg:p.lon,altM:p.alt});
  const frame=local(start),pad=local(goal);
  function height(lat,lon){
    for(const a of terrain){
      if(lat<a.s||lat>a.n||lon<a.w||lon>a.e)continue;
      const X=(lon-a.w)/(a.e-a.w)*(a.nx-1),Y=(lat-a.s)/(a.n-a.s)*(a.ny-1);
      const x=Math.min(a.nx-2,Math.floor(X)),y=Math.min(a.ny-2,Math.floor(Y));
      const i=x+y*a.nx,u=X-x,v=Y-y;
      const row=j=>a.dm[j]*(1-u)+a.dm[j+1]*u;
      return (row(i)*(1-v)+row(i+a.nx)*v)/10;
    }
    return null;
  }
  const label={2:'Prospect Ave',4:'Stonewall Ct',5:'Wabash Ave',6:'Olive St',9:'Park Ave',11:'Brooklyn Ave',12:'Garfield Ave',13:'Maple Blvd'};
  let distance=0,prev;
  const line=road.map(([lat,lon],i)=>{
    const [x,,z]=frame.gpsToLocal(lat,lon,start.alt);
    if(prev)distance+=Math.hypot(x-prev.x,z-prev.z);
    prev={x,z,at:distance,name:label[i]};return prev;
  });
  // Project the start pin onto the nearest TIGER centreline segment.
  let best=Infinity,offset=0;
  for(let i=1;i<line.length;i++){
    const a=line[i-1],b=line[i],dx=b.x-a.x,dz=b.z-a.z;
    const u=Math.max(0,Math.min(1,-(a.x*dx+a.z*dz)/(dx*dx+dz*dz)));
    const d=Math.hypot(a.x+u*dx,a.z+u*dz);
    if(d<best){best=d;offset=a.at+u*(b.at-a.at)}
  }
  for(const p of line)p.at-=offset;
  const crossings=line.filter(p=>p.name&&p.at>=0&&p.at<=720);
  function avenue(m){
    let i=1;
    while(i<line.length-1&&line[i].at<m)i++;
    const a=line[i-1],b=line[i],u=(m-a.at)/(b.at-a.at);
    const p=frame.localToGps(a.x+u*(b.x-a.x),0,a.z+u*(b.z-a.z));
    const bearing=(360+Math.atan2(b.x-a.x,a.z-b.z)*180/Math.PI)%360;
    return {lat:p.latDeg,lon:p.lonDeg,elevation:height(p.latDeg,p.lonDeg),bearing};
  }
  const portal=avenue(720);
  function point(act,status={}){
    if(act===1){
      const d=720*(status.progress||0);
      return {...avenue(d),grade:(avenue(d+12).elevation-avenue(d-12).elevation)/24,crossings};
    }
    if(act===9){
      const p=pad.localToGps(...(status.gpsOffset||[0,0,0]));
      return {lat:p.latDeg,lon:p.lonDeg,elevation:height(p.latDeg,p.lonDeg)};
    }
    const u=(act-1)/7,lat=portal.lat+(goal.lat-portal.lat)*u,lon=portal.lon+(goal.lon-portal.lon)*u;
    return {lat,lon,elevation:height(lat,lon),fictional:true};
  }
  return {point,height,crossings,anchorOffset:best,surface(x,z){const p=pad.localToGps(x,0,z);return height(p.latDeg,p.lonDeg)}};
}
