// Navigation only. This module never reads an account, wallet, cookie or request body.
import {casinoMarketplaceLink} from './casino-bridge.mjs';
export function createMarketplaceGateway(raw,{casinoHost='bluebackgaming.com',enabled=false}={}){
 // Missing URL leaves navigation unavailable; malformed config fails closed
 // without affecting casino startup or its existing routes.
 let config;try{config=casinoMarketplaceLink(raw,enabled);}catch{config={enabled:false,reason:'Invalid or unapproved marketplace URL',balanceSharing:false,liveTransfer:false};}
 return (req,res)=>{
  if(req.method!=='GET'||String(req.headers.host||'').toLowerCase()!==casinoHost.toLowerCase())return false;
  if(req.url!=='/api/marketplace-link'&&req.url!=='/marketplace')return false;
  const headers={'Cache-Control':'no-store','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff'};
  if(req.url==='/marketplace'&&config.enabled){res.writeHead(303,{...headers,Location:config.url});res.end();return true;}
  if(req.url==='/marketplace'){res.writeHead(503,{...headers,'Content-Type':'text/plain; charset=utf-8'});res.end('The independent marketplace is not available yet.');return true;}
  res.writeHead(200,{...headers,'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify(config));return true;
 };
}
