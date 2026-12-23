// The hubs can upgrade a socket and then refuse it with "full" and code 1013.
// Only a welcome frame confirms admission. Never queue or replay game actions.
export class HubLink {
  constructor(path, roster, receive, offline, firstDelay = 3000) {
    this.path = path;
    this.roster = roster;
    this.receive = receive;
    this.offline = offline;
    this.firstDelay = this.delay = firstDelay;
    this.socket = null;
    this.admitted = false;
    this.timer = null;
  }

  get online() { return this.admitted && this.socket?.readyState === 1; }

  send(message) {
    if (this.online) try { this.socket.send(JSON.stringify(message)); } catch { /* closing */ }
  }

  connect() {
    if (this.socket || this.timer !== null) return;
    let ws;
    try {
      ws = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + this.path);
    } catch {
      this.retry();
      return;
    }
    this.socket = ws;
    this.timer = setTimeout(() => {
      if (this.socket !== ws || this.admitted) return;
      this.retry();
      ws.close();
    }, 12000);
    ws.onmessage = ({ data }) => {
      if (ws !== this.socket || ws.readyState !== 1) return;
      let message;
      try { message = JSON.parse(data); } catch { return; }
      if (typeof message?.t !== 'string') return;
      if (message.t === 'welcome') {
        if (this.admitted || typeof message.id !== 'string' || !message.id || !Array.isArray(message[this.roster])) return;
        this.admitted = true;
        this.delay = this.firstDelay;
        clearTimeout(this.timer);
        this.timer = null;
      } else if (!this.admitted && message.t !== 'full') return;
      this.receive(message);
    };
    ws.onclose = () => { if (ws === this.socket) this.retry(); };
  }

  retry() {
    this.socket = null;
    this.admitted = false;
    clearTimeout(this.timer);
    // Stagger clients so a busy hub doesn't get every retry at the same instant.
    const wait = this.delay * (1 + Math.random() * 0.25);
    this.delay = Math.min(24000, this.delay * 2);
    this.timer = setTimeout(() => { this.timer = null; this.connect(); }, wait);
    this.offline();
  }

  disconnect() {
    const ws = this.socket;
    this.socket = null;
    clearTimeout(this.timer);
    this.timer = null;
    this.admitted = false;
    this.delay = this.firstDelay;
    ws?.close();
    this.offline();
  }
}
