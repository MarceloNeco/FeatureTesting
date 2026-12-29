import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync, readdirSync, statSync } from 'node:fs';
import { RAIO, RAMPA, VAO } from '../regras.js'; import { servir, chromium } from './util.js';
const pasta = new URL('../skate/', import.meta.url).pathname;
test('CA-135: cada obstáculo da rua tem o tamanho da regra', () => {
  const bin = readFileSync(pasta + 'modelos.bin'), tam = bin.readUInt32LE(0), CAB = JSON.parse(bin.subarray(4, 4 + tam)), base = 4 + tam;
  const pontos = (nome) => { const m = CAB[nome]; return Array.from({ length: m.n }, (_, i) => [0, 1, 2].map((j) => bin.readInt16LE(base + m.pos + i * 6 + j * 2) / 32767 * m.escala)); }, caixa = (P) => [0, 1, 2].map((j) => [Math.min(...P.map((p) => p[j])), Math.max(...P.map((p) => p[j]))]);
  const perto = (a, b, folga, o) => assert.ok(Math.abs(a - b) <= folga, `${o}: ${a.toFixed(2)} e a regra diz ${b}`);
  for (const n of ['menina', 'feno', 'cupim', 'tronco', 'galho', 'rampa', 'estrela', 'mangueira', 'jacaranda', 'moita', 'cerca', 'pedra', 'vaca', 'casa', 'poste']) assert.ok(CAB[n], 'falta o modelo ' + n);
  const f = caixa(pontos('feno')); perto(f[0][1], RAIO.cubo * 0.9, 0.12, 'caixotes, largura'); perto(f[1][1], 1.2, 0.15, 'caixotes, altura'); assert.ok(f[2][1] < RAIO.cubo, 'caixotes, fundo ' + f[2][1]);
  const b = caixa(pontos('cupim')); perto(b[0][1], RAIO.cone, 0.12, 'cone, raio'); perto(b[1][1], 1.2, 0.2, 'cone, altura');
  const t = caixa(pontos('tronco').filter((p) => Math.abs(p[0]) < 4)); perto(t[1][1], 0.45, 0.12, 'cavalete, altura'); perto(caixa(pontos('tronco'))[0][1], 5, 0.15, 'cavalete, comprimento');
  const g = caixa(pontos('galho').filter((p) => Math.abs(p[0]) < 4.4)); perto(g[1][0], VAO, 0.08, 'varal, vão'); assert.ok(g[1][0] >= VAO - 0.02, 'nada desce abaixo do vão ' + g[1][0]);
  for (const p of pontos('rampa')) if (Math.abs(p[0]) < RAMPA.meia - 0.3 && p[2] > 0.1 && p[2] < RAMPA.comprida - 0.1 && p[1] > 0.05) perto(p[1], RAMPA.alta * (1 - p[2] / RAMPA.comprida), 0.08, 'face da rampa');
});
test('CA-138: a pasta do skate pesa menos de 1.900 KB', () => { const t = readdirSync(pasta).reduce((a, f) => a + statSync(pasta + f).size, 0); assert.ok(t > 5e5 && t < 1900 * 1024, Math.round(t / 1024) + ' KB'); });

let S, B; const ERROS = [];
test.before(async () => { S = await servir(); B = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] }); }); test.after(async () => { await B.close(); S.close(); });
async function abrir({ nivel = 4, antes, ...o } = {}) { const c = await B.newContext({ viewport: { width: 360, height: 740 }, ...o }), p = await c.newPage(); p.setDefaultTimeout(40000); p.on('pageerror', (e) => ERROS.push(String(e))); await p.route('**/kids/**', (r) => r.abort()); if (antes) await antes(p); await p.goto(`http://localhost:${S.address().port}/FeatureTesting/descida-3d/?nivel=${nivel}`); return p; }
const comeca = async (p) => { await p.click('#btDedo'); await p.waitForFunction(() => Descida.J.rodando && !(Descida.J.contagem > 0) && Descida.J.d.dist > 1); };
const skate = async (o) => { const p = await abrir(o); await p.click('#cenarios [data-cenario=skate]'); return p; };
test('RN-90: a terceira escolha existe nas duas telas, tem nome e troca a capa, a coisa e o recorde', async () => {
  const p = await abrir(); for (const onde of ['#cenarios', '#cenariosTV']) assert.match(await p.textContent(onde + ' [data-cenario=skate]'), /🛹\s*Skate na ladeira/);
  const olha = () => p.evaluate(() => [document.querySelector('#cenarios [aria-pressed=true]').dataset.cenario, getComputedStyle(document.getElementById('inicio')).backgroundImage.match(/(\w+)\/capa/)[1], document.getElementById('coisa').textContent, document.getElementById('recordes').textContent]);
  await p.evaluate(() => { localStorage.setItem('descida3d-recorde', '{"dedo":1230}'); localStorage.setItem('descida3d-recorde-skate', '{"dedo":7890}'); }); await p.reload(); await p.click('#cenarios [data-cenario=skate]');
  assert.deepEqual(await olha(), ['skate', 'skate', "um balão d'água", '👆 7.890']); await p.reload(); assert.equal((await olha())[0], 'skate'); await p.context().close();
});
test('CA-136 e CA-137: em cada pose ela aparece inteira, de rodas no chão e pés na prancha; agachada cabe debaixo do varal', async () => {
  for (const viewport of [{ width: 360, height: 740 }, { width: 740, height: 360 }]) {
    const p = await skate({ viewport }); await comeca(p); await p.evaluate(() => { Descida.J.d.semObstaculos = true; });
    const olha = async (nome, noChao = true) => { const r = await p.evaluate(() => ({ ...Descida.naTela(), ...Descida.assento() })); assert.ok(r.esquerda > -1 && r.direita < 1 && r.baixo > -1 && r.cima < 1, nome + JSON.stringify(r));
      if (noChao) assert.ok(r.rodas > -0.06 && r.rodas < 0.08, `${nome}: rodas a ${r.rodas} do chão`); for (const y of r.solas) assert.ok(y > -0.035 && y < 0.05, `${nome}: pé a ${y.toFixed(3)} da prancha`); for (const f of r.fora) assert.ok(f < 0.03, `${nome}: pé ${f.toFixed(3)} m para fora da prancha`); return r; };
    assert.ok((await olha('em pé')).topo > 1.3); for (const [k, nome] of [['ArrowLeft', 'esquerda'], ['ArrowRight', 'direita'], ['ArrowDown', 'agachada']]) { await p.keyboard.down(k); await p.waitForTimeout(600); const r = await olha(nome); if (nome === 'agachada') assert.ok(r.topo < VAO, 'capacete a ' + r.topo); await p.keyboard.up(k); await p.waitForTimeout(500); }
    await p.keyboard.press('ArrowUp'); await p.waitForFunction(() => Descida.J.d.y > 0.8); const ar = await olha('pulo', false); assert.ok(ar.rodas > 0.6, 'o skate não subiu com ela: ' + ar.rodas);
    await p.waitForFunction(() => !Descida.J.d.noAr); await p.evaluate(() => { const d = Descida.J.d; d.batidas = 1; d.livreAte = d.t + 1; }); await p.waitForTimeout(300); await olha('tonta'); await p.context().close();
  }
});
test('RN-94: a rua tem casas dos dois lados, bandeirinhas e pintura no asfalto', async () => {
  const p = await skate({ nivel: 1 }); await comeca(p); const r = await p.evaluate(() => Descida.enfeites().rua); assert.ok(r.casas >= 16 && r.esquerda >= 6 && r.direita >= 6, JSON.stringify(r)); assert.ok(r.bandeiras >= 3 && r.pinturas >= 10, JSON.stringify(r)); await p.context().close();
});
test("CA-140: na rua se joga balão d'água", async () => {
  const p = await skate(); await comeca(p); assert.match(await p.textContent('#btJoga'), /🎈\s*5/); await p.evaluate(() => { window.OUVI = []; Descida.escuta((x) => OUVI.push(x)); const d = Descida.J.d; for (let i = 3; ; i++) { const f = Descida.fileira(i); if (f.tipo === 'desvio' && !f.muro && f.itens.length) { d.dist = f.z - 20; d.proxima = i; d.x = f.itens[0].x; break; } } });
  await p.click('#btJoga'); await p.waitForFunction(() => Descida.J.d.quebras.length === 1); assert.match(await p.textContent('#btJoga'), /🎈\s*4/); assert.ok((await p.evaluate(() => OUVI)).includes('agua')); await p.context().close();
});
test('RN-95: os sons da rua existem (roda no asfalto e água)', () => { const l = JSON.parse(readFileSync(new URL('../sons/sons.json', import.meta.url))).sons; assert.ok(l.asfalto && l.asfalto.laco && l.agua); for (const id of ['asfalto', 'agua']) for (const a of l[id].arquivos) assert.ok(statSync(new URL('../sons/' + a, import.meta.url)).size > 2000); });
test('CA-138: poucos desenhos e triângulos no trecho mais cheio da rua', async () => {
  const p = await skate(); await comeca(p); let maior = [0, 0];
  for (const m of [60, 120, 240, 420, 560, 700, 820, 960]) { await p.evaluate((x) => { Descida.J.d.dist = x; Descida.J.d.livreAte = 1e9; Descida.nitidez(1); }, m); await p.waitForFunction((x) => { if (Descida.enfeites().sombra) return Descida.J.d.dist > x + 0.5; Descida.nitidez(1); Descida.J.d.dist = x; return false; }, m, { polling: 'raf' }); const r = await p.evaluate(() => [Descida.desenhos(), Descida.triangulos()]); maior = maior.map((v, i) => Math.max(v, r[i])); }
  assert.ok(maior[0] < 40 && maior[1] < 300000, JSON.stringify(maior)); console.log('desenhos e triângulos na rua:', maior.join(' e ')); await p.context().close();
});
test('CA-139: só o cenário escolhido é baixado', async () => {
  for (const [um, outros] of [['skate', ['sitio', 'neve']], ['sitio', ['skate']], ['neve', ['skate']]]) { const l = [], p = await abrir({ antes: (q) => q.addInitScript((c) => localStorage.setItem('descida3d-cenario', JSON.stringify(c)), um) }); p.on('request', (r) => l.push(r.url())); await p.reload(); await comeca(p); assert.ok(l.some((u) => u.includes(`/${um}/modelos.bin`))); for (const o of outros) assert.deepEqual(l.filter((u) => u.includes(`/${o}/`)), []); await p.context().close(); }
});
test('CA-142: o recorde do skate não mexe nos outros dois', async () => {
  const p = await skate(); await p.evaluate(() => { localStorage.setItem('descida3d-recorde', '{"dedo":50}'); localStorage.setItem('descida3d-recorde-neve', '{"dedo":60}'); }); await comeca(p); await p.evaluate(() => { Descida.J.d.pontos = 777; Descida.J.d.t = 59.9; }); await p.waitForSelector('#fim.on');
  assert.deepEqual(await p.evaluate(() => [localStorage.getItem('descida3d-recorde'), localStorage.getItem('descida3d-recorde-neve'), JSON.parse(localStorage.getItem('descida3d-recorde-skate')).dedo >= 777]), ['{"dedo":50}', '{"dedo":60}', true]); await p.context().close();
});
test('revisão: na rua os passarinhos pousam no meio-fio, não no ar', async () => {
  const p = await skate(); await comeca(p); const l = await p.evaluate(() => { const r = []; for (let k = 0; k < 8; k++) for (const a of Descida.revoada(k, 60)) r.push(a); return r; }); assert.ok(l.length > 3); for (const a of l) { assert.equal(a.voando, false); assert.ok(a.y > 0.1 && a.y < 0.3, 'pousado a ' + a.y); } await p.context().close();
});
test('revisão: o skate não abre com a música de outro cenário', async () => {
  const p = await abrir(); await p.click('#cenarios [data-cenario=neve]'); await comeca(p); assert.equal(await p.evaluate(() => Descida.som().musica), 'Avalanche'); await p.click('#sair'); await p.click('#cenarios [data-cenario=skate]'); await comeca(p);
  assert.ok(!['Avalanche', 'Ladeira Abaixo'].includes(await p.evaluate(() => Descida.som().musica)), 'tocou a música de outro cenário'); await p.context().close();
});
test("revisão: os textos da tela falam do balão d'água", () => { const h = readFileSync(new URL('../index.html', import.meta.url), 'utf8'); assert.match(h, /tomate, bola de neve ou balão d'água\)/); assert.match(h, /Jogue tomate, bola de neve ou balão d'água no outro/); });
test('nenhum erro de página na rua', () => assert.deepEqual(ERROS, []));
