/**
 * Peer Pay hosted checkout adapter — NOT connected to the nonredeemable demo.
 * SDK contract: https://www.npmjs.com/package/@zkp2p/pay-sdk
 * Payment eligibility and fulfillment require independent production verification.
 */
const ID=/^[A-Za-z0-9_-]{8,128}$/;
const WALLET=/^0x[0-9a-fA-F]{40}$/;
export function checkoutIntent(record,config){
 if(!record||record.state!=='AUTHORIZED_DEPOSIT'||!record.verifiedCustomer||!ID.test(record.id)||!Number.isSafeInteger(record.amountCents)||record.amountCents<100||record.amountCents>1000000)throw Error('Verified deposit authorization required');
 if(!WALLET.test(config.merchantWallet)||/^0x0{40}$/i.test(config.merchantWallet))throw Error('Invalid preconfigured merchant treasury wallet');
 const success=new URL(config.successUrl),cancel=new URL(config.cancelUrl);
 if(success.protocol!=='https:'||cancel.protocol!=='https:'||success.origin!==cancel.origin)throw Error('Trusted HTTPS return URLs required');
 return Object.freeze({requestedFiatAmount:Math.floor(record.amountCents/100)+'.'+String(record.amountCents%100).padStart(2,'0'),requestedFiatCurrency:'USD',idempotencyKey:record.id,destinationAddress:config.merchantWallet,destinationChainId:8453,destinationToken:'USDC',successUrl:success.href,cancelUrl:cancel.href,notes:Object.freeze({depositReference:record.id})});
}
export async function createApprovedCheckout(record,config,env=process.env){
 if(env.PEER_LIVE_ENABLED!=='true'||!env.PEER_MERCHANT_APPROVAL_REFERENCE||!env.PEER_API_KEY)throw Error('Live checkout disabled pending documented approval');
 const {createCheckout}=await import('@zkp2p/pay-sdk');
 const intent=checkoutIntent(record,config);
 const response=await createCheckout(intent,{apiBaseUrl:'https://api.pay.peer.xyz',checkoutBaseUrl:'https://pay.peer.xyz',apiKey:env.PEER_API_KEY,signal:AbortSignal.timeout(10000)});
 if(response.checkoutUrl!==null&&new URL(response.checkoutUrl).origin!=='https://pay.peer.xyz')throw Error('Unexpected checkout link');
 // Persist order, initial checkout URL and stable deposit reference.
 // A replay can return null checkoutUrl; use the previously saved link.
 // NEVER credit from the redirect, an unverified callback or order creation.
 return response;
}
