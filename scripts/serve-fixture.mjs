#!/usr/bin/env node
// Serves fixtures/site on 127.0.0.1 for local tests. Usage: node scripts/serve-fixture.mjs [port]
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../fixtures/site');
const port = Number(process.argv[2] || 4321);
http
  .createServer((req, res) => {
    const name = (req.url ?? '/').split('?')[0];
    const file = path.join(dir, name === '/' ? 'index.html' : path.basename(name));
    if (!fs.existsSync(file)) return res.writeHead(404).end('not found');
    res.writeHead(200, { 'content-type': file.endsWith('.html') ? 'text/html; charset=utf-8' : 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  })
  .listen(port, '127.0.0.1', () => console.log(`fixture site: http://127.0.0.1:${port}/`));
