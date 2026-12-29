// A TV responde ao celular (FICHA-CAMADA-10.md, RN-104 a 106). O serviço de recados é de mentira: nenhum recado sai daqui.
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { servir, chromium } from './util.js';
let s, b, url;
before(async () => { s = await servir(); url = `http://localhost:${s.address().port}/FeatureTesting/descida-3d/`; b = await chromium.launch({ args: ['--enable-unsafe-swiftshader', '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] }); });
after(async () => { await b.close(); s.close(); });
/** Um serviço de recados por teste: repassa para os outros da mesma sala. mudo = os recados deste lado se perdem. */
function correio() {
  const ligados = [], C = { recados: [], abertos: 0, mudo: null, ligados };
  C.para = (quem) => (ws) => {
    const eu = { ws, quem, sala: null }; ligados.push(eu); C.abertos++;
    ws.onMessage((t) => { const m = JSON.parse(t); if (m.event === 'phx_join') { eu.sala = m.topic; ws.send(JSON.stringify({ topic: m.topic, event: 'phx_reply', payload: { status: 'ok' }, ref: m.ref })); } if (m.event === 'broadcast') { C.recados.push({ quem, tam: t.length, t: Date.now(), m: m.payload.payload }); C.repassa(eu, m.payload.payload); } });
    ws.onClose(() => { ligados.splice(ligados.indexOf(eu), 1); ws.close(); });
  };
  C.repassa = (de, m) => { if (C.mudo === de.quem) return; for (const o of ligados) if (o !== de && o.sala === de.sala) o.ws.send(JSON.stringify({ topic: o.sala, event: 'broadcast', payload: { type: 'broadcast', event: 'm', payload: m } })); };
  return C;
}
async function abre(C, quem, busca, viewport, antes) {
  const c = await b.newContext({ viewport, permissions: ['camera'] }), p = await c.newPage(); p.setDefaultTimeout(20000); p.erros = []; p.on('pageerror', (e) => p.erros.push(String(e)));
  if (antes) await p.addInitScript(antes); await p.routeWebSocket(/.*/, C.para(quem)); await p.goto(url + busca); return p;
}
const tv = async (C, antes) => { const p = await abre(C, 'tv', '?tv=sim&nivel=4', { width: 480, height: 270 }, antes); await p.waitForFunction(() => /^[A-Z]{4}$/.test(document.getElementById('salaCodigo').textContent)); return p; };
const codigoDe = (p) => p.textContent('#salaCodigo');
async function digita(p, codigo) { await p.click('#btTV'); await p.fill('#tvLetras', codigo.toLowerCase()); await p.click('#btLigarTV'); }
/** Um celular já com a câmera pronta: o botão não depende do corpo. */
async function celular(C, codigo) {
  const p = await abre(C, 'cel', '?nivel=4', { width: 360, height: 740 }); await digita(p, codigo); await p.waitForFunction(() => Descida.L.leitorAtual() && document.getElementById('posicao').classList.contains('on'));
  await p.evaluate(() => { const l = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, z: 0, visibility: 1 })); for (const [i, x, y] of [[0, 0.5, 0.15], [11, 0.58, 0.28], [12, 0.42, 0.28], [13, 0.6, 0.4], [14, 0.4, 0.4], [23, 0.55, 0.52], [24, 0.45, 0.52], [27, 0.55, 0.88], [28, 0.45, 0.88]]) { l[i].x = x; l[i].y = y; } Descida.L.trocarLeitor({ detectForVideo: () => ({ landmarks: [window.SOME ? Object.assign(l.map((p) => ({ ...p, visibility: 0 }))) : l] }) }); });
  await p.waitForSelector('#controle.on'); await p.evaluate(() => { window.SOME = true; }); return p;
}
const jogando = (t) => t.waitForFunction(() => Descida.J.rodando, null, { timeout: 25000 });
test('CA-155: a TV que não desenha conta o motivo ao celular', async () => {
  const C = correio(), t = await tv(C, () => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (q, ...o) { return /webgl/.test(q) ? null : g.call(this, q, ...o); }; }), c = await celular(C, await codigoDe(t));
  await c.click('#btComecarTV'); await c.waitForFunction(() => /A TV recebeu.*3D/.test(document.getElementById('controleAviso').textContent)); await t.context().close(); await c.context().close();
});
test('CA-156: pedido perdido se repete até a TV confirmar', async () => {
  const C = correio(), t = await tv(C), c = await celular(C, await codigoDe(t)), velho = C.repassa; let perdidos = 0; C.repassa = (de, m) => { if (m.t === 'vai' && perdidos < 2) { perdidos++; return; } velho(de, m); };
  await c.click('#btComecarTV'); await jogando(t); assert.equal(perdidos, 2); await c.waitForFunction(() => /Jogando na TV/.test(document.getElementById('controleAviso').textContent)); await t.context().close(); await c.context().close();
});
test('CA-157: erro ao abrir não deixa a TV presa', async () => {
  const C = correio(), t = await tv(C, () => { window.ERRA = 1; const p = performance.now.bind(performance); performance.now = () => { if (window.ERRA && /jogar/.test(new Error().stack) && !/falhou/.test(new Error().stack)) { window.ERRA = 0; throw new Error('de proposito'); } return p(); }; }), c = await celular(C, await codigoDe(t));
  await c.click('#btComecarTV'); await t.waitForFunction(() => !window.ERRA); await jogando(t).catch(async () => { await c.click('#btComecarTV'); await jogando(t); }); await t.context().close(); await c.context().close();
});
