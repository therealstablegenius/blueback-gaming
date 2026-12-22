/** The live line: finds you a racer, keeps both clocks agreeing on green, and passes button presses. Server: src/drag-hub.ts. */
export class LiveLine {
  /** on(message) hears everything the server says; on({ t: 'down' }) when the line drops. */
  constructor(on, url = location.origin.replace(/^http/, 'ws') + '/drag/ws') { this.on = on; this.url = url; this.ws = null; this.best = Infinity; this.offset = 0; }
  get open() { return this.ws?.readyState === 1; }
  /** Server time minus ours, from the quickest round trip so far. */
  clock(server, sent, got = performance.now()) { const trip = got - sent; if (trip < this.best) { this.best = trip; this.offset = server + trip / 2 - got; } }
  /** A moment on the server's clock, on ours. */
  here(server) { return server - this.offset; }
  connect() {
    if (this.open) return Promise.resolve(); if (this.dial) return this.dial;
    this.dial = new Promise((ok, no) => {
      const ws = this.ws = new WebSocket(this.url), slow = setTimeout(() => ws.close(), 9000); this.best = Infinity;
      ws.onmessage = (e) => { let m; try { m = JSON.parse(e.data); } catch { return; } if (m.t === 'welcome') { clearTimeout(slow); this.dial = null; for (let i = 0; i < 5; i++) setTimeout(() => this.ping(), i * 180); this.beat = setInterval(() => this.ping(), 15000); ok(); } if (m.t === 'pong') return this.clock(m.now, m.c); this.on(m); };
      ws.onclose = () => { clearTimeout(slow); clearInterval(this.beat); const was = this.ws === ws; if (was) this.ws = null; if (this.dial) { this.dial = null; no(Error('closed')); } else if (was) this.on({ t: 'down' }); };
    }); return this.dial;
  }
  ping() { this.send({ t: 'ping', c: performance.now() }); }
  send(m) { if (this.open) this.ws.send(JSON.stringify(m)); }
  hangUp() { const w = this.ws; this.ws = null; clearInterval(this.beat); w?.close(); }
}
