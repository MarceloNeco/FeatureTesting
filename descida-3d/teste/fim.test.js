import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { servir, chromium } from './util.js';
let s, b, url; const FORA = [], ERROS = [];
before(async () => { s = await servir(); url = `http://localhost:${s.address().port}/FeatureTesting/descida-3d/?nivel=4&medir`; b = await chromium.launch({ args: ['--enable-unsafe-swiftshader', '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] }); });
after(async () => { await b.close(); s.close(); });
async function abrir(opcoes = {}, semCamera) {
  const c = await b.newContext({ viewport: { width: 360, height: 740 }, hasTouch: true, ...opcoes }), p = await c.newPage(); p.setDefaultTimeout(15000);
  c.on('request', (r) => { if (!/^(http:\/\/localhost|blob:|data:)/.test(r.url())) FORA.push(r.url()); });
  p.on('pageerror', (e) => ERROS.push(String(e)));
  if (semCamera) await p.addInitScript((n) => { navigator.mediaDevices.getUserMedia = async () => { throw new DOMException('x', n); }; }, semCamera);
  await p.addInitScript(PREPARO); await p.goto(url); return p;
}


// Conta pedidos de quadro, guarda as câmeras abertas, finge a trava de tela e a tela apagada.
const PREPARO = () => {
  window.T = { pedidos: 0, travas: 0, camaras: [], demora: 0 }; let fora = false; const espera = [];
  const md = navigator.mediaDevices, g = md.getUserMedia.bind(md); md.getUserMedia = async (c) => { const d = T.demora; if (d) await new Promise((ok) => setTimeout(ok, d)); const s = await g(c); T.camaras.push(s); return s; };
  Object.defineProperty(navigator, 'wakeLock', { value: { request: async () => { T.travas++; return { release: async () => {} }; } } });
  const pv = HTMLVideoElement.prototype.requestVideoFrameCallback; HTMLVideoElement.prototype.requestVideoFrameCallback = function (f) { T.pedidos++; return pv.call(this, f); };
  const raf = requestAnimationFrame.bind(window); window.requestAnimationFrame = (f) => raf((t) => { if (fora) espera.push(() => requestAnimationFrame(f)); else f(t); });
  Object.defineProperty(document, 'hidden', { get: () => fora }); Object.defineProperty(document, 'visibilityState', { get: () => (fora ? 'hidden' : 'visible') });
  T.apagar = (x) => { fora = x; if (!x) espera.splice(0).forEach((f) => f()); document.dispatchEvent(new Event('visibilitychange')); };
  T.ligada = () => T.camaras.some((s) => s.getTracks().some((t) => t.readyState === 'live'));
};
const ate = (p, f, arg, ms = 15000) => p.waitForFunction(f, arg, { timeout: ms });
const dedoAbre = async (p) => { await p.click('#btDedo'); await ate(p, () => Descida.J.rodando && Descida.J.modo === 'dedo' && Descida.J.d.dist > 0.5, null, 3000); };
// Uma pessoa em pé feita de números, para passar da calibração; depois volta o leitor de verdade.
async function jogarComCorpo(p) {
  const antes = await p.evaluate(() => T.pedidos); await p.click('#btCorpo'); await ate(p, (a) => T.pedidos > a + 3, antes, 30000);
  await p.evaluate(() => {
    const l = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, z: 0, visibility: 1 })), por = (i, x, y) => { l[i].x = x; l[i].y = y; };
    por(0, 0.5, 0.15); por(11, 0.58, 0.28); por(12, 0.42, 0.28); por(23, 0.55, 0.52); por(24, 0.45, 0.52); por(25, 0.55, 0.7); por(26, 0.45, 0.7); por(27, 0.55, 0.88); por(28, 0.45, 0.88);
    window.LEITOR = Descida.L.leitorAtual(); Descida.L.trocarLeitor({ detectForVideo: () => ({ landmarks: [l] }) });
  });
  await ate(p, () => Descida.J.rodando, null, 20000); await p.evaluate(() => { Descida.J.d.semObstaculos = true; });
}
async function medindo(p) { await p.evaluate(() => { Descida.SEG_MEDIDA = 6; }); await p.click('#btMedir'); await ate(p, () => /Medindo 1 de 5: só/.test(document.getElementById('aviso').textContent)); }


const comeca = async (p) => { await p.click('#btDedo'); await ate(p, () => Descida.J.rodando && !(Descida.J.contagem > 0) && Descida.J.d.dist > 1, null, 12000); };
const acaba = async (p, pontos) => { await p.evaluate((n) => { Descida.J.d.pontos = n; Descida.J.d.t = 59.9; }, pontos); await p.waitForSelector('#fim.on', { timeout: 4000 }); };
const numero = (s) => +s.replace(/\D/g, '');
test('CA-35: contagem, placar, fim e jogar de novo', async () => {
  const p = await abrir(); await p.click('#btDedo'); await ate(p, () => document.getElementById('contagem').textContent === '3'); assert.equal(await p.evaluate(() => Descida.J.d.dist), 0);
  await ate(p, () => Descida.J.d.dist > 1); assert.equal(await p.isVisible('#contagem'), false); assert.match(await p.textContent('#hudTempo'), /^(60|59|58)/);
  await p.evaluate(() => { Descida.J.d.semObstaculos = true; Descida.J.d.pontos = 1230; Descida.J.d.sequencia = 5; }); await ate(p, () => /1\.230/.test(document.getElementById('hudPontos').textContent) && document.getElementById('hudVezes').textContent === 'x2');
  await acaba(p, 1230); assert.equal(numero(await p.textContent('#fimPontos')), 1230); assert.match(await p.textContent('#fimRecorde'), /recorde/i);
  await p.click('#btDeNovo'); await ate(p, () => Descida.J.rodando && Descida.J.d.pontos === 0 && Descida.J.d.t < 1); await p.click('#sair'); assert.ok(JSON.parse(await p.inputValue('#relTexto')).descida); await p.context().close();
});
test('CA-36: recorde guardado, separado, e que não vale com a pista mudada', async () => {
  const p = await abrir(); await comeca(p); await acaba(p, 500); await p.reload(); assert.match(await p.textContent('#recordes'), /500/);
  await comeca(p); await acaba(p, 300); assert.match(await p.textContent('#fimRecorde'), /500/);
  await p.click('#btFimInicio'); await comeca(p); await p.click('#btAjustes'); await p.locator('#aj-vel').fill('8'); await p.click('#btFecharAjustes'); await ate(p, () => !(Descida.J.contagem > 0) && Descida.J.d.dist > 1);
  await acaba(p, 9000); assert.match(await p.textContent('#fimRecorde'), /não vale/); assert.deepEqual(await p.evaluate(() => JSON.parse(localStorage.getItem('descida3d-recorde'))), { dedo: 500 });
  await p.evaluate(() => localStorage.setItem('descida3d-recorde', '{"dedo":"x","corpo":null}')); await p.reload(); assert.doesNotMatch(await p.textContent('#recordes'), /x|null|NaN/); await p.context().close();
});
test('CA-37: a pausa não gasta o tempo, e mudar a pista recomeça', async () => {
  const p = await abrir(); await comeca(p); await p.click('#btAjustes'); const t = await p.evaluate(() => Descida.J.d.t); await p.waitForTimeout(1200); assert.equal(await p.evaluate(() => Descida.J.d.t), t);
  await p.click('#btFecharAjustes'); await ate(p, (x) => Descida.J.d.t > x, t); await p.click('#btAjustes'); await p.locator('#aj-largura').fill('12'); assert.deepEqual(await p.evaluate(() => [Descida.J.d.t, Descida.J.contagem]), [0, 3]); await p.context().close();
});
test('CA-41: voltar ao padrão sem nada mudado não recomeça a partida', async () => {
  const p = await abrir(); await comeca(p); await p.click('#btAjustes'); await p.evaluate(() => { Descida.J.d.pontos = 900; }); await p.click('#btPadrao'); assert.equal(await p.evaluate(() => Descida.J.d.pontos), 900);
  await p.locator('#aj-vel').fill('20'); await p.click('#btPadrao'); assert.deepEqual(await p.evaluate(() => [Descida.J.d.pontos, Descida.J.contagem, Descida.aj.vel]), [0, 3, 14]); await p.context().close();
});
test('CA-38: placar e fim cabem no celular pequeno e deitado', async () => {
  for (const viewport of [{ width: 320, height: 568 }, { width: 740, height: 360 }]) {
    const p = await abrir({ viewport }), dentro = async (id) => { const q = await p.locator(id).boundingBox(); assert.ok(q && q.x >= 0 && q.y >= 0 && q.x + q.width <= viewport.width && q.y + q.height <= viewport.height, id + JSON.stringify([viewport, q])); return q; };
    await comeca(p); await p.evaluate(() => { Descida.J.d.pontos = 12340; }); await p.waitForTimeout(200); const a = await dentro('#hudTempo'), b = await dentro('#hudPontos'), c = await dentro('#hudVezes'); assert.ok(a.x + a.width <= b.x && b.x + b.width <= c.x, 'sem encavalar');
    assert.ok(await p.evaluate(() => Descida.desenhos()) < 40); await acaba(p, 12340); for (const id of ['#fimPontos', '#fimRecorde', '#btDeNovo']) await dentro(id); await p.context().close();
  }
});
test('CA-39: no fim com o corpo a câmera desliga e o recorde é o do corpo', async () => {
  const p = await abrir({ permissions: ['camera'] }); await jogarComCorpo(p); await ate(p, () => Descida.J.d.dist > 1); await p.evaluate(() => Descida.L.trocarLeitor(LEITOR)); await ate(p, () => Descida.L.porSegundo() >= 2, null, 30000); await acaba(p, 700); assert.equal(await p.evaluate(() => T.ligada()), false);   // com a máquina cheia, a descida acabava antes da primeira leitura
  assert.deepEqual(await p.evaluate(() => JSON.parse(localStorage.getItem('descida3d-recorde'))), { corpo: 700 }); await p.click('#btFimNumeros'); const r = JSON.parse(await p.inputValue('#relTexto')); assert.equal(r.descida.pontos, 700); assert.ok(r.descida.leituras > 0); await p.context().close();
});
test('nenhum erro de página em todos os testes', () => assert.deepEqual(ERROS, []));
