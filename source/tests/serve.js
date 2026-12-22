// Serves a folder the way GitHub Pages does: under the repository's name, kept by browsers for ten minutes, with a real 404.
const http = require('http'), fs = require('fs'), path = require('path');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8' };
module.exports = async function serve({ dir = path.join(__dirname, '../../jump-coach'), base = '/workout-things/jump-coach/', port = 0, before = '', broken = [] } = {}) {
  const S = { dir: path.resolve(dir), before, broken, missed: [] }; // before: a script to run first; broken: files that fail; both can change while it runs
  const socks = new Set(), srv = http.createServer((q, r) => {
    const full = decodeURIComponent(new URL(q.url, 'http://x').pathname), send = (code, type, body, more) => { r.writeHead(code, { 'content-type': type, 'cache-control': 'max-age=600', ...more }); r.end(body); };
    if (full + '/' === base) return send(301, 'text/html', '', { location: base });
    const p = full.startsWith(base) ? full.slice(base.length - 1) : null, f = p && path.join(S.dir, p.endsWith('/') ? p + 'index.html' : p);
    if (S.broken.includes(p)) return send(500, 'text/plain', 'broken'); if (p === '/__before.js') return send(200, MIME['.js'], S.before, { 'cache-control': 'no-store' });
    if (!f || !f.startsWith(S.dir + path.sep) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { S.missed.push(full); return send(404, 'text/html', '<h1>404</h1>'); }
    let b = fs.readFileSync(f); if (f.endsWith('index.html') && S.before) b = b.toString().replace('<script ', '<script src="__before.js"></script>\n<script '); send(200, MIME[path.extname(f)] || 'application/octet-stream', b);
  });
  srv.on('connection', s => { socks.add(s); s.on('close', () => socks.delete(s)); }); srv.unref();
  await new Promise(ok => srv.listen(port, '127.0.0.1', ok)); S.port = srv.address().port; S.url = `http://localhost:${S.port}${base}`;
  S.stop = () => new Promise(ok => { srv.close(ok); for (const s of socks) s.destroy(); });
  return S;
};
