// Isolated measurement proxy, never used by production. Control endpoints are
// available only on the container network / loopback-bound published port.
import http from 'node:http';
const counts = new Map();
http.createServer((req, res) => {
  if (req.url === '/__counter/reset' && req.method === 'POST') { counts.clear(); res.end('ok'); return; }
  if (req.url === '/__counter/results' && req.method === 'GET') { res.setHeader('content-type', 'application/json'); res.end(JSON.stringify(Object.fromEntries(counts))); return; }
  const path = new URL(req.url, 'http://counter').pathname;
  if (path.startsWith('/api/v1/')) {
    const key = `${req.method} ${path}`;
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  const upstream = http.request({ hostname: 'backend', port: 3000, path: req.url, method: req.method, headers: { ...req.headers, host: 'backend:3000' } }, response => {
    res.writeHead(response.statusCode, response.headers); response.pipe(res);
  });
  upstream.on('error', () => { if (!res.headersSent) res.writeHead(502); res.end(); });
  req.pipe(upstream);
}).listen(3100, '0.0.0.0');
