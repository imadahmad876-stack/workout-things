#!/usr/bin/env python3
"""Puts the Home Screen app together from the coach's own files plus the app-only ones.
   python3 source/app/build.py   -> jump-coach/
"""
import hashlib, json, os, re, shutil, subprocess, sys
HERE = os.path.dirname(os.path.abspath(__file__)); PAGE = os.path.normpath(os.path.join(HERE, '..', 'coach')); SRC = os.path.join(HERE, 'src'); DONE = os.path.normpath(os.path.join(HERE, '..', '..', 'jump-coach')); OUT = DONE + '.new'
read = lambda *p: open(os.path.join(*p), encoding='utf-8').read()
def write(path, text):
    full = os.path.join(OUT, path); os.makedirs(os.path.dirname(full), exist_ok=True); open(full, 'w', encoding='utf-8').write(text)
def swap(text, old, new):
    if text.count(old) != 1: sys.exit(f'build stopped: expected exactly one of {old[:70]!r}, found {text.count(old)}')
    return text.replace(old, new)

shutil.rmtree(OUT, ignore_errors=True); os.makedirs(OUT)
for d in ('js', 'vendor'): shutil.copytree(os.path.join(PAGE, d), os.path.join(OUT, d))
shutil.copy(os.path.join(PAGE, 'app.css'), OUT); shutil.copytree(os.path.join(SRC, 'fonts'), os.path.join(OUT, 'fonts'))
for f in ('app-only.css', 'manifest.json', 'LICENSES.txt'): shutil.copy(os.path.join(SRC, f), OUT)
for f in ('home.js', 'garmin.js'): shutil.copy(os.path.join(SRC, f), os.path.join(OUT, 'js'))

# ---------- icons ----------
os.makedirs(os.path.join(OUT, 'icons')); svg = read(SRC, 'icon.svg'); inner = re.search(r'<svg[^>]*>(.*)</svg>', svg, re.S)[1]
# Android crops its icon to a circle, so that one keeps the drawing inside the middle and lets the wall and floor run to the edges.
safe = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" fill="#1f4ed8"/><rect y="408" width="512" height="104" fill="#f1cd90"/><g transform="translate(70 62) scale(.74)">' + re.sub(r'<rect[^>]*/>', '', inner) + '</g></svg>'
shots = [['icon-180.png', 180, svg], ['icon-192.png', 192, svg], ['icon-512.png', 512, svg], ['icon-maskable-512.png', 512, safe], ['icon-32.png', 32, svg]]
subprocess.run(['node', os.path.join(HERE, 'icons.js'), os.path.join(OUT, 'icons')], input=json.dumps(shots), text=True, check=True)

# ---------- the page ----------
page = read(PAGE, 'index.html')
page = swap(page, '<html lang="en">', '<html lang="en" data-app>'); page = swap(page, '<title>Jump and footwork coach</title>', '<title>Jump Coach</title>')
page, n = re.subn(r'<meta name="claude:search"[^>]*>\n', '', page); assert n == 1
page = swap(page, 'width=device-width, initial-scale=1"', 'width=device-width, initial-scale=1, viewport-fit=cover"')
page, n = re.subn(r'<link rel="preconnect"[^>]*>\n<link rel="preconnect"[^>]*>\n<link rel="stylesheet" href="https://fonts[^>]*>\n<link rel="stylesheet" href="app.css">\n', '''<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self' blob: data:; media-src blob:; connect-src 'self' https://intervals.icu; manifest-src 'self'; worker-src 'self'; base-uri 'none'; form-action 'none'">
<meta name="description" content="A 12-week coach for jumping higher and better footwork.">
<meta name="robots" content="noindex">
<meta name="referrer" content="no-referrer">
<meta name="theme-color" content="#ffffff" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#15171d" media="(prefers-color-scheme: dark)">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="Jump Coach">
<link rel="manifest" href="manifest.json">
<link rel="apple-touch-icon" href="icons/icon-180.png">
<link rel="icon" type="image/png" sizes="32x32" href="icons/icon-32.png">
<link rel="preload" href="fonts/archivo-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="fonts/archivo.css">
<link rel="stylesheet" href="app.css">
<link rel="stylesheet" href="app-only.css">
''', page); assert n == 1
page = swap(page, '<script src="js/app.js"></script>', '<script src="js/home.js"></script>\n<script src="js/garmin.js"></script>\n<script src="js/app.js"></script>')
write('index.html', page)

# ---------- the offline copy: every file, named after what is in it ----------
files = sorted(os.path.relpath(os.path.join(d, f), OUT) for d, _, fs in os.walk(OUT) for f in fs); keep = [f for f in files if f not in ('LICENSES.txt', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png', 'icons/icon-32.png')]
mark = hashlib.sha256(); [mark.update(f.encode() + b'\0' + open(os.path.join(OUT, f), 'rb').read()) for f in files]; worker = read(SRC, 'sw.js'); mark.update(worker.encode()); version = mark.hexdigest()[:12]
worker = swap(swap(worker, "'__VERSION__'", f"'{version}'"), "'__FILES__'", json.dumps(['./' if f == 'index.html' else f for f in keep])); write('sw.js', worker)

# ---------- checks before anything ships ----------
for f in ('index.html', 'app.css', 'app-only.css', 'fonts/archivo.css'):
    for ref in re.findall(r'(?:src|href)="([^"#]+)"|url\(([^)\'"]+)\)', read(OUT, f)):
        ref = ref[0] or ref[1]; full = os.path.normpath(os.path.join(OUT, os.path.dirname(f), ref))
        if ref.startswith(('http', '/', 'data:')) or not os.path.exists(full): sys.exit(f'build stopped: {f} points at {ref}')
loaded = re.findall(r'<script src="([^"]+)"', page); extra = [f for f in files if f.endswith('.js') and f not in loaded]
if extra: sys.exit(f'build stopped: never loaded: {extra}')
for f in files:
    if f.endswith(('.js', '.css', '.html', '.json')) and re.search(r'fonts\.g(oogleapis|static)|@gmail|/home/user|localhost', read(OUT, f)): sys.exit(f'build stopped: something that should not ship is in {f}')

# ---------- only now does it replace the app that was there ----------
shutil.rmtree(DONE, ignore_errors=True); os.rename(OUT, DONE)
print(f'version {version}: {len(files) + 1} files, {sum(os.path.getsize(os.path.join(DONE, f)) for f in files) // 1024} KB, {len(keep)} kept offline')
