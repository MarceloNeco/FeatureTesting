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
// põe a partida a 1,6 s (depois da fileira anterior) de um tronco ou galho
const diante = (p, tipo, em = 1.6) => p.evaluate(([tipo, em]) => { const d = Descida.J.d; for (let i = 3; ; i++) { const f = Descida.fileira(i); if (f.tipo === tipo) { d.vel = 13; d.dist = f.z - 13 * em; d.proxima = i; d.livreAte = 0; return; } } }, [tipo, em]);
const pista = (p) => p.evaluate(() => { Descida.J.d.semObstaculos = true; });
test('CA-46: deslizar para cima pula, para baixo agacha, e as teclas também', async () => {
  const p = await abrir(); await comeca(p); await pista(p);
// poucos passos: o computador de teste entrega um passo do dedo a cada 3 quadros, e o deslize tem que caber em 250 ms
  await p.mouse.move(180, 500); await p.mouse.down(); await p.mouse.move(180, 420, { steps: 2 }); await ate(p, () => Descida.J.d.noAr, null, 1000); await ate(p, () => !Descida.J.d.noAr, null, 3000);
  await p.mouse.move(180, 520, { steps: 2 }); await ate(p, () => Descida.J.d.agachado, null, 1000); await ate(p, () => !Descida.J.d.agachado, null, 3000); await p.mouse.up();
  await p.keyboard.press('ArrowUp'); await ate(p, () => Descida.J.d.noAr, null, 1000); await ate(p, () => !Descida.J.d.noAr, null, 3000); await p.keyboard.press(' '); await ate(p, () => Descida.J.d.noAr, null, 1000);
  await p.keyboard.down('ArrowDown'); await ate(p, () => Descida.J.d.agachado, null, 1000); await p.keyboard.up('ArrowDown'); await ate(p, () => !Descida.J.d.agachado, null, 1500);
  // de lado: arrastar para o lado não pula, e depois de deslizar a direção segue onde o dedo está
  await ate(p, () => !Descida.J.d.noAr); await p.mouse.move(180, 500); await p.mouse.down(); await p.mouse.move(320, 505, { steps: 5 }); await p.waitForTimeout(150); assert.deepEqual(await p.evaluate(() => [Descida.J.d.noAr, Descida.J.dir > 0.8]), [false, true]);
  await p.mouse.move(320, 420, { steps: 2 }); await ate(p, () => Descida.J.d.noAr && Descida.J.dir > 0.8, null, 1000); await p.mouse.up(); await p.context().close();
});
test('CA-46: deslize rápido nunca se perde, e voltar o dedo não faz o gesto contrário', async () => {
  const p = await abrir(); await comeca(p); await pista(p);
  // toques com hora marcada, para cair em qualquer ponto da janela de 250 ms
  const r = await p.evaluate(async () => {
    const alvo = document.getElementById('mundo'), J = Descida.J, manda = (tipo, x, y, t) => { const e = new PointerEvent(tipo, { bubbles: true, pointerId: 7, clientX: x, clientY: y, buttons: 1 }); Object.defineProperty(e, 'timeStamp', { value: t }); alvo.dispatchEvent(e); };
    let perdidos = 0; for (let k = 0; k < 25; k++) { J.puloAte = 0; let t = 1000; manda('pointerdown', 180, 500, t); for (let i = 1; i <= 20 + k; i++) manda('pointermove', 180 + i % 3, 500, t += 10); for (let i = 1; i <= 8; i++) manda('pointermove', 180, 500 - i * 5.7, t += 10); if (!J.puloAte) perdidos++; manda('pointerup', 180, 454, t); }
    const ida = (s) => { J.puloAte = J.agachaAte = 0; let t = 9000; manda('pointerdown', 180, 500, t); for (let i = 1; i <= 7; i++) manda('pointermove', 180, 500 + s * i * 10, t += 12); for (let i = 6; i >= 0; i--) manda('pointermove', 180, 500 + s * i * 10, t += 12); const v = [J.puloAte > 0, J.agachaAte > 0]; for (let i = 1; i <= 7; i++) manda('pointermove', 180, 500 - s * i * 10, t += 12); const w = [J.puloAte > 0, J.agachaAte > 0]; manda('pointerup', 180, 500, t); return [v, w]; };
    return { perdidos, baixo: ida(1), cima: ida(-1) };
  });
  assert.deepEqual(r, { perdidos: 0, baixo: [[false, true], [true, true]], cima: [[true, false], [true, true]] }); await p.context().close();
});
test('RN-12: CA-55: a cabeça da menina sentada fica acima do vão do galho, e agachada passa', async () => {
  const p = await abrir(); await comeca(p); await pista(p);
  { const b = 'menina '; await p.waitForTimeout(300); const a = await p.evaluate(() => Descida.naTela()); assert.ok(a.cabeca > a.vao + 0.1, b + JSON.stringify([a.cabeca, a.vao]));
    await p.keyboard.down('ArrowDown'); await p.waitForTimeout(500); const c = await p.evaluate(() => Descida.naTela()); assert.ok(c.cabeca < c.vao, b + JSON.stringify([c.cabeca, c.vao])); await p.keyboard.up('ArrowDown'); await p.waitForTimeout(600); }
  await p.context().close();
});
test('CA-47: o corpo que pula ou agacha manda no boneco, um pulo por pulo', async () => {
  const p = await abrir({ permissions: ['camera'] }); await jogarComCorpo(p); await ate(p, () => Descida.J.d.dist > 1);
  await p.evaluate(() => { window.QUADRIL = 0; const f = Descida.L.leitorAtual().detectForVideo; Descida.L.trocarLeitor({ detectForVideo: () => { const l = f().landmarks[0].map((q) => ({ ...q })); const s = QUADRIL * 0.24; for (const i of [0, 11, 12, 23, 24]) l[i].y -= s; if (QUADRIL > 0) for (const i of [25, 26, 27, 28]) l[i].y -= s; return { landmarks: [l] }; } }); });
  await p.waitForTimeout(500); await p.evaluate(() => { window.PULOS = 0; let ar = false; setInterval(() => { const n = Descida.J.d.noAr; if (n && !ar) PULOS++; ar = n; }, 10); QUADRIL = 0.2; }); await ate(p, () => Descida.J.d.noAr, null, 2000);
  await p.waitForTimeout(1400); assert.equal(await p.evaluate(() => PULOS), 1, 'ficar no alto não repete o pulo'); await p.evaluate(() => { QUADRIL = 0; }); await p.waitForTimeout(300);
  await p.evaluate(() => { QUADRIL = -0.45; }); await ate(p, () => Descida.J.d.agachado, null, 2000); await p.evaluate(() => { QUADRIL = 0; }); await ate(p, () => !Descida.J.d.agachado, null, 3000); await p.context().close();
});
test('CA-48: o aviso aparece antes e some depois; o relatório conta os gestos', async () => {
  const p = await abrir(); await comeca(p);
  for (const [tipo, re] of [['tronco', /PULE/], ['galho', /AGACHE/]]) {
    await diante(p, tipo); assert.equal(await p.isVisible('#dica'), false); await p.waitForSelector('#dica.on', { timeout: 3000 }); assert.match(await p.textContent('#dica'), re);
    if (tipo === 'tronco') { await ate(p, () => { const d = Descida.J.d; return (Descida.fileira(d.proxima).z - d.dist) / d.vel < 0.45; }, null, 3000); await p.keyboard.press('ArrowUp'); } await p.waitForSelector('#dica:not(.on)', { state: 'attached', timeout: 3000 }); await p.waitForTimeout(400);
  }
  await p.click('#sair'); const r = JSON.parse(await p.inputValue('#relTexto')).descida.gestos; assert.deepEqual([r.tronco, r.galho], [[1, 1], [0, 1]], JSON.stringify(r)); await p.context().close();
});
test('CA-49: no alto do voo o boneco aparece inteiro', async () => {
  for (const viewport of [{ width: 320, height: 720 }, { width: 740, height: 360 }]) {
    const p = await abrir({ viewport }); await comeca(p); await p.evaluate(() => { Descida.J.d.livreAte = 1e9; }); await diante(p, 'rampa', 0.6); await p.evaluate(() => { Descida.J.d.livreAte = 1e9; const d = Descida.J.d; d.x = Descida.fileira(d.proxima).passagem; });
    await ate(p, () => Descida.J.d.y > 1.5, null, 3000); for (let i = 0; i < 8; i++) { const r = await p.evaluate(() => Descida.naTela()); assert.ok(r.esquerda > -1 && r.direita < 1 && r.baixo > -1 && r.cima < 1, JSON.stringify([viewport, r])); await p.waitForTimeout(40); }
    assert.ok(await p.evaluate(() => Descida.desenhos()) < 40); await p.context().close();
  }
});
test('nenhum erro de página em todos os testes', () => assert.deepEqual(ERROS, []));
