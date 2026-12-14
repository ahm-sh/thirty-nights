import http from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
process.chdir(path.dirname(fileURLToPath(import.meta.url)));
const { default: api } = await import('./api/[action].js');
const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
};
http
  .createServer(async (req, res) => {
    const u = new URL(req.url, 'http://x');
    if (u.pathname.startsWith('/api/')) {
      let s = '';
      for await (const c of req) {
        s += c;
        if (s.length > 1e4) return req.destroy();
      }
      req.query = { action: u.pathname.slice(5) };
      try {
        req.body = s ? JSON.parse(s) : {};
      } catch {
        req.body = {};
      }
      return api(req, res);
    }
    const root = path.resolve('public'),
      f = path.join(
        root,
        u.pathname === '/' ? 'index.html' : path.extname(u.pathname) ? u.pathname : u.pathname + '.html',
      );
    if (!f.startsWith(root)) {
      res.statusCode = 403;
      return res.end();
    }
    try {
      const b = await readFile(f);
      res.setHeader('Content-Type', types[path.extname(f)] || 'application/octet-stream');
      res.setHeader('Cache-Control', 'no-store');
      res.end(b);
    } catch {
      res.statusCode = 404;
      res.end('Not found');
    }
  })
  .listen(process.env.PORT || 4321, () => console.log('http://localhost:' + (process.env.PORT || 4321)));
