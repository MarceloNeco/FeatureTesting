// Fechar a descida não desenha num 3D já desligado, e o jogo se recupera quando o navegador perde o desenho (FICHA-CAMADA-13.md, RN-142 a 146). O serviço de recados é de mentira.
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { servir, chromium } from './util.js';
let s, b, url;
before(async () => { s = await servir(); url = `http://localhost:${s.address().port}/FeatureTesting/descida-3d/`; b = await chromium.launch({ args: ['--enable-unsafe-swiftshader', '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] }); });
after(async () => { await b.close(); s.close(); });
/** Anota toda chamada de desenho feita num 3D que o navegador já deu por perdido. */
const VIGIA = () => { window.DEPOIS = []; for (const C of [window.WebGL2RenderingContext, window.WebGLRenderingContext]) { if (!C) continue; for (const n of ['shaderSource', 'drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'clear']) { const v = C.prototype[n]; if (!v) continue; C.prototype[n] = function () { if (this.isContextLost()) window.DEPOIS.push(n); return v.apply(this, arguments); }; } } };
const depois = (p) => p.evaluate(() => window.DEPOIS);
const descendo = (p) => p.waitForFunction(() => Descida.J.rodando && !(Descida.J.contagem > 0) && Descida.J.d.dist > 1, null, { timeout: 60000 });
/** Uma descida com o dedo, já andando. */
async function desce() {
  const c = await b.newContext({ viewport: { width: 480, height: 270 } }), p = await c.newPage(); p.setDefaultTimeout(30000); p.erros = []; p.on('pageerror', (e) => p.erros.push(String(e)));
  await p.addInitScript(VIGIA); await p.route('**/kids/**', (r) => r.abort()); await p.goto(url + '?nivel=1'); await p.click('#btDedo'); await descendo(p); return p;
}
/** O navegador perde o desenho em 3D, como em aparelho sem memória de vídeo. */
const perde = (p) => p.evaluate(() => { const t = document.getElementById('mundo'), g = t.getContext('webgl2') || t.getContext('webgl'); g.getExtension('WEBGL_lose_context').loseContext(); });
const consertou = (p, n) => p.waitForFunction((n) => { const d = Descida.desenho(); return d.consertos === n && !d.arrumando && Descida.desenhos() > 5; }, n, { timeout: 15000 });

test('CA-206: o fim da descida mostra a tela do fim sem desenhar num 3D já desligado', async () => {
  const p = await desce(); await p.evaluate(() => { Descida.J.d.t = 59.7; }); await p.waitForSelector('#fim.on'); await p.waitForTimeout(900);
  assert.deepEqual(await depois(p), []); assert.equal(await p.evaluate(() => Descida.abertos()), 0, 'o 3D da descida que acabou continua ligado'); assert.deepEqual(p.erros, []); await p.context().close();
});

test('CA-206: sair no meio da descida também não desenha num 3D já desligado', async () => {
  const p = await desce(); await p.keyboard.press('Escape'); await p.waitForSelector('#inicio.on'); await p.waitForTimeout(900);
  assert.deepEqual(await depois(p), []); assert.equal(await p.evaluate(() => Descida.abertos()), 0); assert.deepEqual(p.erros, []); await p.context().close();
});

test('CA-207: jogar de novo na hora abre a descida nova com um só 3D ligado', async () => {
  const p = await desce(); await p.evaluate(() => { Descida.J.d.t = 59.7; }); await p.waitForSelector('#fim.on'); await p.click('#btDeNovo'); await p.waitForFunction(() => Descida.J.rodando);
  assert.equal(await p.evaluate(() => Descida.abertos()), 1); await descendo(p); await p.waitForTimeout(600); assert.equal(await p.evaluate(() => Descida.abertos()), 1);
  assert.deepEqual(await depois(p), []); assert.deepEqual(p.erros, []); await p.context().close();
});

test('CA-208: perdeu o desenho no meio da descida, o cenário volta mais leve e a descida é a mesma', async () => {
  const p = await desce(); await p.evaluate(() => { Descida.J.d.pontos = 730; Descida.J.tempo = -1e3; });   // tempo de jogo lá atrás: o aparelho lento não baixa a nitidez sozinho no meio da medida
  const antes = await p.evaluate(() => ({ t: Descida.J.d.t, dist: Descida.J.d.dist, nivel: Descida.nivel() })), em = Date.now();
  await perde(p); await consertou(p, 1); const levou = Date.now() - em, d = await p.evaluate(() => ({ t: Descida.J.d.t, dist: Descida.J.d.dist, pontos: Descida.J.d.pontos, rodando: Descida.J.rodando, nivel: Descida.nivel() }));
  assert.ok(levou < 5000, 'levou ' + levou + ' ms'); assert.ok(d.rodando); assert.ok(d.pontos >= 730, 'pontos ' + d.pontos); assert.ok(d.dist >= antes.dist, 'voltou para trás'); assert.equal(d.nivel, antes.nivel + 1);
  assert.ok(d.t - antes.t < 1, `o tempo do jogo andou ${(d.t - antes.t).toFixed(2)} s em ${levou} ms de conserto`);
  await p.waitForTimeout(400); const foto = await p.screenshot(); assert.ok(foto.length > 40000, 'a tela ficou de uma cor só (' + foto.length + ' bytes)');
  assert.equal(await p.evaluate(() => Descida.abertos()), 1); assert.deepEqual(p.erros, []); await p.context().close();
});

test('CA-208: durante o conserto o aviso "Arrumando o desenho…" chega a ser pintado na tela', async () => {
  const p = await desce();
  await p.evaluate(() => {                                                  // visto em dois quadros seguidos = houve uma pintura com o aviso na tela, seja qual for a ordem dos laços
    const a = document.getElementById('aviso'); let antes = false; window.PINTADO = 0;
    (function f() { const tem = /Arrumando o desenho/.test(a.textContent) && a.classList.contains('on'); if (tem && antes) window.PINTADO++; antes = tem; requestAnimationFrame(f); })();
  });
  await perde(p); await consertou(p, 1); assert.ok(await p.evaluate(() => window.PINTADO) > 0, 'o aviso foi escrito e apagado sem nenhum quadro pintado no meio: ninguém vê');
  await p.waitForTimeout(600); assert.doesNotMatch(await p.textContent('#aviso'), /Arrumando/); assert.deepEqual(p.erros, []); await p.context().close();
});

test('CA-209: na terceira perda da mesma descida o jogo para e explica', async () => {
  const p = await desce(); await perde(p); await consertou(p, 1); await perde(p); await consertou(p, 2); await perde(p);
  await p.waitForSelector('#inicio.on'); assert.match(await p.textContent('#erroInicio'), /não está aguentando o desenho/); assert.equal(await p.evaluate(() => Descida.J.rodando), false);
  assert.deepEqual(p.erros, []); await p.context().close();
});

test('CA-210: perda com o jogo em segundo plano reabre o cenário sem contar e sem deixar mais leve', async () => {
  const p = await desce(); await p.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); });
  const antes = await p.evaluate(() => { Descida.J.tempo = -1e3; return Descida.nivel(); }); await perde(p); await consertou(p, 1); const d = await p.evaluate(() => ({ ...Descida.desenho(), nivel: Descida.nivel() })); assert.equal(d.perdas, 0); assert.equal(d.nivel, antes);
  assert.deepEqual(p.erros, []); await p.context().close();
});

// ---------- na TV ----------
function correio() {
  const ligados = [], C = {};
  C.para = (quem) => (ws) => {
    const eu = { ws, quem, sala: null }; ligados.push(eu);
    ws.onMessage((t) => { const m = JSON.parse(t); if (m.event === 'phx_join') { eu.sala = m.topic; ws.send(JSON.stringify({ topic: m.topic, event: 'phx_reply', payload: { status: 'ok' }, ref: m.ref })); } if (m.event === 'broadcast') for (const o of ligados) if (o !== eu && o.sala === eu.sala) o.ws.send(JSON.stringify({ topic: o.sala, event: 'broadcast', payload: { type: 'broadcast', event: 'm', payload: m.payload.payload } })); });
    ws.onClose(() => { ligados.splice(ligados.indexOf(eu), 1); ws.close(); });
  };
  return C;
}
async function abre(C, quem, busca, viewport) {
  const c = await b.newContext({ viewport, permissions: ['camera'] }), p = await c.newPage(); p.setDefaultTimeout(30000); p.erros = []; p.on('pageerror', (e) => p.erros.push(String(e)));
  await p.addInitScript(VIGIA); await p.route('**/kids/**', (r) => r.abort()); await p.routeWebSocket(/.*/, C.para(quem)); await p.goto(url + busca); return p;
}
async function tvComCelular() {
  const C = correio(), t = await abre(C, 'tv', '?tv=sim&nivel=3', { width: 480, height: 270 }); await t.waitForFunction(() => /^[A-Z]{4}$/.test(document.getElementById('salaCodigo').textContent));
  const c = await abre(C, 'cel', '?nivel=4', { width: 360, height: 740 }); await c.click('#btTV'); await c.fill('#tvLetras', (await t.textContent('#salaCodigo')).toLowerCase()); await c.click('#btLigarTV');
  await c.waitForFunction(() => Descida.L.leitorAtual() && document.getElementById('posicao').classList.contains('on'));
  await c.evaluate(() => { const l = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, z: 0, visibility: 1 })); for (const [i, x, y] of [[0, 0.5, 0.15], [11, 0.58, 0.28], [12, 0.42, 0.28], [13, 0.6, 0.4], [14, 0.4, 0.4], [23, 0.55, 0.52], [24, 0.45, 0.52], [27, 0.55, 0.88], [28, 0.45, 0.88]]) { l[i].x = x; l[i].y = y; } Descida.L.trocarLeitor({ detectForVideo: () => ({ landmarks: [l] }) }); });
  await c.waitForSelector('#controle.on'); return { t, c };
}

test('CA-211: na TV o fim da descida não desenha num 3D já desligado e mostra a tela do fim', async () => {
  const { t, c } = await tvComCelular(); await c.click('#btComecarTV'); await descendo(t); await t.evaluate(() => { Descida.J.d.t = 59.7; }); await t.waitForSelector('#fim.on'); await t.waitForTimeout(900);
  assert.deepEqual(await depois(t), []); assert.equal(await t.evaluate(() => Descida.abertos()), 0); assert.deepEqual(t.erros, []); await t.context().close(); await c.context().close();
});

test('CA-211: na TV a descida continua depois de uma perda e, na terceira, o celular mostra o motivo', async () => {
  const { t, c } = await tvComCelular(); await c.click('#btComecarTV'); await descendo(t);
  await perde(t); await consertou(t, 1); assert.ok(await t.evaluate(() => Descida.J.rodando)); await perde(t); await consertou(t, 2); await perde(t);
  await c.waitForFunction(() => /não está aguentando/.test(document.getElementById('controleAviso').textContent)); assert.match(await t.textContent('#salaTexto'), /não está aguentando/);
  assert.deepEqual(t.erros, []); await t.context().close(); await c.context().close();
});
