/* TAM SİQNAL — real vaxt bağlantısı
   Sıra: WebSocket (Cloudflare Workers) → SSE (Node) → polling (ehtiyat) */
(function (global) {
  class Live {
    constructor(opts) {
      this.room = opts.room;
      this.token = opts.token || null;
      this.role = opts.role || 'player';
      this.onState = opts.onState || function () {};
      this.onEvent = opts.onEvent || function () {};
      this.onStatus = opts.onStatus || function () {};
      this.es = null;
      this.ws = null;
      this.heartbeat = null;
      this.pollTimer = null;
      this.retries = 0;
      this.wsTried = 0;
      this.closed = false;
      this.usingPolling = false;
      this.lastState = null;
    }

    qs() {
      const q = new URLSearchParams({ room: this.room, role: this.role });
      if (this.token) q.set('token', this.token);
      if (this.role === 'admin' && App.Session.admin()) q.set('admin', App.Session.admin());
      return q.toString();
    }

    url() {
      return '/api/' + (this.usingPolling ? 'state' : 'stream') + '?' + this.qs();
    }

    /* Hansı kanalın mövcud olduğunu bir dəfə öyrən (404 səsi olmasın) */
    async detect() {
      if (this.transport) return this.transport;
      try {
        const res = await fetch('/api/health', { cache: 'no-store' });
        const data = await res.json();
        this.transport = data && data.transport === 'ws' ? 'ws' : 'sse';
      } catch (e) {
        this.transport = 'sse';
      }
      return this.transport;
    }

    start() {
      this.closed = false;
      this.detect().then((kind) => {
        if (this.closed) return;
        if (kind === 'ws') this.connectWS();
        else this.connectSSE();
      });
      return this;
    }

    /* ---------- 1) WebSocket ---------- */
    connectWS() {
      if (this.closed) return;
      if (this.wsTried >= 1) return this.connectSSE(); // Node server → dərhal SSE
      this.wsTried += 1;

      let ws;
      try {
        const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
        ws = new WebSocket(proto + '//' + location.host + '/api/ws?' + this.qs());
      } catch (e) {
        return this.connectSSE();
      }
      this.ws = ws;
      this.onStatus('connecting');

      const failTimer = setTimeout(() => {
        if (!this.ws || this.ws.readyState !== 1) {
          try { ws.close(); } catch (e) {}
          if (!this.closed && !this.es && !this.pollTimer) this.connectSSE();
        }
      }, 3500);

      ws.onopen = () => {
        clearTimeout(failTimer);
        this.retries = 0;
        this.onStatus('live');
        this.startHeartbeat();
      };

      ws.onmessage = (ev) => {
        let msg;
        try { msg = JSON.parse(ev.data); } catch (e) { return; }
        if (!msg) return;
        if (msg.type === 'pong') {
          if (msg.serverNow) App.Clock.sync(msg.serverNow);
          return;
        }
        if (msg.type === 'state' && msg.state) {
          if (!msg.state.serverNow && msg.serverNow) msg.state.serverNow = msg.serverNow;
          this.apply(msg.state);
        }
      };

      ws.onerror = () => {};

      ws.onclose = () => {
        clearTimeout(failTimer);
        this.stopHeartbeat();
        this.ws = null;
        if (this.closed) return;
        this.onStatus('reconnecting');
        this.retries += 1;
        if (this.retries >= 1 && !this.es && !this.pollTimer) return this.connectSSE();
        setTimeout(() => this.connectWS(), Math.min(3000, 400 * this.retries));
      };
    }

    startHeartbeat() {
      this.stopHeartbeat();
      this.heartbeat = setInterval(() => {
        if (this.ws && this.ws.readyState === 1) {
          try { this.ws.send(JSON.stringify({ t: 'ping' })); } catch (e) {}
        }
      }, 25000);
    }

    stopHeartbeat() {
      if (this.heartbeat) { clearInterval(this.heartbeat); this.heartbeat = null; }
    }

    /* ---------- 2) SSE ---------- */
    connectSSE() {
      if (this.closed) return;
      if (this.pollTimer) return;
      try {
        this.es = new EventSource(this.url());
      } catch (e) {
        return this.startPolling();
      }
      this.onStatus('connecting');

      this.es.addEventListener('open', () => {
        this.retries = 0;
        this.onStatus('live');
      });

      this.es.addEventListener('state', (ev) => {
        let data;
        try { data = JSON.parse(ev.data); } catch (e) { return; }
        this.apply(data);
      });

      this.es.addEventListener('error', () => {
        if (this.closed) return;
        this.onStatus('reconnecting');
        try { this.es.close(); } catch (e) {}
        this.es = null;
        this.retries += 1;
        if (this.retries >= 3) return this.startPolling();
        setTimeout(() => this.connectSSE(), Math.min(3000, 500 * this.retries));
      });
    }

    apply(data) {
      if (!data) return;
      if (data.serverNow) App.Clock.sync(data.serverNow);
      this.lastState = data;
      this.onState(data);
      if (data.event) this.onEvent(data.event);
    }

    /* ---------- 3) polling ---------- */
    startPolling() {
      if (this.closed) return;
      if (this.pollTimer) return;
      this.usingPolling = true;
      try { if (this.es) this.es.close(); } catch (e) {}
      this.es = null;
      this.onStatus('polling');
      const tick = async () => {
        if (this.closed) return;
        try {
          const res = await App.api(this.url(), { admin: this.role === 'admin' });
          if (res && res.state) {
            this.apply(res.state);
            this.onStatus('live');
          }
        } catch (e) {
          this.onStatus('offline');
        }
      };
      tick();
      this.pollTimer = setInterval(tick, 1500);
    }

    stop() {
      this.closed = true;
      this.stopHeartbeat();
      if (this.ws) { try { this.ws.close(); } catch (e) {} this.ws = null; }
      if (this.es) { try { this.es.close(); } catch (e) {} this.es = null; }
      if (this.pollTimer) { clearInterval(this.pollTimer); this.pollTimer = null; }
    }

    async action(type, payload) {
      return App.api('/api/action', {
        method: 'POST',
        body: { room: this.room, token: this.token, type, payload: payload || {} }
      });
    }
  }

  global.Live = Live;
})(window);
