#!/usr/bin/env python3
"""Pack web/ into a single Cloudflare Worker module (web-worker.js) that serves the PWA."""
import base64, json, mimetypes, os, sys
src = sys.argv[1] if len(sys.argv) > 1 else 'web'
out = sys.argv[2] if len(sys.argv) > 2 else 'web-worker.js'
TYPES = {'.js':'application/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.html':'text/html; charset=utf-8',
 '.webmanifest':'application/manifest+json','.png':'image/png','.ttf':'font/ttf','.txt':'text/plain; charset=utf-8','.json':'application/json'}
NOCACHE = {'/index.html','/sw.js','/manifest.webmanifest','/'}
files = {}
for root, _, names in os.walk(src):
    for n in names:
        if n == '_headers': continue
        p = os.path.join(root, n); rel = '/' + os.path.relpath(p, src).replace(os.sep, '/')
        ext = os.path.splitext(n)[1].lower()
        files[rel] = [TYPES.get(ext, mimetypes.guess_type(n)[0] or 'application/octet-stream'), base64.b64encode(open(p,'rb').read()).decode()]
js = """const F = %s;
const NOCACHE = new Set(%s);
const dec = b => Uint8Array.from(atob(b), c => c.charCodeAt(0));
const cache = {};
export default { async fetch(req) {
  const u = new URL(req.url); let p = u.pathname; if (p.endsWith('/')) p += 'index.html';
  const f = F[p];
  if (!f) return new Response('Not found', { status: 404 });
  const body = cache[p] || (cache[p] = dec(f[1]));
  const h = { 'content-type': f[0], 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer',
    'cache-control': NOCACHE.has(p) ? 'no-cache' : 'public, max-age=3600' };
  if (p === '/sw.js') h['service-worker-allowed'] = '/';
  return new Response(req.method === 'HEAD' ? null : body, { headers: h });
} };
""" % (json.dumps(files), json.dumps(sorted(NOCACHE)))
open(out, 'w').write(js)
print(out, len(js), 'bytes,', len(files), 'files')
