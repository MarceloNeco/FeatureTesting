// O Slide mudou para o Kids (kids/docs/specs/slide-no-kids.md, RN-5 e CA-8): aqui só ficam as páginas que levam ao endereço novo.
import test from 'node:test'; import assert from 'node:assert/strict'; import http from 'node:http'; import { readFileSync, readdirSync, existsSync } from 'node:fs'; import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright'), AQUI = new URL('..', import.meta.url).pathname;

test('CA-8: na pasta só ficaram as duas páginas que redirecionam, o aviso e este teste', () => {
  assert.deepEqual(readdirSync(AQUI).sort(), ['README.md', 'index.html', 'teste', 'tv.html']); assert.deepEqual(readdirSync(AQUI + 'teste'), ['mudou.test.js']);
  for (const f of ['index.html', 'tv.html']) { const s = readFileSync(AQUI + f, 'utf8'); assert.match(s, /\/kids\/slide\//, f); assert.doesNotMatch(s, /=>|\?\.|\?\?|`|\bconst\b|\blet\b/, f + ': tem de abrir no navegador das TVs de 2021'); assert.match(s, /<a [^>]*href="\/kids\/slide\//, f + ': sem programa, fica o atalho para tocar'); }
});

test('CA-8: o endereço antigo leva ao novo, com o que vinha depois do ? e do #', async () => {
  const pedidos = [], s = http.createServer((q, r) => { pedidos.push(q.url); const p = q.url.split('?')[0]; if (p.startsWith('/kids/slide/')) { r.writeHead(200, { 'content-type': 'text/html' }); r.end('<title>casa nova</title>'); return; }
    const f = AQUI + (p.replace('/FeatureTesting/descida-3d/', '') || 'index.html'); if (!p.startsWith('/FeatureTesting/descida-3d/') || !existsSync(f)) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': 'text/html' }); r.end(readFileSync(f)); });
  await new Promise((ok) => s.listen(0, ok)); const b = await chromium.launch(), base = `http://localhost:${s.address().port}`;
  try {
    for (const [de, para] of [['/FeatureTesting/descida-3d/?tv&x=1#y', '/kids/slide/?tv&x=1#y'], ['/FeatureTesting/descida-3d/', '/kids/slide/'], ['/FeatureTesting/descida-3d/index.html?dupla=ABCD', '/kids/slide/?dupla=ABCD'], ['/FeatureTesting/descida-3d/tv.html', '/kids/slide/?tv'], ['/FeatureTesting/descida-3d/tv.html?nivel=3#z', '/kids/slide/?tv&nivel=3#z']]) {
      const p = await b.newPage(); await p.goto(base + de); await p.waitForFunction(() => document.title === 'casa nova', null, { timeout: 5000 }); assert.equal(p.url(), base + para, de); await p.close();
    }
    const semPrograma = await (await b.newContext({ javaScriptEnabled: false })).newPage(); await semPrograma.goto(base + '/FeatureTesting/descida-3d/?tv'); await semPrograma.click('a'); await semPrograma.waitForURL(base + '/kids/slide/**'); assert.match(await semPrograma.title(), /casa nova/);
  } finally { await b.close(); s.close(); }
});

test('CA-13: endereço antigo de dentro da pasta também leva ao novo, pela página 404 do laboratório', async () => {
  const s = http.createServer((q, r) => { const p = q.url.split('?')[0], novo = p.startsWith('/kids/'); r.writeHead(novo ? 200 : 404, { 'content-type': 'text/html' }); r.end(novo ? '<title>casa nova</title>' : readFileSync(AQUI + '../404.html')); });
  await new Promise((ok) => s.listen(0, ok)); const b = await chromium.launch(), base = `http://localhost:${s.address().port}`;
  try {
    for (const [de, para] of [['/FeatureTesting/descida-3d/jogo.js', '/kids/slide/jogo.js'], ['/FeatureTesting/descida-3d?tv', '/kids/slide/?tv'], ['/FeatureTesting/vruuum/x?a=1', '/kids/vruuum/x?a=1']]) {
      const p = await b.newPage(); await p.goto(base + de); await p.waitForFunction(() => document.title === 'casa nova', null, { timeout: 5000 }).catch(() => assert.fail(de + ' parou em ' + p.url())); assert.equal(p.url(), base + para, de); await p.close();
    }
  } finally { await b.close(); s.close(); }
});
