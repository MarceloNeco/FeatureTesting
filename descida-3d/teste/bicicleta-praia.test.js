// A praia, o quarto e último lugar da descida de bicicleta (FICHA-CAMADA-11.md, fatia 3, RN-129): as peças e as duas imagens.
// As peças moram no mesmo pacote das outras, com o nome do lugar da trilha e a marca do lugar da descida: "cerca@praia". Sem navegador: lê o pacote e os arquivos.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync, statSync } from 'node:fs';
import { RAIO, RAMPA, VAO } from '../regras.js';
const pasta = new URL('../bicicleta/', import.meta.url).pathname, PRAIA = '@praia';
// peça e teto de triângulos
const TETO = { cerca: 260, mangueira: 700, jacaranda: 600, moita: 200, pedra: 500, vaca: 600, casa: 1400, feno: 1600, cupim: 500, tronco: 1200, galho: 1600, rampa: 560 };
function pacote(arquivo) {
  const bin = readFileSync(arquivo), tam = bin.readUInt32LE(0), CAB = JSON.parse(bin.subarray(4, 4 + tam)), base = 4 + tam, q4 = (n) => Math.ceil(n / 4) * 4, r = {};
  for (const nome in CAB) { const m = CAB[nome];
    r[nome] = { pontos: Array.from({ length: m.n }, (_, i) => [0, 1, 2].map((j) => bin.readInt16LE(base + m.pos + i * 6 + j * 2) / 32767 * m.escala)), cores: Array.from({ length: m.n }, (_, i) => [0, 1, 2].map((j) => (bin[base + m.cor + i * 3 + j] / 255) ** 2)),
      faces: Array.from({ length: m.i / 3 }, (_, i) => [0, 1, 2].map((j) => bin.readUInt16LE(base + m.idx + (i * 3 + j) * 2))), bruto: bin.subarray(base + m.pos, base + m.pos + m.n * 6), peso: q4(m.n * 6) + 2 * q4(m.n * 3) + q4(m.i * 2) }; }
  return r;
}
function medida(arquivo) {
  const b = readFileSync(arquivo), tipo = b.toString('latin1', 12, 16);
  if (tipo === 'VP8X') return [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3), !!(b[20] & 16)];
  if (tipo === 'VP8 ') return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff, false];
  const n = b.readUInt32LE(21); return [1 + (n & 0x3fff), 1 + (n >> 14 & 0x3fff), !!(n >> 28 & 1)];
}
const caixa = (P) => [0, 1, 2].map((j) => [Math.min(...P.map((p) => p[j])), Math.max(...P.map((p) => p[j]))]), perto = (a, b, folga, o) => assert.ok(Math.abs(a - b) <= folga, `${o}: ${a.toFixed(2)} e a regra diz ${b}`);
const entre = (v, a, b, o) => assert.ok(v >= a && v <= b, `${o}: ${v.toFixed(2)}, e devia ficar entre ${a} e ${b}`), kb = (n) => statSync(pasta + n).size / 1024;
const parte = (m, f) => m.cores.filter(f).length / m.cores.length;
// as cores (em luz linear, como o pacote guarda)
const branco = ([r, g, b]) => Math.min(r, g, b) > 0.55, verde = ([r, g, b]) => g > r * 1.15 && g > b * 1.15, casca = ([r, g, b]) => r > g && g > b && r < 0.6, areia = ([r, g, b]) => r > 0.3 && r >= g && g > b && g > r * 0.55, rosa = ([r, g, b]) => r > 0.4 && g < r * 0.4 && b > g, roxo = ([r, g, b]) => b > 0.3 && r > g * 1.4 && b > g * 1.4;
/** O tom (0 a 360) de uma cor viva; null se ela é apagada (branco, cinza, preto). */
const tomDe = ([r, g, b]) => { const [R, G, B] = [r, g, b].map(Math.sqrt), M = Math.max(R, G, B), m = Math.min(R, G, B), d = M - m; if (M < 0.35 || d / M < 0.55) return null; return (((M === R ? (G - B) / d : M === G ? (B - R) / d + 2 : (R - G) / d + 4) * 60) + 360) % 360; };
/** Quantas faixas de tom diferentes aparecem de verdade (cada uma com pelo menos 2% dos pontos). */
const tons = (m) => { const faixas = new Array(8).fill(0), ate = [20, 45, 70, 160, 200, 250, 300, 345]; for (const c of m.cores) { const t = tomDe(c); if (t == null) continue; const i = ate.findIndex((a) => t < a); faixas[i < 0 ? 0 : i]++; } return faixas.filter((n) => n / m.cores.length >= 0.02).length; };
const raio = (p) => Math.hypot(p[0], p[2]);
const daPraia = (T, n) => { assert.ok(T[n + PRAIA], `falta o modelo ${n}${PRAIA}`); return T[n + PRAIA]; };
const abre = () => pacote(pasta + 'modelos.bin');

test('RN-129: cada peça da praia existe no pacote, com o nome do lugar, e cabe nos seus triângulos', () => {
  const T = abre(); assert.deepEqual(Object.keys(T).filter((n) => n.endsWith(PRAIA)).sort(), Object.keys(TETO).map((n) => n + PRAIA).sort(), 'peças da praia');
  for (const [n, teto] of Object.entries(TETO)) { const tri = daPraia(T, n).faces.length; assert.ok(tri > 40 && tri <= teto, `${n}${PRAIA}: ${tri} triângulos, o teto é ${teto}`); }
});
test('RN-129: cada obstáculo da praia tem o tamanho da regra, como o da chapada no mesmo lugar', () => {
  const T = abre(), feno = daPraia(T, 'feno'), cupim = daPraia(T, 'cupim'), tronco = daPraia(T, 'tronco'), galho = daPraia(T, 'galho'), rampa = daPraia(T, 'rampa');
  const f = caixa(feno.pontos); perto(Math.max(-f[0][0], f[0][1]), RAIO.cubo * 0.9, 0.12, 'castelo, metade da largura'); perto(f[1][1], 1.2, 0.12, 'castelo, altura'); assert.ok(Math.max(-f[2][0], f[2][1]) < RAIO.cubo, 'castelo, metade do fundo ' + f[2]);
  const c = caixa(cupim.pontos); perto(Math.max(-c[0][0], c[0][1], -c[2][0], c[2][1]), RAIO.cone, 0.12, 'guarda-sol fechado, raio'); perto(c[1][1], 1.2, 0.12, 'guarda-sol fechado, altura'); entre(c[1][0], -0.2, 0.02, 'guarda-sol fechado, o pé no chão');
  const t = caixa(tronco.pontos.filter((p) => Math.abs(p[0]) < 4)); perto(t[1][1], 0.45, 0.12, 'coqueiro caído, altura'); perto(caixa(tronco.pontos)[0][1], 5, 0.15, 'coqueiro caído, metade do comprimento'); perto(-caixa(tronco.pontos)[0][0], 5, 0.15, 'coqueiro caído, a outra metade');
  const g = caixa(galho.pontos.filter((p) => Math.abs(p[0]) < 4.4)); perto(g[1][0], VAO, 0.08, 'bandeirinhas, vão'); assert.ok(g[1][0] >= VAO - 0.02, 'nada das bandeirinhas desce abaixo do vão ' + g[1][0]);
  // as bandeirinhas chegam ao vão pela trilha inteira, não num ponto só
  for (let x = -4; x < 4; x++) assert.ok(Math.min(...galho.pontos.filter((p) => p[0] >= x && p[0] < x + 1).map((p) => p[1])) < VAO + 0.1, `bandeirinhas: entre ${x} e ${x + 1} m não descem até o vão`);
  for (const l of [-1, 1]) { const pe = galho.pontos.filter((p) => p[0] * l > 4.6); assert.ok(pe.length && caixa(pe)[1][0] < 0.1 && caixa(pe)[1][1] > 2.5, 'falta o poste de bambu do lado ' + l); }
  for (const p of rampa.pontos) if (Math.abs(p[0]) < RAMPA.meia - 0.3 && p[2] > 0.1 && p[2] < RAMPA.comprida - 0.1 && p[1] > 0.05) perto(p[1], RAMPA.alta * (1 - p[2] / RAMPA.comprida), 0.08, 'face da rampa');
  perto(Math.max(...rampa.pontos.filter((p) => Math.abs(p[2]) < 0.05).map((p) => p[1])), RAMPA.alta, 0.06, 'borda da rampa');
  assert.ok(caixa(rampa.pontos.filter((p) => p[1] < 0.1))[0][1] > RAMPA.meia + 0.2, 'o monte de areia se espalha para os lados das tábuas');
});
test('RN-129: os obstáculos são castelo de areia, guarda-sol fechado, coqueiro caído, bandeirinhas e monte de areia com setas', () => {
  const T = abre(), feno = daPraia(T, 'feno'), cupim = daPraia(T, 'cupim'), tronco = daPraia(T, 'tronco'), galho = daPraia(T, 'galho'), rampa = daPraia(T, 'rampa');
  assert.ok(parte(feno, areia) > 0.75, 'o castelo é de areia: ' + parte(feno, areia).toFixed(2)); assert.ok(parte(feno, ([r, g, b]) => r > 0.4 && g < r * 0.35) > 0.005 && tons(feno) >= 2, 'o castelo tem bandeira de cor viva, que aparece na pista vermelha');
  assert.ok(tons(cupim) >= 3, 'o guarda-sol fechado tem listras vivas: ' + tons(cupim)); assert.ok(parte(cupim, areia) > 0.1, 'o guarda-sol está fincado num montinho de areia: ' + parte(cupim, areia).toFixed(2));
  assert.ok(parte(tronco, casca) > 0.4 && parte(tronco, verde) > 0.03, `o coqueiro caído tem tronco e cocos verdes: ${parte(tronco, casca).toFixed(2)} de casca, ${parte(tronco, verde).toFixed(2)} de verde`);
  const meio = { cores: galho.cores.filter((_, i) => Math.abs(galho.pontos[i][0]) < 4.4) }; assert.ok(tons(meio) >= 5, 'as bandeirinhas são coloridas: ' + tons(meio));
  assert.ok(parte(rampa, areia) > 0.4 && parte(rampa, rosa) > 0.01, `monte de areia com setas cor-de-rosa: ${parte(rampa, areia).toFixed(2)} de areia, ${parte(rampa, rosa).toFixed(3)} de rosa`);
});
// A faixa branca da ciclovia quem pinta é o chão do jogo, na beira exata da pista: a peça é só o barranco baixo de areia, sem faixa nem meio-fio.
test('RN-129: a beira da ciclovia é um barranco baixo de areia clara, com capim, e as pontas se encaixam', () => {
  const T = abre(), m = daPraia(T, 'cerca'), c = caixa(m.pontos), ch = caixa(T.cerca.pontos);
  entre(c[0][0], -0.75, -0.45, 'beira da praia, o lado da pista'); entre(c[0][1], 1.25, 1.55, 'beira da praia, o lado de fora'); perto(c[2][0], -1.2, 0.01, 'começo do lance'); perto(c[2][1], 1.2, 0.01, 'fim do lance'); perto(c[2][0], ch[2][0], 0.15, 'começo do lance, como o da chapada'); entre(c[1][1], 0.2, 0.8, 'beira da praia, altura'); entre(c[1][0], -0.2, 0, 'o pé no chão');
  assert.ok(m.pontos.filter((p) => p[0] < -0.3).every((p) => p[1] < 0.08), 'do lado da pista a areia é rente ao chão (a faixa pintada no chão fica à vista)');
  assert.ok(parte(m, areia) > 0.6 && parte(m, verde) > 0.03 && parte(m, branco) < 0.15, `areia e capim, sem faixa: ${parte(m, areia).toFixed(2)} de areia, ${parte(m, verde).toFixed(2)} de verde, ${parte(m, branco).toFixed(2)} de branco`);
  const ponta = (l) => m.pontos.filter((p) => p[2] * l > 1.19).map((p) => [p[0], p[1]]); assert.ok(ponta(1).length >= 4 && ponta(1).length === ponta(-1).length, 'as duas pontas têm os mesmos pontos');
  for (const l of [-1, 1]) for (const a of ponta(l)) assert.ok(ponta(-l).some((b) => Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.02), `a ponta ${l} não encaixa na outra em x = ${a[0].toFixed(2)}, y = ${a[1].toFixed(2)}`);
});
test('RN-129: dois coqueiros (o alto e o baixo), a moita florida e a bola com cocos na areia', () => {
  const T = abre(), a = daPraia(T, 'mangueira'), b = daPraia(T, 'jacaranda'), s = daPraia(T, 'moita'), p = daPraia(T, 'pedra'), ha = caixa(a.pontos)[1][1], hb = caixa(b.pontos)[1][1];
  entre(ha, 6.8, 8.4, 'coqueiro alto'); entre(hb, 3.8, 5.3, 'coqueiro baixo');
  for (const [m, o] of [[a, 'alto'], [b, 'baixo']]) { assert.ok(parte(m, verde) > 0.45, `coqueiro ${o}, folhas: ${parte(m, verde).toFixed(2)}`); assert.ok(parte(m, casca) > 0.12, `coqueiro ${o}, tronco: ${parte(m, casca).toFixed(2)}`); }
  assert.ok(parte(s, verde) > 0.5 && parte(s, (c) => rosa(c) || roxo(c)) > 0.04, `moita com flor rosa ou roxa: ${parte(s, verde).toFixed(2)} de verde, ${parte(s, (c) => rosa(c) || roxo(c)).toFixed(3)} de flor`); entre(caixa(s.pontos)[1][1], 0.45, 1.3, 'moita, altura'); entre(Math.max(...s.pontos.map(raio)), 0.6, 1.4, 'moita, raio');
  assert.ok(tons(p) >= 3 && parte(p, verde) > 0.1, `bola colorida e cocos verdes: ${tons(p)} tons, ${parte(p, verde).toFixed(2)} de verde`); entre(caixa(p.pontos)[1][1], 0.4, 1.1, 'bola de praia, altura (baixa, não parece obstáculo)');
});
test('RN-129: o guarda-sol aberto é colorido, com a cadeira embaixo, e o quiosque tem palha, balcão e bandeirinhas', () => {
  const T = abre(), g = daPraia(T, 'vaca'), q = daPraia(T, 'casa'), cg = caixa(g.pontos), c = caixa(q.pontos);
  entre(cg[1][1], 2.1, 2.7, 'guarda-sol, altura'); assert.ok(tons(g) >= 4, 'guarda-sol de pelo menos 4 cores: ' + tons(g)); assert.ok(Math.max(...g.pontos.filter((p) => p[1] > 1.6).map(raio)) > 1, 'o guarda-sol está aberto'); assert.ok(g.pontos.filter((p) => p[1] > 0.15 && p[1] < 0.9 && raio(p) > 0.3).length >= 8, 'há uma cadeira embaixo');
  entre(c[0][1] - c[0][0], 4.5, 5.7, 'quiosque, largura'); entre(c[1][1], 3.6, 4.4, 'quiosque, altura'); entre(c[2][1] - c[2][0], 2.4, 3.6, 'quiosque, fundo'); entre(c[1][0], -0.3, 0, 'quiosque, o pé no chão');
  assert.ok(parte(q, areia) > 0.2, 'telhado de palha: ' + parte(q, areia).toFixed(2)); assert.ok(tons(q) >= 5, 'balcão e bandeirinhas coloridos: ' + tons(q)); assert.ok(parte(q, verde) > 0.02, 'cocos verdes no balcão');
});
test('FICHA-CAMADA-14: nenhuma peça comprida da praia tem aresta de mais de 5 m no sentido da descida', () => {
  const T = abre(), aresta = (m, f) => Math.max(...m.faces.flatMap((t) => [0, 1, 2].map((k) => f(m.pontos[t[k]], m.pontos[t[(k + 1) % 3]]))));
  for (const n of ['casa', 'mangueira', 'jacaranda', 'vaca']) { const a = aresta(daPraia(T, n), (p, q) => Math.hypot(p[0] - q[0], p[2] - q[2])) * 1.25; assert.ok(a <= 5.5, `${n}${PRAIA}: aresta de ${a.toFixed(1)} m`); }
});
test('as peças da praia são desenhos próprios, não as da chapada', () => {
  const T = abre(); for (const n of Object.keys(TETO)) if (T[n]) assert.ok(!daPraia(T, n).bruto.equals(T[n].bruto), `a peça "${n}" da praia ainda é a da chapada`);
});
test('peso: as peças da praia cabem em 170 KB, o fundo de perto em 140 e o chão em 25', () => {
  const T = abre(), pecas = Object.keys(TETO).reduce((a, n) => a + daPraia(T, n).peso, 0) / 1024; assert.ok(pecas <= 170, 'peças da praia: ' + pecas.toFixed(0) + ' KB, o teto é 170');
  for (const [nome, teto] of [['perto-praia', 140], ['chao-praia', 25]]) assert.ok(kb(nome + '.webp') > 3 && kb(nome + '.webp') <= teto, `${nome}.webp: ${kb(nome + '.webp').toFixed(0)} KB, o teto é ${teto}`);
  console.log(`a praia: peças ${pecas.toFixed(0)} KB, perto ${kb('perto-praia.webp').toFixed(0)} KB, chão ${kb('chao-praia.webp').toFixed(0)} KB`);
});
test('as imagens da praia são próprias, do tamanho das da chapada', () => {
  assert.deepEqual(medida(pasta + 'chao-praia.webp').slice(0, 2), medida(pasta + 'chao.webp').slice(0, 2), 'chão da praia, largura e altura'); assert.deepEqual(medida(pasta + 'perto-praia.webp'), medida(pasta + 'mata.webp'), 'fundo de perto da praia: largura, altura e transparência');
  for (const [a, b] of [['chao-praia', 'chao'], ['perto-praia', 'mata']]) assert.ok(!readFileSync(pasta + a + '.webp').equals(readFileSync(pasta + b + '.webp')), `${a}.webp ainda é a cópia de ${b}.webp`);
});
