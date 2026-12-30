// O jogo no computador (FICHA-CAMADA-10.md, RN-114 e RN-115).
import test, { before, after } from 'node:test'; import assert from 'node:assert/strict'; import { servir, chromium } from './util.js';
let s, b, url; const ERROS = [];
before(async () => { s = await servir(); url = `http://localhost:${s.address().port}/FeatureTesting/descida-3d/`; b = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] }); });
after(async () => { await b.close(); s.close(); });
async function abrir(busca = '?nivel=4', o = {}) { const c = await b.newContext({ viewport: { width: 1280, height: 640 }, ...o }), p = await c.newPage(); p.setDefaultTimeout(30000); p.on('pageerror', (e) => ERROS.push(String(e))); await p.route('**/kids/**', (r) => r.abort()); await p.routeWebSocket(/.*/, () => {}); await p.goto(url + busca); await p.waitForFunction(() => window.Descida); return p; }
const cruza = (a, c) => a && c && a.x < c.x + c.width && c.x < a.x + a.width && a.y < c.y + c.height && c.y < a.y + a.height;
test('CA-166: no computador o começo ensina o teclado, e as teclas fazem tudo', async () => {
  const p = await abrir(); assert.match(await p.textContent('#btDedo'), /teclado/i); assert.ok(await p.isVisible('#teclasInicio'));
  for (const t of ['←', '→', '↑', '↓', 'X']) assert.ok((await p.textContent('#teclasInicio')).includes(t), t);
  await p.keyboard.press('Enter'); await p.waitForFunction(() => Descida.J.rodando && Descida.J.modo === 'dedo' && !(Descida.J.contagem > 0)); await p.evaluate(() => { Descida.J.d.semObstaculos = true; });
  assert.match(await p.textContent('#aviso'), /^APERTE X PARA ATIRAR .+!$/); assert.ok(await p.isVisible('#teclas'));
  const caixa = await p.locator('#teclas').boundingBox(); for (const id of ['sair', 'btAjustes', 'btJoga']) assert.ok(!cruza(caixa, await p.locator('#' + id).boundingBox()), 'as teclas ficaram em cima de ' + id);
  await p.keyboard.down('ArrowLeft'); await p.waitForFunction(() => Descida.J.d.x < -0.5); await p.keyboard.up('ArrowLeft'); await p.keyboard.down('ArrowRight'); await p.waitForFunction(() => Descida.J.d.x > 0.5); await p.keyboard.up('ArrowRight');
  await p.keyboard.press('ArrowUp'); await p.waitForFunction(() => Descida.J.d.noAr); await p.waitForFunction(() => !Descida.J.d.noAr); await p.keyboard.down('ArrowDown'); await p.waitForFunction(() => Descida.J.d.agachado); await p.keyboard.up('ArrowDown');
  await p.evaluate(() => { Descida.J.d.semObstaculos = false; Descida.J.d.livreAte = 1e9; }); for (let i = 0; i < 30 && await p.evaluate(() => Descida.J.d.municao === 5); i++) { await p.keyboard.press('x'); await p.waitForTimeout(200); } assert.ok(await p.evaluate(() => Descida.J.d.municao) < 5, 'X não jogou');
  await p.keyboard.press('Escape'); await p.waitForFunction(() => !Descida.J.rodando && document.getElementById('inicio').classList.contains('on')); assert.ok(!await p.isVisible('#teclas')); await p.context().close();
});
test('CA-166: no fim, Enter joga de novo; com um botão escolhido, Enter é dele', async () => {
  const p = await abrir(); await p.focus('#cenarios [data-cenario=neve]'); await p.keyboard.press('Enter'); assert.equal(await p.evaluate(() => document.body.dataset.cenario + Descida.J.rodando), 'nevefalse');
  await p.click('#btDedo'); await p.waitForFunction(() => Descida.J.rodando && !(Descida.J.contagem > 0)); await p.evaluate(() => { Descida.J.d.t = 59.9; }); await p.waitForSelector('#fim.on'); await p.keyboard.press('Enter'); await p.waitForFunction(() => Descida.J.rodando); await p.context().close();
});
test('CA-166: as teclas do começo cabem numa janela baixa', async () => {
  const p = await abrir('?nivel=4', { viewport: { width: 1280, height: 600 } }); for (const id of ['btCorpo', 'btDedo', 'teclasInicio', 'btTV']) { const r = await p.locator('#' + id).boundingBox(); assert.ok(r.y >= 0 && r.y + r.height <= 600, id + JSON.stringify(r)); } await p.context().close();
});
test('CA-167: no celular nada fala de teclado', async () => {
  const p = await abrir('?nivel=4', { viewport: { width: 360, height: 740 }, hasTouch: true, isMobile: true }); assert.match(await p.textContent('#btDedo'), /dedo/); assert.ok(!await p.isVisible('#teclasInicio')); await p.click('#btDedo'); await p.waitForFunction(() => Descida.J.rodando && !(Descida.J.contagem > 0));
  assert.ok(!await p.isVisible('#teclas')); assert.match(await p.textContent('#aviso'), /^TOQUE NO .+ PARA ATIRAR!$/); await p.context().close();
});
test('RN-37: o recado do começo cabe inteiro na tela mais estreita e não cobre o botão de atirar', async () => {
  for (const viewport of [{ width: 320, height: 568 }, { width: 568, height: 320 }]) {
    const p = await abrir('?nivel=4', { viewport, hasTouch: true, isMobile: true }); await p.click('#btDedo'); await p.waitForFunction(() => Descida.J.rodando && !(Descida.J.contagem > 0) && document.getElementById('aviso').classList.contains('on'));
    const a = await p.locator('#aviso').boundingBox(), j = await p.locator('#btJoga').boundingBox(); assert.match(await p.textContent('#aviso'), /PARA ATIRAR/); assert.ok(a.x >= 0 && a.x + a.width <= viewport.width && a.y >= 0 && a.y + a.height <= viewport.height, JSON.stringify(a)); assert.ok(await p.evaluate(() => { const e = document.getElementById('aviso'); return e.scrollWidth <= e.clientWidth + 1 && e.scrollHeight <= e.clientHeight + 1; }), 'o texto do recado foi cortado'); assert.ok(!cruza(a, j), 'o recado cobre o botão'); await p.context().close();
  }
});
test('CA-168: a tela das letras no computador tem saída; na TV de verdade, não', async () => {
  const p = await abrir('?tv=sim&nivel=4'); const r = await p.locator('#btSemTV').boundingBox(); assert.ok(r && r.y >= 0 && r.y + r.height <= 640, JSON.stringify(r)); for (const id of ['salaCodigo', 'salaTexto', 'salaEndereco']) assert.ok(!cruza(r, await p.locator('#' + id).boundingBox()), id);
  await p.click('#btSemTV'); await p.waitForFunction(() => window.Descida && document.getElementById('inicio').classList.contains('on')); assert.ok(!/[?&]tv/.test(p.url())); await p.context().close();
  const t = await abrir('?nivel=4', { userAgent: 'Mozilla/5.0 (Web0S; Linux/SmartTV) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/79.0.3945.79 Safari/537.36 WebAppManager' }); assert.ok(await t.isVisible('#salaCodigo')); assert.ok(!await t.isVisible('#btSemTV')); await t.context().close();
});
test('CA-169: ?tv vindo da estante só mostra as letras numa TV', async () => {
  const PC = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36', casos = [
    [PC, {}, 0], ['Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15', {}, 0], ['Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36', {}, 0],
    ['Mozilla/5.0 (Linux; Android 14; SM-S918B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Mobile Safari/537.36', { hasTouch: true, isMobile: true }, 0], ['Mozilla/5.0 (Linux; Android 11; KFTRWI) AppleWebKit/537.36 (KHTML, like Gecko) Silk/100.0 Safari/537.36', { hasTouch: true }, 0],
    ['Mozilla/5.0 (Web0S; Linux/SmartTV) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/79.0.3945.79 Safari/537.36 WebAppManager', {}, 1], ['Mozilla/5.0 (Linux; Android 9; AFTMM) AppleWebKit/537.36 (KHTML, like Gecko) Silk/100.0 Safari/537.36', {}, 1], ['Mozilla/5.0 (Linux; Caixinha) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/90.0 Safari/537.36', {}, 1]];
  for (const busca of ['?tv', '?tv=auto']) for (const [userAgent, o, letras] of casos) { const p = await abrir(busca, { userAgent, ...o }); assert.deepEqual(await p.evaluate(() => document.querySelector('.tela.on').id), letras ? 'sala' : 'inicio', busca + ' ' + userAgent); await p.context().close(); }
});
test('nenhum erro de página no computador', () => assert.deepEqual(ERROS, []));
