'use strict';

/**
 * Peer Pay payout adapter — Node.js 24, native fetch, no dependencies.
 * API reference: https://docs.pay.peer.xyz/api/payouts
 *
 * This module is separate from server.js's nonredeemable demo-credit ledger.
 * Do not connect those credits to this live API.
 *
 *   node peer-pay.js --self-test
 *
 * Live API calls are disabled by default. The caller must first establish
 * merchant eligibility, licensing and customer eligibility in its jurisdiction,
 * and persist an authorized payout/reservation. No wallet keys or transaction
 * signing are implemented here. Never call this directly from browser code.
 */

const API = 'https://api.pay.peer.xyz';
const CHECKOUT = 'https://pay.peer.xyz';
const BASE = 8453;
const USDC = '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913';
const STATUS = new Set(['AWAITING_FUNDING', 'FUNDED', 'READY', 'LISTING',
  'PAYING', 'SETTLED', 'CANCELLED', 'EXPIRED']);
const FUND_STATUS = new Set(['AWAITING_FUNDING', 'PARTIALLY_FUNDED', 'FUNDED', 'FUNDING_EXPIRED']);
const ID = /^[A-Za-z0-9_-]{8,128}$/;
const REMOTE_ID = /^[A-Za-z0-9_-]{1,128}$/;
const EVM = /^0x[0-9a-fA-F]{40}$/;

function requireCondition(condition, text) {
  if (!condition) throw new Error(text);
}

function moneyToMicro(value) {
  // Parse a canonical decimal without floating point or exponent notation.
  requireCondition(typeof value === 'string' && /^(0|[1-9][0-9]{0,17})(\.[0-9]{1,6})?$/.test(value),
    'Invalid USDC decimal');
  const [whole, fraction = ''] = value.split('.');
  return BigInt(whole) * 1_000_000n + BigInt(fraction.padEnd(6, '0'));
}

function centsToDecimal(cents) {
  requireCondition(Number.isSafeInteger(cents) && cents > 0, 'Invalid integer cents');
  return `${Math.floor(cents / 100)}.${String(cents % 100).padStart(2, '0')}`;
}

function normalizeEmail(email) {
  requireCondition(typeof email === 'string' && email.length <= 254 &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email), 'Invalid verified customer email');
  return email.toLowerCase();
}

function validToken(chainId, address) {
  return chainId === BASE && typeof address === 'string' &&
    address.toLowerCase() === USDC.toLowerCase();
}

function prepareIntent(record, policy) {
  // record MUST come from the trusted, persistent payout ledger; not req.body.
  requireCondition(record && record.authorizationId && record.state === 'AUTHORIZED_RESERVED' &&
    record.verifiedCustomerEmail === true && record.eligibilityVerified === true,
    'A verified and reserved payout authorization is required');
  requireCondition(typeof record.id === 'string' && ID.test(record.id), 'Invalid persistent payout ID');
  requireCondition(policy && Number.isSafeInteger(policy.minCents) && policy.minCents >= 1000 &&
    policy.minCents <= 100000 && Number.isSafeInteger(policy.maxCents) &&
    policy.maxCents >= policy.minCents, 'Invalid merchant payout policy');
  requireCondition(Number.isSafeInteger(record.amountCents) && record.amountCents >= policy.minCents &&
    record.amountCents <= policy.maxCents, 'Payout outside configured limits');
  const email = normalizeEmail(record.customerEmail);
  const value = centsToDecimal(record.amountCents);
  const requestBody = Object.freeze({
    customerEmail: email,
    payout: Object.freeze({ amount: value, chainId: BASE, tokenAddress: USDC }),
    funding: Object.freeze({ chainId: BASE, tokenAddress: USDC }),
    merchantReference: record.id,
  });
  // Persist this exact body along with the key before the POST. Retries
  // must use the same key AND body, including after ambiguous timeout.
  return Object.freeze({
    reference: record.id, idempotencyKey: record.id, requestedMicro: String(BigInt(record.amountCents) * 10000n),
    body: requestBody
  });
}

class PeerApiError extends Error {
  constructor(status, code) {
    super(`Peer Pay request failed (${status}${code ? ', ' + code : ''})`);
    this.name = 'PeerApiError';
    this.status = status;
    this.code = code;
  }
}

function verifyView(view, intent, expectedId) {
  requireCondition(view && typeof view.payoutId === 'string' && REMOTE_ID.test(view.payoutId),
    'Invalid provider payout ID');
  if (expectedId) requireCondition(view.payoutId === expectedId, 'Provider payout ID mismatch');
  requireCondition(view.merchantReference === intent.reference, 'Merchant reference mismatch');
  requireCondition(STATUS.has(view.status) && FUND_STATUS.has(view.fundingStatus), 'Unknown Peer status; hold for review');
  requireCondition(view.payout && validToken(view.payout.chainId, view.payout.tokenAddress) &&
    view.payout.decimals === 6 &&
    moneyToMicro(view.payout.amount) === BigInt(intent.requestedMicro), 'Payout amount or asset mismatch');
  if (view.checkoutUrl != null) {
    const url = new URL(view.checkoutUrl);
    requireCondition(url.origin === CHECKOUT && !url.username && !url.password &&
      url.pathname === '/c/' + view.payoutId, 'Invalid Peer checkout URL');
  }
  return view;
}

class PeerPayClient {
  #apiKey;
  #transport;
  #live;
  constructor({ apiKey, live = false, transport = fetch, mock = false }) {
    requireCondition(typeof apiKey === 'string' && apiKey.length > 0 && !/[\r\n]/.test(apiKey),
      'Peer merchant API key required');
    requireCondition(mock === true ? transport !== fetch : live === true && transport === fetch,
      'Live calls require explicit authorization; mock calls require an injected simulator');
    this.#apiKey = apiKey;
    this.#transport = transport;
    this.#live = live;
  }
  static fromEnvironment(env = process.env) {
    requireCondition(env.PEER_LIVE_ENABLED === 'true' &&
      typeof env.PEER_MERCHANT_APPROVAL_REFERENCE === 'string' &&
      env.PEER_MERCHANT_APPROVAL_REFERENCE.trim().length >= 8,
      'Peer live payouts are disabled pending documented merchant and legal approval');
    return new PeerPayClient({ apiKey: env.PEER_API_KEY, live: true });
  }
  async #request(path, method, data, key) {
    const headers = {'Accept':'application/json','X-API-Key':this.#apiKey};
    if (data !== undefined) headers['Content-Type'] = 'application/json';
    if (key) headers['Idempotency-Key'] = key;
    let res;
    try {
      res = await this.#transport(API + path, { method, headers, redirect: 'error',
        signal: AbortSignal.timeout(10_000),
        body: data === undefined ? undefined : JSON.stringify(data) });
    } catch {
      // A timed-out POST may have succeeded at the provider. Never release a
      // reservation or create a new withdrawal solely because of this error.
      throw new PeerApiError(0, 'AMBIGUOUS_TRANSPORT_RESULT');
    }
    let envelope;
    try { envelope = await res.json(); }
    catch { throw new PeerApiError(res.status, 'UNREADABLE_RESPONSE'); }
    if (!res.ok || envelope?.success !== true) {
      const code = typeof envelope?.errorCode === 'string' && /^[A-Z0-9_]{1,80}$/.test(envelope.errorCode)
        ? envelope.errorCode : undefined;
      throw new PeerApiError(res.status, code);
    }
    requireCondition(envelope.responseObject && typeof envelope.responseObject === 'object',
      'Invalid Peer response');
    return envelope.responseObject;
  }
  async createPayout(intent) {
    requireCondition(ID.test(intent?.idempotencyKey || '') && intent.reference === intent.idempotencyKey &&
      intent.body?.merchantReference === intent.reference &&
      validToken(intent.body?.payout?.chainId, intent.body?.payout?.tokenAddress) &&
      validToken(intent.body?.funding?.chainId, intent.body?.funding?.tokenAddress) &&
      moneyToMicro(intent.body.payout.amount) === BigInt(intent.requestedMicro),
      'Invalid persisted payout intent');
    const view = await this.#request('/api/v1/payouts', 'POST', intent.body, intent.idempotencyKey);
    return verifyView(view, intent);
  }
  async getPayout(intent, providerId) {
    requireCondition(typeof providerId === 'string' && REMOTE_ID.test(providerId), 'Invalid provider payout ID');
    const view = await this.#request('/api/v1/payouts/' + encodeURIComponent(providerId), 'GET');
    return verifyView(view, intent, providerId);
  }
}

/**
 * Produce an operator-facing, time-limited funding plan. This NEVER broadcasts.
 * Before signing, the treasury must persist the transfer intent (unique by
 * provider payout ID), enforce its own budget, check the chain/nonce and
 * reconcile the blockchain. Do not reuse a plan after a send or unknown outcome.
 */
function fundingPlan(view, intent, treasuryCapMicro, nowMs = Date.now()) {
  verifyView(view, intent, view.payoutId);
  requireCondition(typeof treasuryCapMicro === 'bigint' && treasuryCapMicro > 0n, 'Treasury cap required');
  requireCondition(view.status === 'AWAITING_FUNDING' && view.fundingStatus === 'AWAITING_FUNDING',
    'Payout is not awaiting initial funding; reconcile instead');
  const f = view.funding;
  requireCondition(f && validToken(f.chainId, f.tokenAddress) && f.decimals === 6 &&
    typeof f.depositAddress === 'string' && EVM.test(f.depositAddress) &&
    !/^0x0{40}$/i.test(f.depositAddress) && f.depositAddress.toLowerCase() !== USDC.toLowerCase(),
    'Unrecognized funding asset/address');
  const amount = moneyToMicro(f.amount);
  requireCondition(amount >= BigInt(intent.requestedMicro) && amount <= treasuryCapMicro, 'Funding quote exceeds approved limits');
  requireCondition(moneyToMicro(f.sentAmount) === 0n && moneyToMicro(f.receivedAmount) === 0n &&
    moneyToMicro(f.missingAmount) === amount, 'Existing payment detected — reconcile first');
  const expiry = Date.parse(f.quoteExpiresAt);
  requireCondition(Number.isFinite(expiry) && expiry > nowMs + 60_000, 'Funding quote expired or expiring');
  return Object.freeze({providerPayoutId: view.payoutId, merchantReference: intent.reference,
    chainId: BASE, tokenAddress: USDC, depositAddress: f.depositAddress,
    amountDecimal: f.amount, amountBaseUnits: String(amount),
    quoteExpiresAt: f.quoteExpiresAt, requiresTreasuryAuthorization: true});
}

/**
 * Read current provider status. SETTLED does not always mean all value
 * reached an external wallet: it can include dust, bridge loss, or funds
 * remaining in the player's Peer wallet. Never auto-credit/refund from status.
 */
function reconcile(view, intent) {
  verifyView(view, intent, view.payoutId);
  const review = {
    providerPayoutId: view.payoutId,
    merchantReference: intent.reference,
    providerStatus: view.status,
    fundingStatus: view.fundingStatus,
    nextAction: 'KEEP_RESERVATION',
    automaticRefund: false,
    externalPaymentConfirmed: false
  };
  if (view.status === 'SETTLED') {
    requireCondition(view.settlement && typeof view.settlement === 'object', 'Missing settlement breakdown');
    const s = view.settlement;
    const paid = moneyToMicro(s.buyerPaidAmount);
    const sent = moneyToMicro(s.sentAmount);
    const returned = moneyToMicro(s.returnedAmount);
    const dust = moneyToMicro(s.dustAmount);
    const fees = moneyToMicro(s.refundFeeAmount);
    return {
      ...review, nextAction: 'REVIEW_SETTLEMENT_AND_POST_LEDGER',
      settlement: { buyerPaidMicro: String(paid), cryptoSentMicro: String(sent),
        retainedInPeerMicro: String(returned), dustMicro: String(dust),
        bridgeRefundFeesMicro: String(fees), requestedMicro: intent.requestedMicro,
        externalAmountAtLeastRequested: paid + sent >= BigInt(intent.requestedMicro) },
      // Authoritative accounting still needs the full breakdown, asset/currency
      // evidence, and the award ledger. Do not infer "player received USD" from USDC.
      externalPaymentConfirmed: false,
      transactionReference: view.payoutTransfer?.txHash || null,
    };
  }
  if (view.status === 'CANCELLED' || view.status === 'EXPIRED') {
    return {...review, nextAction:'REVIEW_TREASURY_AND_PROVIDER_BEFORE_RELEASE'};
  }
  if (view.status === 'FUNDED' || view.status === 'READY' || view.status === 'LISTING' || view.status === 'PAYING') {
    return {...review, nextAction:'POLL_PROVIDER_AND_WAIT_FOR_EXTERNAL_SETTLEMENT'};
  }
  return review;
}

async function selfTest() {
  const assert = require('node:assert/strict');
  let count = 0;
  const ok = (value, msg) => {assert.ok(value,msg);count++};
  const throws = (fn, pattern) => {assert.throws(fn,pattern);count++};
  const record = { id:'award_2026_0001', state:'AUTHORIZED_RESERVED',
    authorizationId:'mock-operator-approval', verifiedCustomerEmail:true,
    eligibilityVerified:true, customerEmail:'player@example.test', amountCents:10000 };
  const policy = {minCents:10000,maxCents:100000};
  const intent = prepareIntent(record,policy);
  ok(intent.body.payout.amount === '100.00' && intent.requestedMicro === '100000000','Exact amount');
  throws(()=>prepareIntent({...record,amountCents:0.1},policy),/outside/);
  throws(()=>prepareIntent({...record,verifiedCustomerEmail:false},policy),/verified/);
  throws(()=>PeerPayClient.fromEnvironment({}),/disabled/);
  throws(()=>moneyToMicro('1e3'),/Invalid/);
  throws(()=>moneyToMicro('0.0000001'),/Invalid/);
  const fixture = {
    payoutId:'mock_payout_001',merchantReference:record.id,status:'AWAITING_FUNDING',
    fundingStatus:'AWAITING_FUNDING',payout:{amount:'100.00',chainId:BASE,tokenAddress:USDC,decimals:6},
    funding:{chainId:BASE,tokenAddress:USDC,decimals:6,amount:'101.00',
      depositAddress:'0x1111111111111111111111111111111111111111',
      quoteExpiresAt:new Date(Date.now()+3600000).toISOString(),sentAmount:'0.00',receivedAmount:'0.00',missingAmount:'101.00'},
    checkoutUrl:'https://pay.peer.xyz/c/mock_payout_001?t=mock',idempotentReplay:false
  };
  const calls=[];
  const simulator = async (url, opts) => {
    calls.push({url,opts});
    return {ok:true,status:opts.method==='POST'?201:200,
      json:async()=>({success:true,responseObject:structuredClone(fixture)})};
  };
  const client = new PeerPayClient({apiKey:'mock-only-not-a-real-key',mock:true,transport:simulator});
  const v = await client.createPayout(intent);
  await client.createPayout(intent);
  ok(calls[0].url===API+'/api/v1/payouts','Correct endpoint');
  ok(calls[0].opts.headers['Idempotency-Key']===record.id &&
    calls[0].opts.body===calls[1].opts.body,'Stable retry key and body');
  ok((await client.getPayout(intent,v.payoutId)).payoutId===v.payoutId,'Read by provider ID');
  ok(calls[2].opts.method==='GET' && !calls[2].opts.body,'GET has no body');
  ok(fundingPlan(v,intent,102000000n).amountBaseUnits==='101000000','Exact onchain quote');
  throws(()=>fundingPlan(v,intent,100000000n),/limits/);
  throws(()=>fundingPlan({...v,funding:{...v.funding,quoteExpiresAt:new Date(0).toISOString()}},intent,102000000n),/expired/);
  throws(()=>fundingPlan({...v,funding:{...v.funding,sentAmount:'1.00'}},intent,102000000n),/Existing/);
  throws(()=>verifyView({...v,payout:{...v.payout,amount:'99.00'}},intent),/mismatch/);
  throws(()=>verifyView({...v,checkoutUrl:'https://bad.example/c/mock_payout_001'},intent),/Invalid/);
  ok(reconcile(v,intent).nextAction==='KEEP_RESERVATION','Keep awaiting reservation');
  ok(reconcile({...v,status:'EXPIRED',fundingStatus:'FUNDING_EXPIRED'},intent).automaticRefund===false,'Expired requires review');
  const settled = {...v,status:'SETTLED',fundingStatus:'FUNDED',settlement:{
    buyerPaidAmount:'60.00',sentAmount:'0.00',returnedAmount:'40.00',dustAmount:'0.00',refundFeeAmount:'0.00'}};
  ok(reconcile(settled,intent).settlement.externalAmountAtLeastRequested === false,'Partial external settlement identified');
  ok(reconcile(settled,intent).nextAction==='REVIEW_SETTLEMENT_AND_POST_LEDGER','No blind finalization');
  const timeout = new PeerPayClient({apiKey:'mock',mock:true,transport:async()=>{throw Error('timeout')}});
  await assert.rejects(()=>timeout.createPayout(intent),/AMBIGUOUS_TRANSPORT_RESULT/); count++;
  ok(reconcile({...v,status:'FUNDED',fundingStatus:'FUNDED'},intent).externalPaymentConfirmed===false,'Funding is not external payment');
  console.log(`PASS: ${count} Peer Pay adapter checks (mock transport; zero real transfers).`);
}
if (require.main === module) {
  if (process.argv[2] === '--self-test') selfTest().catch(e=>{console.error(e.message);process.exitCode=1;});
  else console.log('Use this module from your authorized backend. Run node peer-pay.js --self-test.');
}
module.exports = {PeerPayClient,PeerApiError,prepareIntent,fundingPlan,reconcile,moneyToMicro,BASE,USDC};
