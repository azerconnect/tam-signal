/**
 * TAM SİQNAL — Cloudflare Pages Functions proxy
 * ------------------------------------------------------------------
 * Pages yalnız statik faylları saxlaya bilir. Oyunun real-time hissəsi
 * (SSE, server taymeri, fayl bazası) Node.js server tələb edir.
 * Bu funksiya /api/* sorğularını API_ORIGIN ünvanına şəffaf şəkildə
 * ötürür — brauzer üçün hər şey eyni mənşədə (sayt.pages.dev) qalır.
 *
 * Pages layihəsində tənzimləmə:
 *   Settings → Environment variables → API_ORIGIN = https://sizin-api.onrender.com
 *
 * SSE axını buffering olmadan olduğu kimi ötürülür (Response.body stream).
 */

const HOP_BY_HOP = new Set([
  'connection', 'keep-alive', 'proxy-authenticate', 'proxy-authorization',
  'te', 'trailer', 'transfer-encoding', 'upgrade', 'content-length',
  'content-encoding', 'host'
]);

function json(status, payload, extra) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: Object.assign({
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store'
    }, extra || {})
  });
}

export async function onRequest(context) {
  const { request, env } = context;
  const origin = String((env && env.API_ORIGIN) || '').trim().replace(/\/+$/, '');

  if (!origin) {
    return json(500, {
      ok: false,
      error: 'API_ORIGIN_NOT_CONFIGURED',
      hint: 'Pages → Settings → Environment variables → API_ORIGIN əlavə edin'
    });
  }

  const url = new URL(request.url);
  const target = origin + url.pathname + url.search;

  const headers = new Headers();
  for (const [key, value] of request.headers) {
    if (HOP_BY_HOP.has(key.toLowerCase())) continue;
    headers.set(key, value);
  }
  // Orijinal host/uuid məlumatını backend-ə ötür (loq və linklər üçün)
  headers.set('x-forwarded-host', url.host);
  headers.set('x-forwarded-proto', url.protocol.replace(':', ''));
  headers.set('x-request-origin', url.origin);

  const init = {
    method: request.method,
    headers,
    redirect: 'manual',
    cf: { cacheEverything: false, cacheTtl: 0 }
  };

  if (request.method !== 'GET' && request.method !== 'HEAD') {
    init.body = request.body;
    // Node 18+ fetch üçün lazımdır; Workers-da sadəcə nəzərə alınmır
    init.duplex = 'half';
  }

  let upstream;
  try {
    upstream = await fetch(target, init);
  } catch (err) {
    return json(502, {
      ok: false,
      error: 'UPSTREAM_UNREACHABLE',
      message: String((err && err.message) || err),
      apiOrigin: origin
    });
  }

  const outHeaders = new Headers();
  upstream.headers.forEach((value, key) => {
    if (HOP_BY_HOP.has(key.toLowerCase())) return;
    outHeaders.set(key, value);
  });

  const contentType = upstream.headers.get('content-type') || '';
  if (contentType.includes('text/event-stream')) {
    outHeaders.set('cache-control', 'no-cache, no-transform');
    outHeaders.set('x-accel-buffering', 'no');
  } else if (!outHeaders.has('cache-control')) {
    outHeaders.set('cache-control', 'no-store');
  }

  // body birbaşa stream kimi qaytarılır — SSE canlı qalır
  return new Response(upstream.body, {
    status: upstream.status,
    statusText: upstream.statusText,
    headers: outHeaders
  });
}
