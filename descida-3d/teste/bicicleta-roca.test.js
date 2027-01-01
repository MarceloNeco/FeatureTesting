// A roça, o terceiro lugar da descida de bicicleta (FICHA-CAMADA-11.md, fatia 3, RN-128): as peças e as duas imagens. CA-186 (peso) e o desenho da RN-128.
// Sem navegador: lê o pacote e os arquivos. Onde cada coisa é posta, a roda que gira e a porteira uma vez só (CA-187) são do cena.js.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync, statSync } from 'node:fs';
const pasta = new URL('../bicicleta/', import.meta.url).pathname, ROCA = '@roca';
const TETOS = { cerca: 260, mangueira: 700, jacaranda: 500, moita: 200, pedra: 500, vaca: 1000, casa: 1500, porteira: 900, catavento: 700, roda: 400 }, DA_ROCA = Object.keys(TETOS);
/** Abre o pacote: para cada peça, os pontos [x, y, z], as cores [r, g, b] de 0 a 1, os triângulos, quanto ela pesa e os pontos como estão no arquivo. */
function pacote(arquivo) {
  const bin = readFileSync(arquivo), tam = bin.readUInt32LE(0), CAB = JSON.parse(bin.subarray(4, 4 + tam)), base = 4 + tam, q4 = (n) => Math.ceil(n / 4) * 4, r = {};
  for (const nome in CAB) { const m = CAB[nome];
    r[nome] = { pontos: Array.from({ length: m.n }, (_, i) => [0, 1, 2].map((j) => bin.readInt16LE(base + m.pos + i * 6 + j * 2) / 32767 * m.escala)), cores: Array.from({ length: m.n }, (_, i) => [0, 1, 2].map((j) => (bin[base + m.cor + i * 3 + j] / 255) ** 2)),
      faces: Array.from({ length: m.i / 3 }, (_, i) => [0, 1, 2].map((j) => bin.readUInt16LE(base + m.idx + (i * 3 + j) * 2))), peso: q4(m.n * 6) + 2 * q4(m.n * 3) + q4(m.i * 2), bruto: bin.subarray(base + m.pos, base + m.pos + m.n * 6) }; }
  return r;
}
/** Largura, altura e se tem transparência, lidas do começo de um arquivo .webp. */
function medida(arquivo) {
  const b = readFileSync(arquivo), tipo = b.toString('latin1', 12, 16);
  if (tipo === 'VP8X') return [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3), !!(b[20] & 16)];
  if (tipo === 'VP8 ') return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff, false];
  const n = b.readUInt32LE(21); return [1 + (n & 0x3fff), 1 + (n >> 14 & 0x3fff), !!(n >> 28 & 1)];
}
const caixa = (P) => [0, 1, 2].map((j) => [Math.min(...P.map((p) => p[j])), Math.max(...P.map((p) => p[j]))]), kb = (n) => statSync(pasta + n).size / 1024;
const parte = (m, f) => m.cores.filter(f).length / m.cores.length, entre = (v, a, b, o) => assert.ok(v >= a && v <= b, `${o}: ${v.toFixed(3)}, e devia ficar entre ${a} e ${b}`);
const verde = ([r, g, b]) => g > r * 1.15 && g > b * 1.15, amarelo = ([r, g, b]) => r > 0.5 && g > 0.3 && b < g * 0.5, branco = (c) => Math.min(...c) > 0.6, escuro = (c) => Math.max(...c) < 0.07;
const vermelho = ([r, g, b]) => r > 0.4 && g < 0.1 && b < 0.1, laranja = ([r, g, b]) => r > 0.4 && g > 0.08 && g < r * 0.7 && b < 0.1, madeira = ([r, g, b]) => r > g * 1.15 && g > b * 1.15, palha = ([r, g, b]) => r > 0.45 && g > 0.35 && b > 0.1 && b < g * 0.8;
const onde = (m, f) => m.pontos.filter((p, i) => f(p, m.cores[i])), raio = (p) => Math.hypot(p[0], p[2]);
let T; const roca = (n) => { T ||= pacote(pasta + 'modelos.bin'); assert.ok(T[n + ROCA], `falta o modelo ${n}${ROCA}`); return T[n + ROCA]; };

test('RN-128: cada peça da roça existe no pacote, com o nome do lugar; obstáculo é o da terra (nenhum a mais)', () => {
  for (const n of DA_ROCA) roca(n);
  assert.deepEqual(Object.keys(T).filter((n) => n.endsWith(ROCA)).sort(), DA_ROCA.map((n) => n + ROCA).sort());
});
test('CA-186: cada peça cabe nos seus triângulos', () => { for (const n of DA_ROCA) entre(roca(n).faces.length, 40, TETOS[n], n + ', triângulos'); });
test('CA-186: as peças da roça cabem em 170 KB, o fundo de perto em 140 KB e o chão em 25 KB', () => {
  const pecas = DA_ROCA.reduce((a, n) => a + roca(n).peso, 0) / 1024; entre(pecas, 20, 170, 'peças da roça, KB'); entre(kb('perto-roca.webp'), 3, 140, 'perto-roca.webp, KB'); entre(kb('chao-roca.webp'), 3, 25, 'chao-roca.webp, KB');
  console.log(`roça: peças ${pecas.toFixed(0)} KB, fundo ${kb('perto-roca.webp').toFixed(0)} KB, chão ${kb('chao-roca.webp').toFixed(0)} KB`);
});
test('fatia 3: as imagens da roça são próprias, do tamanho das da chapada, e o fundo tem transparência', () => {
  assert.deepEqual(medida(pasta + 'chao-roca.webp').slice(0, 2), medida(pasta + 'chao.webp').slice(0, 2)); assert.deepEqual(medida(pasta + 'perto-roca.webp'), medida(pasta + 'mata.webp'));
  for (const [a, b] of [['chao-roca', 'chao'], ['perto-roca', 'mata']]) assert.ok(!readFileSync(pasta + a + '.webp').equals(readFileSync(pasta + b + '.webp')), `${a}.webp ainda é a cópia de ${b}.webp`);
});
test('fatia 3: as peças da roça são desenhos próprios, não as da chapada', () => { for (const n of DA_ROCA) { const m = roca(n); assert.ok(!T[n] || !m.bruto.equals(T[n].bruto), `a peça "${n}" da roça ainda é a da chapada`); } });
test('FICHA-CAMADA-14: nenhuma peça da roça tem aresta de mais de 5 m no sentido da descida', () => {
  for (const n of DA_ROCA) { const m = roca(n), gira = ['casa', 'mangueira', 'jacaranda', 'moita', 'pedra', 'vaca'].includes(n);
    const a = Math.max(...m.faces.flatMap((t) => [0, 1, 2].map((k) => { const p = m.pontos[t[k]], q = m.pontos[t[(k + 1) % 3]]; return gira ? Math.hypot(p[0] - q[0], p[2] - q[2]) * 1.4 : Math.abs(p[2] - q[2]); }))); assert.ok(a <= 5, `${n}: aresta de ${a.toFixed(1)} m`); }
});
test('RN-128: a cerca é de madeira, com cerca de 1,1 m, um moirão no meio do lance e as travessas emendando de ponta a ponta', () => {
  const m = roca('cerca'), c = caixa(m.pontos);
  entre(c[1][1], 0.95, 1.25, 'altura'); entre(c[1][0], -0.2, 0, 'o pé no chão'); entre(c[2][0], -1.21, -1.19, 'começo do lance'); entre(c[2][1], 1.19, 1.21, 'fim do lance'); entre(c[0][0], -0.5, 0, 'lado da pista'); entre(c[0][1], 0.1, 0.8, 'lado de fora');
  const ponta = (l) => onde(m, (p) => p[2] * l > 1.19), alturas = new Set(ponta(1).map((p) => Math.round(p[1] * 4)));
  assert.ok(ponta(1).length >= 6 && ponta(1).length === ponta(-1).length && alturas.size >= 2, `travessas nas pontas: ${ponta(1).length} e ${ponta(-1).length} pontos, ${alturas.size} alturas`);
  for (const l of [-1, 1]) for (const a of ponta(l)) assert.ok(ponta(-l).some((b) => Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.01), `a ponta ${l} não emenda em x=${a[0].toFixed(2)} y=${a[1].toFixed(2)}`);
  assert.ok(onde(m, (p) => Math.abs(p[2]) < 0.2 && p[1] > 0.95).length >= 3, 'o moirão fica no meio e passa das travessas');
  assert.ok(parte(m, madeira) > 0.4 && parte(m, verde) > 0.08, `madeira ${parte(m, madeira).toFixed(2)}, capim ${parte(m, verde).toFixed(2)}`);
});
test('RN-128: mangueira de copa redonda e cerrada, tronco curto e grosso, com mangas', () => {
  const m = roca('mangueira'), c = caixa(m.pontos), tronco = onde(m, (p, q) => p[1] > 0.4 && p[1] < 1.4 && madeira(q));
  entre(c[1][1], 5.2, 7, 'altura'); entre(c[0][1] - c[0][0], 4.2, 7, 'largura da copa'); entre(c[2][1] - c[2][0], 4.2, 7, 'fundo da copa'); assert.ok(tronco.length >= 6, 'tem tronco'); entre(Math.max(...tronco.map(raio)), 0.3, 0.7, 'raio do tronco');
  entre(parte(m, verde), 0.6, 0.95, 'copa verde'); entre(parte(m, amarelo), 0.02, 0.2, 'mangas amarelas');
});
test('RN-128: touceira de bananeira, de folhas compridas e claras em arco, com um cacho', () => {
  const m = roca('jacaranda'), c = caixa(m.pontos);
  entre(c[1][1], 3.4, 4.8, 'altura'); entre(c[0][1] - c[0][0], 3, 6, 'largura'); entre(parte(m, verde), 0.6, 0.95, 'verde'); entre(parte(m, amarelo), 0.02, 0.25, 'o cacho de bananas');
  entre(parte(m, ([r, g, b]) => verde([r, g, b]) && g > 0.25), 0.25, 1, 'o verde é vivo e claro');
});
test('RN-128: moita de capim alto com florezinhas amarelas e brancas', () => {
  const m = roca('moita'), c = caixa(m.pontos); entre(c[1][1], 0.5, 1.2, 'altura'); entre(c[0][1] - c[0][0], 0.6, 2, 'largura');
  entre(parte(m, verde), 0.55, 0.95, 'capim'); entre(parte(m, amarelo), 0.02, 0.25, 'flores amarelas'); entre(parte(m, branco), 0.02, 0.25, 'flores brancas');
});
test('RN-128: abóboras entre folhas, baixas (não parecem obstáculo)', () => {
  const m = roca('pedra'), c = caixa(m.pontos); entre(c[1][1], 0.35, 0.72, 'altura'); entre(parte(m, laranja), 0.3, 0.85, 'abóbora laranja'); entre(parte(m, verde), 0.12, 0.6, 'folhas');
});
test('RN-128: vaca branca malhada de escuro, de pé, com quatro pernas no chão', () => {
  const m = roca('vaca'), c = caixa(m.pontos); entre(c[1][1], 1.4, 2, 'altura'); entre(c[0][1] - c[0][0], 2, 3.2, 'comprimento'); entre(c[1][0], -0.15, 0.02, 'cascos no chão');
  entre(parte(m, branco), 0.4, 0.8, 'branco'); entre(parte(m, escuro), 0.15, 0.5, 'manchas escuras');
  const pe = onde(m, (p) => p[1] < 0.15), quadrantes = new Set(pe.map((p) => (p[0] > 0 ? 'f' : 't') + (p[2] > 0 ? 'd' : 'e'))); assert.equal(quadrantes.size, 4, 'quatro pernas');
});
test('RN-128: milharal em bloco de 7 m por 4, com pés altos, espigas amarelas, pendões de palha e o alto irregular', () => {
  const m = roca('casa'), c = caixa(m.pontos); entre(c[0][1] - c[0][0], 6.4, 7.8, 'largura'); entre(c[2][0], -3.6, -2.4, 'fundo'); entre(c[2][1], 0.6, 1.4, 'frente'); entre(c[1][1], 2.3, 3, 'altura'); entre(c[1][0], -0.3, 0, 'o pé no chão');
  entre(parte(m, verde), 0.6, 0.92, 'pés verdes'); entre(parte(m, amarelo), 0.04, 0.2, 'espigas'); entre(parte(m, palha), 0.03, 0.2, 'pendões');
  const alto = Array.from({ length: 7 }, (_, i) => Math.max(...m.pontos.filter((p) => p[0] >= -3.5 + i && p[0] < -2.5 + i).map((p) => p[1]))); assert.ok(alto.every((y) => y > 1.9), 'fecha de lado a lado: ' + alto.map((y) => y.toFixed(1))); assert.ok(Math.max(...alto) - Math.min(...alto) >= 0.2, 'o alto é irregular');
});
test('CA-187: a porteira aberta: moirões fora da pista, nada dela entre -5,6 e 5,6 abaixo de 4 m, viga por cima e as folhas abertas para a descida', () => {
  const m = roca('porteira'), c = caixa(m.pontos);
  for (const t of m.faces) { const P = t.map((i) => m.pontos[i]), x = caixa(P)[0]; if (x[0] < 5.6 && x[1] > -5.6) assert.ok(Math.min(...P.map((p) => p[1])) >= 4, `dentro da pista, a ${Math.min(...P.map((p) => p[1])).toFixed(2)} m de altura`); }
  entre(c[0][0], -7, -6.3, 'lado esquerdo'); entre(c[0][1], 6.3, 7, 'lado direito'); entre(c[1][1], 4.6, 6, 'altura'); entre(c[2][0], -4.8, -2.4, 'as folhas vão para -z'); entre(c[2][1], 0.2, 1, 'a frente');
  assert.ok(onde(m, (p) => Math.abs(p[0]) < 0.8 && p[1] > 4).length >= 6, 'há viga e enfeite no meio, no alto');
  for (const l of [-1, 1]) { const folha = onde(m, (p) => p[0] * l > 5.75 && p[0] * l < 6.65 && p[2] < -2 && p[1] < 1.7); assert.ok(folha.length >= 4, `folha do lado ${l}`); }
});
test('CA-187: a torre do cata-vento: uns 8 m, quatro pés, caixa d’água no pé, leme atrás e a ponta do eixo em (0, 8, 0,35), sem pás', () => {
  const m = roca('catavento'), c = caixa(m.pontos); entre(c[1][1], 8.2, 9.2, 'altura com o leme'); entre(c[1][0], -0.3, 0, 'o pé no chão');
  const pes = new Set(onde(m, (p) => p[1] < 0.2 && Math.abs(p[0]) < 1.5 && Math.abs(p[0]) > 0.7 && Math.abs(p[2]) > 0.7).map((p) => `${Math.sign(p[0])}${Math.sign(p[2])}`)); assert.equal(pes.size, 4, 'quatro pés');
  assert.ok(onde(m, (p) => Math.hypot(p[0], p[1] - 8, p[2] - 0.35) < 0.14).length >= 3, 'o eixo chega em (0, 8, 0,35)');
  assert.ok(onde(m, (p) => p[2] < -1.3 && p[1] > 7.4).length >= 3, 'o leme fica atrás'); assert.equal(onde(m, (p) => p[1] > 6.4 && p[2] > 0.42).length, 0, 'nada na frente do lugar das pás');
  assert.ok(onde(m, (p) => Math.abs(p[0]) > 1.2 && p[1] < 1.6).length >= 10, 'caixa d’água no pé');
});
test('CA-187: a roda: 12 a 16 pás de 1,5 m, centradas na origem, viradas para +z, com uma ponta vermelha', () => {
  const m = roca('roda'), c = caixa(m.pontos), R = Math.max(...m.pontos.map((p) => Math.hypot(p[0], p[1])));
  entre(R, 1.42, 1.58, 'raio'); entre(c[2][1] - c[2][0], 0.04, 0.4, 'é fina em z'); entre(c[2][0], -0.25, 0.05, 'z'); for (const j of [0, 1]) entre((c[j][0] + c[j][1]) / 2, -0.12, 0.12, 'centro');
  const angulos = onde(m, (p) => Math.hypot(p[0], p[1]) > 1.35).map((p) => Math.atan2(p[1], p[0])).sort((a, b) => a - b), vaos = angulos.filter((a, i) => (i ? a - angulos[i - 1] : a + 2 * Math.PI - angulos[angulos.length - 1]) > 0.12).length;
  entre(vaos, 12, 16, 'pás'); const v = onde(m, (p, q) => vermelho(q) && Math.hypot(p[0], p[1]) > 0.9).map((p) => Math.atan2(p[1], p[0])); assert.ok(v.length >= 3, 'tem ponta vermelha');
  assert.ok(v.every((a) => Math.abs(Math.atan2(Math.sin(a - v[0]), Math.cos(a - v[0]))) < 0.5), 'só uma pá é vermelha');
});
