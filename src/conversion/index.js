'use strict';

// cabinet-conversion — USD<->USDC conversion engine for the AXIOM cabinet
// fleet. LAB BUILD, TEST MODE ONLY. See README.md and gates.js before use.
//
// This module is a library. It is not wired into any Worker, fleet backend,
// or website, and it must not be until all four gates in gates.js open.

const {
  MODE,
  ALLOWED_NETWORK,
  USDC_CONTRACT,
  USDC_CONTRACT_NETWORK,
  REQUIRED_GATES,
  GateClosedError,
} = require('./gates');
const { Ledger, LedgerError } = require('./ledger');
const { ProcessorAdapter, SandboxProcessor } = require('./processor');
const {
  ConversionService,
  createConversionService,
  ConversionError,
  DIRECTIONS,
  STATES,
} = require('./conversion');

module.exports = {
  // gates
  MODE,
  ALLOWED_NETWORK,
  USDC_CONTRACT,
  USDC_CONTRACT_NETWORK,
  REQUIRED_GATES,
  GateClosedError,
  // ledger
  Ledger,
  LedgerError,
  // processor
  ProcessorAdapter,
  SandboxProcessor,
  // engine
  ConversionService,
  createConversionService,
  ConversionError,
  DIRECTIONS,
  STATES,
};
