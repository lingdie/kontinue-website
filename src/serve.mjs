import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, resolve, sep } from 'node:path';
import { build, out } from './build.mjs';

await build();
const port = Number(process.env.PORT || 4173);
const host = process.env.HOST || '127.0.0.1';
const mime = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.woff2': 'font/woff2', '.yaml': 'application/yaml', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
createServer(async (req, res) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405, { Allow: 'GET, HEAD' }).end(); return; }
  try {
    const url = new URL(req.url, 'http://localhost');
    const path = resolve(out, '.' + decodeURIComponent(url.pathname));
    if (path !== out && !path.startsWith(out + sep)) throw Error('Invalid path');
    const directory = (await stat(path)).isDirectory();
    if (directory && !url.pathname.endsWith('/')) {
      res.writeHead(308, { Location: url.pathname + '/' + url.search }).end(); return;
    }
    const filename = directory ? join(path, 'index.html') : path;
    const bytes = await readFile(filename);
    res.writeHead(200, { 'Content-Type': mime[extname(filename)] || 'application/octet-stream', 'Content-Length': bytes.length, 'X-Content-Type-Options': 'nosniff' });
    res.end(req.method === 'HEAD' ? undefined : bytes);
  } catch {
    res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end('<!doctype html><html lang="zh-CN"><meta charset="utf-8"><title>404 · Kontinue</title><h1>404</h1><p><a href="/zh/">返回文档首页</a> · <a href="/en/">Back to docs</a></p></html>');
  }
}).listen(port, host, () => console.log('Kontinue Docs: http://' + host + ':' + port + '/'));
