// Serve a pasta que tem os três repositórios lado a lado, como o site: /FeatureTesting, /motor-pixel e /kids.
import http from 'node:http'; import { readFile } from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module';
const RAIZ = new URL('../../../', import.meta.url).pathname;
const T = { html: 'text/html', js: 'text/javascript', mjs: 'text/javascript', json: 'application/json', wasm: 'application/wasm' };
export const servir = () => new Promise((ok) => { const s = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(RAIZ, p); readFile(f, (e, b) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': T[f.split('.').pop()] || 'application/octet-stream' }); r.end(b); }); }); s.listen(0, () => ok(s)); });
export const { chromium } = createRequire(import.meta.url)('playwright');
