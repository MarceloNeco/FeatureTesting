import test from 'node:test';
import assert from 'node:assert/strict';
import { PADRAO, FAIXAS, RAIO, PARTIDA, criarDescida, passo, fileira, velocidade, multiplicador, valeRecorde } from '../regras.js';
const DT = 1 / 60;
const extremos = () => { let l = [{ ...PADRAO }]; for (const k of ['vel', 'largura', 'espaco', 'lateral']) l = l.flatMap((a) => [FAIXAS[k][0], FAIXAS[k][1], PADRAO[k]].map((v) => ({ ...a, [k]: v }))); return l; };
const seguinte = (d, aj) => { let n = d.n || 0; while (fileira(d, aj, n).z < d.dist - 1.2) n++; d.n = n; return fileira(d, aj, n); };
const mira = (d, aj) => Math.max(-1, Math.min(1, (seguinte(d, aj).passagem - d.x - d.vx * 0.12) * 2));
function jogar(aj, semente, comando) { const d = criarDescida(aj, semente, true), ev = []; for (let i = 0; i < 70 * 60 && !d.acabou; i++) ev.push(...passo(d, aj, comando(d, i), DT)); return { d, ev }; }
// gente: 11 comandos por segundo, 0,25 s de atraso e a mão que não acerta em cheio
function gente(s) { let r = s * 7919 % 2147483647; const sorte = () => (r = r * 48271 % 2147483647) / 2147483647; const fila = []; let erro = 0; return (d, i) => { if (i % 5 === 0) { if (i % 60 === 0) erro = (sorte() - 0.5) * 0.8; fila.push(Math.max(-1, Math.min(1, mira(d, PADRAO) + erro))); if (fila.length > 4) fila.shift(); } return fila[0] || 0; }; }
const media = (l) => l.reduce((a, b) => a + b, 0) / l.length, vinte = Array.from({ length: 20 }, (_, i) => i + 1);

test('CA-30: a partida acaba uma vez aos 60 s e nada mais anda', () => {
  const d = criarDescida(PADRAO, 1, true); let t = 0, fins = 0; while (t < 65) { t += DT; if (passo(d, PADRAO, 0, DT).includes('fim')) { fins++; assert.ok(Math.abs(t - PARTIDA) < 0.05); } }
  assert.equal(PARTIDA, 60); assert.equal(fins, 1); const antes = JSON.stringify([d.dist, d.pontos, d.x]); passo(d, PADRAO, 1, DT); assert.equal(JSON.stringify([d.dist, d.pontos, d.x]), antes);
  const livre = criarDescida(PADRAO, 1); for (let i = 0; i < 65 * 60; i++) passo(livre, PADRAO, 0, DT); assert.ok(!livre.acabou, 'a descida livre da medição não acaba');
});
test('CA-31: pontos, multiplicador e batida', () => {
  assert.deepEqual([0, 4, 5, 9, 10, 15, 99].map(multiplicador), [1, 1, 2, 2, 3, 4, 4]);
  const { d, ev } = jogar(PADRAO, 2, (d) => mira(d, PADRAO)); assert.equal(d.batidas, 0);
  const limpas = ev.filter((e) => e === 'limpa').length, estrelas = ev.filter((e) => e === 'estrela').length; assert.equal(d.limpas, limpas); assert.equal(d.estrelas, estrelas); assert.ok(estrelas > 5);
  let seq = 0, conta = 0; for (const e of ev) { if (e === 'limpa') { conta += 10 * multiplicador(seq); seq++; } if (e === 'estrela') conta += 10 * multiplicador(seq); } assert.equal(d.pontos, conta); assert.equal(d.melhorSequencia, limpas);
  // bate de propósito, com sequência em curso
  const b = criarDescida(PADRAO, 2, true); while (b.sequencia < 6) passo(b, PADRAO, mira(b, PADRAO), DT);
  const p = b.pontos; let n = b.limpas, i = 0; while (!b.batidas && i++ < 3000) { const f = seguinte(b, PADRAO), o = f.itens[0]; const e = passo(b, PADRAO, Math.max(-1, Math.min(1, (o.x - b.x - b.vx * 0.12) * 2)), DT); n += e.filter((x) => x === 'limpa').length; }
  assert.equal(b.batidas, 1); assert.equal(b.sequencia, 0); assert.ok(b.pontos >= p); assert.equal(b.limpas, n);
  const l = b.limpas, q = b.pontos; while (b.t < b.livreAte) passo(b, PADRAO, 0, DT); assert.equal(b.limpas, l, 'protegido não pontua'); assert.equal(b.pontos, q);
});
test('CA-32: passagem alcançável e piloto perfeito, em todos os ajustes extremos', () => {
  for (const aj of extremos()) {
    const d = criarDescida(aj, 5, true); let antes = { passagem: 0, z: 0 };
    for (let i = 0; i < 160; i++) {
      const f = fileira(d, aj, i); assert.ok(f.itens.length >= 1); assert.ok(Math.abs(f.passagem) <= aj.largura / 2 - RAIO.boneco + 1e-9);
      for (const o of f.itens) { assert.ok(Math.abs(o.x) <= aj.largura / 2 + 1e-9); assert.ok(Math.abs(o.x - f.passagem) >= RAIO.boneco + RAIO[o.tipo] + 0.3, JSON.stringify([aj, i, f])); }
      const tempo = (f.z - antes.z) / velocidade({ partida: true, dist: f.z }, aj); assert.ok(Math.abs(f.passagem - antes.passagem) <= aj.lateral * tempo * 0.65, JSON.stringify([aj, i])); antes = f;
    }
    for (const s of [3, 8]) assert.equal(jogar(aj, s, (x) => mira(x, aj)).d.batidas, 0, JSON.stringify(aj));
  }
});
test('CA-33: a dificuldade cresce, e o paredão só vem na metade final', () => {
  const v = (dist) => velocidade({ partida: true, dist }, PADRAO); assert.ok(Math.abs(v(0) - 14 * 0.85) < 1e-6 && Math.abs(v(750) - 14 * 1.35) < 1e-6 && v(5000) === v(750) && v(300) > v(100));
  let ini = 0, fim = 0, muros = 0;
  for (const s of vinte) { const d = criarDescida(PADRAO, s, true), f = Array.from({ length: 40 }, (_, i) => fileira(d, PADRAO, i));
    for (const x of f) if (x.muro) { muros++; assert.ok(x.z > 375); assert.ok(x.itens.length >= 3); }
    ini += media(f.slice(0, 8).map((x) => x.itens.length)); fim += media(f.slice(30).map((x) => x.itens.length)); assert.ok(f[39].z - f[38].z < f[1].z - f[0].z); }
  assert.ok(muros >= 20); assert.ok(fim > ini * 1.3, ini + ' ' + fim);
});
test('CA-40: o paredão tem uma abertura só, a da passagem, em qualquer largura', () => {
  for (let largura = FAIXAS.largura[0]; largura <= FAIXAS.largura[1]; largura++) for (const s of vinte) {
    const aj = { ...PADRAO, largura }, d = criarDescida(aj, s, true), lim = largura / 2 - RAIO.boneco;
    for (let i = 0; i < 48; i++) { const f = fileira(d, aj, i); if (!f.muro) continue; let abertas = 0, antes = false;
      for (let x = -lim; x <= lim; x += 0.02) { const livre = f.itens.every((o) => Math.abs(o.x - x) >= RAIO.boneco + RAIO[o.tipo]); if (livre && !antes) abertas++; antes = livre; }
      assert.equal(abertas, 1, JSON.stringify([largura, s, f])); }
  }
});
test('CA-31: fileira cruzada com a proteção ligada não conta', () => {
  const d = criarDescida(PADRAO, 4, true); d.livreAte = 20; while (d.t < 19.9) passo(d, PADRAO, mira(d, PADRAO), DT); assert.deepEqual([d.limpas, d.estrelas, d.pontos], [0, 0, 0]);
});
test('CA-34: quem desvia ganha de quem fica parado ou na borda, e gente comum consegue', () => {
  const m = (c) => vinte.map((s) => jogar(PADRAO, s, c(s)).d), g = m(gente), pts = (l) => media(l.map((d) => d.pontos));
  const nota = { gente: pts(g), batidas: media(g.map((d) => d.batidas)), parado: pts(m(() => () => 0)), direita: pts(m(() => () => 1)), esquerda: pts(m(() => () => -1)) };
  assert.ok(nota.batidas <= 4, JSON.stringify(nota)); for (const k of ['direita', 'esquerda']) assert.ok(nota[k] < 200, JSON.stringify(nota));
  for (const k of ['parado', 'direita', 'esquerda']) assert.ok(nota.gente >= 3 * nota[k], JSON.stringify(nota));
});
test('CA-36: o recorde só vale com a pista no padrão', () => {
  assert.ok(valeRecorde(PADRAO)); assert.ok(valeRecorde({ ...PADRAO, boneco: 'sentado', camera: 9 })); for (const k of ['vel', 'largura', 'espaco', 'lateral']) assert.ok(!valeRecorde({ ...PADRAO, [k]: PADRAO[k] + 1 }), k);
});
