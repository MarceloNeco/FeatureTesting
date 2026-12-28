import test from 'node:test';
import assert from 'node:assert/strict';
import { PADRAO, FAIXAS, RAIO, PARTIDA, criarDescida, passo, fileira, velocidade, multiplicador, valeRecorde, proximoGesto, RAMPA } from '../regras.js';
const DT = 1 / 60;
const extremos = () => { let l = [{ ...PADRAO }]; for (const k of ['vel', 'largura', 'espaco', 'lateral']) l = l.flatMap((a) => [FAIXAS[k][0], FAIXAS[k][1], PADRAO[k]].map((v) => ({ ...a, [k]: v }))); return l; };
const seguinte = (d, aj) => { let n = d.n || 0; while (fileira(d, aj, n).z < d.dist - 1.2) n++; d.n = n; return fileira(d, aj, n); };
const mira = (d, aj) => Math.max(-1, Math.min(1, (seguinte(d, aj).passagem - d.x - d.vx * 0.12) * 2));
// quem joga perfeito pula 0,45 s antes do tronco e fica agachado perto do galho
const certo = (d, aj) => { const g = proximoGesto(d, aj); return { pulo: !!g && g.tipo === 'tronco' && g.em < 0.45, agacha: !!g && g.tipo === 'galho' && g.em < 0.5 }; };
function jogar(aj, semente, comando, gesto = () => ({})) { const d = criarDescida(aj, semente, true), ev = []; for (let i = 0; i < 70 * 60 && !d.acabou; i++) ev.push(...passo(d, aj, comando(d, i), DT, gesto(d, aj, i))); return { d, ev }; }
// gente vê o aviso, reage em 0,3 a 0,5 s e a câmera leva mais 0,15 s para perceber
function corpoDeGente(s) { let r = s * 104729 % 2147483647; const sorte = () => (r = r * 48271 % 2147483647) / 2147483647; let visto = null, quando = 0; return (d, aj) => { const g = proximoGesto(d, aj); if (!g || !g.avisar) return { agacha: visto === 'galho' && d.t < quando + 0.9 }; if (g.i !== visto?.i) { visto = { i: g.i, tipo: g.tipo }; quando = d.t + 0.45 + sorte() * 0.2; } return { pulo: g.tipo === 'tronco' && Math.abs(d.t - quando) < DT, agacha: g.tipo === 'galho' && d.t >= quando }; }; }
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
  const { d, ev } = jogar(PADRAO, 2, (d) => mira(d, PADRAO), certo); assert.equal(d.batidas, 0);
  const limpas = ev.filter((e) => e === 'limpa').length, estrelas = ev.filter((e) => e === 'estrela').length; assert.equal(d.limpas, limpas); assert.equal(d.estrelas, estrelas); assert.ok(estrelas > 5);
  let seq = 0, conta = 0; for (const e of ev) { if (e === 'limpa') { conta += 10 * multiplicador(seq); seq++; } if (e === 'estrela' || e === 'gesto') conta += 10 * multiplicador(seq); if (e === 'rampa') conta += 30 * multiplicador(seq); } assert.equal(d.pontos, conta); assert.equal(d.melhorSequencia, limpas);
  // bate de propósito, com sequência em curso
  const b = criarDescida(PADRAO, 2, true); while (b.sequencia < 6) passo(b, PADRAO, mira(b, PADRAO), DT, certo(b, PADRAO));
  const p = b.pontos; let n = b.limpas, i = 0; while (!b.batidas && i++ < 3000) { const f = seguinte(b, PADRAO), o = f.itens[0] || { x: b.x }; const e = passo(b, PADRAO, Math.max(-1, Math.min(1, (o.x - b.x - b.vx * 0.12) * 2)), DT); n += e.filter((x) => x === 'limpa').length; }
  assert.equal(b.batidas, 1); assert.equal(b.sequencia, 0); assert.ok(b.pontos >= p); assert.equal(b.limpas, n);
  const l = b.limpas, q = b.pontos; while (b.t < b.livreAte) passo(b, PADRAO, 0, DT); assert.equal(b.limpas, l, 'protegido não pontua'); assert.equal(b.pontos, q);
});
test('CA-32: passagem alcançável e piloto perfeito, em todos os ajustes extremos', () => {
  for (const aj of extremos()) {
    const d = criarDescida(aj, 5, true); let antes = { passagem: 0, z: 0 };
    for (let i = 0; i < 160; i++) {
      const f = fileira(d, aj, i); if (!['tronco', 'galho'].includes(f.tipo)) assert.ok(f.itens.length >= 1); assert.ok(Math.abs(f.passagem) <= aj.largura / 2 - RAIO.boneco + 1e-9);
      for (const o of f.itens) { assert.ok(Math.abs(o.x) <= aj.largura / 2 + 1e-9); assert.ok(Math.abs(o.x - f.passagem) >= RAIO.boneco + RAIO[o.tipo] + 0.3, JSON.stringify([aj, i, f])); }
      const tempo = (f.z - antes.z) / velocidade({ partida: true, dist: f.z }, aj); assert.ok(Math.abs(f.passagem - antes.passagem) <= aj.lateral * tempo * 0.65, JSON.stringify([aj, i])); antes = f;
    }
    for (const s of [3, 8]) assert.equal(jogar(aj, s, (x) => mira(x, aj), certo).d.batidas, 0, JSON.stringify(aj));
  }
});
test('CA-33: a dificuldade cresce, e o paredão só vem na metade final', () => {
  const v = (dist) => velocidade({ partida: true, dist }, PADRAO); assert.ok(Math.abs(v(0) - 14 * 0.85) < 1e-6 && Math.abs(v(750) - 14 * 1.35) < 1e-6 && v(5000) === v(750) && v(300) > v(100));
  let ini = 0, fim = 0, muros = 0;
  for (const s of vinte) { const d = criarDescida(PADRAO, s, true), f = Array.from({ length: 40 }, (_, i) => fileira(d, PADRAO, i)), n = (l) => media(l.filter((x) => !['tronco', 'galho'].includes(x.tipo)).map((x) => x.itens.length));
    for (const x of f) if (x.muro) { muros++; assert.ok(x.z > 375); assert.ok(x.itens.length >= 3); }
    ini += n(f.slice(0, 8)); fim += n(f.slice(30)); assert.ok(f[39].z - f[38].z < f[1].z - f[0].z); }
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
  const m = (c, k = () => undefined) => vinte.map((s) => jogar(PADRAO, s, c(s), k(s)).d), g = m(gente, corpoDeGente), pts = (l) => media(l.map((d) => d.pontos));
  const nota = { gente: pts(g), batidas: media(g.map((d) => d.batidas)), parado: pts(m(() => () => 0)), direita: pts(m(() => () => 1)), esquerda: pts(m(() => () => -1)) };
  assert.ok(nota.batidas <= 4, JSON.stringify(nota)); for (const k of ['direita', 'esquerda']) assert.ok(nota[k] < 200, JSON.stringify(nota));
  for (const k of ['parado', 'direita', 'esquerda']) assert.ok(nota.gente >= 3 * nota[k], JSON.stringify(nota));
});
test('CA-36: o recorde só vale com a pista no padrão', () => {
  assert.ok(valeRecorde(PADRAO)); assert.ok(valeRecorde({ ...PADRAO, boneco: 'sentado', camera: 9 })); for (const k of ['vel', 'largura', 'espaco', 'lateral']) assert.ok(!valeRecorde({ ...PADRAO, [k]: PADRAO[k] + 1 }), k);
});

// põe o boneco a certos segundos de uma fileira de um tipo, no meio dela, já na velocidade do trecho
function diante(tipo, em, semente = 1) {
  for (let s = semente; ; s++) { const d = criarDescida(PADRAO, s, true); for (let i = 3; i < 20; i++) { const f = fileira(d, PADRAO, i); if (f.tipo !== tipo) continue;
    d.vel = velocidade({ partida: true, dist: f.z }, PADRAO); d.dist = f.z - d.vel * em; d.proxima = i; d.x = f.passagem; return { d, f, i }; } }
}
const anda = (d, seg, gesto = () => ({}), dir = () => 0) => { const ev = []; for (let t = 0; t < seg; t += DT) ev.push(...passo(d, PADRAO, dir(d), DT, gesto(t))); return ev; };
test('CA-42: o pulo dura 0,9 s, sobe 1 m, e no ar não pula de novo', () => {
  const d = criarDescida(PADRAO, 1, true); d.semObstaculos = true; let alto = 0, t = 0; passo(d, PADRAO, 0, DT, { pulo: true });
  while (d.noAr && t < 3) { t += DT; passo(d, PADRAO, 0, DT, { pulo: true }); alto = Math.max(alto, d.y); if (t > 0.8) break; } assert.ok(Math.abs(alto - 1) < 0.06, 'alto ' + alto);
  while (d.noAr && t < 3) { t += DT; passo(d, PADRAO, 0, DT); } assert.ok(Math.abs(t - 0.9) < 0.05, 'durou ' + t); assert.equal(d.y, 0);
  const b = criarDescida(PADRAO, 3, true), f = fileira(b, PADRAO, 0); b.x = f.itens[0].x; b.vel = 12; b.dist = f.z - 5.4; assert.ok(anda(b, 0.6, (t) => ({ pulo: t === 0 })).includes('bateu'), 'pulo não passa de bloco nem de cone');
});
test('CA-43: tronco pede pulo, galho pede agachar, e o gesto um pouco atrasado vale', () => {
  for (const [tipo, faz] of [['tronco', (a) => (t) => ({ pulo: t >= a && t < a + DT * 1.5 })], ['galho', (a) => (t) => ({ agacha: t >= a })]]) {
    assert.ok(anda(diante(tipo, 0.5).d, 0.8).includes('bateu'), tipo + ' sem gesto');
    const { d } = diante(tipo, 0.5), ev = anda(d, 0.8, faz(0.1)); assert.ok(!ev.includes('bateu') && ev.includes('gesto') && ev.includes('limpa'), tipo + ev); assert.ok(d.pontos >= 20);
    assert.ok(!anda(diante(tipo, 0.5).d, 0.9, faz(0.5 + 0.1)).includes('bateu'), tipo + ' 0,1 s atrasado'); assert.ok(anda(diante(tipo, 0.5).d, 1, faz(0.5 + 0.3)).includes('bateu'), tipo + ' 0,3 s atrasado');
    for (let a = 0; a <= 1.1; a += 0.02) assert.ok(!anda(diante(tipo, 1).d, 1.4, tipo === 'galho' ? (t) => ({ agacha: t >= a }) : faz(a)).includes('bateu'), tipo + ' com o gesto aos ' + a.toFixed(2));   // de quando o aviso aparece ao 0,1 s depois, sem buraco
    const outro = tipo === 'tronco' ? { agacha: true } : {}; assert.ok(anda(diante(tipo, 0.5).d, 0.8, () => outro).includes('bateu'), 'gesto errado');
  }
});
test('CA-44: a rampa lança por mais de 1 s, com três estrelas no ar, por cima dos blocos', () => {
  const { d, f, i } = diante('rampa', 0.5); assert.equal(f.estrelas.length, 3); const ev = []; let ar = 0;
  for (let t = 0; t < 2.2 && (ar === 0 || d.noAr); t += DT) { ev.push(...passo(d, PADRAO, Math.max(-1, Math.min(1, (f.passagem - d.x - d.vx * 0.12) * 2)), DT)); if (d.noAr) ar += DT; }
  assert.ok(ar > 1 && ar < 1.5, 'no ar ' + ar); assert.ok(ev.includes('rampa')); assert.equal(ev.filter((e) => e === 'estrela').length, 3); assert.ok(!ev.includes('bateu'));
  const no = (alto) => { const b = diante('desvio', 0.2), d = b.d; b.f.itens.push({ x: d.x, tipo: 'cubo' }); if (alto) Object.assign(d, { noAr: true, y: 1.9, vy: 0 }); return anda(d, 0.3).includes('bateu'); };
  assert.equal(no(true), false, 'voando passa por cima'); assert.equal(no(false), true, 'no chão bate');
  // quem passa ao lado da rampa não pega, do chão, as estrelas que estão no ar
  const c = diante('rampa', 0.3), e2 = []; for (let t = 0; t < 1.6; t += DT) { c.d.livreAte = 0; const perto = c.d.dist > c.f.z - 4 && c.d.dist < c.f.z + 0.2; c.d.x = c.f.passagem + (perto ? 1.5 : 0); c.d.vx = 0; e2.push(...passo(c.d, PADRAO, 0, DT)); if (c.d.dist > c.f.z + 20) break; }
  assert.ok(!e2.includes('rampa')); assert.ok(!e2.includes('estrela'), 'estrela do ar só voando');
});
test('CA-45: aquecimento e rodízio', () => {
  for (const s of vinte) { const d = criarDescida(PADRAO, s, true), f = Array.from({ length: 39 }, (_, i) => fileira(d, PADRAO, i).tipo); assert.deepEqual(f.slice(0, 3), ['desvio', 'desvio', 'desvio']);
    for (const t of ['tronco', 'galho', 'rampa']) assert.ok(f.filter((x) => x === t).length >= 3, s + t); f.forEach((x, i) => { if (x !== 'desvio') assert.equal(f[i + 1] || 'desvio', 'desvio'); if (x === 'rampa') assert.equal(fileira(d, PADRAO, i + 1).passagem, fileira(d, PADRAO, i).passagem, 'depois do voo o caminho é reto'); }); }
  const l = criarDescida(PADRAO, 1); for (let i = 0; i < 40; i++) assert.equal(fileira(l, PADRAO, i).tipo, 'desvio');
});
test('RN-12: nenhum obstáculo alcança quem está em cima da rampa', () => {
  let n = 0; for (const aj of [PADRAO, { ...PADRAO, largura: 7 }]) for (let s = 1; s <= 60; s++) { const d = criarDescida(aj, s, true); for (let i = 3; i < 39; i++) { const f = fileira(d, aj, i); if (f.tipo !== 'rampa') continue; n++;
    assert.ok(f.itens.length >= 1); for (const o of f.itens) assert.ok(Math.abs(o.x - f.passagem) >= RAMPA.meia + RAIO.boneco + RAIO[o.tipo], JSON.stringify([s, i, f.passagem, o])); } } assert.ok(n > 200);
});
test('RN-15: quem bate no tronco ou no galho não leva a estrela dele', () => {
  for (const tipo of ['tronco', 'galho']) { const { d, f } = diante(tipo, 0.5); f.estrelas.splice(0, 9, { x: f.passagem, z: f.z, y: tipo === 'tronco' ? 0.8 : 0 }); const ev = anda(d, 0.8); assert.ok(ev.includes('bateu') && !ev.includes('estrela'), tipo + ev); }
});
