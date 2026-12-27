/**
 * scripts/build-cmu-trie.js
 * Compiles cmudict.dict into flat binary Int32Array trie + Uint8Array phoneme pool
 * Usage: node scripts/build-cmu-trie.js ./cmudict.dict ./public/assets/
 */
import fs from 'node:fs';
import path from 'node:path';

const ARPABET_TO_ID = {
  AA: 1, AE: 2, AH: 3, AO: 4, AW: 5, AY: 6, EH: 7, ER: 8, EY: 9,
  IH: 10, IY: 11, OW: 12, OY: 13, UH: 14, UW: 15, P: 16, B: 17, T: 18, D: 19,
  K: 20, G: 21, F: 22, V: 23, TH: 24, DH: 25, S: 26, Z: 27, SH: 28, ZH: 29,
  HH: 30, CH: 31, JH: 32, M: 33, N: 34, NG: 35, L: 36, R: 37, W: 38, Y: 39
};

const TRIE_NODE_STRIDE = 28; // [0..25]=A-Z, [26]=poolOffset, [27]=phonemeLen
const MAX_NODES = 320000;    // Supports full 134k CMU lexicon (~35 MB uncompressed / ~4 MB gzip)
const MAX_POOL = 1200000;

const nodes = new Int32Array(MAX_NODES * TRIE_NODE_STRIDE).fill(-1);
const pool = new Uint8Array(MAX_POOL);
let nodeCount = 1;
let poolCursor = 0;
let wordCount = 0;

function insert(word, phIds) {
  let curr = 0;
  for (let i = 0; i < word.length; i++) {
    const c = word.charCodeAt(i) - 65;
    if (c < 0 || c > 25) return;
    const edge = curr * TRIE_NODE_STRIDE + c;
    let next = nodes[edge];
    if (next === -1) {
      if (nodeCount >= MAX_NODES) throw new Error('MAX_NODES exceeded');
      next = nodeCount++;
      nodes[edge] = next;
    }
    curr = next;
  }
  if (poolCursor + phIds.length > MAX_POOL) throw new Error('MAX_POOL exceeded');
  const base = curr * TRIE_NODE_STRIDE;
  nodes[base + 26] = poolCursor;
  nodes[base + 27] = phIds.length;
  for (let j = 0; j < phIds.length; j++) {
    pool[poolCursor++] = phIds[j];
  }
  wordCount++;
}

const [,, dictPath = './cmudict.dict', outDir = './public/assets'] = process.argv;
const lines = fs.readFileSync(dictPath, 'utf8').split(/\r?\n/);

for (let i = 0; i < lines.length; i++) {
  const line = lines[i].trim();
  if (!line || line.startsWith(';;;')) continue;

  const parts = line.split(/\s+/);
  let rawWord = parts[0].toUpperCase();
  // Skip alternate pronunciations like WORD(2) and words with punctuation
  if (rawWord.includes('(') || !/^[A-Z]{2,32}$/.test(rawWord)) continue;

  const phIds = [];
  let valid = true;
  for (let p = 1; p < parts.length; p++) {
    // Strip lexical stress digits (0, 1, 2) e.g. AH0 -> AH
    const sym = parts[p].replace(/[0-2]$/, '');
    const id = ARPABET_TO_ID[sym];
    if (!id) { valid = false; break; }
    phIds.push(id);
  }
  if (valid && phIds.length > 0) insert(rawWord, phIds);
}

fs.mkdirSync(outDir, { recursive: true });
const trimmedNodes = nodes.subarray(0, nodeCount * TRIE_NODE_STRIDE);
const trimmedPool = pool.subarray(0, poolCursor);

fs.writeFileSync(path.join(outDir, 'cmu_trie.bin'), Buffer.from(trimmedNodes.buffer, 0, trimmedNodes.byteLength));
fs.writeFileSync(path.join(outDir, 'cmu_pool.bin'), Buffer.from(trimmedPool.buffer, 0, trimmedPool.byteLength));

console.log(`Compiled ${wordCount} words | Nodes: ${nodeCount} (${(trimmedNodes.byteLength / 1048576).toFixed(2)} MB) | Pool: ${poolCursor} bytes`);
