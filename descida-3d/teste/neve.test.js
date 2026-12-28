import { foraDoCabo } from '../esqui.js';
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync, readdirSync, statSync } from 'node:fs';
import { RAIO, RAMPA, VAO } from '../regras.js'; import { servir, chromium } from './util.js';
const pasta = new URL('../neve/', import.meta.url).pathname;
test('CA-80: cada obstáculo da neve tem o tamanho da regra', () => {
  const bin = readFileSync(pasta + 'modelos.bin'), tam = bin.readUInt32LE(0), CAB = JSON.parse(bin.subarray(4, 4 + tam)), base = 4 + tam;
  const pontos = (nome) => { const m = CAB[nome]; return Array.from({ length: m.n }, (_, i) => [0, 1, 2].map((j) => bin.readInt16LE(base + m.pos + i * 6 + j * 2) / 32767 * m.escala)); }, caixa = (P) => [0, 1, 2].map((j) => [Math.min(...P.map((p) => p[j])), Math.max(...P.map((p) => p[j]))]);
  const perto = (a, b, folga, o) => assert.ok(Math.abs(a - b) <= folga, `${o}: ${a.toFixed(2)} e a regra diz ${b}`);
  const f = caixa(pontos('feno')); perto(f[0][1], RAIO.cubo * 0.9, 0.12, 'gelo, largura'); perto(f[1][1], 1.2, 0.12, 'gelo, altura'); perto(f[2][1], RAIO.cubo * 0.8, 0.12, 'gelo, fundo');
  const b = caixa(pontos('cupim').filter((p) => p[1] < 0.75)); perto(b[0][1], RAIO.cone, 0.12, 'boneco, raio'); perto(caixa(pontos('cupim'))[1][1], 1.3, 0.16, 'boneco, altura');
  const t = caixa(pontos('tronco').filter((p) => Math.abs(p[2]) < 0.25)); perto(t[1][1], 0.45, 0.12, 'tronco, altura'); perto(t[0][1], 5, 0.12, 'tronco, comprimento');
  const g = caixa(pontos('galho').filter((p) => Math.abs(p[0]) < 4.4)); perto(g[1][0], VAO, 0.08, 'galho, vão'); assert.ok(g[1][0] >= VAO - 0.02, 'nada desce abaixo do vão ' + g[1][0]);
  for (const p of pontos('rampa')) if (Math.abs(p[0]) < RAMPA.meia - 0.3 && p[2] > 0.1 && p[2] < RAMPA.comprida - 0.1 && p[1] > 0.05) perto(p[1], RAMPA.alta * (1 - p[2] / RAMPA.comprida), 0.08, 'face da rampa');
});
test('CA-84 e CA-102: a pasta da neve pesa menos de 1.800 KB', () => { const t = readdirSync(pasta).reduce((a, f) => a + statSync(pasta + f).size, 0); assert.ok(t > 5e5 && t < 1800 * 1024, Math.round(t / 1024) + ' KB'); });

let S, B; const ERROS = [];
test.before(async () => { S = await servir(); B = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] }); }); test.after(async () => { await B.close(); S.close(); });
async function abrir({ nivel = 4, antes, ...o } = {}) { const c = await B.newContext({ viewport: { width: 360, height: 740 }, ...o }), p = await c.newPage(); p.setDefaultTimeout(40000); p.on('pageerror', (e) => ERROS.push(String(e))); await p.route('**/kids/**', (r) => r.abort()); if (antes) await antes(p); await p.goto(`http://localhost:${S.address().port}/FeatureTesting/descida-3d/?nivel=${nivel}`); return p; }
const comeca = async (p) => { await p.click('#btDedo'); await p.waitForFunction(() => Descida.J.rodando && !(Descida.J.contagem > 0) && Descida.J.d.dist > 1); };
const neve = async (o) => { const p = await abrir(o); await p.click('#cenarios [data-cenario=neve]'); return p; };
test('CA-81: a escolha fica guardada, com nome, capa e recorde próprios', async () => {
  const p = await abrir(); const olha = () => p.evaluate(() => [document.querySelector('#cenarios [aria-pressed=true]').dataset.cenario, getComputedStyle(document.getElementById('inicio')).backgroundImage.match(/(\w+)\/capa/)[1], document.getElementById('coisa').textContent.includes('bola de neve'), document.getElementById('recordes').textContent]);
  await p.evaluate(() => { localStorage.setItem('descida3d-recorde', '{"dedo":1230}'); localStorage.setItem('descida3d-recorde-neve', '{"dedo":4560}'); }); await p.reload(); assert.deepEqual(await olha(), ['sitio', 'sitio', false, '👆 1.230']); await p.click('#cenarios [data-cenario=neve]'); assert.deepEqual(await olha(), ['neve', 'neve', true, '👆 4.560']); await p.reload(); assert.deepEqual(await olha(), ['neve', 'neve', true, '👆 4.560']); await p.context().close();
});
test('CA-82: em cada pose ela aparece inteira, esquis no chão, e agachada passa debaixo do galho', async () => {
  for (const viewport of [{ width: 360, height: 740 }, { width: 740, height: 360 }]) {
    const p = await neve({ viewport }); await comeca(p); await p.evaluate(() => { Descida.J.d.semObstaculos = true; });
    const olha = async (nome, noChao = true) => { const r = await p.evaluate(() => ({ ...Descida.naTela(), ...Descida.assento() })); assert.ok(r.esquerda > -1 && r.direita < 1 && r.baixo > -1 && r.cima < 1, nome + JSON.stringify(r)); if (noChao) assert.ok(r.pes > -0.09 && r.pes < 0.09, `${nome}: esquis a ${r.pes} do chão`); return r; };
    assert.ok((await olha('em pé')).cabeca > 1.35); for (const [k, nome] of [['ArrowLeft', 'esquerda'], ['ArrowRight', 'direita'], ['ArrowDown', 'agachada']]) { await p.keyboard.down(k); await p.waitForTimeout(600); const r = await olha(nome); if (nome === 'agachada') assert.ok(r.cabeca < VAO, 'cabeça a ' + r.cabeca); await p.keyboard.up(k); await p.waitForTimeout(500); }
    await p.keyboard.press('ArrowUp'); await p.waitForFunction(() => Descida.J.d.y > 0.8); await olha('pulo', false); await p.context().close();
  }
});
test('CA-82: virando, os dois esquis ficam no chão, e agachada o capacete cabe debaixo do galho', async () => {
  const p = await neve(); await comeca(p); await p.evaluate(() => { Descida.J.d.semObstaculos = true; });
  const junta = () => p.evaluate(async () => { const l = []; for (let i = 0; i < 9; i++) { await new Promise(requestAnimationFrame); l.push({ ...Descida.assento(), z: Math.abs(Descida.J.d.vx) }); } return l; });
  let virou = 0; const confere = (l, nome, agachada) => { for (const r of l) { virou = Math.max(virou, r.z); for (const y of r.esquis) assert.ok(y > -0.05 && y < 0.075, `${nome}: esqui a ${y.toFixed(3)} do chão`); if (agachada) assert.ok(r.topo < VAO, `${nome}: capacete a ${r.topo.toFixed(3)}`); } };
  for (const k of ['ArrowLeft', 'ArrowRight']) { await p.keyboard.down(k); confere(await junta(), k); await p.keyboard.up(k); }
  assert.ok(virou > 3, 'não virou: ' + virou); await p.keyboard.down('ArrowDown'); await p.waitForTimeout(700); confere(await junta(), 'agachada', true);
  for (const k of ['ArrowLeft', 'ArrowRight']) { await p.keyboard.down(k); confere(await junta(), 'agachada ' + k, true); await p.keyboard.up(k); } await p.context().close();
});
test('CA-83: nenhum pinheiro nasce no caminho das cadeirinhas', () => {
  for (const larg of [7, 10, 14]) for (let f = 5; f < 16; f += 0.1) { const x = foraDoCabo(-(larg / 2 + f), larg); assert.ok(Math.abs(-x - larg / 2 - 12.5) >= 4.8 - 1e-9, `pista ${larg}, árvore a ${f}: ficou a ${x}`); assert.ok(x < -(larg / 2 + 4)); assert.equal(foraDoCabo(-x, larg), -x); }
});
test('CA-83: na neve se joga bola de neve; na grama, tomate', async () => {
  const p = await neve(); await comeca(p); assert.match(await p.textContent('#btJoga'), /❄️\s*5/); await p.evaluate(() => { window.OUVI = []; Descida.escuta((x) => OUVI.push(x)); const d = Descida.J.d; for (let i = 3; ; i++) { const f = Descida.fileira(i); if (f.tipo === 'desvio' && !f.muro && f.itens.length) { d.dist = f.z - 20; d.proxima = i; d.x = f.itens[0].x; break; } } });
  await p.click('#btJoga'); await p.waitForFunction(() => Descida.J.d.quebras.length === 1); assert.match(await p.textContent('#btJoga'), /❄️\s*4/); assert.ok((await p.evaluate(() => OUVI)).includes('gelo')); await p.click('#sair'); await p.click('#cenarios [data-cenario=sitio]'); await comeca(p); assert.match(await p.textContent('#btJoga'), /🍅\s*5/); await p.context().close();
});
test('CA-84: poucos desenhos e triângulos no trecho mais cheio da neve', async () => {
  const p = await neve(); await comeca(p); let maior = [0, 0];
  for (const m of [60, 120, 240, 420, 560, 700, 820, 960]) { await p.evaluate((x) => { Descida.J.d.dist = x; Descida.J.d.livreAte = 1e9; Descida.nitidez(1); }, m); await p.waitForFunction((x) => { if (Descida.enfeites().sombra) return Descida.J.d.dist > x + 0.5; Descida.nitidez(1); Descida.J.d.dist = x; return false; }, m, { polling: 'raf' }); const r = await p.evaluate(() => [Descida.desenhos(), Descida.triangulos()]); maior = maior.map((v, i) => Math.max(v, r[i])); }
  assert.ok(maior[0] < 40 && maior[1] < 300000, JSON.stringify(maior)); console.log('desenhos e triângulos na neve:', maior.join(' e ')); await p.context().close();
});
test('CA-85: só o cenário escolhido é baixado', async () => {
  for (const [um, outro] of [['sitio', 'neve'], ['neve', 'sitio']]) { const l = [], p = await abrir({ antes: (q) => q.addInitScript((c) => localStorage.setItem('descida3d-cenario', JSON.stringify(c)), um) }); p.on('request', (r) => l.push(r.url())); await p.reload(); await comeca(p); assert.ok(l.some((u) => u.includes(`/${um}/modelos.bin`))); assert.deepEqual(l.filter((u) => u.includes(`/${outro}/`)), []); await p.context().close(); }
});
test('CA-86: o recorde de um cenário não apaga o do outro', async () => {
  const p = await neve(); await p.evaluate(() => localStorage.setItem('descida3d-recorde', '{"dedo":50}')); await comeca(p); await p.evaluate(() => { Descida.J.d.pontos = 777; Descida.J.d.t = 59.9; }); await p.waitForSelector('#fim.on'); assert.deepEqual(await p.evaluate(() => [localStorage.getItem('descida3d-recorde'), JSON.parse(localStorage.getItem('descida3d-recorde-neve')).dedo >= 777]), ['{"dedo":50}', true]); await p.context().close();
});
test('nenhum erro de página na neve', () => assert.deepEqual(ERROS, []));
