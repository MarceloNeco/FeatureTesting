// A bicicleta com outro aparelho (TV e jogo de dois) e a música que termina sozinha: achados da revisão independente da fatia 1 (FICHA-CAMADA-11.md).
// Enquanto a bicicleta é escondida, só quem abre com ?bicicleta pode escolhê-la; mas a TV e quem entra na dupla acompanham quem escolheu, com ou sem o endereço de teste.
import test from 'node:test'; import assert from 'node:assert/strict'; import { servir, chromium } from './util.js';
let S, B, URL_; const ERROS = [];
test.before(async () => { S = await servir(); URL_ = `http://localhost:${S.address().port}/FeatureTesting/descida-3d/`; B = await chromium.launch({ args: ['--enable-unsafe-swiftshader', '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] }); }); test.after(async () => { await B.close(); S.close(); });
/** O serviço de recados de mentira: quem está na mesma sala recebe o que o outro manda. */
function correio() {
  const ligados = [], C = { recados: [] };
  C.para = (quem) => (ws) => {
    const eu = { ws, quem, sala: null }; ligados.push(eu);
    ws.onMessage((t) => { const m = JSON.parse(t); if (m.event === 'phx_join') { eu.sala = m.topic; ws.send(JSON.stringify({ topic: m.topic, event: 'phx_reply', payload: { status: 'ok' }, ref: m.ref })); } if (m.event === 'broadcast') { C.recados.push({ quem, m: m.payload.payload }); for (const o of ligados) if (o !== eu && o.sala === eu.sala) o.ws.send(JSON.stringify({ topic: o.sala, event: 'broadcast', payload: { type: 'broadcast', event: 'm', payload: m.payload.payload } })); } });
    ws.onClose(() => { ligados.splice(ligados.indexOf(eu), 1); ws.close(); });
  };
  return C;
}
/** Uma pessoa de mentira na frente da câmera do celular: parada, e levanta o braço quando POSE.braco. */
const PESSOA = () => {
  window.POSE = { braco: false }; const l = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, z: 0, visibility: 1 }));
  const T = { 0: [0, 0.15], 11: [0.08, 0.28], 12: [-0.08, 0.28], 13: [0.1, 0.4], 14: [-0.1, 0.4], 15: [0.1, 0.5], 16: [-0.1, 0.5], 23: [0.05, 0.52], 24: [-0.05, 0.52], 25: [0.05, 0.7], 26: [-0.05, 0.7], 27: [0.05, 0.88], 28: [-0.05, 0.88] };
  Descida.L.trocarLeitor({ detectForVideo: () => { for (const i in T) { let [x, y] = T[i]; if (i == 15 && POSE.braco) y = 0.08; if (i == 13 && POSE.braco) y = 0.18; l[i].x = 0.5 + x; l[i].y = y; } return { landmarks: [l] }; } });
};
async function abre(C, quem, busca, viewport = { width: 360, height: 740 }) { const c = await B.newContext({ viewport, permissions: ['camera'] }), p = await c.newPage(); p.setDefaultTimeout(40000); p.on('pageerror', (e) => ERROS.push(quem + ': ' + e)); await p.route('**/kids/**', (r) => r.abort()); if (C) await p.routeWebSocket(/.*/, C.para(quem)); await p.goto(URL_ + busca); return p; }

test('revisão: a TV aberta sem o endereço de teste acompanha o celular que escolheu a bicicleta, e continua ouvindo', async () => {
  const C = correio(), t = await abre(C, 'tv', '?tv=sim&nivel=4', { width: 960, height: 540 }); await t.waitForFunction(() => /^[A-Z]{4}$/.test(document.getElementById('salaCodigo').textContent)); const codigo = await t.textContent('#salaCodigo');
  assert.deepEqual(await t.$$eval('#cenariosTV button', (l) => l.map((b) => b.dataset.cenario)), ['sitio', 'neve', 'skate', 'bicicleta'], 'desde a estreia (RN-130) a TV oferece a bicicleta sem o endereço de teste');
  const c = await abre(C, 'cel', '?bicicleta&nivel=4'); await c.click('#btTV'); await c.fill('#tvLetras', codigo.toLowerCase()); await c.click('#btLigarTV');
  await c.waitForFunction(() => Descida.L.leitorAtual() && document.getElementById('posicao').classList.contains('on')); await c.waitForTimeout(300); await c.evaluate(PESSOA); await c.waitForSelector('#controle.on');
  await t.waitForFunction(() => /levante um braço|Te vi/i.test(document.getElementById('salaTexto').textContent)); await c.click('#controle [data-cenario=bicicleta]');
  await t.waitForFunction(() => document.body.dataset.cenario === 'bicicleta', null, { timeout: 6000 }).catch(() => {}); await c.waitForTimeout(2500);
  const tv = await t.evaluate(() => ({ cenario: document.body.dataset.cenario, texto: document.getElementById('salaTexto').textContent })), cel = await c.evaluate(() => document.getElementById('controleAviso').textContent);
  assert.equal(tv.cenario, 'bicicleta', 'a TV ficou em ' + tv.cenario + ' e diz: ' + tv.texto); assert.doesNotMatch(tv.texto, /No celular, abra o jogo/, 'a TV deixou de ouvir o celular'); assert.doesNotMatch(cel, /parou de responder/);
  await c.evaluate(() => { POSE.braco = true; }); await t.waitForFunction(() => Descida.J.rodando && !(Descida.J.contagem > 0) && Descida.J.d.dist > 1, null, { timeout: 60000 });
  assert.ok(await t.evaluate(() => Descida.desenhos() > 5 && Descida.semCurva().length === 0), 'a TV desenha a bicicleta'); await c.context().close(); await t.context().close();
});
test('revisão: no jogo de dois, quem entra joga no cenário de quem convidou, também na bicicleta e sem o endereço de teste', async () => {
  for (const busca of ['?bicicleta&nivel=4', '?nivel=4']) {
    const C = correio(), a = await abre(C, 'a', '?bicicleta&nivel=4'), c = await abre(C, 'c', busca);
    await a.click('#cenarios [data-cenario=bicicleta]'); await a.click('#btDupla'); await a.click('#btConvidar'); await a.waitForFunction(() => /^[A-Z]{4}$/.test(document.getElementById('duplaCodigo').textContent)); const cod = await a.textContent('#duplaCodigo');
    await c.click('#btDupla'); await c.fill('#duplaLetras', cod.toLowerCase()); await c.click('#btEntrarDupla'); await Promise.all([a, c].map((p) => p.waitForSelector('#duplaPronto.on')));
    assert.deepEqual([await a.evaluate(() => document.body.dataset.cenario), await c.evaluate(() => document.body.dataset.cenario)], ['bicicleta', 'bicicleta'], 'quem entrou com ' + busca);
    await a.context().close(); await c.context().close();
  }
});
test('revisão, mudada na estreia (RN-130): sem o endereço de teste, quem guardou a bicicleta abre nela e tem a bicicleta para escolher', async () => {
  const p = await abre(null, 'só', '?nivel=4'); await p.evaluate(() => localStorage.setItem('descida3d-cenario', '"bicicleta"')); await p.reload();
  assert.equal(await p.evaluate(() => document.body.dataset.cenario), 'bicicleta'); assert.equal((await p.$$('button[data-cenario=bicicleta]')).length, 2); await p.context().close();
});
test('revisão: quando uma música termina sozinha, ou a pessoa pede outra, a própria de outro cenário não entra', async () => {
  const p = await abre(null, 'música', '?bicicleta&nivel=4'); await p.addInitScript(() => { const A = window.Audio; window.TOCADORES = []; window.Audio = function (...a) { const x = new A(...a); window.TOCADORES.push(x); return x; }; window.Audio.prototype = A.prototype; }); await p.reload();
  await p.click('#cenarios [data-cenario=bicicleta]'); await p.click('#btDedo'); await p.waitForFunction(() => Descida.J.rodando && !(Descida.J.contagem > 0)); await p.waitForTimeout(500); const nomes = [];
  for (let i = 0; i < 40; i++) nomes.push(await p.evaluate(async (i) => { if (i % 4 === 3) document.getElementById('btOutra').onclick(); else TOCADORES[TOCADORES.length - 1].dispatchEvent(new Event('ended')); await new Promise((ok) => setTimeout(ok, 120)); return Descida.som().musica; }, i));
  assert.ok(new Set(nomes).size > 3, 'as músicas trocam: ' + nomes.join(' > ')); assert.deepEqual(nomes.filter((n) => n === 'Avalanche' || n === 'Ladeira Abaixo'), [], nomes.join(' > ')); await p.context().close();
});
test('nenhum erro de página com a bicicleta na TV e na dupla', () => assert.deepEqual(ERROS, []));
