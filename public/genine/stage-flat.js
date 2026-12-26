// Ink-and-light alternative for machines without WebGL. One layered puppet
// per character, with joints in local space, separate profiles and wardrobes.
const colors={
  alex:'#ac5d24',emily:'#227174',david:'#3a587a',genine:'#ded5c7',elder:'#8c4c58',
  auctioneer:'#463740',passenger:'#27162c',samuel:'#6c564d',father:'#6e6a52',
  child:'#9a3832',nurse:'#a1c4be',witness:'#615061'
};
const signage={
  auction:'ESTATE   AUCTION     •     LOT  65',garage:'BROOKS    MOTOR    SERVICE',
  factory:'FINAL    ASSEMBLY    •    09',motel:'MOTEL    •    1965',
  museum:'MOTOR   GALLERY',hospital:'WARD    9'
};
const saturate=n=>Math.max(0,Math.min(1,n));
const ease=n=>saturate(n)**2*(3-2*saturate(n));
export function drawFlatStage(canvas,r,beat) {
  const c=canvas.getContext('2d');
  if(!c||!beat)return;
  const w=Math.max(1,canvas.clientWidth),h=Math.max(1,canvas.clientHeight);
  const ratio=Math.min(window.devicePixelRatio||1,2,Math.sqrt(1700000/(w*h)));
  const width=Math.round(w*ratio),height=Math.round(h*ratio);
  if(canvas.width!==width)canvas.width=width;
  if(canvas.height!==height)canvas.height=height;
  const W=1000*width/height,L=W/2,t=r.stageTime||0,place=r.scene.place,night=place!=='dawn';
  const ink='#090a11',white='#fff1ca',lit=night?'#ffbd76':'#ffe8b8';
  const cold=['hospital','garage','factory','museum'].includes(place);
  const beam=cold?'#9ee4ee':lit;
  const rect=(color,x,y,a,b)=>{c.fillStyle=color;c.fillRect(x,y,a,b);};
  function oval(color,x,y,a,b){
    c.fillStyle=color;c.beginPath();c.ellipse(x,y,a,b,0,0,Math.PI*2);c.fill();
  }
  function line(color,size,...pts){
    c.strokeStyle=color;c.lineWidth=size;c.beginPath();c.moveTo(pts[0],pts[1]);
    for(let i=2;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1]);c.stroke();
  }
  function shape(color,...pts){
    c.fillStyle=color;c.beginPath();c.moveTo(pts[0],pts[1]);
    for(let i=2;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1]);c.closePath();c.fill();
  }
  function gradient(from,to,...stops){
    const g=c.createLinearGradient(0,from,0,to);
    stops.forEach((s,i)=>g.addColorStop(i/(stops.length-1),s));return g;
  }
  function glow(x,y,d,color){
    const g=c.createRadialGradient(x,y,0,x,y,d);
    g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');oval(g,x,y,d,d);
  }

  c.save();c.setTransform(height/1000,0,0,height/1000,width/2,0);
  c.lineJoin='round';c.lineCap='round';
  rect(gradient(0,570,'#090f20',night?(cold?'#24515a':'#513543'):'#a85b51',
    night?(cold?'#6fa7a7':'#e78f5e'):'#ffdd95'),-L,0,W,1000);
  const moon=Math.min(320,L*.54);
  glow(moon,285,258,'#fbc49558');oval(white,moon,285,52,52);
  if(place==='void'){
    for(let i=9;i>0;i--){
      const size=i*59;line('#be7e6960',4,-size,600,-size,487-size,size,487-size,size,600);
    }
  }else{
    for(let i=-Math.ceil(L/74);i<=Math.ceil(L/74);i++){
      const x=i*74,top=312+(i*i*39+211)%157;
      rect('#121525',x-40,top,75,604-top);rect('#121525',x,top-21,17,33);
      for(let n=0;n<8;n++)if((17*n+i)%3)rect('#dd9e6880',x-31+32*(n%2),top+13+Math.floor(n/2)*34,10,16);
    }
  }
  const inside=!!signage[place]||place==='church'||place==='home';
  if(inside){
    rect('#0a0d1ae6',-L,0,W,567);
    for(let i=-Math.ceil(L/156);i<=Math.ceil(L/156);i++){
      const x=i*156-62;
      const top=place==='church'?165:248;
      rect(gradient(top,510,cold?'#286583':'#6d3d45',beam),x,top,124,510-top);
      for(let j=0;j<4;j++)rect('#171321',x+31*j,top,5,510-top);
      const step=place==='hospital'?16:60;
      for(let y=top;y<510;y+=step)rect('#171321',x,y,124,6);
    }
    if(place==='church'){
      rect(white,-10,143,20,190);rect(white,-65,194,130,18);glow(0,214,111,'#fff2c199');
    }else if(place==='home'){
      rect('#5b3a33',-82,230,164,335);rect(ink,-76,242,152,323);oval(lit,53,398,7,7);
      shape(lit,-109,272,-76,197,-23,197,10,272);glow(-53,252,227,'#feb55288');
    }else{
      const sw=Math.min(540,W*.84),size=sw/(signage[place].length*.68);
      rect(beam,-sw/2,181,sw,68);rect('#121523',2-sw/2,183,sw-4,64);
      c.fillStyle=beam;c.font='bold '+Math.min(36,size)+'px Georgia,serif';
      c.textAlign='center';c.textBaseline='middle';c.fillText(signage[place],0,216,sw-20);
    }
  }
  rect(gradient(547,1000,'#633d39','#201c2b','#080b14'),-L,547,W,453);
  for(let i=-8;i<=8;i++)line('#130f1a66',3,i*73,548,i*231,999);
  if(place==='highway'||place==='street'||place==='dawn'){
    for(const dir of [-1,1]){
      line('#fac8928a',6,dir*91,547,dir*L*1.45,1000);
      rect(ink,dir*L*.78,278,8,277);rect(ink,dir*L*.78-24,271,54,15);
      glow(dir*L*.78,289,123,'#ffa852d9');oval(white,dir*L*.78,287,21,6);
    }
  }
  if(place==='yard'){
    for(let i=-Math.ceil(L/32);i<=Math.ceil(L/32);i++)rect('#39222a',i*32,446+5*(i%3),28,121);
    for(const dir of [-1,1])line(ink,11,dir*230,550,dir*126,185,0,185);
    for(const dx of [-38,38])line(ink,5,dx,186,dx,396);
    rect(ink,-57,392,114,16);
  }
  // A ground haze and broken sodium reflections silhouette the actors.
  glow(0,505,410,cold?'#92d4ed9b':'#ffb67fb0');
  for(let i=0;i<110;i++)rect('#ffdb9530',((i*1979)%101)/101*W-L,560+i%31*10,(i*17)%43+3,1.6);
  if(place==='auction'){
    for(let i=-10;i<=10;i++){
      const x=82*i,y=158-i*i*1.21;
      line(ink,3,x,y,x+82,158-(i+1)**2*1.21);
      shape(i%2?'#ce4d39':'#f5cf9b',x-20,y,x+20,y,x,y+39);
      oval(white,x+31,y-1,4,5);glow(x+31,y,26,'#ffbd737a');
    }
  }
  if(['garage','auction','street','highway','yard','museum','factory','dawn'].includes(place)){
    // Oblique rear silhouette, double beltline, glass and six hot tail lamps.
    c.save();c.translate(0,544);
    const scale=Math.min(1.28,W/646);
    c.scale(scale,scale);oval('#050611bb',0,36,306,33);
    for(const x of [-240,133,270]){
      oval(ink,x,0,38,45);oval('#654942',x,0,27,35);oval('#181a21',x,0,23,31);
      oval('#e2a874',x,0,11,15);
    }
    shape(ink,-305,-56,-145,-83,-66,-140,71,-141,182,-85,309,-79,308,5,244,14,196,-4,-291,2);
    shape('#688899',-131,-85,-61,-133,54,-134,96,-87);
    shape('#34394c',62,-134,77,-134,172,-88,103,-87);
    shape('#13202b',-124,-86,-26,-119,44,-120,89,-90);
    line('#f5cb9a',3,-301,-56,-145,-83,-66,-140,71,-141,182,-85,309,-79);
    line('#e5ac78',3,-302,-37,112,-65,309,-69);
    line('#7e7478',6,-293,-9,112,-23,307,-18);
    rect('#edd5ad',186,-45,54,23);c.fillStyle=ink;c.font='bold 12px sans-serif';c.textAlign='center';
    c.fillText('GENINE',213,-33);
    for(const x of [128,149,170,255,276,297]){
      oval('#cd2a18',x,-46,10,12);oval('#ff835d',x,-46,6,8);glow(x,-46,35,'#ff3108b3');
    }
    c.restore();
  }

  const roles=[...new Set(r.scene.beats.map(b=>b.role))];
  const sale=r.chapter.id===1;
  c.save();
  if(beat.tableau) {
    if(W<1000){c.translate(0,22);c.scale(.81,.81);}
    else {const f=Math.min(1,W/1830);c.translate(W*.205,550*(1-f));c.scale(f,f);}
  }
  const lead=sale?'alex':roles[0],gap=Math.min(352,W/(roles.length+.45));
  const unit=Math.min(1.03,gap/175);
  const people=roles.map((name,i)=>{
    const focus=name===beat.role,hero=name===lead;
    const moving=hero&&beat.index===0&&!focus&&beat.t<2.8&&!beat.tableau;
    let action=moving?'walk':focus?beat.action:'idle';
    if(sale&&hero&&beat.index===2&&!beat.tableau)action='bid';
    const travel=hero?ease(t/2.8):0;
    let x=(i-(roles.length-1)/2)*gap;
    if(hero)x+=gap*((r.stageX||0)*.31-(1-travel)*.25);
    if(beat.action==='embrace'&&['alex','emily'].includes(name)){
      const q=ease(beat.progress*1.6);
      x=x*(1-q)+((name==='alex'?-40:40)*unit-gap*.32)*q;
      action='embrace';
    }
    if(beat.action==='embrace'&&name==='david')x=gap*.91*ease(beat.progress*2.3);
    const y=675+(hero||action==='embrace'?travel*54:0)+(action==='embrace'&&!hero?54:0);
    return {name,x,y,hero,action,focus};
  });
  for(const {name,x,y,hero,action,focus} of people.sort((a,b)=>a.y-b.y)){
    const dir=sale&&hero?1:x<0||x===0&&roles.at(-1)!==name?1:-1;
    const g=focus||action==='embrace'?ease(beat.progress*3):action==='bid'?1:0;
    const kid=name==='child',ghost=name==='genine',lady=['emily','genine','elder','nurse'].includes(name);
    const passenger=name==='passenger',suit=['passenger','auctioneer','samuel'].includes(name);
    const hair=name==='elder'||name==='father'?'#bbb8b7':ink;
    const size=unit*(hero?1.08:.96)*(kid?.66:passenger?1.11:name==='elder'?.92:1);
    const coat=colors[name],skin=passenger?'#c5a8a5':'#603224';
    const walk=action==='walk'||action==='run',stride=walk?Math.sin(t*(action==='run'?12:7)):0;
    const bow=action==='kneel'?g:0;
    const motion=r.reduced?0:Math.sin(t*2.5+roles.indexOf(name));
    const swing=beat.progress<.44?ease(beat.progress/.44):1-ease((beat.progress-.44)/.16);
    c.save();c.translate(x,y);c.scale(size*dir,size);
    oval('#080811a6',-10,2,96,12);
    if(focus)glow(0,-258,181,ghost?'#a9dafa81':'#ffae6081');
    const pelvis=-172+76*bow-6*Math.abs(stride);
    for(const side of [-1,1]){
      const shift=side*stride*42+side*17,raise=Math.max(0,side*stride)*18;
      const knee=shift*.6+12+(side===1?54:0)*bow;
      const foot=shift+(side===1?38:-51)*bow;
      const mid=-84+(side===1?-7:62)*bow;
      line(ink,30,side*16,pelvis,knee,mid,foot,-15-raise);
      line('#33313c',6,side*16+10,pelvis,knee+11,mid,foot+10,-15-raise);
      line(ink,16,foot,-12-raise,foot+21,-9-raise);
    }
    c.translate(0,pelvis+motion*2);
    c.rotate((action==='recoil'?-.22*g:action==='run'?.17:action==='mourn'?.18*g:bow*.17)+stride*.025);
    if(lady||passenger)shape(coat,-37,-65,28,-69,64,127-50*bow,-66,137-50*bow);
    shape(coat,-44,-128,-18,-143,18,-140,38,-123,34,-46,44,16,-46,20,-38,-50);
    shape('#04071177',-44,-128,-16,-118,4,17,-46,20,-38,-50);
    if(suit){
      shape('#ddd1c4',-14,-135,21,-136,12,-55);
      shape(ink,1,-127,12,-127,17,-91,11,-65);
    }
    line(focus?beam:'#b69179',3,-42,-125,-17,-144,16,-141,37,-124);
    if(name==='alex'||name==='david'){
      shape('#18202a',-15,-136,14,-132,14,12,1,12);
      shape('#e0bb8c',-20,-139,3,-114,-5,-88,-22,-117);
      line('#ad906e',2,-24,-77,-5,-79);
      for(let i=0;i<3;i++)oval('#ddbe92',20,-67+i*28,2.4,2.4);
    }
    rect(skin,-15,-166,31,32);
    c.save();c.translate(3,-179);
    c.rotate((action==='mourn'||bow?.41*g:action==='listen'?-.21*g:action==='recoil'?-.24*g:motion*.038));
    oval(hair,-8,-2,32,39);
    if(lady)oval(hair,-26,16,23,ghost?70:29);
    if(name==='elder')oval(hair,-32,-18,16,16);
    shape(skin,-21,-17,14,-28,28,-15,28,0,35,7,28,9,25,28,9,29,-15,16);
    shape('#230d185e',-21,-16,3,-9,11,28,-15,16);
    oval(skin,-8,3,7,10);line(focus?beam:'#b69179',2,19,-24,28,-15,28,0,35,7,28,9);
    line(ink,4,12,-7,23,-8);
    oval(passenger?'#ff340e':white,19,-1,4,2);oval(ink,21,-1,1.6,1.9);
    oval(ink,22,16,6,focus&&beat.speaking!==false?2+3*Math.abs(Math.sin(t*12)):1.5);
    if(name==='nurse')shape('#f5ece3',-24,-30,-33,-48,29,-43,21,-23);
    if(passenger){rect(ink,-51,-24,108,8);rect(ink,-27,-59,57,41);}
    c.restore();
    for(const side of [1,-1]){
      const sx=side*30,sy=-109;
      let a=-side*stride*.67+.08+motion*.028,b=a+.24;
      if(side<0||['cover','plead','pray','embrace','drive','mourn'].includes(action)){
        const gestures={
          bid:[3.42,3.07],
          point:[1.57,1.56],warn:[1.04,2.62],wave:[1.87,3+Math.sin(t*8)*.3],
          cover:[.53,3.02],reach:[1.27,1.77],plead:[.84,2.35],
          pray:[.29,3.11],embrace:[1.29,1.96],turn:[.38,1.75],drive:[1.1,2],
          recoil:[.94,2.77],mourn:[.49,3.1],listen:[.27,3.21],kneel:[.68,.5]
        };
        const pose=gestures[action];
        if(pose){a+=(pose[0]-a)*g;b+=(pose[1]-b)*g;}
      }
      let ex=sx+Math.sin(a)*68,ey=sy+Math.cos(a)*68;
      let hx=ex+Math.sin(b)*70,hy=ey+Math.cos(b)*70;
      const hammer=side<0&&name==='auctioneer';
      const lift=action==='hammer'?swing:0;
      if(hammer){
        ex=-32+28*lift;ey=-42-41*lift;hx=24+13*lift;hy=-96-48*lift;
      }
      line(ink,31,sx,sy,ex,ey,hx,hy);
      line(side>0?'#34313b':coat,25,sx,sy,ex,ey,hx,hy);
      if(side<0)line(focus?beam:'#806866',2.3,sx-7,sy-9,ex-8,ey-9,hx-7,hy-8);
      oval(skin,hx,hy,12,14);
      if(side<0&&action==='bid'){
        for(let i=-1;i<=2;i++)line(skin,4,hx+i*4,hy,hx+i*6,hy-(22-Math.abs(i)*2)*g);
      }
      if(side<0&&action==='point')line(skin,6,hx,hy,hx+29*g,hy-4);
      if(hammer){
        c.save();c.translate(hx,hy);c.rotate(-.35-2.61*lift);
        rect('#a56841',-5,-8,10,78);rect('#58311c',-23,52,46,27);
        rect('#edbc82',-5,52,9,27);c.restore();
      }
    }
    if(name==='auctioneer'){
      c.restore();c.save();c.translate(x,y);c.scale(size,size);
      rect('#281418',-76,-192,152,193);rect('#9e5d34',-86,-193,172,12);
      rect(lit,-55,-150,110,41);c.textAlign='center';c.textBaseline='middle';
      c.fillStyle=ink;c.font='bold 24px Georgia,serif';c.fillText('LOT 65',0,-129);
    }
    c.restore();
  }
  c.restore();
  if(!r.reduced&&!inside)for(let i=0;i<65;i++){
    const x=(i*83.7+t*8)%W-L,y=(i*i*4.29+t*31)%899;
    rect('#ffe2b488',x,y,2,2);
  }
  rect(gradient(705,956,'#09071100','#090711cc'),-L,705,W,300);
  c.restore();
}
