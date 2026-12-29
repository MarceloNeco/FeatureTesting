// Consertos da revisão independente de 28/12/2026 (FICHA-CAMADA-10.md, RN-109 a 113).
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { servir, chromium } from './util.js';
import { afastar } from '../dono.js';
let s, b, url;
before(async () => { s = await servir(); url = `http://localhost:${s.address().port}/FeatureTesting/descida-3d/`; b = await chromium.launch({ args: ['--enable-unsafe-swiftshader', '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] }); });
after(async () => { await b.close(); s.close(); });
async function pagina(busca, viewport, antes) { const p = await (await b.newContext({ viewport, permissions: ['camera'] })).newPage(); p.setDefaultTimeout(30000); if (antes) await p.addInitScript(antes); await p.goto(url + busca); return p; }
const dedo = async (p) => { await p.click('#btDedo'); await p.waitForFunction(() => Descida.J.rodando && Descida.J.contagem <= 0); await p.evaluate(() => { Descida.J.d.semObstaculos = true; }); };
test('CA-161: versões diferentes: a TV se recarrega e o celular avisa', async () => {
  const ligados = [], para = (ws) => { const eu = { ws, sala: null }; ligados.push(eu); ws.onMessage((t) => { const m = JSON.parse(t); if (m.event === 'phx_join') { eu.sala = m.topic; ws.send(JSON.stringify({ topic: m.topic, event: 'phx_reply', payload: { status: 'ok' }, ref: m.ref })); } if (m.event === 'broadcast') for (const o of ligados) if (o !== eu && o.sala === eu.sala) o.ws.send(JSON.stringify({ topic: o.sala, event: 'broadcast', payload: { type: 'broadcast', event: 'm', payload: m.payload.payload } })); }); ws.onClose(() => ligados.splice(ligados.indexOf(eu), 1)); };
  const t = await pagina('?tv=sim&nivel=4', { width: 480, height: 270 }); await t.routeWebSocket(/.*/, para); await t.reload(); await t.waitForFunction(() => /^[A-Z]{4}$/.test(document.getElementById('salaCodigo').textContent)); let cargas = 0; t.on('load', () => cargas++);
  assert.match(await t.textContent('#sala'), /versão \d+\.\d+\.\d+/);
  const c = await (await b.newContext({ viewport: { width: 360, height: 740 }, permissions: ['camera'] })).newPage(); c.setDefaultTimeout(30000); await c.routeWebSocket(/.*/, para);
  await c.route(/leitura\.js/, async (r) => { const x = await r.fetch(); await r.fulfill({ response: x, body: (await x.text()).replace(/VERSAO = '[^']+'/, "VERSAO = '9.9.9'") }); });
  await c.goto(url + '?nivel=4'); await c.click('#btTV'); await c.fill('#tvLetras', await t.textContent('#salaCodigo')); await c.click('#btLigarTV');
  await c.waitForFunction(() => /versão/i.test(document.getElementById('posAviso').textContent + document.getElementById('controleAviso').textContent)); await t.waitForTimeout(6000);
  assert.ok(cargas >= 1 && cargas <= 2, 'a TV recarregou ' + cargas + ' vezes'); await t.context().close(); await c.context().close();
});
test('CA-162: a 8 quadros por segundo o jogo não anda em câmera lenta', async () => {
  const p = await pagina('?nivel=4', { width: 360, height: 640 }, () => { const r = requestAnimationFrame.bind(window); let ult = 0; window.requestAnimationFrame = (f) => r(function volta(t) { if (window.LENTO && t - ult < 125) { r(volta); return; } ult = t; f(t); }); });
  await dedo(p); const anda = await p.evaluate(async () => { window.LENTO = true; await new Promise((ok) => setTimeout(ok, 600)); const a = Descida.J.d.t; await new Promise((ok) => setTimeout(ok, 3000)); return Descida.J.d.t - a; });
  assert.ok(anda >= 2.5 && anda <= 3.3, anda + ' s de jogo em 3 s'); await p.context().close();
});
test('CA-163: erro num quadro volta para o começo, e a partida seguinte roda', async () => {
  const p = await pagina('?nivel=4', { width: 360, height: 640 }); await dedo(p); await p.evaluate(() => { const d = Descida.J.d; Descida.J.d = null; setTimeout(() => { Descida.J.d = d; }, 400); });
  await p.waitForSelector('#inicio.on'); assert.match(await p.textContent('#erroInicio'), /travou|de novo/i); await p.waitForTimeout(500); await dedo(p);
  const q = await p.evaluate(async () => { const a = Descida.J.quadrosJogo; await new Promise((ok) => setTimeout(ok, 1000)); return Descida.J.quadrosJogo - a; }); assert.ok(q > 3, q + ' quadros'); await p.context().close();
});
test('CA-164: a leitura só encolhe quem passa da borda', () => {
  const gente = (q) => { const l = Array.from({ length: 33 }, () => ({ x: 0.4, y: 0.3, z: 0, visibility: 1 })); l[23].y = l[24].y = q; return l; };
  assert.deepEqual(afastar(gente(0.6)), gente(0.6)); const f = afastar(gente(1.2)); assert.ok(Math.abs(f[23].y - 0.98) < 0.005 && f[0].y < 0.3 && f[0].y > 0.2, JSON.stringify(f[23]));
});
test('CA-165: a nitidez guardada vale ao abrir', async () => {
  const p = await pagina('', { width: 360, height: 640 }, () => { try { localStorage.setItem('descida3d-nitidez', '3'); } catch (e) { /* ok */ } }); await p.click('#btDedo'); await p.waitForFunction(() => Descida.J.rodando); assert.equal(await p.evaluate(() => Descida.nivel()), 3); await p.context().close();
});
