import { test } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { OllamaBridge } from '../ezmerelda/ollama-bridge.js';

/** Mock Ollama: /api/tags ok; /api/chat streams NDJSON tokens that
 *  split mid-word and mid-sentence, like a real token stream. */
function mockOllama() {
  const tokens = ['Well, come ', 'on in. The fl', 'oor is yours ', 'tonight. Mind the ', 'velvet rope'];
  const server = http.createServer((req, res) => {
    if (req.url === '/api/tags') { res.writeHead(200, { 'content-type': 'application/json' }); res.end('{"models":[]}'); return; }
    if (req.url === '/api/chat') {
      res.writeHead(200, { 'content-type': 'application/x-ndjson' });
      let i = 0;
      const tick = () => {
        if (i < tokens.length) {
          res.write(JSON.stringify({ message: { role: 'assistant', content: tokens[i++] }, done: false }) + '\n');
          setTimeout(tick, 5);
        } else {
          res.write(JSON.stringify({ message: { role: 'assistant', content: '' }, done: true }) + '\n');
          res.end();
        }
      };
      tick();
      return;
    }
    res.writeHead(404); res.end();
  });
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve(server)));
}

test('bridge assembles streamed tokens into complete utterances', async (t) => {
  const server = await mockOllama();
  t.after(() => server.close());
  const utterances = [];
  const bridge = new OllamaBridge({
    baseUrl: `http://127.0.0.1:${server.address().port}`,
    model: 'mock-model',
    onUtterance: (u) => utterances.push(u)
  });
  assert.equal(await bridge.health(), true);
  const result = await bridge.chat([{ role: 'user', content: 'Hello' }]);
  assert.equal(result.ok, true);
  assert.deepEqual(utterances, ['Well, come on in.', 'The floor is yours tonight.', 'Mind the velvet rope']);
  assert.equal(result.text, 'Well, come on in. The floor is yours tonight. Mind the velvet rope');
});

test('bridge fails closed when no server answers', async () => {
  const bridge = new OllamaBridge({ baseUrl: 'http://127.0.0.1:1', requestTimeoutMs: 2000 });
  assert.equal(await bridge.health(), false);
  const result = await bridge.chat([{ role: 'user', content: 'Hello' }]);
  assert.equal(result.ok, false);
  assert.ok(result.error.length > 0);
});
