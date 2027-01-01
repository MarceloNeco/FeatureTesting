// As peças da chapada, o primeiro lugar da descida de bicicleta (FICHA-CAMADA-11.md, fatia 1): CA-170 no jogo de desenhos da terra e, do CA-177, os desenhos e triângulos por quadro.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync, statSync } from 'node:fs';
import { RAIO, RAMPA, VAO } from '../regras.js'; import { servir, chromium } from './util.js';
const pasta = new URL('../bicicleta/', import.meta.url).pathname, OBSTACULOS = ['feno', 'cupim', 'tronco', 'galho', 'rampa'], BEIRA = ['mangueira', 'jacaranda', 'moita', 'cerca', 'pedra', 'vaca', 'cadeira', 'poste', 'casa'];
/** Abre um pacote de modelos: para cada peça, os pontos [x, y, z], as cores [r, g, b] de 0 a 1 e quanto ela pesa no arquivo. */
function pacote(arquivo) {
  const bin = readFileSync(arquivo), tam = bin.readUInt32LE(0), CAB = JSON.parse(bin.subarray(4, 4 + tam)), base = 4 + tam, q4 = (n) => Math.ceil(n / 4) * 4, r = {};
  for (const nome in CAB) { const m = CAB[nome]; r[nome] = { pontos: Array.from({ length: m.n }, (_, i) => [0, 1, 2].map((j) => bin.readInt16LE(base + m.pos + i * 6 + j * 2) / 32767 * m.escala)), cores: Array.from({ length: m.n }, (_, i) => [0, 1, 2].map((j) => (bin[base + m.cor + i * 3 + j] / 255) ** 2)), bruto: bin.subarray(base + m.pos, base + m.pos + m.n * 6), peso: q4(m.n * 6) + 2 * q4(m.n * 3) + q4(m.i * 2) + (m.uv != null ? q4(m.n * 4) : 0) + (m.ossos ? 2 * q4(m.n * 4) : 0) }; }
  return r;
}
const caixa = (P) => [0, 1, 2].map((j) => [Math.min(...P.map((p) => p[j])), Math.max(...P.map((p) => p[j]))]), perto = (a, b, folga, o) => assert.ok(Math.abs(a - b) <= folga, `${o}: ${a.toFixed(2)} e a regra diz ${b}`);
const parte = (m, f) => m.cores.filter(f).length / m.cores.length, verde = ([r, g, b]) => g > r * 1.15 && g > b * 1.15, terroso = ([r, g, b]) => r >= g && g >= b;

test('CA-170: cada obstáculo da terra tem o tamanho da regra', () => {
  const T = pacote(pasta + 'modelos.bin'); for (const n of ['menina', ...OBSTACULOS, 'estrela', ...BEIRA]) assert.ok(T[n], 'falta o modelo ' + n);
  const f = caixa(T.feno.pontos); perto(Math.max(-f[0][0], f[0][1]), RAIO.cubo * 0.9, 0.12, 'pedras, metade da largura'); perto(f[1][1], 1.2, 0.12, 'pedras, altura'); assert.ok(Math.max(-f[2][0], f[2][1]) < RAIO.cubo, 'pedras, metade do fundo ' + f[2]);
  const c = caixa(T.cupim.pontos); perto(Math.max(-c[0][0], c[0][1], -c[2][0], c[2][1]), RAIO.cone, 0.12, 'cupinzeiro, raio'); perto(c[1][1], 1.2, 0.12, 'cupinzeiro, altura');
  const t = caixa(T.tronco.pontos.filter((p) => Math.abs(p[0]) < 4)); perto(t[1][1], 0.45, 0.12, 'tronco, altura'); perto(caixa(T.tronco.pontos)[0][1], 5, 0.15, 'tronco, metade do comprimento'); perto(-caixa(T.tronco.pontos)[0][0], 5, 0.15, 'tronco, a outra metade');
  const g = caixa(T.galho.pontos.filter((p) => Math.abs(p[0]) < 4.4)); perto(g[1][0], VAO, 0.08, 'cipó, vão'); assert.ok(g[1][0] >= VAO - 0.02, 'nada do cipó desce abaixo do vão ' + g[1][0]);
  for (const p of T.rampa.pontos) if (Math.abs(p[0]) < RAMPA.meia - 0.3 && p[2] > 0.1 && p[2] < RAMPA.comprida - 0.1 && p[1] > 0.05) perto(p[1], RAMPA.alta * (1 - p[2] / RAMPA.comprida), 0.08, 'face da rampa');
  perto(Math.max(...T.rampa.pontos.filter((p) => Math.abs(p[2]) < 0.05).map((p) => p[1])), RAMPA.alta, 0.06, 'borda da rampa');
});
test('CA-170: os obstáculos da terra são os da tabela (pedras, cupinzeiro, tronco com musgo, cipó com folhas, monte de terra com tábuas)', () => {
  const T = pacote(pasta + 'modelos.bin');
  assert.ok(parte(T.feno, terroso) > 0.97, 'as pedras empilhadas são todas cor de pedra: ' + parte(T.feno, terroso).toFixed(2));
  assert.ok(parte(T.cupim, ([r, g, b]) => r > b * 1.5) > 0.8, 'o cupinzeiro é de terra vermelha: ' + parte(T.cupim, ([r, g, b]) => r > b * 1.5).toFixed(2));
  assert.ok(parte(T.tronco, verde) > 0.05 && parte(T.tronco, terroso) > 0.5, `o tronco caído tem casca e musgo: ${parte(T.tronco, terroso).toFixed(2)} de casca, ${parte(T.tronco, verde).toFixed(2)} de verde`);
  const meio = { cores: T.galho.cores.filter((_, i) => Math.abs(T.galho.pontos[i][0]) < 4.4) }; assert.ok(parte(meio, verde) > 0.2, 'o cipó tem folhas penduradas: ' + parte(meio, verde).toFixed(2));
  for (const l of [-1, 1]) { const pe = T.galho.pontos.filter((p) => p[0] * l > 4.6); assert.ok(pe.length && caixa(pe)[1][0] < 0.1 && caixa(pe)[1][1] > 2.5, 'o cipó vai de uma árvore à outra: falta a do lado ' + l); }
  assert.ok(caixa(T.rampa.pontos.filter((p) => p[1] < 0.1))[0][1] > RAMPA.meia + 0.2, 'o monte de terra se espalha para os lados das tábuas');
});
test('fatia 1: as peças da chapada são desenhos próprios, não as da ladeira de skate', () => {
  const T = pacote(pasta + 'modelos.bin'), S = pacote(new URL('../skate/modelos.bin', import.meta.url).pathname);
  for (const n of [...OBSTACULOS, ...BEIRA]) assert.ok(!T[n].bruto.equals(S[n].bruto), `a peça "${n}" ainda é a da rua`);
});
// O teto de 2.400 KB do CA-177 é para os quatro lugares; à chapada (com os obstáculos da terra e a capa, que servem a todos) cabe esta parte.
test('CA-177 (peso, a parte da fatia 1): as peças e as imagens da chapada cabem na sua parte dos 2.400 KB', () => {
  const T = pacote(pasta + 'modelos.bin'), pecas = Object.keys(T).filter((n) => n !== 'menina' && !n.includes('@')).reduce((a, n) => a + T[n].peso, 0); assert.ok(pecas < 350 * 1024, 'peças: ' + Math.round(pecas / 1024) + ' KB');
  for (const [nome, teto] of [['mata', 150], ['morros', 40], ['nuvens', 45], ['chao', 30], ['capa', 60]]) { const kb = statSync(pasta + nome + '.webp').size / 1024; assert.ok(kb > 3 && kb <= teto, `${nome}.webp: ${kb.toFixed(0)} KB, o teto é ${teto}`); }
});

let S, B; const ERROS = [];
test.before(async () => { S = await servir(); B = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] }); }); test.after(async () => { await B.close(); S.close(); });
async function bicicleta() { const c = await B.newContext({ viewport: { width: 360, height: 740 } }), p = await c.newPage(); p.setDefaultTimeout(40000); p.on('pageerror', (e) => ERROS.push(String(e))); await p.route('**/kids/**', (r) => r.abort()); await p.goto(`http://localhost:${S.address().port}/FeatureTesting/descida-3d/?bicicleta&nivel=4`); await p.click('#cenarios [data-cenario=bicicleta]'); await p.click('#btDedo'); await p.waitForFunction(() => Descida.J.rodando && !(Descida.J.contagem > 0) && Descida.J.d.dist > 1); return p; }
test('CA-177 (por quadro): até 40 desenhos e 300 mil triângulos no trecho mais cheio da chapada', async () => {
  const p = await bicicleta(); let maior = [0, 0];
  for (const m of [60, 120, 240, 420, 560, 700, 820, 960]) { await p.evaluate((x) => { Descida.J.d.dist = x; Descida.J.d.livreAte = 1e9; Descida.nitidez(1); }, m); await p.waitForFunction((x) => { if (Descida.enfeites().sombra) return Descida.J.d.dist > x + 0.5; Descida.nitidez(1); Descida.J.d.dist = x; return false; }, m, { polling: 'raf' }); const r = await p.evaluate(() => [Descida.desenhos(), Descida.triangulos()]); maior = maior.map((v, i) => Math.max(v, r[i])); }
  assert.ok(maior[0] <= 40 && maior[1] <= 300000, JSON.stringify(maior)); console.log('desenhos e triângulos na chapada:', maior.join(' e ')); await p.context().close();
});
test('FICHA-CAMADA-14: nenhuma peça da chapada fica reta quando a trilha entorta', async () => {
  const p = await bicicleta(); await p.evaluate(async () => { const d = Descida.J.d; Descida.J.rodando = false; d.dist = 200; d.x = 0; d.y = 0; Descida.curvar(1); Descida.pinta(0); await new Promise((ok) => { let n = 3; const q = () => (n-- ? requestAnimationFrame(q) : ok()); q(); }); });
  assert.deepEqual((await p.evaluate(() => Descida.semCurva())).filter((x) => /^reta por/.test(x)), []); await p.context().close();
});
test('nenhum erro de página na chapada', () => assert.deepEqual(ERROS, []));
