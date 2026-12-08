/**
 * Otaq reyestri — kodların unikallığı və admin siyahısı üçün tək Durable Object.
 */
const json = (status, obj) =>
  new Response(JSON.stringify(obj), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }
  });

export class RegistryDO {
  constructor(state, env) {
    this.state = state;
    this.env = env;
  }

  async codes() {
    return (await this.state.storage.get('codes')) || [];
  }

  async fetch(request) {
    const url = new URL(request.url);
    const path = url.pathname;
    const codes = await this.codes();

    if (path === '/claim') {
      const code = String(url.searchParams.get('code') || '').trim();
      if (!/^\d{6}$/.test(code)) return json(400, { ok: false, error: 'BAD_CODE' });
      if (codes.includes(code)) return json(409, { ok: false, error: 'TAKEN' });
      codes.push(code);
      await this.state.storage.put('codes', codes);
      return json(200, { ok: true, code });
    }

    if (path === '/release') {
      const code = String(url.searchParams.get('code') || '').trim();
      const next = codes.filter((c) => c !== code);
      if (next.length !== codes.length) await this.state.storage.put('codes', next);
      return json(200, { ok: true });
    }

    if (path === '/list') return json(200, { ok: true, codes });
    if (path === '/count') return json(200, { ok: true, count: codes.length });
    return json(404, { ok: false, error: 'NOT_FOUND' });
  }
}
