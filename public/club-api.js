'use strict';
window.BB={
 names:{poker:'Five-card draw',baccarat:'Baccarat',roulette:'Roulette',slots:'Slots',blackjack:'Blackjack',solitaire:'Solitaire race',tunk:'Tunk','pitty-pat':'Pitty Pat',craps:'Craps',dominoes:'Dominoes'},
 async api(path,method='GET',body){
  function unavailable(status){
   // The server supplies a duration in seconds. Never expose its exception text.
   const seconds=Number(r?.headers.get('Retry-After'));
   const retryMs=Number.isInteger(seconds)&&seconds>0&&seconds<=86400?seconds*1000:0;
   const limited=status===503&&d?.reason==='daily-limit';
   let message='The table service is temporarily unavailable.';
   if(limited){
    message='Tables are offline because the daily server limit was reached.';
    if(retryMs){
     const target=new Date((Date.parse(r.headers.get('Date'))||Date.now())+retryMs);
     message+=' Try again after '+target.toLocaleTimeString(undefined,{hour:'numeric',minute:'2-digit',timeZoneName:'short'})+'.';
    }
   }
   return Object.assign(new Error(message),{status,unavailable:true,retryMs,limited});
  }
  const options={method,headers:body===undefined?{}:{'Content-Type':'application/json'},body:body===undefined?undefined:JSON.stringify(body),credentials:'same-origin',cache:'no-store',signal:AbortSignal.timeout(15000)};
  let r,d;
  try{
   r=await fetch('/casino'+path,options);
   d=await r.json();
  }catch{throw unavailable(r?.status)}
  if(!d||typeof d!=='object'||Array.isArray(d)||r.status===429||r.status>=500)throw unavailable(r.status);
  if(!r.ok){
   if(typeof d.error!=='string'||!d.error)throw unavailable(r.status);
   throw Object.assign(new Error(d.error),{status:r.status});
  }
  return d;
 },
 key:()=>crypto.randomUUID(),
 button(label,fn,cls='outline-button'){const b=document.createElement('button');b.type='button';b.className=cls;b.textContent=label;b.addEventListener('click',fn);return b;},
 text(tag,value,cls){const e=document.createElement(tag);e.textContent=value;if(cls)e.className=cls;return e;},
 auth(onUser,onUnavailable){let user=null;const dlg=document.getElementById('signin-dialog'),form=document.getElementById('auth-form'),msg=document.getElementById('auth-message'),sign=document.getElementById('signin');const update=u=>{user=u;sign.textContent=u?(u.guest?'Guest · Save progress':u.username+' · Sign out'):'Sign in';const intro=document.getElementById('auth-intro');if(intro)intro.textContent=u&&u.guest?'Keep your tables: choose a username and passphrase for this guest seat.':'Sign in or create a demo player account. You can also just play as a guest.';onUser(u)};const submit=async reg=>{const username=document.getElementById('username').value,password=document.getElementById('password').value;msg.className='';msg.textContent='Please wait…';try{const d=await BB.api(reg?(user&&user.guest?'/claim':'/register'):'/login','POST',{username,password});document.getElementById('password').value='';dlg.close();update(d.user)}catch(e){msg.textContent=e.message;msg.className='error'}};form.addEventListener('submit',e=>{e.preventDefault();submit(false)});document.getElementById('register-action').onclick=()=>{if(form.reportValidity())submit(true)};document.getElementById('auth-close').onclick=()=>dlg.close();sign.onclick=async()=>{if(user&&!user.guest){await BB.api('/logout','POST',{});update(null)}else dlg.showModal()};
  // A failed session lookup cannot tell us whether the player is signed out.
  let checking=false,ready=false;
  async function checkSession(){
   if(checking||ready)return;
   checking=sign.disabled=true;
   let found=null;
   try{
    const d=await BB.api('/me');
    if(!d.user||typeof d.user.username!=='string')throw new Error('Missing player');
    found=d.user;
   }catch(e){
    if(e.status!==401||e.unavailable){onUnavailable(e);return}
   }finally{checking=false}
   sign.disabled=false;
   ready=true;
   update(found);
  }
  checkSession();
  return {checkSession,open:()=>dlg.showModal(),get user(){return user},set:update,async guest(){if(!ready)throw new Error('Check your connection before taking a seat.');if(user)return user;const d=await BB.api('/guest','POST',{});update(d.user);return d.user}};}
};
