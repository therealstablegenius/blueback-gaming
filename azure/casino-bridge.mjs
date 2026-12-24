// Public navigation only; configuration is trusted operator input, never request input.
export function approvedMarketplaceOrigin(raw){
 if(typeof raw!=='string'||!raw||raw.trim()!==raw)return null;
 let u;try{u=new URL(raw);}catch{return null;}
 const host=u.hostname.toLowerCase();
 if(u.protocol!=='https:'||u.username||u.password||u.port||u.pathname!=='/'||u.search||u.hash||host.endsWith('.')||
   !/^(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z][a-z0-9-]*$/i.test(host)||
   ['bluebackgaming.com','afroledger.org','mandingofoundry.com'].some(d=>host===d||host.endsWith('.'+d)))return null;
 return u.origin+'/';
}
export function casinoMarketplaceLink(raw,enable=false){
 const base={enabled:false,mode:'PAPER_ONLY',navigationOnly:true,balanceSharing:false,walletSharing:false,liveTransfer:false};
 const url=approvedMarketplaceOrigin(raw);
 if(!raw)return {...base,reason:'Marketplace URL not assigned'};
 if(!url)return {...base,reason:'Invalid or unapproved marketplace URL'};
 // An assigned address alone must never publish a launch link.
 if(enable!==true&&enable!=='true')return {...base,reason:'Marketplace activation not approved'};
 return {...base,enabled:true,url,label:'Blueback Marketplace — paper rehearsal',openInNewTab:true};
}
