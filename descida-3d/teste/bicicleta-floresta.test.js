// A mata, o segundo lugar da descida de bicicleta (FICHA-CAMADA-11.md, fatia 2): as peças e as duas imagens. CA-185 e o desenho da RN-127.
// As peças da mata moram no mesmo pacote das da chapada, com o nome do lugar da trilha e a marca do lugar da descida: "cerca@floresta" é o que fica no lugar "cerca" quando a trilha passa pela mata.
// Sem navegador: lê o pacote e os arquivos. O que a troca de lugar faz com elas (CA-173, CA-174, CA-184) é testado junto com o cena.js.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync, readdirSync, statSync } from 'node:fs'; import { createHash } from 'node:crypto';
import { RAIO } from '../regras.js';
const pasta = new URL('../bicicleta/', import.meta.url).pathname, MATA = '@floresta', DA_MATA = ['mangueira', 'jacaranda', 'moita', 'cerca', 'pedra', 'vaca', 'casa', 'cupim'];
const DA_CHAPADA = ['menina', 'feno', 'cupim', 'tronco', 'galho', 'rampa', 'estrela', 'mangueira', 'jacaranda', 'moita', 'cerca', 'pedra', 'vaca', 'cadeira', 'poste', 'casa'];
// A menina e a chapada como a fatia 1 as publicou. Se uma delas mudar de propósito, o teste diz o número novo: troque aqui, na mesma entrega.
const FATIA_1 = '8d1d133ceb820cdeacad9a8781953a125f6803a3974fff3fa157b957c5d9e8b1';
/** Abre o pacote: para cada peça, os pontos [x, y, z], as cores [r, g, b] de 0 a 1, os triângulos (três números de ponto cada), quanto ela pesa no arquivo e os pedaços do arquivo que são dela. */
function pacote(arquivo) {
  const bin = readFileSync(arquivo), tam = bin.readUInt32LE(0), CAB = JSON.parse(bin.subarray(4, 4 + tam)), base = 4 + tam, q4 = (n) => Math.ceil(n / 4) * 4, r = {};
  for (const nome in CAB) { const m = CAB[nome], de = (onde, quanto) => bin.subarray(base + onde, base + onde + quanto);
    r[nome] = { pontos: Array.from({ length: m.n }, (_, i) => [0, 1, 2].map((j) => bin.readInt16LE(base + m.pos + i * 6 + j * 2) / 32767 * m.escala)), cores: Array.from({ length: m.n }, (_, i) => [0, 1, 2].map((j) => (bin[base + m.cor + i * 3 + j] / 255) ** 2)),
      faces: Array.from({ length: m.i / 3 }, (_, i) => [0, 1, 2].map((j) => bin.readUInt16LE(base + m.idx + (i * 3 + j) * 2))), bruto: de(m.pos, m.n * 6), peso: q4(m.n * 6) + 2 * q4(m.n * 3) + q4(m.i * 2) + (m.uv != null ? q4(m.n * 4) : 0) + (m.ossos ? 2 * q4(m.n * 4) : 0),
      tudo: [Buffer.from([nome, m.n, m.i, m.escala, JSON.stringify(m.ossos || null)].join(' ')), de(m.pos, m.n * 6), de(m.nor, m.n * 3), de(m.cor, m.n * 3), de(m.idx, m.i * 2), ...(m.uv != null ? [de(m.uv, m.n * 4)] : []), ...(m.ossos ? [de(m.oss, m.n * 4), de(m.pes, m.n * 4)] : [])] }; }
  return r;
}
/** Largura, altura e se tem transparência, lidas do começo de um arquivo .webp. */
function medida(arquivo) {
  const b = readFileSync(arquivo), tipo = b.toString('latin1', 12, 16);
  if (tipo === 'VP8X') return [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3), !!(b[20] & 16)];
  if (tipo === 'VP8 ') return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff, false];
  const n = b.readUInt32LE(21); return [1 + (n & 0x3fff), 1 + (n >> 14 & 0x3fff), !!(n >> 28 & 1)];
}
const caixa = (P) => [0, 1, 2].map((j) => [Math.min(...P.map((p) => p[j])), Math.max(...P.map((p) => p[j]))]), perto = (a, b, folga, o) => assert.ok(Math.abs(a - b) <= folga, `${o}: ${a.toFixed(2)} e a regra diz ${b}`);
const parte = (m, f) => m.cores.filter(f).length / m.cores.length, verde = ([r, g, b]) => g > r * 1.15 && g > b * 1.15, terroso = ([r, g, b]) => r >= g && g >= b, preto = ([r, g, b]) => Math.max(r, g, b) < 0.04, laranja = ([r, g, b]) => r > 0.5 && g > 0.15 && g < r * 0.8 && b < 0.2;
const raio = (p) => Math.hypot(p[0], p[2]), entre = (v, a, b, o) => assert.ok(v >= a && v <= b, `${o}: ${v.toFixed(2)}, e devia ficar entre ${a} e ${b}`), kb = (n) => statSync(pasta + n).size / 1024;
const daMata = (T, n) => { assert.ok(T[n + MATA], `falta o modelo ${n}${MATA}`); return T[n + MATA]; };

test('RN-127: cada peça da mata existe no pacote, com o nome do lugar; os outros obstáculos continuam os da chapada', () => {
  const T = pacote(pasta + 'modelos.bin'); for (const n of DA_MATA) daMata(T, n);
  assert.deepEqual(Object.keys(T).filter((n) => n.endsWith(MATA)).sort(), DA_MATA.map((n) => n + MATA).sort(), 'peças com marca de lugar');
});
test('fatia 2: a menina e as peças da chapada continuam as da fatia 1 (as da mata entram ao lado, sem mexer nelas)', () => {
  const T = pacote(pasta + 'modelos.bin'), h = createHash('sha256'); assert.deepEqual(Object.keys(T).filter((n) => !n.includes('@')), DA_CHAPADA, 'os nomes das peças sem marca de lugar');
  for (const n of DA_CHAPADA) for (const b of T[n].tudo) h.update(b); const agora = h.digest('hex'); assert.equal(agora, FATIA_1, 'a menina ou alguma peça da chapada mudou; se foi de propósito, o número novo é ' + agora);
});
test('CA-185: o toco da mata tem o tamanho do cone da regra', () => {
  const T = pacote(pasta + 'modelos.bin'), toco = daMata(T, 'cupim'), c = caixa(toco.pontos), cupim = caixa(T.cupim.pontos);
  perto(Math.max(-c[0][0], c[0][1], -c[2][0], c[2][1]), RAIO.cone, 0.12, 'toco, raio'); perto(c[1][1], 1.2, 0.12, 'toco, altura'); entre(c[1][0], -0.2, 0.02, 'toco, o pé no chão');
  for (const j of [0, 2]) perto((c[j][0] + c[j][1]) / 2, 0, 0.1, 'toco, o meio (eixo ' + 'xyz'[j] + ')'); perto(c[1][1], cupim[1][1], 0.1, 'toco, a altura do cupinzeiro da chapada');
  // o que se vê é o que bate: do joelho ao peito o toco é grosso (não uma vareta com capim em volta) e não passa do cone
  const corpo = toco.pontos.filter((p) => p[1] > 0.25 && p[1] < 0.85).map(raio); assert.ok(corpo.length > 20, 'toco, pontos no corpo: ' + corpo.length); entre(Math.max(...corpo), 0.2, RAIO.cone + 0.06, 'toco, raio do corpo');
});
test('CA-185 (peso): as peças e as imagens da mata cabem em 450 KB, cada uma no seu teto, e a pasta com os quatro lugares fica abaixo de 2.150 KB (CA-186)', () => {
  const T = pacote(pasta + 'modelos.bin'), pecas = DA_MATA.reduce((a, n) => a + daMata(T, n).peso, 0) / 1024; assert.ok(pecas <= 170, 'peças da mata: ' + pecas.toFixed(0) + ' KB, o teto é 170');
  for (const [nome, teto] of [['perto-floresta', 140], ['chao-floresta', 25]]) assert.ok(kb(nome + '.webp') > 3 && kb(nome + '.webp') <= teto, `${nome}.webp: ${kb(nome + '.webp').toFixed(0)} KB, o teto é ${teto}`);
  const mata = pecas + kb('perto-floresta.webp') + kb('chao-floresta.webp'), tudo = readdirSync(pasta).reduce((a, n) => a + kb(n), 0);
  assert.ok(mata <= 450, 'a mata: ' + mata.toFixed(0) + ' KB'); assert.ok(tudo < 2150, 'a pasta: ' + tudo.toFixed(0) + ' KB'); console.log(`a mata pesa ${mata.toFixed(0)} KB (peças ${pecas.toFixed(0)}) e a pasta ${tudo.toFixed(0)} KB`);
});
test('fatia 2: as imagens da mata são próprias, do tamanho das da chapada (o chão se repete igual e o fundo de perto tem transparência)', () => {
  assert.deepEqual(medida(pasta + 'chao-floresta.webp').slice(0, 2), medida(pasta + 'chao.webp').slice(0, 2), 'chão da mata, largura e altura'); assert.deepEqual(medida(pasta + 'perto-floresta.webp'), medida(pasta + 'mata.webp'), 'fundo de perto da mata: largura, altura e transparência');
  for (const [a, b] of [['chao-floresta', 'chao'], ['perto-floresta', 'mata']]) assert.ok(!readFileSync(pasta + a + '.webp').equals(readFileSync(pasta + b + '.webp')), `${a}.webp ainda é a cópia de ${b}.webp`);
});
test('fatia 2: as peças da mata são desenhos próprios, não as da chapada', () => {
  const T = pacote(pasta + 'modelos.bin'); for (const n of DA_MATA) assert.ok(!daMata(T, n).bruto.equals(T[n].bruto), `a peça "${n}" da mata ainda é a da chapada`);
});
test('RN-127: as árvores da mata (uma grossa, de raízes em tábua e copa larga; outra fina, mais alta, com cipós) e a samambaia', () => {
  const T = pacote(pasta + 'modelos.bin'), g = daMata(T, 'mangueira'), f = daMata(T, 'jacaranda'), s = daMata(T, 'moita'), tronco = (m) => Math.max(...m.pontos.filter((p, i) => p[1] > 1.5 && p[1] < 3 && terroso(m.cores[i])).map(raio));
  const hg = caixa(g.pontos)[1][1], hf = caixa(f.pontos)[1][1]; entre(hg, 8, 12, 'árvore grossa, altura'); assert.ok(hf > hg + 1.5, `a árvore fina é a mais alta: ${hf.toFixed(1)} m contra ${hg.toFixed(1)}`);
  entre(tronco(g), 0.25, 0.6, 'árvore grossa, raio do tronco'); assert.ok(tronco(f) < tronco(g) * 0.75, `a árvore fina tem o tronco mais fino: ${tronco(f).toFixed(2)} contra ${tronco(g).toFixed(2)}`);
  assert.ok(Math.max(...g.pontos.filter((p) => p[1] < 0.4).map(raio)) > tronco(g) * 1.8, 'a árvore grossa tem raízes em tábua, que abrem no pé');
  for (const [m, o] of [[g, 'grossa'], [f, 'fina']]) { assert.ok(parte(m, verde) > 0.5, `a copa da árvore ${o} é verde: ${parte(m, verde).toFixed(2)}`); assert.ok(parte(m, terroso) > 0.05, `a árvore ${o} tem casca: ${parte(m, terroso).toFixed(2)}`); }
  assert.ok(f.pontos.filter((p) => p[1] > hf * 0.4 && p[1] < hf * 0.6 && raio(p) > 0.8).length >= 6, 'a árvore fina tem cipós pendurados, abaixo da copa e longe do tronco');
  const c = caixa(s.pontos); assert.ok(parte(s, verde) > 0.9, 'a samambaia é toda verde: ' + parte(s, verde).toFixed(2)); entre(c[1][1], 0.6, 1.6, 'samambaia, altura'); entre(Math.max(...s.pontos.map(raio)), 0.7, 1.5, 'samambaia, raio');
});
test('RN-127: a beira da mata ocupa o lugar do barranco da chapada, de terra escura com musgo, e as pontas se encaixam', () => {
  const T = pacote(pasta + 'modelos.bin'), m = daMata(T, 'cerca'), c = caixa(m.pontos), ch = caixa(T.cerca.pontos), claro = (x) => { const t = x.cores.filter(terroso).map((q) => q[0] + q[1] + q[2]).sort((a, b) => a - b); return t[t.length >> 1]; };
  for (const j of [0, 2]) for (const k of [0, 1]) perto(c[j][k], ch[j][k], 0.15, `beira da mata, ${k ? 'fim' : 'começo'} no eixo ${'xyz'[j]}`); entre(c[1][1], 0.3, 0.8, 'beira da mata, altura'); entre(c[1][0], -0.2, 0, 'beira da mata, o pé no chão');
  const ponta = (l) => m.pontos.filter((p) => p[2] * l > 1.19).map((p) => [p[0], p[1]]); assert.ok(ponta(1).length >= 4 && ponta(1).length === ponta(-1).length, 'as duas pontas têm os mesmos pontos');
  for (const l of [-1, 1]) for (const a of ponta(l)) assert.ok(ponta(-l).some((b) => Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.02), `a ponta ${l} não encaixa na outra em x = ${a[0].toFixed(2)}, y = ${a[1].toFixed(2)}`);
  assert.ok(parte(m, terroso) > 0.3 && parte(m, verde) > 0.08, `terra e musgo: ${parte(m, terroso).toFixed(2)} de terra, ${parte(m, verde).toFixed(2)} de verde`); assert.ok(claro(m) < claro(T.cerca) * 0.6, `a terra da mata é escura: ${claro(m).toFixed(2)} contra ${claro(T.cerca).toFixed(2)} da chapada`);
});
test('RN-127: pedra com musgo, tucano num toco de galho e toco de árvore com musgo', () => {
  const T = pacote(pasta + 'modelos.bin'), p = daMata(T, 'pedra'), t = daMata(T, 'vaca'), toco = daMata(T, 'cupim');
  assert.ok(parte(p, verde) > 0.1 && parte(p, verde) < 0.7, 'a pedra tem musgo, e não é só musgo: ' + parte(p, verde).toFixed(2));
  assert.ok(parte(t, preto) > 0.08, 'o tucano é preto: ' + parte(t, preto).toFixed(2)); assert.ok(parte(t, laranja) > 0.01, 'o tucano tem o bico laranja: ' + parte(t, laranja).toFixed(3)); assert.ok(parte(t, terroso) > 0.15, 'o tucano está pousado num toco: ' + parte(t, terroso).toFixed(2)); entre(caixa(t.pontos)[1][1], 1.2, 2.6, 'tucano, altura do poleiro');
  assert.ok(parte(toco, terroso) > 0.4 && parte(toco, verde) > 0.08, `o toco tem casca e musgo: ${parte(toco, terroso).toFixed(2)} de casca, ${parte(toco, verde).toFixed(2)} de verde`);
});
test('RN-127: a cortina de mata fecha a vista no lugar do paredão (6,9 m de frente, uns 7 de altura e 4 de fundo, a frente para +z), com o alto irregular', () => {
  const T = pacote(pasta + 'modelos.bin'), m = daMata(T, 'casa'), c = caixa(m.pontos);
  entre(c[0][0], -3.9, -3.2, 'cortina, lado esquerdo'); entre(c[0][1], 3.2, 3.9, 'cortina, lado direito'); entre(c[1][1], 6, 8.5, 'cortina, altura'); entre(c[1][0], -0.3, 0, 'cortina, o pé no chão'); entre(c[2][1], 1.2, 2.2, 'cortina, a frente'); entre(c[2][1] - c[2][0], 3, 5, 'cortina, o fundo');
  const alto = Array.from({ length: 7 }, (_, i) => Math.max(...m.pontos.filter((p) => p[0] >= -3.5 + i && p[0] < -2.5 + i).map((p) => p[1]))); assert.ok(alto.every((y) => y > 4), 'a cortina fecha de lado a lado: ' + alto.map((y) => y.toFixed(1)));
  assert.ok(Math.max(...alto) - Math.min(...alto) >= 1.2, 'o alto da cortina é irregular (copas), não uma cerca viva aparada: ' + alto.map((y) => y.toFixed(1)));
  assert.ok(parte(m, verde) > 0.6 && parte(m, terroso) > 0.02, `folhagem e troncos: ${parte(m, verde).toFixed(2)} de verde, ${parte(m, terroso).toFixed(2)} de casca`);
});
test('fatia 2: as peças que a mata repete muito cabem nos seus triângulos', () => {
  const T = pacote(pasta + 'modelos.bin');
  for (const [n, teto] of [['mangueira', 500], ['jacaranda', 500], ['moita', 200], ['cerca', 320], ['casa', 1500]]) { const tri = daMata(T, n).faces.length; assert.ok(tri > 20 && tri <= teto, `${n}${MATA}: ${tri} triângulos, o teto é ${teto}`); }
});
// A curva do desenho só move os pontos (FICHA-CAMADA-14.md): peça comprida precisa de pontos pelo caminho. A cortina é posta com x ao longo da descida e até 1,3 vez maior; as árvores, viradas para qualquer lado e até 1,25 vez maiores.
test('FICHA-CAMADA-14: nenhuma peça comprida da mata tem aresta de mais de 5 m no sentido da descida', () => {
  const T = pacote(pasta + 'modelos.bin'), aresta = (m, f) => Math.max(...m.faces.flatMap((t) => [0, 1, 2].map((k) => f(m.pontos[t[k]], m.pontos[t[(k + 1) % 3]]))));
  const cortina = aresta(daMata(T, 'casa'), (a, b) => Math.abs(a[0] - b[0])) * 1.3; assert.ok(cortina <= 5, 'cortina: aresta de ' + cortina.toFixed(1) + ' m');
  for (const n of ['mangueira', 'jacaranda']) { const a = aresta(daMata(T, n), (p, q) => Math.hypot(p[0] - q[0], p[2] - q[2])) * 1.25; assert.ok(a <= 5, `${n}${MATA}: aresta de ${a.toFixed(1)} m`); }
});
