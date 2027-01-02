// Na TV, o jogo desenha em imagem menor (até 1280 x 720): medido em 02/01/2027, a TV LG faz 40 quadros por segundo em 1920 x 1080 e 60 em 1280 x 720.
// No celular nada muda: o quadro continua do tamanho da tela vezes a proporção de pixel (até 2).
import test from 'node:test'; import assert from 'node:assert/strict'; import http from 'node:http'; import { readFile } from 'node:fs/promises'; import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const PASTA = new URL('../', import.meta.url), TIPO = { html: 'text/html', js: 'text/javascript', mjs: 'text/javascript' };
const TV = 'Mozilla/5.0 (Web0S; Linux/SmartTV) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/87.0.4280.88 Safari/537.36 WebAppManager';
const quadro = async (opcoes) => {
  const s = http.createServer(async (q, r) => { const p = q.url.split('?')[0].replace('/camtv-inclina/', '').replace(/^$/, 'index.html');
    try { r.writeHead(200, { 'content-type': TIPO[p.split('.').pop()] || 'application/octet-stream' }); r.end(await readFile(new URL(p, PASTA))); } catch { r.writeHead(404); r.end(); } });
  await new Promise((ok) => s.listen(0, ok)); const b = await chromium.launch();
  try { const p = await (await b.newContext(opcoes)).newPage(), erros = []; p.on('pageerror', (e) => erros.push(String(e)));
    await p.goto('http://localhost:' + s.address().port + '/camtv-inclina/'); await p.click('#btDedo'); await p.waitForSelector('#palco.on'); await p.waitForFunction(() => document.getElementById('palco').width > 300);
    const r = await p.evaluate(() => { const c = document.getElementById('palco'), cs = c.getBoundingClientRect(); return { w: c.width, h: c.height, naTela: [Math.round(cs.width), Math.round(cs.height)] }; }); assert.deepEqual(erros, []); return r;
  } finally { await b.close(); s.close(); }
};
test('CA-9: na TV (1920 x 1080, proporção 1,25) o quadro do jogo tem no máximo 1280 x 720 e continua enchendo a tela', { timeout: 30000 }, async () => {
  const r = await quadro({ viewport: { width: 1536, height: 864 }, deviceScaleFactor: 1.25, userAgent: TV });
  assert.ok(r.w * r.h <= 1280 * 720, 'pixels: ' + r.w + ' x ' + r.h); assert.ok(r.w >= 1200, 'não encolheu demais: ' + r.w); assert.ok(Math.abs(r.w / r.h - 16 / 9) < 0.01); assert.deepEqual(r.naTela, [1536, 864]);
});
test('CA-10: no celular nada muda: 390 x 844 com proporção 2 desenha 780 x 1688', { timeout: 30000 }, async () => {
  const r = await quadro({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 }); assert.deepEqual([r.w, r.h], [780, 1688]);
});
