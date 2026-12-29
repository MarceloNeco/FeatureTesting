import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync, readdirSync, statSync } from 'node:fs';
import { RAIO, RAMPA, VAO, FAIXAS, medidor } from '../regras.js'; import { servir, chromium } from './util.js';
const pasta = new URL('../sitio/', import.meta.url).pathname, bin = readFileSync(pasta + 'modelos.bin'), tam = bin.readUInt32LE(0), CAB = JSON.parse(bin.subarray(4, 4 + tam)), base = 4 + tam;
const pontos = (nome) => { const m = CAB[nome]; return Array.from({ length: m.n }, (_, i) => [0, 1, 2].map((j) => bin.readInt16LE(base + m.pos + i * 6 + j * 2) / 32767 * m.escala)); };
const caixa = (P) => [0, 1, 2].map((j) => [Math.min(...P.map((p) => p[j])), Math.max(...P.map((p) => p[j]))]);
const perto = (a, b, folga, o) => assert.ok(Math.abs(a - b) <= folga, `${o}: ${a.toFixed(2)} e a regra diz ${b}`);
test('CA-50: cada obstáculo tem o tamanho da regra', () => {
  const f = caixa(pontos('feno')); perto(f[0][1], RAIO.cubo * 0.9, 0.12, 'feno, metade da largura'); perto(f[1][1], 1.2, 0.12, 'feno, altura'); perto(f[2][1], RAIO.cubo * 0.8, 0.12, 'feno, metade do fundo');
  const c = pontos('cupim').filter((p) => p[1] > 0.3), k = caixa(c); perto(Math.max(-k[0][0], k[0][1]), RAIO.cone, 0.12, 'cupinzeiro, raio'); perto(k[1][1], 1.3, 0.12, 'cupinzeiro, altura');
  const t = caixa(pontos('tronco').filter((p) => Math.abs(p[2]) < 0.25)); perto(t[1][1], 0.45, 0.12, 'tronco, altura'); perto(t[0][1], 5, 0.12, 'tronco, metade do comprimento');
  const g = pontos('galho').filter((p) => Math.abs(p[0]) < 5); perto(caixa(g)[1][0], VAO, 0.08, 'galho, vão'); assert.ok(caixa(g)[1][0] >= VAO - 0.02, 'nada do galho desce abaixo do vão');
  for (const p of pontos('rampa')) if (Math.abs(p[0]) < RAMPA.meia - 0.3 && p[2] > 0.1 && p[2] < RAMPA.comprida - 0.1 && p[1] > 0.05) perto(p[1], RAMPA.alta * (1 - p[2] / RAMPA.comprida), 0.08, 'face da rampa');
});
test('CA-51: a menina é uma peça só, e nenhum ponto fica sem osso', () => {
  const m = CAB.menina, idx = Array.from({ length: m.i }, (_, i) => bin.readUInt16LE(base + m.idx + i * 2)), pai = Array.from({ length: m.n }, (_, i) => i), raiz = (i) => { while (pai[i] !== i) i = pai[i] = pai[pai[i]]; return i; };
  for (let i = 0; i < idx.length; i += 3) { pai[raiz(idx[i])] = raiz(idx[i + 1]); pai[raiz(idx[i])] = raiz(idx[i + 2]); }
  assert.equal(new Set(idx.map(raiz)).size, 1); for (let i = 0; i < m.n; i++) { let s = 0; for (let j = 0; j < 4; j++) { s += bin[base + m.pes + i * 4 + j]; assert.ok(bin[base + m.oss + i * 4 + j] < m.ossos.length); } assert.equal(s, 255); }
});
test('CA-53 e CA-59: o cenário pesa menos de 1.100 KB', () => { const t = readdirSync(pasta).reduce((a, f) => a + statSync(pasta + f).size, 0); assert.ok(t < 1100 * 1024, Math.round(t / 1024) + ' KB'); });

let S, B; const ERROS = [];
test.before(async () => { S = await servir(); B = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] }); }); test.after(async () => { await B.close(); S.close(); });
async function abrir({ nivel = 4, ...o } = {}) { const c = await B.newContext({ viewport: { width: 360, height: 740 }, ...o }), p = await c.newPage(); p.on('pageerror', (e) => ERROS.push(String(e))); if (o.antes) await o.antes(p); await p.goto(`http://localhost:${S.address().port}/FeatureTesting/descida-3d/?nivel=${nivel}`); return p; }
const comeca = async (p) => { await p.click('#btDedo'); await p.waitForFunction(() => Descida.J.rodando && !(Descida.J.contagem > 0) && Descida.J.d.dist > 1, null, { timeout: 15000 }); };
test('CA-51: em cada pose ela continua sentada no papelão e inteira na tela', async () => {
  const p = await abrir(); await comeca(p); await p.evaluate(() => { Descida.J.d.semObstaculos = true; });
  const olha = async (nome) => { const r = await p.evaluate(() => ({ ...Descida.naTela(), ...Descida.assento() })); assert.ok(Math.abs(r.folga) < 0.05, `${nome}: folga entre ela e o papelão ${r.folga}`); assert.ok(r.pes > -0.06, `${nome}: afundou no papelão ${r.pes}`); assert.ok(r.esquerda > -1 && r.direita < 1 && r.baixo > -1 && r.cima < 1, nome + JSON.stringify(r)); };
  await olha('base'); for (const [k, nome] of [['ArrowLeft', 'esquerda'], ['ArrowRight', 'direita'], ['ArrowDown', 'agachada']]) { await p.keyboard.down(k); await p.waitForTimeout(600); await olha(nome); await p.keyboard.up(k); await p.waitForTimeout(500); }
  await p.keyboard.press('ArrowUp'); await p.waitForFunction(() => Descida.J.d.y > 0.8); await olha('pulo'); await p.context().close();
});
test('CA-52: poucos desenhos e triângulos no trecho mais cheio da pista', async () => {
  const p = await abrir(); await comeca(p); let maior = [0, 0];
  for (const m of [120, 420, 560, 700, 820]) { await p.evaluate((x) => { Descida.J.d.dist = x; Descida.J.d.livreAte = 1e9; Descida.nitidez(1); }, m); await p.waitForFunction((x) => { if (Descida.enfeites().sombra) return Descida.J.d.dist > x + 0.5; Descida.nitidez(1); Descida.J.d.dist = x; return false; }, m, { polling: 'raf', timeout: 8000 }); const r = await p.evaluate(() => [Descida.desenhos(), Descida.triangulos()]); maior = maior.map((v, i) => Math.max(v, r[i])); }
  assert.ok(maior[0] < 40 && maior[1] < 300000, JSON.stringify(maior)); console.log('desenhos e triângulos:', maior.join(' e ')); await p.context().close();
});
test('CA-54: no aparelho lento saem a sombra e metade da grama', async () => {
  const p = await abrir({ nivel: 1 }); await comeca(p); const antes = await p.evaluate(() => { Descida.nitidez(1); return Descida.enfeites(); }); assert.ok(antes.sombra && antes.grama > 500);
  await p.evaluate(() => Descida.nitidez(3)); await p.waitForTimeout(300); const d = await p.evaluate(() => Descida.enfeites()); assert.equal(d.sombra, false); assert.ok(d.grama <= antes.grama / 2 + 1); const tri = (n) => p.evaluate(async (n) => { let t = 0; for (let i = 0; i < 3; i++) { Descida.nitidez(n); await new Promise(requestAnimationFrame); t = Descida.triangulos(); } return t; }, n), cheio = await tri(1), leve = await tri(4); assert.ok(leve < cheio / 2, cheio + ' e ' + leve); assert.ok(await p.evaluate(() => Descida.J.rodando)); await p.context().close();
});
test('CA-56: se o cenário não chega, aparece o recado e dá para tentar de novo', async () => {
  let corta = true; const p = await abrir({ antes: (q) => q.route('**/modelos.bin', (t) => (corta ? t.abort() : t.continue())) });
  await p.click('#btDedo'); await p.waitForFunction(() => document.getElementById('erroInicio').textContent.length > 10, null, { timeout: 8000 }); corta = false; await comeca(p); await p.context().close();
});
test('CA-56: com qualquer arquivo do cenário faltando o recado é em português; e enquanto baixa há tela e botão de voltar', async () => {
  for (const f of ['mata.webp', 'nuvens.webp']) { const p = await abrir({ antes: (q) => q.route('**/' + f, (t) => t.abort()) }); await p.click('#btDedo'); await p.waitForFunction(() => document.getElementById('erroInicio').textContent.length > 10, null, { timeout: 8000 }); assert.match(await p.textContent('#erroInicio'), /cenário não chegou/); await p.context().close(); }
  let solta; const espera = new Promise((ok) => { solta = ok; }), p = await abrir({ antes: (q) => q.route('**/modelos.bin', async (t) => { await espera; await t.continue().catch(() => {}); }) });
  await p.click('#btDedo'); await p.waitForTimeout(500); assert.match(await p.textContent('#posTitulo'), /Carregando/); assert.ok(await p.isVisible('#posTitulo')); await p.click('#btCancelar'); assert.ok(await p.isVisible('#btDedo')); solta(); await p.waitForTimeout(500);
  assert.equal(await p.evaluate(() => Descida.J.rodando), false, 'cancelado não começa sozinho'); await comeca(p); await p.context().close();
});
test('deitado, o aviso fica no alto, sem tapar o obstáculo nem os pontos', async () => {
  for (const viewport of [{ width: 740, height: 360 }, { width: 568, height: 320 }]) { const p = await abrir({ viewport }); await comeca(p);
    const r = await p.evaluate(() => { Descida.J.rodando = false; document.getElementById('dica').textContent = '⬇ AGACHE!'; document.getElementById('dica').classList.add('on'); document.getElementById('hudPontos').textContent = '3.160'; const c = (id) => { const g = document.createRange(); g.selectNodeContents(document.getElementById(id)); const b = g.getBoundingClientRect(); return [b.left, b.right, b.top, b.bottom]; }; return { dica: c('dica'), pontos: c('hudPontos'), vezes: c('hudVezes') }; });
    assert.ok(r.dica[3] < 62, JSON.stringify(r)); assert.ok(r.pontos[1] < r.dica[0] && r.dica[1] < r.vezes[0], JSON.stringify(r)); await p.context().close(); }
});
test('CA-51: com a câmera no mais perto, no alto da rampa ela aparece inteira', async () => {
  for (const viewport of [{ width: 740, height: 360 }, { width: 360, height: 740 }]) { const p = await abrir({ viewport }); await comeca(p); await p.evaluate((c) => { Descida.aj.camera = c; const d = Descida.J.d; d.semObstaculos = true; Object.assign(d, { x: 0, y: 0.9, vy: 5.4, noAr: true }); }, FAIXAS.camera[0]);
    let noAr = 0; for (let i = 0; i < 14; i++) { const r = await p.evaluate(() => Object.assign(Descida.naTela(), { ar: Descida.J.d.noAr })); if (!r.ar) break; noAr++; assert.ok(r.esquerda > -1 && r.direita < 1 && r.baixo > -1 && r.cima < 1, JSON.stringify([viewport, r])); await p.waitForTimeout(60); } assert.ok(noAr >= 5, 'só ' + noAr + ' olhadas no ar');   // o jogo anda no tempo do relógio (RN-110): o voo dura menos de 1 s
    await p.context().close(); }
});
test('RN-27: no sítio as três pipas estão no céu', async () => { const p = await abrir({ nivel: 1 }); await comeca(p); assert.equal(await p.evaluate(() => Descida.enfeites().pipas), 3); await p.context().close(); });
test('RN-24: depois de aliviar o desenho, só os quadros novos contam', () => {
  const m = medidor(); let t = 0; for (let i = 0; i < 80; i++) m.quadro(t += 50); assert.equal(m.recentes().quadros, 20); m.marcar(); assert.equal(m.recentes(), null, 'sem quadros novos, não decide'); for (let i = 0; i < 31; i++) m.quadro(t += 32); assert.ok(m.recentes().quadros >= 28);
});
test('a entrada tem só os botões de jogar, e cabe inteira em tela deitada com a ajuda aberta', async () => {
  const p = await abrir({ viewport: { width: 568, height: 280 } }); assert.equal(await p.isVisible('#btMedir'), false); await p.click('#inicio summary'); await p.evaluate(() => { document.getElementById('inicio').scrollTop = 0; });
  assert.ok(await p.evaluate(() => document.querySelector('#inicio h1').getBoundingClientRect().top >= 0)); await p.context().close();
});
test('nenhum erro de página', () => assert.deepEqual(ERROS, []));
