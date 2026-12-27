import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PERSONA, VOICE_DNA } from '../ezmerelda/persona.js';
import { sanitizeVoiceDNA } from '../engine/src/AerospaceSpeechSuite.js';

test('persona is complete data', () => {
  assert.equal(PERSONA.name, 'Ezmerelda');
  assert.ok(PERSONA.role.length > 0);
  assert.ok(PERSONA.knowledgeScope.length >= 3);
  assert.ok(PERSONA.outOfScope.length >= 3);
  assert.ok(PERSONA.refusalLines.length >= 2);
  assert.ok(PERSONA.systemPrompt.includes('Ezmerelda'));
});

test('voice DNA survives engine sanitization byte-identical', () => {
  const out = sanitizeVoiceDNA(VOICE_DNA);
  assert.equal(out.length, 12);
  for (let i = 0; i < 12; i++) assert.equal(out[i], VOICE_DNA[i], `dna[${i}]`);
  assert.ok(VOICE_DNA[9] < 1.0, 'resQ strictly below 1.0');
});
