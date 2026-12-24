// Separate-app navigation only. The URL is configured after the owner obtains
// a marketplace hostname. No session token, identity, wallet, SC or GC travels.
export function casinoMarketplaceLink(raw){
 if(!raw)return {enabled:false,reason:'Marketplace URL not assigned',balanceSharing:false,liveTransfer:false};
 let u;try{u=new URL(raw);}catch{throw Error('Invalid marketplace URL');}
 if(u.protocol!=='https:'||u.username||u.password||u.search||u.hash||u.pathname!=='/'||u.port)throw Error('Expected a dedicated HTTPS marketplace origin');
 if(u.hostname==='bluebackgaming.com'||u.hostname.endsWith('.bluebackgaming.com'))throw Error('Use a separately approved marketplace hostname');
 return {enabled:true,url:u.origin+'/',label:'Blueback Marketplace',balanceSharing:false,liveTransfer:false,openInNewTab:true};
}
