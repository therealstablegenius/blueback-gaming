// The only clock here is the odometer. Pausing freezes the reflection too.
const W=540,H=126,X=W/2,Y=65;
const cache=new WeakMap();
const smooth=t=>{t=Math.min(1,Math.max(0,t));return t*t*(3-2*t);};
function layer(width,height,paint){
 const image=document.createElement('canvas');
 image.width=width;image.height=height;
 paint(image.getContext('2d'));
 return image;
}
function path(c,color,data){
 c.fillStyle=color;c.fill(new Path2D(data));
}
function oval(c,color,x,y,rx,ry=rx){
 c.fillStyle=color;c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fill();
}
function bloom(c,x,y,r,inside,outside){
 const g=c.createRadialGradient(x,y,0,x,y,r);
 g.addColorStop(0,inside);g.addColorStop(1,outside);
 return g;
}
function sky(c){
 const g=c.createLinearGradient(0,0,0,H);
 ['#061017','#274955','#cca37c','#564645','#121619','#0a1015'].forEach((v,i)=>g.addColorStop([0,.28,.52,.57,.65,1][i],v));
 c.fillStyle=g;c.fillRect(0,0,W,H);
 oval(c,bloom(c,187,23,69,'#ffe5b7bb','#badde900'),187,23,69);
 oval(c,'#fff2ce',187,23,9);
 for(let i=0;i<18;i++){
  const x=(i*131)%W,y=10+(i*19)%40;
  oval(c,bloom(c,x,y,90,'#101e2b77','#101e2b00'),x,y,90,4+i%7);
 }
 // Several layers of rooflines, softened at the vanishing point.
 for(let j=0;j<2;j++){
  c.fillStyle=j?'#101f29':'#243239c9';
  for(let x=-5;x<W;x+=12){
   const k=Math.abs(x-X)/X,top=Y-(.15+k)*((x*61+735)%43+14)*(j?.72:1.22);
   c.fillRect(x,top,13,Y+6-top);
   if(x%5===0)c.fillRect(x+2,top-6,3,7);
   if(x%7===0){c.fillStyle='#f1c081a8';c.fillRect(x+5,top+4,2,2);c.fillStyle=j?'#101f29':'#243239c9';}
  }
 }
 path(c,'#10171f','M0 65H540V126H0Z');
 path(c,'#24323c','M264 65H276L490 126H50Z');
 path(c,'#16232c','M265 65H275L446 126H94Z');
 path(c,'#cfb69797','M265 65L99 126H94ZM275 65L441 126H446Z');
 // Paint a little amber fog into the distance.
 c.save();c.translate(X,Y);c.scale(1,.36);
 oval(c,bloom(c,0,0,148,'#ffdca6d4','#edab6800'),0,0,148);c.restore();
}
function glass(c){
 // Fixed specks and scratches on the glass, never noisy frame-to-frame.
 let state=1965;
 const random=()=>((state=Math.imul(state,1664525)+1013904223)>>>0)/4294967296;
 for(let i=0;i<1300;i++){
  c.fillStyle=i%2?'#e5ecef18':'#05090e21';
  c.fillRect(random()*W,random()*H,random()*2,.65);
 }
 for(let i=0;i<32;i++){
  const x=random()*W,y=random()*H;
  c.strokeStyle='#e4ecf11a';c.lineWidth=.6;c.beginPath();c.moveTo(x,y);c.lineTo(x+2,y+random()*10);c.stroke();
 }
 c.save();c.translate(X,H/2);c.scale(1,.31);
 oval(c,bloom(c,0,0,315,'#00061000','#020407e5'),0,0,320);c.restore();
 path(c,'#e9fbfe12','M0 0H98L28 126H0ZM395 0H429L355 126H321Z');
}
function lamp(tint){
 return layer(80,80,c=>{
  oval(c,bloom(c,40,40,40,tint+'70',tint+'00'),40,40,40);
  oval(c,bloom(c,40,40,16,tint+'f0',tint+'00'),40,40,16);
  oval(c,'#fff7d9',40,40,5,3.5);
 });
}

// A close crop of the Passenger. The highlights are painted once, so the
// figure can loom forward without flicker, shadow filters or image requests.
function portrait(choice){
 return layer(288,254,c=>{
  c.translate(144,102);
  oval(c,bloom(c,0,10,143,'#020307','#01030700'),0,10,144);
  path(c,'#04080a','M-133 150Q-95 128-94 80C-104 39-107 -29-63 -64Q-4 -95 52 -66C104 -41 101 5 97 46Q84 109 133 148Z');
  const skin=c.createLinearGradient(-84,-36,80,1);
  skin.addColorStop(0,'#b59979');skin.addColorStop(.08,'#525556');skin.addColorStop(.42,'#17242b');skin.addColorStop(.72,'#0c141c');skin.addColorStop(1,'#588193');
  path(c,skin,'M-77 -12Q-76 -53-43 -60C-12 -74 48 -70 65 -37Q86 -2 68 33L60 64Q48 103 14 118Q-7 127-33 103L-59 71L-74 30Z');
  for(const s of [-1,1]){
   c.save();c.scale(s,1);
   const shine=s>0?'#accde455':'#fadfb273';
   oval(c,bloom(c,48,30,27,shine,'#91a7b100'),47,30,27,12);
   path(c,'#02060993','M19 49Q49 38 69 28L48 77L27 92Q47 64 19 49Z');
   path(c,'#00050a','M7 -4Q28 -24 63 -16Q74 -8 55 14Q24 30 9 9Z');
   path(c,shine,'M3 -6Q24 -33 62 -20L75 -13Q36 -25 3 -6Z');
   path(c,'#00080a9c','M19 17Q45 29 63 8Q38 41 19 17Z');
   // An eye stays behind when the driver chooses to release the memory.
   if(!(choice==='release'&&s===1)){
    path(c,'#dec8a8','M14 4Q34 -13 58 -1Q42 13 14 4Z');
    const iris=choice==='remember'?36:32;
    oval(c,'#22373c',iris,1,7,6.5);
    oval(c,'#020508',iris,1,4.5);
    oval(c,'#fffce4',iris+2*s,-1,2.4);
    path(c,'#ffe9c469','M14 5Q40 15 57 2Q43 18 14 5Z');
   }
   c.restore();
  }
  path(c,'#050a0e','M5 0L15 33Q22 49 4 49L-12 47Q7 44 5 0Z');
  path(c,'#cdbd993b','M-7 1Q-4 27-14 41L2 39Q-3 30-7 1Z');
  path(c,'#020609','M-42 58Q-19 70 2 64Q17 68 38 56Q21 85 -4 85Q-30 79 -42 58Z');
  path(c,'#86807a59','M-38 67Q0 106 35 65Q-1 112-38 67Z');
  path(c,'#04080b','M-87 4Q-78 -68-28 -74Q-83 -21-61 63Q-77 39-73 9L-86 73ZM23 -72Q98 -55 83 43L67 -21Q76 18 57 42Q75 -27 23 -72Z');
 });
}
function lights(c,lamp,x,y,r){c.drawImage(lamp,x-r,y-r,2*r,2*r);}
function road(c,assets,distance){
 c.drawImage(assets.sky,0,0);
 // Inverse depth moves the poles and painted center marks away from us.
 for(let i=13;i>=0;i--){
  const d=distance%9+9*i,a=22/(17+d),b=22/(20+d);
  c.fillStyle='#d9c6a7c2';c.fillRect(X-a*1.6,Y+b*79,a*3.2,(a-b)*79);
 }
 for(let i=9;i>=0;i--){
  const t=22/(17+distance%26+i*26);
  c.globalAlpha=smooth((t-.07)/.18);
  for(const s of [-1,1]){
   const x=X+s*285*t,y=Y+85*t,v=Y-79*t,lx=x-s*49*t;
   c.fillStyle='#08131a';c.fillRect(x-t*3,v,t*6,y-v);
   c.fillRect(Math.min(x,lx),v,t*49,3*t);c.fillRect(x-14*t,v+14*t,28*t,3*t);
   lights(c,assets.amber,lx,v+4*t,53*t);
   oval(c,'#eda15d4d',lx,Y+72*t,3*t,22*t);
  }
 }
 c.globalAlpha=1;
 const t=22/(48+distance*.14),x=X+61*t,y=Y+54*t;
 for(const s of [-1,1]){
  lights(c,assets.white,x+s*24*t,y,48*t);
  oval(c,'#e1faff48',x+s*24*t,y+18*t,2*t,11*t);
 }
}
export function drawMirror(canvas,run){
 if(!canvas||!run)return;
 let a=cache.get(canvas);
 if(!a){
  const c=canvas.getContext('2d');if(!c)return;
  a={c,sky:layer(W,H,sky),glass:layer(W,H,glass),amber:lamp('#ffae4c'),white:lamp('#e6f7ff')};
  cache.set(canvas,a);
 }
 if(run.reduced&&a.still)return;
 a.still=!!run.reduced;
 const c=a.c,p=run.reduced?0:run.z/run.length,choice=run.memory?.choice;
 c.save();c.scale(canvas.width/W,canvas.height/H);
 road(c,a,run.reduced?0:run.z);
 const presence=smooth((p-.27)/.18)*smooth((.75-p)/.16);
 if(presence>0){
  if(!a.face||a.choice!==choice){a.face=portrait(choice);a.choice=choice;}
  const near=smooth((p-.27)/.47),s=.59+.78*near;
  c.save();c.globalAlpha=presence;
  c.translate(X+(choice==='release'?-1:1)*(14-12*near),77-34*near);
  c.rotate(choice==='remember'?-.105:.07);c.scale(s,s);
  c.drawImage(a.face,-144,-102);c.restore();
 }
 c.drawImage(a.glass,0,0);c.restore();
}
