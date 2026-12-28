import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { servir, chromium } from './util.js';
let s, b, url; const FORA = [], ERROS = [];
before(async () => { s = await servir(); url = `http://localhost:${s.address().port}/FeatureTesting/descida-3d/`; b = await chromium.launch({ args: ['--enable-unsafe-swiftshader', '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] }); });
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

test('CA-16: jogar de novo não acumula leituras', async () => {
  const p = await abrir({ permissions: ['camera'] }), n = [];
  for (let i = 0; i < 3; i++) {
    const antes = await p.evaluate(() => T.pedidos); await p.click('#btCorpo'); await ate(p, (a) => T.pedidos > a + 3, antes, 30000);
    n.push(await p.evaluate(async () => { const a = T.pedidos; await new Promise((ok) => setTimeout(ok, 1500)); return T.pedidos - a; })); await p.click('#btCancelar');
  }
  assert.ok(n[2] < n[0] * 1.5, n.join(' ')); await p.context().close();
});
test('CA-17: voltar com a permissão pendente não deixa a câmera ligada, e o dedo abre na hora', async () => {
  const p = await abrir({ permissions: ['camera'] });
  await p.route(/\.(task|wasm)$/, async (r) => { await new Promise((ok) => setTimeout(ok, 4000)); await r.continue().catch(() => {}); });
  await p.evaluate(() => { T.demora = 1000; }); await p.click('#btCorpo'); await p.waitForTimeout(200); await p.click('#btCancelar'); await dedoAbre(p);
  await ate(p, () => T.camaras.length === 1); await p.waitForTimeout(400); assert.equal(await p.evaluate(() => T.ligada()), false);
  await p.waitForTimeout(500); assert.equal(await p.evaluate(() => Descida.J.rodando), true, 'a sessão velha não derruba a nova'); await p.context().close();
});
test('CA-18: sair no meio da medição desliga a câmera, e o dedo abre na hora', async () => {
  const p = await abrir({ permissions: ['camera'] }); await medindo(p); await p.click('#sair'); assert.equal(await p.evaluate(() => T.ligada()), false); await dedoAbre(p);
  assert.ok(await p.isVisible('#btAjustes')); await p.context().close();
});
test('CA-19: tela apagada na medição para, avisa e não guarda', async () => {
  const p = await abrir({ permissions: ['camera'] }); await medindo(p); await p.evaluate(() => T.apagar(true)); await p.waitForTimeout(300); await p.evaluate(() => T.apagar(false));
  await p.waitForSelector('#inicio.on', { timeout: 3000 }); assert.match(await p.textContent('#erroInicio'), /medição parou/);
  assert.deepEqual(await p.evaluate(() => [T.ligada(), localStorage.getItem('descida3d-leitura')]), [false, null]); await p.context().close();
});
test('CA-20, CA-21 e CA-22: trava de tela, pausa no relatório e câmera que cai', async () => {
  const p = await abrir({ permissions: ['camera'] }); await jogarComCorpo(p);
  const a = await p.evaluate(() => T.travas); await p.evaluate(() => { T.apagar(true); T.apagar(false); }); await ate(p, (x) => T.travas > x, a, 2000);
  await p.evaluate(() => Descida.L.trocarLeitor(LEITOR)); await p.waitForTimeout(1200); await p.click('#btAjustes'); await p.waitForTimeout(5000); await p.click('#btFecharAjustes');
  await p.click('#sair'); const r = JSON.parse(await p.inputValue('#relTexto')); assert.ok(r.descida.leituras > 0 && r.descida.leituras < 33, JSON.stringify(r.descida));
  await p.click('#btRelInicio'); await jogarComCorpo(p); await p.evaluate(() => T.camaras.at(-1).getTracks().forEach((t) => t.stop()));
  await p.waitForSelector('#inicio.on', { timeout: 4000 }); assert.match(await p.textContent('#erroInicio'), /câmera parou/); await p.context().close();
});
test('nenhum erro de página em todos os testes', () => assert.deepEqual(ERROS, []));
