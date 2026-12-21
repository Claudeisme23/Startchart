#!/usr/bin/env python3
"""Builds the web / PWA version of Starchart into web/ (or the folder given as argv[1]).

The Android assets (app/src/main/assets) stay the single source of truth: they are copied as they are,
then the web-only files from tools/web/ are added and index.html gets the PWA tags. Android is unchanged.
Usage: python3 tools/build_web.py [outdir] [--zip path.zip]
"""
import hashlib, json, os, re, shutil, sys, zipfile
from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'app/src/main/assets')
WEB = os.path.join(ROOT, 'tools/web')
RES = os.path.join(ROOT, 'app/src/main/res/mipmap-xxxhdpi')
ACT = 'https://starchart-activate.akonoclaude2.workers.dev'
BG = '#0b0f22'  # page background in style.css (Android splash colour #0B1026 is near-identical)

def version_name():
    m = re.search(r'versionName\s*=\s*"([^"]+)"', open(os.path.join(ROOT, 'app/build.gradle.kts')).read())
    return m.group(1) if m else '0'

def icons(out):
    bg = Image.open(os.path.join(RES, 'ic_launcher_background.png')).convert('RGBA')
    fg = Image.open(os.path.join(RES, 'ic_launcher_foreground.png')).convert('RGBA')
    full = Image.alpha_composite(bg, fg.resize(bg.size, Image.LANCZOS))  # 108dp adaptive canvas, full bleed
    n = full.size[0]
    os.makedirs(os.path.join(out, 'icons'), exist_ok=True)
    # Maskable: the whole adaptive canvas (its 66dp safe zone sits inside the maskable 80% circle).
    for s in (192, 512):
        full.resize((s, s), Image.LANCZOS).save(os.path.join(out, f'icons/maskable-{s}.png'), optimize=True)
    # "any": the central 84dp of the 108dp canvas (a little more than a launcher shows, so nothing is clipped), rounded.
    c = round(n * 12 / 108); crop = full.crop((c, c, n - c, n - c))
    for s in (192, 512):
        im = crop.resize((s, s), Image.LANCZOS); mask = Image.new('L', (s * 4, s * 4), 0)
        ImageDraw.Draw(mask).rounded_rectangle((0, 0, s * 4 - 1, s * 4 - 1), radius=s * 4 * 22 // 100, fill=255)
        im.putalpha(mask.resize((s, s), Image.LANCZOS)); im.save(os.path.join(out, f'icons/icon-{s}.png'), optimize=True)
    # iOS masks the icon itself and wants no transparency.
    crop.convert('RGB').resize((180, 180), Image.LANCZOS).save(os.path.join(out, 'icons/apple-touch-icon.png'), optimize=True)
    crop.convert('RGB').resize((32, 32), Image.LANCZOS).save(os.path.join(out, 'icons/favicon-32.png'), optimize=True)

def manifest(out, ver):
    m = {
        'name': 'Starchart', 'short_name': 'Starchart', 'description': 'A cosmic roguelike deckbuilder by Camflix Studios.',
        'id': './', 'start_url': './index.html', 'scope': './', 'display': 'standalone', 'orientation': 'portrait',
        'background_color': BG, 'theme_color': BG, 'lang': 'en', 'categories': ['games'], 'version': ver,
        'icons': [
            {'src': 'icons/icon-192.png', 'sizes': '192x192', 'type': 'image/png', 'purpose': 'any'},
            {'src': 'icons/icon-512.png', 'sizes': '512x512', 'type': 'image/png', 'purpose': 'any'},
            {'src': 'icons/maskable-192.png', 'sizes': '192x192', 'type': 'image/png', 'purpose': 'maskable'},
            {'src': 'icons/maskable-512.png', 'sizes': '512x512', 'type': 'image/png', 'purpose': 'maskable'}]}
    json.dump(m, open(os.path.join(out, 'manifest.webmanifest'), 'w'), indent=1)

HEAD = '''<meta name="theme-color" content="{bg}">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<meta name="apple-mobile-web-app-title" content="Starchart">
<meta name="application-name" content="Starchart">
<meta name="format-detection" content="telephone=no">
<meta name="description" content="Starchart, a cosmic roguelike deckbuilder by Camflix Studios.">
<link rel="manifest" href="manifest.webmanifest">
<link rel="icon" type="image/png" sizes="32x32" href="icons/favicon-32.png">
<link rel="icon" type="image/png" sizes="192x192" href="icons/icon-192.png">
<link rel="apple-touch-icon" href="icons/apple-touch-icon.png">
'''

def patch_index(out):
    p = os.path.join(out, 'index.html'); s = open(p, encoding='utf-8').read()
    s, n = re.subn(r"connect-src 'self';", f"connect-src 'self' {ACT}; worker-src 'self'; manifest-src 'self';", s); assert n == 1, 'CSP'
    s, n = re.subn(r'(<title>Starchart</title>\n)', lambda m: m.group(1) + HEAD.format(bg=BG), s); assert n == 1, 'title'
    s, n = re.subn(r'(<link rel="stylesheet" href="style.css">)', r'\1\n<link rel="stylesheet" href="web.css">', s); assert n == 1, 'css'
    s, n = re.subn(r'(<script src="lang-boot.js"></script>)', r'<script src="web.js"></script>\n\1', s); assert n == 1, 'js'
    open(p, 'w', encoding='utf-8').write(s)

def build(out):
    if os.path.isdir(out): shutil.rmtree(out)
    shutil.copytree(SRC, out, ignore=shutil.ignore_patterns('icon.html', 'jester.png', '.*'))
    for f in ('web.js', 'web.css'): shutil.copy(os.path.join(WEB, f), out)
    icons(out); ver = version_name(); manifest(out, ver); patch_index(out)
    files = sorted(os.path.relpath(os.path.join(d, f), out).replace(os.sep, '/') for d, _, fs in os.walk(out) for f in fs)
    h = hashlib.sha256()
    for f in files: h.update(f.encode()); h.update(open(os.path.join(out, f), 'rb').read())
    tag = f'{ver}-{h.hexdigest()[:10]}'
    sw = open(os.path.join(WEB, 'sw.js')).read().replace('__VERSION__', tag).replace('__FILES__', json.dumps(['./'] + files))
    open(os.path.join(out, 'sw.js'), 'w').write(sw)
    open(os.path.join(out, '_headers'), 'w').write('/sw.js\n  Cache-Control: no-cache\n/index.html\n  Cache-Control: no-cache\n/manifest.webmanifest\n  Cache-Control: no-cache\n')
    return tag, files

def make_zip(out, zp):
    os.makedirs(os.path.dirname(os.path.abspath(zp)), exist_ok=True)
    with zipfile.ZipFile(zp, 'w', zipfile.ZIP_DEFLATED) as z:
        for d, _, fs in os.walk(out):
            for f in sorted(fs):
                a = os.path.join(d, f); r = os.path.relpath(a, out)
                if r == '_headers': continue  # Cloudflare Pages only
                z.write(a, r)

if __name__ == '__main__':
    args = [a for a in sys.argv[1:]]
    zp = None
    if '--zip' in args: i = args.index('--zip'); zp = args[i + 1]; del args[i:i + 2]
    out = os.path.abspath(args[0]) if args else os.path.join(ROOT, 'web')
    tag, files = build(out)
    print(f'web build {tag}: {len(files) + 1} files in {out}')
    if zp: make_zip(out, zp); print('zip', zp, os.path.getsize(zp), 'bytes')
