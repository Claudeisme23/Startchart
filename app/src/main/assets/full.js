/* Starchart Full: a one-time unlock proven by an offline license key "STAR-<payload>.<signature>".
   Keys are signed with Camflix's private key (tools/license.js); the app only holds the public key,
   so it can check a key with no internet. The free game is the whole main run with Astra and the Classic deck. */
(function (root) {
  const KEY = 'starchart.full', TOK = 'starchart.fullTok';
  // Public key of the activation server (Cloudflare Worker). It signs {i: key id, d: device id} once a key is activated
  // on this phone, so a key works on at most 3 devices.
  const ACT_PUB = { kty: 'EC', crv: 'P-256', x: 'Wj1OsV_XbSkt8u-hDFRnTm4Q-8Z1fv_GSbMX_oNM_g0', y: 'ZwbA4uy-aGLtzY0w1DoyttVxkIuZIBFh7OMPSHUPvhU' };
  const NATIVE = !!(root.SCNative && root.SCNative.activate);
  // Web/PWA build (web.js sets SC_WEB): activation runs over fetch with a random per-browser device id.
  const WEB = !NATIVE && root.SC_WEB === true;
  const ACT_URL = 'https://starchart-activate.akonoclaude2.workers.dev/activate';
  // Browser tests only; ?realact=1 turns the skip off so the real web activation path can be tested on localhost.
  const LOCAL = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) && !/[?&]realact=1/.test(location.search);
  const PUB = { kty: 'EC', crv: 'P-256', x: '9YWATEtkNjW2LtXNL1kVfMghI68hCTabOUu-AYAfAvQ', y: 'q74uGgcKHRgvP2Rv_kOQnZlrlTTgI-blZqp0eCslbpE' };
  const REVOKED = new Set([]); // payload ids of leaked or refunded keys
  const STORE_URL = 'https://camflixstudio.itch.io/starchart';
  const FREE = { heroes: ['astra'], decks: ['classic'], stake: 0 };
  const b64 = s => { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; };
  let pk = null, apk = null;
  const verify = async (jwk, sig, data) => { const k = await crypto.subtle.importKey('jwk', jwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']); return crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, k, sig, data); };
  const keyId = key => { try { return JSON.parse(new TextDecoder().decode(b64(key.slice(5).split('.')[0]))).i; } catch (e) { return null; } };
  const b64e = u => btoa(String.fromCharCode(...new Uint8Array(u))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  // Web: a random id kept in this browser's storage, hashed like Android's ANDROID_ID (32 url-safe chars).
  let webDev = null;
  const webDevId = () => webDev || (webDev = (async () => {
    let raw = null; try { raw = localStorage.getItem('starchart.dev'); } catch (e) {}
    if (!/^[A-Za-z0-9_-]{22,64}$/.test(raw || '')) { raw = b64e(crypto.getRandomValues(new Uint8Array(24))); try { localStorage.setItem('starchart.dev', raw); } catch (e) {} }
    return b64e(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('starchart:' + raw))).slice(0, 32);
  })());
  const devId = async () => { try { return NATIVE ? root.SCNative.deviceId() : WEB ? await webDevId() : ''; } catch (e) { return ''; } };
  const genuine = () => { try { return NATIVE ? !!root.SCNative.genuine() : WEB || LOCAL; } catch (e) { return false; } };
  // A device token proves this key was activated on this phone.
  async function tokenOk(key, tok) {
    try {
      if (LOCAL && !NATIVE) return true; // only the test server skips activation
      if (!NATIVE && !WEB) return false;
      const m = /^([A-Za-z0-9_-]+)\.([A-Za-z0-9_-]+)$/.exec(tok || ''); if (!m) return false;
      const data = b64(m[1]), sig = b64(m[2]); if (sig.length !== 64 || !await verify(ACT_PUB, sig, data)) return false;
      const t = JSON.parse(new TextDecoder().decode(data));
      return t.i === keyId(key) && t.d === await devId() && genuine();
    } catch (e) { return false; }
  }
  let pending = null;
  root.__fullDone = r => { const p = pending; pending = null; if (p) p(r || {}); };
  async function webActivate(key) {
    const ac = typeof AbortController === 'function' ? new AbortController() : null, tm = setTimeout(() => ac && ac.abort(), 20000);
    try {
      const r = await fetch(ACT_URL, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ key, device: await webDevId(), platform: 'web' }), signal: ac ? ac.signal : undefined, cache: 'no-store', credentials: 'omit' });
      const j = await r.json(); return j && typeof j === 'object' ? j : { ok: false, error: 'network' };
    } catch (e) { return { ok: false, error: 'network' }; } finally { clearTimeout(tm); }
  }
  const activate = key => (WEB && !LOCAL) ? webActivate(key) : new Promise(res => { if (!NATIVE) return res(LOCAL ? { ok: true, token: '' } : { ok: false, error: 'tampered' }); pending = res; try { root.SCNative.activate(key); } catch (e) { pending = null; res({ ok: false, error: 'network' }); } setTimeout(() => { if (pending === res) { pending = null; res({ ok: false, error: 'network' }); } }, 20000); });
  async function check(raw) {
    try {
      const key = String(raw || '').replace(/\s+/g, '').slice(0, 400);
      const m = /^STAR-([A-Za-z0-9_-]+)\.([A-Za-z0-9_-]+)$/.exec(key); if (!m) return null;
      const payload = b64(m[1]), sig = b64(m[2]); if (sig.length !== 64) return null;
      pk = pk || await crypto.subtle.importKey('jwk', PUB, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
      if (!await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, pk, sig, payload)) return null;
      const p = JSON.parse(new TextDecoder().decode(payload));
      if (p.p !== 'full' || REVOKED.has(p.i)) return null;
      return key;
    } catch (e) { return null; }
  }
  const FULL = {
    on: false, FREE, STORE_URL,
    allowsHero: id => FULL.on || FREE.heroes.includes(id),
    allowsDeck: id => FULL.on || FREE.decks.includes(id),
    allowsStake: n => FULL.on || n <= FREE.stake,
    // Returns '' on success, else an error code: invalid, limit, network, tampered, revoked.
    async redeem(raw) {
      const k = await check(raw); if (!k) return 'invalid';
      if (!genuine()) return 'tampered';
      const r = await activate(k); if (!r.ok) return r.error === 'bad_request' || r.error === 'bad_device' ? 'network' : (r.error || 'network');
      if ((NATIVE || (WEB && !LOCAL)) && !await tokenOk(k, r.token)) return 'tampered';
      try { localStorage.setItem(KEY, k); localStorage.setItem(TOK, r.token || ''); } catch (e) {}
      FULL.on = true; FULL.emit(); return '';
    },
    listeners: [], onChange(f) { FULL.listeners.push(f); }, emit() { FULL.listeners.forEach(f => { try { f(FULL.on); } catch (e) {} }); },
    openStore(url) {
      url = String(url || STORE_URL); if (!/^https:\/\/camflixstudio\.itch\.io\//.test(url) || url.length > 200) return; // only Camflix's own itch.io pages
      try { if (root.SCNative && SCNative.openUrl) return SCNative.openUrl(url); } catch (e) {} root.open(url, '_blank', 'noopener');
    }
  };
  let saved = null; try { saved = localStorage.getItem(KEY); } catch (e) {}
  let tok = null; try { tok = localStorage.getItem(TOK); } catch (e) {}
  FULL.ready = saved ? check(saved).then(async k => {
    FULL.on = !!k && await tokenOk(k, tok);
    if (!k) try { localStorage.removeItem(KEY); localStorage.removeItem(TOK); } catch (e) {}
    FULL.savedKey = k && !FULL.on ? k : ''; // a key from before activation existed: offer to activate it
    FULL.emit();
  }) : Promise.resolve();
  root.FULL = FULL;
})(window);
