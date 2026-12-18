# Ezmerelda upgrade — release audit (2026-12-18)
Scope: GitHub main 9a951a40561cb221c85b690578c4cb84160841ab and the
premium-navigation staging changes. Static inspection, actual Node test
execution, mock adversarial payloads only. No live Ollama calls or payments.

**Verdict: conditional pass for local deterministic hosting; FAIL / hold
model-driven verified narration and production voice acceptance.** The
presentation layer is not an authority. No evidence of ledger manipulation
from the probes, no certificate or production claim.

| Severity | Finding | Evidence and recommendation |
|---|---|---|
| High | Unverified settlement narration | Both src/ezmerelda.js:44 and floor/engine.js:narrate accepted a fabricated object containing only verdict.decision=SETTLE and invented amounts; malformed reels threw. Normal floor call passes the actual settlement result. Require verified evidence, trusted public key, bound checkpoint and validated schema; avoid accepting an untrusted payload directly. |
| High | Model output can misstate facts or encourage continuation | Mock Ollama output claiming a fabricated balance was returned as source=ollama. Regex filters accepted misleading loss language and continuation prompts. Use deterministic factual sentence and restrict model to non-factual, pre-approved stylistic choices; never ask model to calculate or restate a balance. |
| High (conditional) | Endpoint trust | src/ezmerelda.js:validateEndpoint accepts arbitrary HTTP(S) destinations, including non-loopback, with warning only; redirects not restricted. Standalone browser uses direct network/CORS with user-entered host. Not evidence of an exposed server SSRF endpoint today. Before server integration use configuration allowlist, authenticated HTTPS, no redirects, bounded response/request sizes and network isolation. |
| Medium | Rate cap not fleet-wide | Core limiter is in-memory, per instance; standalone browser state resettable and separate across tabs/devices. Central persistent quota and concurrency cap must precede any SaaS inference. |
| Medium | Connectivity labeling | Standalone model badge remains connected after generation fallback and accepts empty model list on tags response; slow connection tests not sequence-guarded. Distinguish local, health-checked, model-reply-verified, degraded; explicitly label each response. |
| Medium | Announcement ordering | public/app.js doSpin calls announce before awaiting displayProof; floor narration runs after signed internal settlement but before independent witness rendering. Gate announcements on completed verification and suppress stale or failed-proof messages. |
| Medium | Host lifecycle and voice | 3D host is an animated violet placeholder, with text dialogue in floor rooms; no TTS on that floor. Existing root admin and cabinet use local installed voices but no actual phone or Pi voice acceptance performed. Ambient host timer continues when hallway/hidden. Scope active room/tabs and provide explicit sound opt-in. |
| Medium | No deployed connection | AXIOM floor CSP connect-src none and floor engine exports narrate, not advisory. Ollama path exists in core and standalone five-cabinet page, not as centrally connected AXIOM0/Oracle service. No live inference validated. |

Positive controls: settlement code does not import Ezmerelda; Oriole only
uses evidence export/public key; refused spins do not narrate winnings;
settled partial returns labeled net losses; textContent display; stale
generation sequence guard in five-cabinet page; local fallback under cap.
Existing tests validate ordinary outcomes and selected banned phrases, not
cryptographic input provenance or semantic correctness.

Verified test counts: AXIOM0 45/45, root 13/13, mock Peer Pay 22/22;
premium build route and asset tests 3/3. CLI valid record SINGS, tampered
record SILENT. These counts do not reverse the adversarial findings.
