// Starchart Full activation: limits each license key to MAX devices and returns a device-bound token
// signed with SIGN_JWK (the app checks it offline with the matching public key).
const MAX = 3;
const LIC_PUB = { kty: 'EC', crv: 'P-256', x: '9YWATEtkNjW2LtXNL1kVfMghI68hCTabOUu-AYAfAvQ', y: 'q74uGgcKHRgvP2Rv_kOQnZlrlTTgI-blZqp0eCslbpE' };
const b64d = s => { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; return Uint8Array.from(atob(s), c => c.charCodeAt(0)); };
const b64e = u => btoa(String.fromCharCode(...new Uint8Array(u))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
// CORS: the web/PWA build calls /activate from the browser (any origin: itch.io's html.itch.zone, Pages, a custom domain).
// A key is still required, so allowing every origin grants nothing; the Android app ignores these headers.
const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-methods': 'POST, OPTIONS', 'access-control-allow-headers': 'content-type', 'access-control-max-age': '86400' };
const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json', ...CORS } });
async function licenseId(key) {
  const m = /^STAR-([A-Za-z0-9_-]+)\.([A-Za-z0-9_-]+)$/.exec(key); if (!m) return null;
  const payload = b64d(m[1]), sig = b64d(m[2]); if (sig.length !== 64) return null;
  const pk = await crypto.subtle.importKey('jwk', LIC_PUB, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
  if (!await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, pk, sig, payload)) return null;
  const p = JSON.parse(new TextDecoder().decode(payload)); return p.p === 'full' && /^[0-9a-f]{8}$/.test(p.i) ? p.i : null;
}
export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (url.pathname === '/') return json({ ok: true, service: 'starchart-activate' });
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
    if (url.pathname !== '/activate' || req.method !== 'POST') return json({ ok: false, error: 'not_found' }, 404);
    let body; try { body = await req.json(); } catch (e) { return json({ ok: false, error: 'bad_request' }, 400); }
    const key = String(body.key || '').replace(/\s+/g, '').slice(0, 400), dev = String(body.device || '');
    const platform = body.platform === 'web' ? 'web' : 'android'; // informational; web and Android devices share the same MAX
    if (!/^[A-Za-z0-9_-]{8,64}$/.test(dev)) return json({ ok: false, error: 'bad_device' }, 400);
    const id = await licenseId(key); if (!id) return json({ ok: false, error: 'invalid' }, 400);
    if (await env.KV.get('revoked:' + id)) return json({ ok: false, error: 'revoked' }, 403);
    const devs = JSON.parse(await env.KV.get('k:' + id) || '[]');
    if (!devs.includes(dev)) {
      if (devs.length >= MAX) return json({ ok: false, error: 'limit', max: MAX }, 403);
      devs.push(dev); await env.KV.put('k:' + id, JSON.stringify(devs));
    }
    const sk = await crypto.subtle.importKey('jwk', JSON.parse(env.SIGN_JWK), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
    const tp = new TextEncoder().encode(JSON.stringify({ i: id, d: dev, t: Math.floor(Date.now() / 1000) }));
    const ts = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, sk, tp);
    return json({ ok: true, token: b64e(tp) + '.' + b64e(ts), used: devs.length, max: MAX, platform });
  }
};
