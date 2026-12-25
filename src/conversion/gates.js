'use strict';

// ─────────────────────────────────────────────────────────────────────────────
// GATE DISCIPLINE — baked into the code, not just the docs.
//
// This module is a LAB BUILD for Howard's AXIOM cabinet fleet conversion lane
// (USD in → USDC for play → USDC back to USD at payout). The legal gate is
// NOT open. This code is locked to TEST mode:
//
//   • MODE is a constant. It is never read from the environment or config.
//   • The only network is Base Sepolia (testnet).
//   • The only USDC contract address in this codebase is the Base Sepolia
//     testnet address. There is deliberately NO mainnet address anywhere.
//   • The only processor is the in-process SandboxProcessor. There is no
//     real-processor code path at all — not disabled, not stubbed: absent.
//
// Any attempt to configure mainnet, a live processor, real funds, or
// MODE != "TEST" throws GATE_CLOSED and names the gates still shut.
// ─────────────────────────────────────────────────────────────────────────────

const MODE = 'TEST';

const ALLOWED_NETWORK = 'base-sepolia';

// USDC on Base Sepolia (testnet). The only contract address permitted here.
const USDC_CONTRACT = '0x036CbD53842c5426634e7929541eC2318f3dCF7e';
const USDC_CONTRACT_NETWORK = 'base-sepolia';

// The four gates that must ALL open before any live version may exist.
const REQUIRED_GATES = Object.freeze([
  'ATTORNEY_OPINION',
  'MONEY_TRANSMITTER_LICENSING',
  'LICENSED_PROCESSOR_ACCOUNT',
  'HOWARD_LIVE_GO_AHEAD',
]);

class GateClosedError extends Error {
  constructor(reason, attempted) {
    super(
      `GATE_CLOSED: ${reason}. Live operation refused. ` +
      `Missing gates: ${REQUIRED_GATES.join(', ')}.`
    );
    this.name = 'GateClosedError';
    this.code = 'GATE_CLOSED';
    this.missingGates = [...REQUIRED_GATES];
    this.attempted = attempted;
  }
}

/**
 * Validate a service configuration. Returns the effective (locked) config.
 * Throws GateClosedError on any attempt to leave the test sandbox.
 */
function assertTestConfiguration(config = {}) {
  if (config === null || typeof config !== 'object') {
    throw new TypeError('config must be an object');
  }
  if (config.mode !== undefined && config.mode !== MODE) {
    throw new GateClosedError(
      `MODE is locked to "${MODE}"; got "${config.mode}"`,
      { mode: config.mode }
    );
  }
  if (config.allowRealFunds) {
    throw new GateClosedError(
      'Real funds are not permitted in this build',
      { allowRealFunds: true }
    );
  }
  if (config.network !== undefined && config.network !== ALLOWED_NETWORK) {
    throw new GateClosedError(
      `Network is locked to "${ALLOWED_NETWORK}" (testnet); got "${config.network}"`,
      { network: config.network }
    );
  }
  if (
    config.usdcContract !== undefined &&
    String(config.usdcContract).toLowerCase() !== USDC_CONTRACT.toLowerCase()
  ) {
    throw new GateClosedError(
      `Only the Base Sepolia testnet USDC contract (${USDC_CONTRACT}) may be configured`,
      { usdcContract: config.usdcContract }
    );
  }
  if (config.processorType !== undefined && config.processorType !== 'sandbox') {
    throw new GateClosedError(
      `Only the sandbox processor exists in this build; got processorType "${config.processorType}"`,
      { processorType: config.processorType }
    );
  }
  return Object.freeze({
    mode: MODE,
    network: ALLOWED_NETWORK,
    usdcContract: USDC_CONTRACT,
    usdcContractNetwork: USDC_CONTRACT_NETWORK,
  });
}

/**
 * Validate a processor instance. Only SandboxProcessor (kind === 'sandbox')
 * may ever be attached to the conversion service in this build.
 */
function assertSandboxProcessor(processor) {
  if (processor == null) return;
  if (processor.kind !== 'sandbox') {
    throw new GateClosedError(
      `Refusing non-sandbox processor (kind="${processor.kind}"). ` +
      'No live processor implementation exists in this build.',
      { processorKind: processor.kind }
    );
  }
}

module.exports = {
  MODE,
  ALLOWED_NETWORK,
  USDC_CONTRACT,
  USDC_CONTRACT_NETWORK,
  REQUIRED_GATES,
  GateClosedError,
  assertTestConfiguration,
  assertSandboxProcessor,
};
