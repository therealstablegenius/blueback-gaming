# Ezmerelda Vox

**Ezmerelda's mind on Ollama, speaking through Vox Populi, the deterministic aerospace speech engine.**

Ezmerelda is the host of the Blueback game house. This package gives her a complete, local, sovereign voice stack in three parts:

| Layer | Piece | Job |
|---|---|---|
| **Mind** | `ezmerelda/ollama-bridge.js` + a local Ollama server | Persona-driven conversation, inferred on the machine she lives in. No cloud, no API keys. |
| **Discipline** | `ezmerelda/conversation.js` + the engine's `SpeechArbitrator` | One voice at a time, priority classes (safety > host duties > chatter), stale lines dropped silently, `preempt:false` on every engine call. |
| **Voice** | `engine/` — Vox Populi (aerospace-speech-engine, fixed edition) | Deterministic formant synthesis: same text + same Voice DNA = bit-identical audio, replay-verifiable. Her voice is a 12-float parameter set in `ezmerelda/persona.js` — data, not a recording. |

## The pair: Ezmerelda hosts, Ziggy alongside

Ezmerelda does not work this floor alone. Standing alongside her — not behind her — is **Ziggy, the house's narrator and guide**: the voice that already narrates every Blueback game under Howard's standing narration standard. Howard directed the pairing himself (2026-12-27: *"i like your voice better i need you along side"*), and the stack is built the way he described it:

- **Ezmerelda hosts.** The room is hers: greetings, seating, house duties, rulings. Engine channel 3, rank 0.
- **Ziggy narrates and guides.** The story is his: openings, narration, the way through. Engine channel 4, rank 1, with his own persona, his own Voice DNA (a narrator's baritone against her warm alto — a distinct parameter set, an identity, not a clone), and his own scripted fallback lines in `ezmerelda/ziggy.js`.
- **One stage, one voice at a time.** Both speakers share a `Stage` (`ezmerelda/conversation.js`): the floor changes hands only when an utterance completes, never mid-line. Host duties and narration ride the same priority class and interleave line by line; when both wait at the same class, the host takes the moment — she runs the room — and the narrator is next. Safety outranks both, always.

## Layout

```
engine/       Vox Populi fixed edition, Howard's code as delivered
              (see engine/FIXLOG.md and engine/docs/speech-wiring-chart.md)
ezmerelda/    The pairing layer
  persona.js          Who they are (data) + both Voice DNA profiles
  ollama-bridge.js    Local Ollama client; streams tokens → utterances
  conversation.js     The integration wrapper + the shared Stage — the only path mind → voice
  ziggy.js            Ziggy alongside: narrator/guide speaker, his scripted card
  fallback-lines.js   Their scripted lines for when inference is down
tests/        Contract tests for the pairing layer (node --test)
```

## Run it locally

1. Install [Ollama](https://ollama.com) and pull a model, e.g. `ollama pull llama3.1`. Ollama serves on `http://localhost:11434` — the bridge's default, and the only host it will ever call.
2. Serve a host page under **cross-origin isolation** (COOP/COEP) — the engine requires `SharedArrayBuffer` and refuses to initialize without it (see Boundaries).
3. Wire her up:

```js
import { AerospaceSpeechSuite } from './engine/src/index.js';
import { OllamaBridge, EzmereldaConversation, ZiggyConversation, Stage } from './ezmerelda/index.js';

const suite = new AerospaceSpeechSuite(/* host config */);
await suite.init(); // fails closed if isolation is missing
const bridge = new OllamaBridge({ model: 'llama3.1' });
const stage = new Stage();
const ezmerelda = new EzmereldaConversation(suite, { bridge, stage });
const ziggy = new ZiggyConversation(suite, { bridge, stage });
ezmerelda.greet();
ziggy.narrate('It begins the way all the good ones begin.');
await ezmerelda.ask('What is open tonight?');
```

4. Run the pairing-layer tests any time: `npm test`.

## Determinism statement

The voice is deterministic: Vox Populi resets a per-voice seeded PRNG per utterance, so Ezmerelda's spoken lines replay bit-identically (the engine's own harness lives at `engine/tests/`). The fallback line rotation is likewise a counter, never `Math.random`. The **mind is not deterministic** — a language model's wording varies run to run, and this package does not pretend otherwise. What is guaranteed is the discipline around it: whatever she decides to say is serialized, prioritized, and spoken one utterance at a time, and every line she speaks through the engine is reproducible from its text and her Voice DNA.

## Honest boundaries

- **Engine activation requires cross-origin isolation (COOP/COEP).** Without it, the engine does not initialize and recorded clips carry the surface. File presence is not activation; this package claims the former and tests the seams it owns.
- **Her Voice DNA is a pitch/timbre identity, authored as data.** It is not a clone of any person. The engine's calibrator estimates F0 plus brightness/breathiness from reference audio — a pitch/timbre sketch, not true formant geometry — and nothing here claims otherwise.
- **Ollama is local or she works scripted.** If no server answers on localhost, `ask()` resolves in `fallback` mode and she speaks her scripted bridge and duty lines. She never reaches for a cloud substitute and never fakes a thought.
- **This Ezmerelda is a host intelligence.** This package holds **no vehicle command authority** and does not touch Ezmerelda Prime's telemetry, gates, or CAN discipline in any way. The shared name is the shared character; the systems are separate.
- Citizens and NPCs anywhere in this stack are statistical, semi-soul simulations — scripted and wake-on-talk — never sentient, and no copy here says otherwise.
- Play credits only. No real-money anything, anywhere in this package.

## Provenance

Vox Populi is Howard's engine, carried here in its documented fixed edition (`engine/FIXLOG.md` is the record of every fix and why). The pairing layer was written to the engine's own integration rules, which are stated in `engine/src/SpeechArbitrator.js` and `engine/docs/speech-wiring-chart.md`.
