/* Starchart Full: a one-time unlock proven by an offline license key "STAR-<payload>.<signature>".
   Keys are signed with Camflix's private key (tools/license.js); the app only holds the public key,
   so it can check a key with no internet. The free game is the whole main run with Astra and the Classic deck. */
(function (root) {
  const KEY = 'starchart.full';
  const PUB = { kty: 'EC', crv: 'P-256', x: '9YWATEtkNjW2LtXNL1kVfMghI68hCTabOUu-AYAfAvQ', y: 'q74uGgcKHRgvP2Rv_kOQnZlrlTTgI-blZqp0eCslbpE' };
  const REVOKED = new Set([]); // payload ids of leaked or refunded keys
  const STORE_URL = 'https://camflixstudio.itch.io/starchart';
  const FREE = { heroes: ['astra'], decks: ['classic'], stake: 0 };
  const b64 = s => { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; };
  let pk = null;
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
    async redeem(raw) { const k = await check(raw); if (!k) return false; try { localStorage.setItem(KEY, k); } catch (e) {} FULL.on = true; FULL.emit(); return true; },
    listeners: [], onChange(f) { FULL.listeners.push(f); }, emit() { FULL.listeners.forEach(f => { try { f(FULL.on); } catch (e) {} }); },
    openStore() { try { if (root.SCNative && SCNative.openUrl) return SCNative.openUrl(STORE_URL); } catch (e) {} root.open(STORE_URL, '_blank', 'noopener'); }
  };
  let saved = null; try { saved = localStorage.getItem(KEY); } catch (e) {}
  FULL.ready = saved ? check(saved).then(k => { FULL.on = !!k; if (!k) try { localStorage.removeItem(KEY); } catch (e) {} FULL.emit(); }) : Promise.resolve();
  root.FULL = FULL;
})(window);
