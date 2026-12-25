'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const {
  MODE,
  USDC_CONTRACT,
  REQUIRED_GATES,
  GateClosedError,
  createConversionService,
} = require('./index');

// Base mainnet USDC — used ONLY as a "wrong answer" the gate must refuse.
// It is a test fixture for refusal, never a configuration this build accepts.
const MAINNET_USDC = '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913';

function assertGateClosed(fn, label) {
  assert.throws(
    fn,
    (err) => {
      assert.ok(err instanceof GateClosedError, `${label}: expected GateClosedError, got ${err}`);
      assert.equal(err.code, 'GATE_CLOSED');
      assert.deepEqual(err.missingGates, [...REQUIRED_GATES]);
      for (const gate of REQUIRED_GATES) {
        assert.ok(err.message.includes(gate), `${label}: message must name gate ${gate}`);
      }
      return true;
    },
    label
  );
}

test('MODE is locked to TEST and the gate list names all four gates', () => {
  assert.equal(MODE, 'TEST');
  assert.deepEqual([...REQUIRED_GATES], [
    'ATTORNEY_OPINION',
    'MONEY_TRANSMITTER_LICENSING',
    'LICENSED_PROCESSOR_ACCOUNT',
    'HOWARD_LIVE_GO_AHEAD',
  ]);
});

test('default construction is allowed and reports the testnet contract', () => {
  const svc = createConversionService();
  assert.equal(svc.mode, 'TEST');
  assert.equal(svc.gateConfig.network, 'base-sepolia');
  assert.equal(svc.gateConfig.usdcContract, USDC_CONTRACT);
});

test('configuring MODE != TEST throws GATE_CLOSED naming the missing gates', () => {
  assertGateClosed(() => createConversionService({ mode: 'LIVE' }), 'mode LIVE');
  assertGateClosed(() => createConversionService({ mode: 'PRODUCTION' }), 'mode PRODUCTION');
});

test('configuring a mainnet network throws GATE_CLOSED', () => {
  assertGateClosed(() => createConversionService({ network: 'base' }), 'network base');
  assertGateClosed(() => createConversionService({ network: 'base-mainnet' }), 'network base-mainnet');
  assertGateClosed(() => createConversionService({ network: 'ethereum' }), 'network ethereum');
});

test('configuring the mainnet USDC contract throws GATE_CLOSED', () => {
  assertGateClosed(
    () => createConversionService({ usdcContract: MAINNET_USDC }),
    'mainnet USDC contract'
  );
});

test('configuring a live processor throws GATE_CLOSED', () => {
  assertGateClosed(
    () => createConversionService({ processorType: 'live' }),
    'processorType live'
  );
  assertGateClosed(
    () => createConversionService({ processor: { kind: 'live' } }),
    'live processor instance'
  );
  assertGateClosed(
    () => createConversionService({ processor: { kind: 'coinbase' } }),
    'coinbase processor instance'
  );
});

test('configuring real funds throws GATE_CLOSED', () => {
  assertGateClosed(
    () => createConversionService({ allowRealFunds: true }),
    'allowRealFunds'
  );
});

test('explicitly configuring the test values is accepted', () => {
  const svc = createConversionService({
    mode: 'TEST',
    network: 'base-sepolia',
    usdcContract: USDC_CONTRACT,
    processorType: 'sandbox',
  });
  assert.equal(svc.mode, 'TEST');
});
