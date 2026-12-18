# PeerPay — 03 Code Standards

- Language: plain Node.js CommonJS, `'use strict'`, no dependencies
  unless Howard approves one.
- Naming: money is always `*Cents` integers; never floats, never dollars
  in code paths that move funds.
- Errors: typed (`PayoutInputError` for caller mistakes,
  `PayoutProviderError` with `outcomeUnknown` for provider failures).
  Error messages never contain secrets, keys, or recipient PII.
- Validation at the boundary: inputs before the provider call,
  provider responses before returning to the caller; results frozen.
- Tests: fake client first, every invariant in 02 has a failing-first
  test. Run the suite before calling any unit done; report the count.
- Secrets: environment only, lazy client creation, never logged,
  never committed, never pasted in chat.
- Unknowns stay labeled unknown in code comments — no guessed
  signatures, no placeholder that looks wired-in.
