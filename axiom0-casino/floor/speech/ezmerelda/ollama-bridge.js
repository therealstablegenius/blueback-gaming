/**
 * ezmerelda/ollama-bridge.js — Ezmerelda's mind, on the machine she
 * lives in.
 *
 * A client for a LOCAL Ollama server (default http://localhost:11434).
 * Local-first is the architecture, not a setting: this module contains
 * no other host, accepts no API key, and makes no cloud call. If the
 * local server is not there, the bridge says so — it never reaches for
 * a substitute somewhere else.
 *
 * Contract:
 *  - health() resolves true/false. It never throws.
 *  - chat(messages) streams tokens from POST /api/chat, assembles them
 *    into COMPLETE utterances (sentence-boundary split), and hands each
 *    one to onUtterance as it completes — Ezmerelda speaks sentence by
 *    sentence, she does not wait for the whole thought to land.
 *  - chat() resolves { ok: true, text } or { ok: false, error }.
 *    Failure is a value, never an exception across this seam, so the
 *    conversation layer can fall back to her scripted lines without a
 *    try/catch around her mind.
 *
 * The fetch implementation is injectable so the contract is testable
 * against a mock Ollama without a model installed.
 */

const SENTENCE_END = /[.!?…]+(?=["')\]]*\s|$)/;

export class OllamaBridge {
  constructor({
    baseUrl = 'http://localhost:11434',
    model = 'llama3.1',
    fetchImpl = globalThis.fetch,
    onUtterance = null,
    requestTimeoutMs = 30000
  } = {}) {
    if (typeof fetchImpl !== 'function') throw new Error('OllamaBridge: no fetch implementation available');
    this.baseUrl = baseUrl.replace(/\/+$/, '');
    this.model = model;
    this.fetch = fetchImpl;
    this.onUtterance = onUtterance;
    this.requestTimeoutMs = requestTimeoutMs;
  }

  async health() {
    try {
      const res = await this.fetch(`${this.baseUrl}/api/tags`, { method: 'GET' });
      return !!(res && res.ok);
    } catch {
      return false;
    }
  }

  /**
   * Stream a chat completion. messages: [{ role, content }].
   * onUtterance(utterance) fires per completed sentence, in order.
   * The trailing fragment (no terminator) is flushed as a final
   * utterance at stream end.
   */
  async chat(messages, { signal } = {}) {
    let timeout = null;
    try {
      const ctl = new AbortController();
      timeout = setTimeout(() => ctl.abort(), this.requestTimeoutMs);
      const res = await this.fetch(`${this.baseUrl}/api/chat`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ model: this.model, messages, stream: true }),
        signal: signal || ctl.signal
      });
      if (!res || !res.ok || !res.body) {
        return { ok: false, error: `ollama http ${res ? res.status : 'no response'}` };
      }
      const text = await this._consumeStream(res.body);
      return { ok: true, text };
    } catch (err) {
      return { ok: false, error: String(err && err.message ? err.message : err) };
    } finally {
      if (timeout) clearTimeout(timeout);
    }
  }

  async _consumeStream(body) {
    const reader = body.getReader();
    const decoder = new TextDecoder();
    let ndjson = '';   // un-parsed remainder of the NDJSON stream
    let pending = '';  // assembled text not yet closed into an utterance
    let full = '';
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      ndjson += decoder.decode(value, { stream: true });
      let nl;
      while ((nl = ndjson.indexOf('\n')) >= 0) {
        const line = ndjson.slice(0, nl).trim();
        ndjson = ndjson.slice(nl + 1);
        if (!line) continue;
        const obj = JSON.parse(line);
        const token = obj && obj.message && typeof obj.message.content === 'string' ? obj.message.content : '';
        if (token) {
          full += token;
          pending += token;
          pending = this._emitClosed(pending);
        }
        if (obj && obj.done) { ndjson = ''; }
      }
    }
    const tail = pending.trim();
    if (tail && this.onUtterance) this.onUtterance(tail);
    return full.trim();
  }

  /** Emit every sentence-closed prefix of `pending`; return the rest. */
  _emitClosed(pending) {
    let rest = pending;
    for (;;) {
      const m = SENTENCE_END.exec(rest);
      if (!m) break;
      const end = m.index + m[0].length;
      const utterance = rest.slice(0, end).trim();
      rest = rest.slice(end);
      if (utterance && this.onUtterance) this.onUtterance(utterance);
      if (!rest.trim()) { rest = ''; break; }
    }
    return rest;
  }
}
