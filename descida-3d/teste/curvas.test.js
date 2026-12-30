// A pista entorta para os dois lados, só no desenho, nos três cenários (FICHA-CAMADA-14.md, RN-147 a 153).
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { servir, chromium } from './util.js';
let s, b, url, lousa; const ERROS = [], CENARIOS = ['sitio', 'neve', 'skate'], W = 360, H = 740;
before(async () => { s = await servir(); url = `http://localhost:${s.address().port}/FeatureTesting/descida-3d/`; b = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] }); lousa = await (await b.newContext()).newPage(); });
after(async () => { await b.close(); s.close(); });
/** Uma descida com o dedo, parada num ponto, sem obstáculos e sem os avisos por cima do desenho. */
async function parada(cenario, dist = 200) {
  const c = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1 }), p = await c.newPage(); p.setDefaultTimeout(40000); p.on('pageerror', (e) => ERROS.push(String(e)));
  await p.route('**/kids/**', (r) => r.abort()); await p.goto(url + '?nivel=4'); await p.click(`#cenarios [data-cenario=${cenario}]`); await p.click('#btDedo');
  await p.waitForFunction(() => Descida.J.rodando && !(Descida.J.contagem > 0) && Descida.J.d.dist > 1, null, { timeout: 60000 });
  await p.addStyleTag({ content: '#hud,#barra,#btJoga,#aviso,#placa,#dica,#teclas,#placarOutro{visibility:hidden!important}' });
  await p.evaluate((dist) => { const d = Descida.J.d; Descida.J.rodando = false; d.semObstaculos = true; d.dist = dist; d.x = 0; d.y = 0; }, dist); return p;
}
/** A tela com a curva posta em f (de -1, toda para a esquerda, a 1, toda para a direita): o claro de cada ponto, linha por linha. */
async function tela(p, f) {
  await p.evaluate(async (f) => { Descida.curvar(f); Descida.pinta(0); await new Promise((ok) => { let n = 3; const q = () => (n-- ? requestAnimationFrame(q) : ok()); q(); }); }, f);
  const png = (await p.screenshot()).toString('base64');
  return lousa.evaluate(async ([png, W, H]) => { const i = new Image(); i.src = 'data:image/png;base64,' + png; await i.decode(); const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); g.drawImage(i, 0, 0, W, H); const d = g.getImageData(0, 0, W, H).data, l = []; for (let y = 0; y < H; y++) { const r = []; for (let x = 0; x < W; x++) { const k = (y * W + x) * 4; r.push(d[k] * 0.3 + d[k + 1] * 0.6 + d[k + 2] * 0.1); } l.push(r); } return l; }, [png, W, H]);
}
/** Quantos pontos a faixa de linhas y0..y1 da tela B está deslocada para a direita em relação à tela A. */
function deslocou(A, B, y0, y1, ate = 110) {
  let melhor = 0, menor = Infinity;
  for (let k = -ate; k <= ate; k++) { let soma = 0, n = 0; for (let y = Math.round(y0 * H); y < y1 * H; y += 2) for (let x = ate; x < W - ate; x++) { soma += Math.abs(A[y][x] - B[y][x + k]); n++; } if (soma / n < menor - 1e-9) { menor = soma / n; melhor = k; } }
  return melhor;
}
const FAIXAS = [[0.3, 0.36], [0.36, 0.42], [0.42, 0.48], [0.48, 0.54]], PERTO = [0.88, 0.99];

for (const cenario of CENARIOS) test(`CA-213 (${cenario}): a curva desloca a pista de longe para o lado dela e deixa igual o que está perto da menina`, async () => {
  const p = await parada(cenario), reta = await tela(p, 0), direita = await tela(p, 1), esquerda = await tela(p, -1), igual = await tela(p, 0);
  assert.equal(deslocou(reta, igual, ...PERTO), 0); for (const f of FAIXAS) assert.equal(deslocou(reta, igual, ...f), 0, 'a mesma tela duas vezes não é igual: a medida não vale');
  const d = FAIXAS.map((f) => deslocou(reta, direita, ...f)), e = FAIXAS.map((f) => deslocou(reta, esquerda, ...f));
  assert.ok(Math.max(...d) >= 12, 'para a direita, longe: ' + d); assert.ok(Math.min(...e) <= -12, 'para a esquerda, longe: ' + e);
  assert.ok(Math.min(...d) >= -1 && Math.max(...e) <= 1, `alguma faixa foi para o lado errado: ${d} / ${e}`);
  assert.ok(Math.abs(deslocou(reta, direita, ...PERTO)) <= 1 && Math.abs(deslocou(reta, esquerda, ...PERTO)) <= 1, 'perto da menina a pista saiu do lugar');
  await p.context().close();
});

test('CA-214: a descida tem curva para os dois lados, começa reta e nunca entorta de repente', async () => {
  const p = await parada('sitio'), c = await p.evaluate(() => Array.from({ length: 701 }, (_, i) => Descida.curvaEm(i)));
  assert.ok(Math.max(...c) >= 0.8 && Math.max(...c) <= 1 && Math.min(...c) <= -0.8 && Math.min(...c) >= -1, `${Math.min(...c)} a ${Math.max(...c)}`);
  for (let i = 0; i <= 5; i++) assert.ok(Math.abs(c[i]) < 0.1, `aos ${i} m: ${c[i]}`); for (let i = 1; i < c.length; i++) assert.ok(Math.abs(c[i] - c[i - 1]) <= 0.03, `dos ${i - 1} aos ${i} m: ${c[i - 1]} -> ${c[i]}`);
  assert.equal(c[0], 0); await p.context().close();
});

test('CA-215: a pista entorta para o lado para o qual o fundo está girando, e sozinha segue o quanto já se desceu', async () => {
  const p = await parada('sitio'), r = await p.evaluate(() => { const l = []; for (let i = 20; i < 700; i += 7) l.push([Descida.curvaEm(i), Descida.camadas(0, i + 1).morros - Descida.camadas(0, i - 1).morros]); return l; });
  let fortes = 0; for (const [curva, gira] of r) if (Math.abs(curva) > 0.2) { fortes++; assert.equal(Math.sign(curva), Math.sign(gira), `curva ${curva}, o fundo gira ${gira}`); } assert.ok(fortes > 40);
  const v = await p.evaluate(async () => { const q = () => new Promise((ok) => requestAnimationFrame(ok)), d = Descida.J.d, l = []; Descida.curvar(null); for (const em of [150, 330, 500]) { d.dist = em; Descida.pinta(0); await q(); l.push([Descida.curva(), Descida.curvaEm(em)]); } return l; });
  for (const [vista, certa] of v) assert.ok(Math.abs(vista - certa) < 1e-6, `${vista} em vez de ${certa}`); await p.context().close();
});

for (const cenario of CENARIOS) test(`CA-216 (${cenario}): nenhuma peça pendurada no chão ficou sem entortar`, async () => {
  const p = await parada(cenario); await tela(p, 1); const fora = await p.evaluate(() => Descida.semCurva()); assert.deepEqual(fora, []); await p.context().close();
});

/* Achados da revisão independente (30/12/2026): a sombra do outro jogador nascia depois do primeiro quadro e ficava sem a curva; e uma peça com poucos pontos
   (o cabo do teleférico, uma caixa de 150 m) ficava reta, porque a curva só move os pontos. CA-216 acima passou a medir as duas coisas. */
const RIVAL = (longe) => { const d = Descida.J.d; d.rival = { dist: d.dist + longe, x: 1.5, y: 0, vel: 14, vx: 0, vy: 0, t: d.t, noAr: false, agachado: false, livreAte: 0, batidas: 0, jogouEm: -9, jogouLado: 1, levouEm: -9 }; };
for (const cenario of CENARIOS) test(`CA-220 (${cenario}): o outro jogador, com a sombra e a seta dele, já aparece entortando`, async () => {
  const p = await parada(cenario); await tela(p, 1); await p.evaluate(RIVAL, 30); await tela(p, 1);
  assert.deepEqual(await p.evaluate(() => Descida.semCurva()), [], 'logo que ele aparece'); await p.evaluate(() => { for (let i = 0; i < 200; i++) Descida.pinta(0); }); await tela(p, 1);
  assert.deepEqual(await p.evaluate(() => Descida.semCurva()), [], 'duzentos quadros depois'); await p.context().close();
});

test('CA-217: as regras do jogo não sabem da curva', () => { assert.doesNotMatch(readFileSync(new URL('../regras.js', import.meta.url), 'utf8'), /curva|entort/i); });
test('nenhum erro de página nas curvas', () => { assert.deepEqual(ERROS, []); });
