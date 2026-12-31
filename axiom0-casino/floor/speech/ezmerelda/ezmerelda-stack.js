/**
 * ezmerelda-stack.js — THE SWAP POINT.
 *
 * Every Ezmerelda Vox integration module imports the stack from this
 * one file and nowhere else. It re-exports:
 *   - the pairing layer (persona / Ollama bridge / fallback lines /
 *     conversation discipline) from this folder — deployment copies of
 *     the Ezmerelda Vox package's ezmerelda/ files, byte-identical to
 *     the package (hash-verified in tests/test-ezmerelda-vox-integration.mjs);
 *   - the engine (suite + arbitrator) from the speech package's single
 *     source at ../engine/src/ — the engine is never copied into an
 *     integration, only referenced.
 *
 * When the Ezmerelda Vox package takes its final repo home, this file
 * is the single place that changes: point the pairing-layer exports at
 * the package and delete the deployment copies. Nothing else moves.
 */

export { PERSONA, VOICE_DNA, DEFAULT_VOICE_ID, ZIGGY_PERSONA, ZIGGY_VOICE_DNA, DEFAULT_ZIGGY_VOICE_ID } from './persona.js';
export { OllamaBridge } from './ollama-bridge.js';
export { EzmereldaConversation, SpeakerConversation, Stage, EZ_PRIORITY } from './conversation.js';
export { ZiggyConversation } from './ziggy.js';
export { GREETINGS, BRIDGE_LINES, DUTY_LINES, FAREWELLS, ZIGGY_OPENERS, ZIGGY_BRIDGES, ZIGGY_GUIDE_LINES, makeRotation } from './fallback-lines.js';
export { AerospaceSpeechSuite, SpeechArbitrator, SPEECH_PRIORITY } from '../engine/src/index.js';
