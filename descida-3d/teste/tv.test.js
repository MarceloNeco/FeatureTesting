// Jogar na TV (FICHA-CAMADA-6.md). O serviço de recados é de mentira: nenhum recado sai daqui.
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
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
async function abre(C, quem, busca, viewport) {
  const c = await b.newContext({ viewport, permissions: ['camera'] }), p = await c.newPage(); p.setDefaultTimeout(20000); p.erros = []; p.on('pageerror', (e) => p.erros.push(String(e)));
  await p.routeWebSocket(/.*/, C.para(quem)); await p.goto(url + busca); return p;
}
const tv = async (C, busca = '?tv=sim&nivel=4', viewport = { width: 960, height: 540 }) => { const p = await abre(C, 'tv', busca, viewport); await p.waitForFunction(() => /^[A-Z]{4}$/.test(document.getElementById('salaCodigo').textContent)); return p; };
const codigoDe = (p) => p.textContent('#salaCodigo');
async function digita(p, codigo) { await p.click('#btTV'); await p.fill('#tvLetras', codigo.toLowerCase()); await p.click('#btLigarTV'); }
// uma pessoa feita de números: inclina, pula, agacha e levanta o braço
const PESSOA = () => {
  window.POSE = { ang: 0, sobe: 0, braco: false }; const l = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, z: 0, visibility: 1 }));
  const T = { 0: [0, 0.15], 11: [0.08, 0.28], 12: [-0.08, 0.28], 13: [0.1, 0.4], 14: [-0.1, 0.4], 15: [0.1, 0.5], 16: [-0.1, 0.5], 23: [0.05, 0.52], 24: [-0.05, 0.52], 25: [0.05, 0.7], 26: [-0.05, 0.7], 27: [0.05, 0.88], 28: [-0.05, 0.88] };
  const v = Descida.L.video;
  Descida.L.trocarLeitor({ detectForVideo: () => {
    const f = (v.videoHeight || 1) / (v.videoWidth || 1), a = POSE.ang * Math.PI / 180;
    for (const i in T) { let [x, y] = T[i]; if (i == 15 && POSE.braco) y = 0.08; if (i == 13 && POSE.braco) y = 0.18; if (i == 16 && POSE.dois) y = 0.08; if (i == 14 && POSE.dois) y = 0.18; l[i].visibility = POSE.escuro && (i == 14 || i == 16) ? 0.1 : POSE.fora ? 0 : 1; if (y <= 0.52) { const h = 0.52 - y; x += Math.sin(a) * h * f; } l[i].x = 0.5 + x; l[i].y = y - (i >= 25 && POSE.sobe < 0 ? 0 : POSE.sobe); }
    return { landmarks: [l] };
  } });
};
async function celular(C, codigo, quem = 'cel') {
  const p = await abre(C, quem, '?nivel=4', { width: 360, height: 740 }); await digita(p, codigo);
  await p.waitForFunction(() => Descida.L.leitorAtual() && document.getElementById('posicao').classList.contains('on')); await p.waitForTimeout(300); await p.evaluate(PESSOA);
  await p.waitForSelector('#controle.on'); return p;
}
const pose = (p, o) => p.evaluate((x) => { Object.assign(POSE, x); }, o);
const braco = async (p) => { await pose(p, { braco: true }); await p.waitForTimeout(450); await pose(p, { braco: false }); await p.waitForTimeout(450); };
async function jogando(t, c) { await t.waitForFunction(() => /levante um braço/i.test(document.getElementById('salaTexto').textContent)); await braco(c); await t.waitForFunction(() => Descida.J.rodando && Descida.J.contagem <= 0, null, { timeout: 40000 }); await t.evaluate(() => { Descida.J.d.semObstaculos = true; }); }

test('CA-87: sem tocar em "Jogar na TV", nenhuma conexão é aberta', async () => {
  const C = correio(), p = await abre(C, 'cel', '?nivel=4', { width: 360, height: 740 }); assert.equal(await p.isVisible('#btTV'), true);
  await p.click('#btDedo'); await p.waitForFunction(() => Descida.J.rodando); await p.waitForTimeout(800); await p.click('#sair'); assert.equal(C.abertos, 0); await p.click('#btTV'); await p.waitForTimeout(400); assert.equal(C.abertos, 0, 'só ao mandar o código'); await p.context().close();
});
test('CA-88, CA-92, CA-93, CA-94: a TV faz o que o corpo faz, só com números, e mostra quadros e atraso', async () => {
  const C = correio(), t = await tv(C), c = await celular(C, await codigoDe(t)); await jogando(t, c);
  assert.equal(await c.evaluate(() => Descida.J.rodando || document.getElementById('mundo').classList.contains('on')), false, 'o celular não desenha o jogo');
  await pose(c, { ang: 14 }); await t.waitForFunction(() => Math.abs(Descida.J.dir) > 0.8); const lado = await t.evaluate(() => Math.sign(Descida.J.dir)); await pose(c, { ang: -14 }); await t.waitForFunction((l) => Descida.J.dir * l < -0.8, lado); await pose(c, { ang: 0 }); await t.waitForFunction(() => Descida.J.dir === 0);
  await pose(c, { sobe: -0.12 }); await t.waitForFunction(() => Descida.J.d.agachado); await pose(c, { sobe: 0 }); await t.waitForFunction(() => !Descida.J.d.agachado);
  await pose(c, { sobe: 0.09 }); await t.waitForFunction(() => Descida.J.d.noAr); await pose(c, { sobe: 0 });
  await t.waitForFunction(() => /\d+ quadros\/s · atraso \d+ ms/.test(document.getElementById('placa').textContent));
  await t.waitForTimeout(1200); await t.evaluate(() => { Descida.J.d.semObstaculos = false; Descida.J.d.livreAte = 1e9; }); await t.waitForFunction(() => Descida.J.d.t < 55);
  const antes = await t.evaluate(() => Descida.J.d.municao); assert.equal(antes, 5); await t.waitForFunction(() => { const d = Descida.J.d; for (let i = 0; i < 99; i++) { const f = Descida.fileira(i); if (f.z > d.dist + 12 && f.z < d.dist + 30 && f.itens.some((o) => Math.abs(o.x - d.x) < 1.5)) return true; } return false; }, null, { timeout: 30000 }); await braco(c); await t.waitForFunction(() => Descida.J.d.municao < 5);
  const dele = C.recados.filter((r) => r.quem === 'cel'), pode = { t: 'string', de: 'string', k: 'number', n: 'number', h: 'number', x: 'number', p: 'number', a: 'number', j: 'number', l: 'number', v: 'number', s: 'string', r: 'number', ver: 'string' };   // ver: a versão do jogo (RN-109)
  for (const { m, tam } of dele) { assert.ok(tam < 320, 'recado de ' + tam); for (const k in m) assert.equal(typeof m[k], pode[k], 'campo ' + k); }
  for (let i = 0; i + 23 < dele.length; i++) assert.ok(dele[i + 23].t - dele[i].t >= 950, 'mais de 23 recados num segundo'); assert.deepEqual([...t.erros, ...c.erros], []);
  await t.evaluate(() => { Descida.J.d.t = 59.8; }); await t.waitForSelector('#fim.on'); assert.match(await t.textContent('#fimTV'), /levante um braço/i); await t.waitForTimeout(1600); await braco(c); await t.waitForFunction(() => Descida.J.rodando); await t.context().close(); await c.context().close();
});
test('CA-89: código que não existe é dito em até 5 s, com o que fazer', async () => {
  const C = correio(), p = await abre(C, 'cel', '?nivel=4', { width: 360, height: 740 }), a = Date.now(); await digita(p, 'ZZZZ'); await p.waitForFunction(() => /não achei.*TV/i.test(document.getElementById('tvErro').textContent)); assert.ok(Date.now() - a < 6000); assert.equal(await p.isVisible('#tvLetras'), true); assert.equal(await p.evaluate(() => Descida.L.cameraLigada()), false, 'a câmera só abre com a TV achada');
  await p.fill('#tvLetras', 'ab'); await p.click('#btLigarTV'); assert.match(await p.textContent('#tvErro'), /4 letras/); await p.context().close();
});
test('CA-90: celular que some pausa a descida; quando volta, ela continua; quem sai de propósito devolve a TV à sala', async () => {
  const C = correio(), t = await tv(C), c = await celular(C, await codigoDe(t)); await jogando(t, c);
  const a = Date.now(); C.mudo = 'cel'; await t.waitForFunction(() => /celular/i.test(document.getElementById('aviso').textContent) && document.getElementById('aviso').classList.contains('on')); assert.ok(Date.now() - a < 2000, 'demorou ' + (Date.now() - a));
  const d = await t.evaluate(() => Descida.J.d.dist); await t.waitForTimeout(900); assert.equal(await t.evaluate(() => Descida.J.d.dist), d); C.mudo = null; await t.waitForFunction((x) => Descida.J.d.dist > x + 3, d);
  await c.click('#btSairTV'); await t.waitForSelector('#sala.on'); assert.equal(await c.isVisible('#inicio'), true); assert.equal(await c.evaluate(() => Descida.L.cameraLigada()), false); await t.context().close(); await c.context().close();
});
test('CA-95: segundo celular e recado estranho não mexem na partida', async () => {
  const C = correio(), t = await tv(C), cod = await codigoDe(t), c = await celular(C, cod); await jogando(t, c);
  const o = await abre(C, 'outro', '?nivel=4', { width: 360, height: 740 }); await digita(o, cod); await o.waitForFunction(() => /já.*outro celular/i.test(document.getElementById('tvErro').textContent));
  const dono = C.recados.filter((r) => r.quem === 'cel').pop().m, eu = C.ligados.find((x) => x.quem === 'outro') || { sala: C.ligados.find((x) => x.quem === 'tv').sala, quem: 'x' };
  C.mudo = 'cel'; for (const m of [{ ...dono, de: 'intruso', n: 9e6, x: 1 }, { ...dono, n: 9e6, x: 'muito' }, { ...dono, n: 9e6, x: 99 }, { ...dono, n: 9e6, j: -4 }, null, 7, 'oi', { t: 'c' }, { ...dono, n: 9e6, s: '__proto__' }]) C.repassa(eu, m); await t.waitForTimeout(250); assert.equal(await t.evaluate(() => Descida.J.dir), 0); C.mudo = null;
  await pose(c, { ang: 14 }); await t.waitForFunction(() => Math.abs(Descida.J.dir) > 0.8); assert.deepEqual(t.erros, []); for (const p of [t, c, o]) await p.context().close();
});
test('CA-94: o cenário é o do celular, e o controle remoto começa e sai', async () => {
  const C = correio(), t = await tv(C), c = await celular(C, await codigoDe(t)); await c.click('#controle [data-cenario=neve]'); await t.waitForFunction(() => document.body.dataset.cenario === 'neve');
  await t.keyboard.press('Enter'); await t.waitForFunction(() => Descida.J.rodando); await t.keyboard.press('Escape'); await t.waitForSelector('#sala.on'); await t.waitForTimeout(700); assert.equal(await t.evaluate(() => Descida.J.rodando), false, 'não recomeça sozinha'); await t.context().close(); await c.context().close();
});
test('guarda: nenhum comentário no fim de uma linha engole código (comentário que termina em ponto e vírgula)', () => {
  // defeito achado na bicicleta: "...; // explicação Qg.setFromAxisAngle(eixo, vira);" e o guidão nunca virava. O comentário vai na linha de cima.
  for (const f of readdirSync(new URL('../', import.meta.url)).filter((x) => x.endsWith('.js'))) readFileSync(new URL('../' + f, import.meta.url), 'utf8').split('\n').forEach((l, i) => { const k = l.search(/\s\/\/ /); if (k >= 0 && !/^\s*\/\//.test(l)) assert.doesNotMatch(l.slice(k), /;\s*$/, `${f}, linha ${i + 1}`); });
});
test('CA-91: nada no caminho da TV é novo demais para o Chromium 79, e o motor convertido é o de hoje', () => {
  const ler = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
  for (const f of readdirSync(new URL('../', import.meta.url)).filter((x) => x.endsWith('.js'))) assert.doesNotMatch(ler(f), /\?\.[a-zA-Z([]|\?\?|hasOwn\(|\.at\(|replaceAll|structuredClone|\|\|=|&&=/, f);
  const css = ler('index.html').split('</style>')[0]; assert.doesNotMatch(css, /[{;\s]inset:|:is\(|:has\(|:where\(|dvh|aspect-ratio/); for (const r of css.match(/[^{}]+\{[^{}]*\}/g)) if (/[{;]\s*gap:/.test(r)) assert.match(r, /grid/, 'gap fora de grid: ' + r.slice(0, 80));
  for (const f of ['motor.js', 'manifesto.json']) assert.ok(ler('tv2021/' + f).includes(JSON.parse(readFileSync(new URL('../../../motor-pixel/1.0/manifesto.json', import.meta.url))).versao), f);
  for (const f of ['libs/three.core.js', 'libs/three.module.js', 'modulos/cena3d/index.js', 'modulos/nucleo/index.js', 'motor.js']) assert.doesNotMatch(ler('tv2021/' + f), /[\w)\]]\?\.[a-zA-Z_$([]|\w\s*\?\?\s*\w|static\{|\|\|=/, f);
});
test('RN-50: na TV as letras e o aviso cabem na tela, em 1080p e 720p', async () => {
  for (const viewport of [{ width: 1920, height: 1080 }, { width: 1280, height: 720 }]) { const C = correio(), t = await tv(C, '?tv=sim&nivel=4', viewport); for (const id of ['salaCodigo', 'salaTexto', 'salaEndereco']) { const r = await t.locator('#' + id).boundingBox(); assert.ok(r && r.y >= 0 && r.y + r.height <= viewport.height && r.x >= 0 && r.x + r.width <= viewport.width, id + JSON.stringify(r)); if (id === 'salaCodigo') assert.ok(r.height > viewport.height * 0.18); } await t.context().close(); }
});
const fecha = async (...ps) => { for (const p of ps) await p.context().close(); };
test('CA-90: câmera travada ou celular em segundo plano também pausa, e volta sozinha', async () => {
  const C = correio(), t = await tv(C), c = await celular(C, await codigoDe(t)); await jogando(t, c); const parou = () => t.waitForFunction(() => /celular/i.test(document.getElementById('aviso').textContent) && document.getElementById('aviso').classList.contains('on'), null, { timeout: 5000 });
  await pose(c, { ang: 14 }); await c.evaluate(() => { window.BOM = Descida.L.leitorAtual(); Descida.L.trocarLeitor({ detectForVideo() { throw new Error('travou'); } }); }); await parou(); const d = await t.evaluate(() => Descida.J.d.dist); await t.waitForTimeout(600); assert.equal(await t.evaluate(() => Descida.J.d.dist), d);
  await c.evaluate(() => Descida.L.trocarLeitor(BOM)); await t.waitForFunction((x) => Descida.J.d.dist > x + 2, d);
  await c.evaluate(() => Object.defineProperty(document, 'hidden', { get: () => true, configurable: true })); await parou(); await fecha(t, c);
});
test('CA-90: TV recarregada fica com as mesmas letras e o celular se liga de novo sozinho', async () => {
  const C = correio(), t = await tv(C), cod = await codigoDe(t), c = await celular(C, cod); await t.reload(); await t.waitForFunction((x) => document.getElementById('salaCodigo').textContent === x, cod); await jogando(t, c); await fecha(t, c);
});
test('RN-50: cenário que não abre é dito na TV', async () => {
  const C = correio(), t = await tv(C); await t.route('**/modelos.bin', (r) => r.abort()); await t.reload(); const c = await celular(C, await codigoDe(t)); await t.waitForFunction(() => /levante um braço/i.test(document.getElementById('salaTexto').textContent)); await t.keyboard.press('Enter');
  await t.waitForFunction(() => /não consegui abrir/i.test(document.getElementById('salaTexto').textContent)); await t.waitForTimeout(1300); assert.match(await t.textContent('#salaTexto'), /não consegui abrir/i); assert.equal(await t.isVisible('#sala'), true); await fecha(t, c);
});
test('RN-53: no fim, se o celular some de vez, a TV volta a mostrar as letras', async () => {
  const C = correio(), t = await tv(C), c = await celular(C, await codigoDe(t)); await jogando(t, c); await t.evaluate(() => { Descida.J.d.t = 59.8; }); await t.waitForSelector('#fim.on'); C.mudo = 'cel'; await t.waitForSelector('#sala.on', { timeout: 9000 }); await fecha(t, c);
});
test('CA-95: celular que perdeu a vez para outro fica sabendo', async () => {
  const C = correio(), t = await tv(C), cod = await codigoDe(t), c = await celular(C, cod); C.mudo = 'cel'; await t.waitForTimeout(5300); const o = await celular(C, cod, 'outro'); C.mudo = null;
  await c.waitForFunction(() => /outro celular/i.test(document.getElementById('erroInicio').textContent) && document.getElementById('inicio').classList.contains('on')); assert.equal(await c.evaluate(() => Descida.L.cameraLigada()), false); await jogando(t, o); await fecha(t, c, o);
});
test('RN-50: celular que recarrega libera a TV na hora, e na sala o Voltar é do navegador da TV', async () => {
  const C = correio(), t = await tv(C), cod = await codigoDe(t), c = await celular(C, cod); await c.reload(); await digita(c, cod); await c.waitForSelector('#posicao.on', { timeout: 4000 });
  assert.equal(await t.evaluate(() => { const e = new KeyboardEvent('keydown', { key: 'GoBack', keyCode: 461, cancelable: true, bubbles: true }); return dispatchEvent(e); }), true); await fecha(t, c);
});
test('RN-53: sala fechada pelo serviço é aberta de novo', async () => {
  const C = correio(), t = await tv(C), eu = C.ligados[0]; eu.ws.send(JSON.stringify({ topic: eu.sala, event: 'phx_close', payload: {}, ref: null })); for (let i = 0; i < 40 && C.abertos < 2; i++) await t.waitForTimeout(100); assert.equal(C.abertos, 2); await fecha(t);
});
test('CA-130: a TV se reconhece sozinha; celular, tablet e computador não', async () => {
  const letras = async (userAgent) => { const c = await b.newContext({ userAgent, viewport: { width: 1280, height: 720 } }), p = await c.newPage(); await p.routeWebSocket(/.*/, () => {}); await p.goto(url + '?nivel=4'); await p.waitForFunction(() => window.Descida); const r = [await p.isVisible('#salaCodigo') && /^[A-Z]{4}$/.test(await p.textContent('#salaCodigo')), await p.isVisible('#btTV')]; await c.close(); return r; };
  for (const u of ['Mozilla/5.0 (Web0S; Linux/SmartTV) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/79.0.3945.79 Safari/537.36 WebAppManager', 'Mozilla/5.0 (SMART-TV; LINUX; Tizen 6.0) AppleWebKit/537.36 (KHTML, like Gecko) 76.0.3809.146/6.0 TV Safari/537.36', 'Mozilla/5.0 (Linux; Android 10; BRAVIA 4K VH2) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/100.0 Safari/537.36', 'Mozilla/5.0 (Linux; Android 9; AFTMM) AppleWebKit/537.36 (KHTML, like Gecko) Silk/100.0 Safari/537.36']) assert.deepEqual(await letras(u), [true, false], u);
  for (const u of ['Mozilla/5.0 (Linux; Android 14; SM-S918B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Mobile Safari/537.36', 'Mozilla/5.0 (Linux; Android 11; KFTRWI) AppleWebKit/537.36 (KHTML, like Gecko) Silk/100.0 Safari/537.36', 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36']) assert.deepEqual(await letras(u), [false, true], u);
});
test('CA-131: "Esta tela é a TV" mostra as letras, e o celular liga nela', async () => {
  const C = correio(), t = await abre(C, 'tv', '?nivel=4', { width: 960, height: 540 }); await t.click('#btTV'); assert.match(await t.textContent('#ligarTV'), /solverone\.com\.br\/kids/); await t.click('#btSouTV'); await t.waitForFunction(() => /^[A-Z]{4}$/.test(document.getElementById('salaCodigo').textContent));
  const c = await celular(C, await codigoDe(t)); await t.waitForFunction(() => /levante um braço/i.test(document.getElementById('salaTexto').textContent)); await t.context().close(); await c.context().close();
});
test('CA-132: vista a pessoa, a descida começa sozinha; depois do Voltar, não', async () => {
  const C = correio(), t = await tv(C), c = await celular(C, await codigoDe(t)); await t.waitForFunction(() => Descida.J.rodando, null, { timeout: 9000 }); await t.keyboard.press('Escape'); await t.waitForSelector('#sala.on'); await t.waitForTimeout(5000); assert.equal(await t.evaluate(() => Descida.J.rodando), false); await fecha(t, c);
});
test('CA-133: no fim, valem os dois braços, ou um só com o outro mal visto', async () => {
  const C = correio(), t = await tv(C), c = await celular(C, await codigoDe(t));
  for (const gesto of [{ braco: true, dois: true }, { braco: true, escuro: true }]) { await t.waitForFunction(() => Descida.J.rodando && Descida.J.contagem <= 0, null, { timeout: 40000 }); await pose(c, { escuro: !!gesto.escuro }); await t.evaluate(() => { Descida.J.d.t = 59.8; }); await t.waitForSelector('#fim.on'); await t.waitForTimeout(1700); await pose(c, gesto); await t.waitForFunction(() => Descida.J.rodando, null, { timeout: 4000 }); await pose(c, { braco: false, dois: false }); }
  await fecha(t, c);
});
test('CA-134: o botão do celular começa; o celular mostra a câmera; a TV diz quando não vê a pessoa', async () => {
  const C = correio(), t = await tv(C), c = await celular(C, await codigoDe(t)); await pose(c, { fora: true }); await t.waitForFunction(() => /não te vejo/i.test(document.getElementById('salaTexto').textContent));
  assert.equal(await c.evaluate(() => getComputedStyle(document.getElementById('video')).opacity), '1'); assert.ok(await c.isVisible('#guia')); assert.equal(await t.evaluate(() => Descida.J.rodando), false); await c.click('#btComecarTV'); await t.waitForFunction(() => Descida.J.rodando); await fecha(t, c);
});
test('CA-192: na TV, a bicicleta é escolhida no celular sem nada no endereço, e a TV acompanha', async () => {
  const C = correio(), t = await tv(C), c = await celular(C, await codigoDe(t)); await c.click('#controle [data-cenario=bicicleta]'); await t.waitForFunction(() => document.body.dataset.cenario === 'bicicleta'); await t.context().close(); await c.context().close();
});
