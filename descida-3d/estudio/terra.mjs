// As coisas da chapada, o primeiro lugar da descida de bicicleta (FICHA-CAMADA-11.md). As que são obstáculo têm o tamanho da regra (regras.js), igual às do sítio, da neve e da rua.
// Quase tudo é peça montada (pano, cano, bola), de quina viva e cor chapada, como brinquedo; só pedra e cupinzeiro são esculpidos. As ferramentas de montar são as mesmas de rua.mjs.
// Os nomes de quem fica na beira dizem o lugar que a peça ocupa na trilha, não o que ela é: em cada lugar da descida (chapada, mata, sítio, praia) o desenho muda e o lugar fica.
// Onde cada lugar fica (de que lado, a que distância, de quanto em quanto) quem decide é o jogo (cena.js). Na disposição de campo, que a chapada usa hoje, o paredão, o mourão e o enfeite não são postos.
import { V, semente, elipse, cano, caixa, ruido, linear, misto, escultura, folhas, juntar } from './sdf.mjs'; import { estrela as dourada } from './sitio.mjs';
const TAU = Math.PI * 2, cruz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], ponto = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const nova = () => ({ pos: [], nor: [], cor: [], idx: [], oss: [], pes: [] }), C = (c) => (typeof c === 'string' ? linear(c) : c), tom = (c, k) => V.mul(C(c), k);
const tosco = (f, q, a) => (p) => f(p) + a * ruido(p[0] * q, p[1] * q, p[2] * q);
/** A mesma forma, girada em volta do eixo de pé que passa por [x, z]. */
const girado = (f, ang, [x, z]) => { const c = Math.cos(ang), s = Math.sin(ang); return (p) => f([(p[0] - x) * c - (p[2] - z) * s, p[1], (p[0] - x) * s + (p[2] - z) * c]); };
/** Arenito: duas cores em manchas, risco escuro de camada e o lado de cima mais claro. */
const arenito = (a, b) => (p, n) => tom(misto(C(a), C(b), 0.5 + 0.5 * ruido(p[0] * 3, p[1] * 8, p[2] * 3)), (Math.sin(p[1] * 30 + 3 * ruido(p[0] * 2, p[1] * 2, p[2] * 2)) > 0.72 ? 0.8 : 1) * (n[1] > 0.6 ? 1.14 : 1));

// ---------- ferramentas de montar ----------
/** Face de quatro cantos, em volta no sentido contrário ao do relógio para quem olha de fora. cor vale para a e b, cor2 para c e d. */
function face(m, a, b, c, d, cor, cor2 = cor) { const n = V.norm(cruz(V.sub(b, a), V.sub(d, a))), k = m.pos.length; m.pos.push(a, b, c, d); m.nor.push(n, n, n, n); m.cor.push(C(cor), C(cor), C(cor2), C(cor2)); m.idx.push(k, k + 1, k + 2, k, k + 2, k + 3); }
function tri(m, a, b, c, cor, cor2 = cor) { const n = V.norm(cruz(V.sub(b, a), V.sub(c, a))), k = m.pos.length; m.pos.push(a, b, c); m.nor.push(n, n, n); m.cor.push(C(cor), C(cor), C(cor2)); m.idx.push(k, k + 1, k + 2); }
/** Desenho deitado (no chão ou numa rampa): pontos [x, z] em volta, altura dada por y(x, z); a face sempre olha para cima. */
function deitado(m, pts, y, cor, cor2 = cor) { const P = pts.map(([x, z]) => [x, y(x, z), z]); if (cruz(V.sub(P[1], P[0]), V.sub(P[P.length - 1], P[0]))[1] < 0) P.reverse(); if (P.length === 3) tri(m, ...P, cor, cor2); else face(m, ...P, cor, cor2); }
/** Pano: uma folha de pontos P(u, v), u e v de 0 a 1, com a luz certa em cada dobra. A frente é o lado para onde aponta (P cresce em u) x (P cresce em v). */
function pano(m, P, nu, nv, cor) {
  const k = m.pos.length, e = 0.004;
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = i / nu, v = j / nv, p = P(u, v), n = V.norm(cruz(V.sub(P(u + e, v), P(u - e, v)), V.sub(P(u, v + e), P(u, v - e)))); m.pos.push(p); m.nor.push(n[0] * n[0] + n[1] * n[1] + n[2] * n[2] > 0.5 ? n : [0, 1, 0]); m.cor.push(typeof cor === 'function' ? cor(u, v, p, n) : C(cor)); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = k + j * (nu + 1) + i, b = a + nu + 1; m.idx.push(a, a + 1, b + 1, a, b + 1, b); }
}
/** Curva macia que passa por todos os pontos dados; devolve n + 1 pontos. */
function curva(pts, n) {
  const P = (i) => pts[Math.max(0, Math.min(pts.length - 1, i))], r = [];
  for (let q = 0; q <= n; q++) { const t = q / n * (pts.length - 1), i = Math.min(pts.length - 2, Math.floor(t)), f = t - i, a = P(i - 1), b = P(i), c = P(i + 1), d = P(i + 2); r.push([0, 1, 2].map((k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * f + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * f * f + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * f * f * f))); }
  return r;
}
/** Cano que segue os pontos. raio e cor podem mudar ao longo dele e em volta (função de t, de 0 a 1, e do número do lado). */
function tubo(m, pts, raio, cor, lados = 6, tampa = false) {
  const n = pts.length, k = m.pos.length; let u = null, t;
  for (let i = 0; i < n; i++) {
    t = V.norm(V.sub(pts[Math.min(n - 1, i + 1)], pts[Math.max(0, i - 1)])); u = u ? V.norm(V.sub(u, V.mul(t, ponto(u, t)))) : V.norm(cruz(t, Math.abs(t[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]));
    const w = cruz(t, u);
    for (let j = 0; j <= lados; j++) { const a = j / lados * TAU, d = V.add(V.mul(u, Math.cos(a)), V.mul(w, Math.sin(a))), r = typeof raio === 'function' ? raio(i / (n - 1), j % lados) : raio; m.pos.push(V.add(pts[i], V.mul(d, r))); m.nor.push(d); m.cor.push(typeof cor === 'function' ? cor(i / (n - 1), j % lados) : C(cor)); }
    if (i) for (let j = 0; j < lados; j++) { const a = k + (i - 1) * (lados + 1) + j, b = a + lados + 1; m.idx.push(a, b, a + 1, a + 1, b, b + 1); }
  }
  if (tampa) { const b = m.pos.length - lados - 1, q = m.pos.length; m.pos.push(pts[n - 1]); m.nor.push(t); m.cor.push(m.cor[b]); for (let j = 0; j < lados; j++) m.idx.push(b + j, b + j + 1, q); }
}
/** Bola (ou ovo, com três raios), mais escura embaixo. */
function bola(m, c, r, cor, na = 8, nb = 5) {
  const R = typeof r === 'number' ? [r, r, r] : r, k = m.pos.length;
  for (let j = 0; j <= nb; j++) for (let i = 0; i <= na; i++) { const b = j / nb * Math.PI, a = i / na * TAU, d = [Math.sin(b) * Math.cos(a), Math.cos(b), Math.sin(b) * Math.sin(a)], p = [0, 1, 2].map((q) => c[q] + d[q] * R[q]), n = V.norm([d[0] / R[0], d[1] / R[1], d[2] / R[2]]); m.pos.push(p); m.nor.push(n); m.cor.push(tom(typeof cor === 'function' ? cor(p, n) : cor, 0.74 + 0.26 * (n[1] * 0.5 + 0.5))); }
  for (let j = 0; j < nb; j++) for (let i = 0; i < na; i++) { const a = k + j * (na + 1) + i, b = a + na + 1; m.idx.push(a, a + 1, b + 1, a, b + 1, b); }
}
/** Gira a peça inteira em volta de um eixo ('x', 'y' ou 'z') e depois leva para outro lugar. */
function levar(m, para = [0, 0, 0], eixo = 'y', ang = 0) {
  const c = Math.cos(ang), s = Math.sin(ang), [i, j] = eixo === 'y' ? [2, 0] : eixo === 'x' ? [1, 2] : [0, 1], g = (v) => { const r = [...v]; r[i] = v[i] * c - v[j] * s; r[j] = v[i] * s + v[j] * c; return r; };
  m.pos = m.pos.map((p) => V.add(g(p), para)); m.nor = m.nor.map(g); return m;
}
/** Capim: n folhas compridas de duas dobras, que caem para fora. onde(r, i) devolve o pé p e para onde a folha vai d. cores: o pé, e as duas da folha. */
function capim(m, n, onde, { alto, larg, cores, seed, cai = 0.35 }) {
  const r = semente(seed);
  for (let i = 0; i < n; i++) {
    const { p, d } = onde(r, i), h = alto * (0.55 + r() * 0.6), l = V.mul(V.norm(cruz(d, [0.01, 1, 0.02])), larg * (0.7 + r() * 0.6)), fora = V.norm([d[0], 0, d[2] + 1e-6]), meio = V.add(p, V.mul(d, h * 0.55)), ponta = V.add(V.add(p, V.mul(d, h)), V.add(V.mul(fora, h * cai), [0, -h * cai * 0.45, 0]));
    const nn = V.norm([d[0] * 0.5, 1, d[2] * 0.5]), k = m.pos.length, c = misto(C(cores[1]), C(cores[2]), r()), e = misto(C(cores[0]), c, 0.3);
    m.pos.push(V.sub(p, l), V.add(p, l), V.add(meio, V.mul(l, 0.6)), V.sub(meio, V.mul(l, 0.6)), ponta); for (let j = 0; j < 5; j++) m.nor.push(nn); m.cor.push(e, e, c, c, tom(c, 1.12)); m.idx.push(k, k + 1, k + 2, k, k + 2, k + 3, k + 3, k + 2, k + 4);
  }
}
/** Folha em losango: sai de p na direção d, com a largura para o lado l. */
function folha(m, p, d, l, comp, larg, cor, nn) { const k = m.pos.length, c = C(cor), q = V.add(p, V.mul(d, comp * 0.45)); m.pos.push(p, V.add(q, V.mul(l, larg)), V.add(p, V.mul(d, comp)), V.sub(q, V.mul(l, larg))); for (let j = 0; j < 4; j++) m.nor.push(nn); m.cor.push(tom(c, 0.7), c, tom(c, 1.14), c); m.idx.push(k, k + 1, k + 2, k, k + 2, k + 3); }
const OURO = ['#b98a2a', '#e9c452', '#f6e08a'], roda = (r, raio, sobe = 1) => { const a = r() * TAU, q = Math.sqrt(r()) * raio; return { p: [Math.cos(a) * q, -0.03, Math.sin(a) * q], d: V.norm([Math.cos(a) * (0.2 + q / raio * 0.55), sobe, Math.sin(a) * (0.2 + q / raio * 0.55)]) }; };

// ---------- obstáculos ----------
/** Pedras empilhadas, de arenito claro: 1,26 x 1,2 x 1,1 (o "cubo" da regra). */
export function pedras() {
  const pilha = [[0, 0.17, 0, 0.59, 0.17, 0.5, 0.1, '#c98458', '#dba070'], [0.05, 0.46, -0.02, 0.5, 0.13, 0.44, -0.25, '#d9a273', '#eab98c'], [-0.05, 0.7, 0.03, 0.42, 0.12, 0.38, 0.3, '#c47a4e', '#d99a68'], [0.06, 0.91, -0.01, 0.31, 0.1, 0.3, -0.5, '#e2ab7c', '#f0c79c'], [-0.02, 1.1, 0.02, 0.2, 0.1, 0.2, 0.2, '#cf8e5e', '#e2a878']];
  const m = escultura(pilha.map(([x, y, z, a, b, c, g, c1, c2]) => ({ f: tosco(girado(caixa([0, y, 0], [a, b, c], 0.07), g, [x, z]), 6, 0.009), cor: arenito(c1, c2) })), { min: [-0.78, -0.1, -0.72], max: [0.78, 1.32, 0.72], passo: 0.082, chao: 0 });
  return m;
}
/** Cupinzeiro de terra vermelha: 0,4 de raio e 1,2 de altura (o "cone" da regra). */
export function cupinzeiro() {
  const terra = (p, n) => (ruido(p[0] * 13, p[1] * 13, p[2] * 13) > 0.62 ? linear('#4f2614') : tom(misto(linear('#8a4426'), linear('#cc7442'), 0.42 + 0.4 * ruido(p[0] * 5, p[1] * 5, p[2] * 5) + p[1] * 0.22), n[1] > 0.5 ? 1.14 : 1));
  const m = escultura([{ f: cano([0, 0.12, 0], [0.02, 0.86, 0.01], 0.31, 0.15), cor: terra }, { f: elipse([0.03, 1.03, 0.01], [0.13, 0.17, 0.13]), cor: terra, k: 0.1 }, { f: cano([0.15, 0.1, 0.07], [0.19, 0.5, 0.09], 0.17, 0.1), cor: terra, k: 0.1 }, { f: cano([-0.16, 0.08, -0.05], [-0.19, 0.36, -0.06], 0.16, 0.1), cor: terra, k: 0.1 }].map((s) => ({ ...s, f: tosco(tosco(s.f, 7, 0.028), 17, 0.012) })), { min: [-0.6, -0.12, -0.58], max: [0.6, 1.32, 0.58], passo: 0.068, chao: 0 });
  capim(m, 14, (r) => { const a = r() * TAU; return { p: [Math.cos(a) * 0.34, -0.02, Math.sin(a) * 0.34], d: V.norm([Math.cos(a) * 0.3, 1, Math.sin(a) * 0.3]) }; }, { alto: 0.22, larg: 0.02, cores: OURO, seed: 9, cai: 0.2 });
  return m;
}
/** Tronco caído de lado a lado, com musgo e cogumelos: 10 de comprido (o jogo estica até a largura da trilha), 0,45 de altura. */
export function troncoCaido() {
  const m = nova(), R = 0.205, cy = (x) => 0.214 + 0.012 * Math.sin(x * 1.7), cz = (x) => 0.03 * Math.sin(x * 1.1), raio = (x, a) => R * (1 + 0.05 * Math.sin(a * 5 + x * 2) + 0.05 * ruido(x * 1.3, Math.cos(a) * 2, Math.sin(a) * 2));
  const pele = (x, a) => { const q = raio(x, a); return [x, cy(x) + q * Math.cos(a), cz(x) - q * Math.sin(a)]; };
  pano(m, (u, v) => pele(-5 + 10 * u, v * TAU), 40, 10, (u, v, p) => { const a = v * TAU, cima = Math.cos(a), x = p[0];
    if (cima > 0.3 && ruido(x * 1.7, 3, 0) + 0.2 * cima > 0.36) return tom(misto(linear('#4f8f30'), linear('#8cc246'), 0.5 + 0.5 * ruido(x * 9, a * 3, 5)), 0.85 + 0.2 * cima);
    return tom(misto(linear('#553a26'), linear('#8f6a48'), 0.5 + 0.5 * ruido(x * 2.2, a * 4, 1)), (Math.round(a * 9 / TAU + ruido(x * 0.7, 0, 0)) % 2 ? 0.82 : 1) * (0.72 + 0.28 * (cima * 0.5 + 0.5))); });
  // as duas pontas serradas, com os anéis da madeira
  for (const s of [-1, 1]) { const k = m.pos.length, c = [s * 5, cy(s * 5), cz(s * 5)]; m.pos.push(c); m.nor.push([s, 0, 0]); m.cor.push(linear('#f0d09a'));
    for (let j = 0; j <= 10; j++) { const a = j / 10 * TAU; m.pos.push([s * 5, c[1] + R * 0.94 * Math.cos(a), c[2] - R * 0.94 * Math.sin(a)]); m.nor.push([s, 0, 0]); m.cor.push(linear(j % 2 ? '#c99a5e' : '#b98148')); if (j) m.idx.push(k, k + j, k + j + 1); } }
  // tocos de galho, cogumelos vermelhos de pinta branca e capim no pé
  for (const [x, a, c] of [[-3.3, -0.9, 0.2], [2.5, -1.1, 0.17]]) { const p = pele(x, a); tubo(m, [p, V.add(p, [0.06, 0.07, 0.09]), V.add(p, [0.1, 0.1, c])], (t) => 0.06 - 0.02 * t, (t) => misto(linear('#553a26'), linear('#d9b27c'), t > 0.9 ? 1 : 0.2), 6, true); }
  for (const [x, a, t] of [[-2.2, -0.75, 1], [-1.95, -0.45, 0.7], [1.1, -0.8, 0.9], [3.2, -0.55, 1], [3.42, -0.85, 0.65]]) { const p = pele(x, a), n = [0, Math.cos(a), -Math.sin(a)], h = 0.06 * t, q = V.add(p, V.mul(n, h));
    tubo(m, [p, q], 0.018 * t, '#f4ead8', 5); bola(m, V.add(q, [0, 0.012, 0]), [0.07 * t, 0.045 * t, 0.07 * t], (pp, nn) => (nn[1] < -0.2 ? linear('#f4ead8') : ruido(pp[0] * 40, pp[1] * 40, pp[2] * 40) > 0.45 ? linear('#ffffff') : linear('#e8322e')), 8, 4); }
  capim(m, 44, (r, i) => { const z = i % 3 ? 0.2 : -0.2; return { p: [(r() * 2 - 1) * 4.85, -0.02, z + (r() - 0.5) * 0.06], d: V.norm([(r() - 0.5) * 0.7, 1, Math.sign(z) * (0.25 + r() * 0.3)]) }; }, { alto: 0.3, larg: 0.022, cores: OURO, seed: 11, cai: 0.25 });
  return m;
}
/** Cipó de uma árvore à outra, com fios e folhas pendurados: nada abaixo de VAO entre os dois troncos. */
export function cipo(VAO) {
  const m = nova(), r = semente(29), fio = (x) => VAO + 0.5 + 0.45 * (x / 5.45) ** 2, FUNDO = VAO + 0.02, N = 30, verdes = ['#2f8a30', '#3c9a34', '#6fb83a', '#9fd43e'];
  // as duas árvores: tronco torto e uma copa pequena
  for (const s of [-1, 1]) {
    tubo(m, curva([[s * 5.45, -0.1, 0], [s * 5.36, 1.0, 0.03], [s * 5.5, 2.0, -0.02], [s * 5.62, 3.05, 0]], 7), (t) => 0.2 - 0.1 * t, (t, j) => tom(misto(linear('#5d4634'), linear('#8a6c50'), t), j % 2 ? 0.85 : 1), 7, true);
    const copa = folhas([{ c: [s * 5.75, 3.45, 0], r: 0.95 }, { c: [s * 6.4, 3.05, 0.15], r: 0.65 }], { n: 110, tam: 0.42, cores: ['#2f7a2c', '#4fa83a', '#a4d44a'], seed: s + 3 }); for (const k of ['pos', 'nor', 'cor']) m[k].push(...copa[k]); m.idx.push(...copa.idx.map((i) => i + m.pos.length - copa.pos.length));
  }
  // o cipó grosso, torcido, e um mais fino enrolado nele
  tubo(m, Array.from({ length: N }, (_, i) => { const x = -5.5 + i * 11 / (N - 1); return [x, fio(x), 0.025 * Math.sin(x * 2.3)]; }), 0.065, (t, j) => linear((j + Math.round(t * (N - 1))) % 2 ? '#5a4a2c' : '#7d6a40'), 6);
  tubo(m, Array.from({ length: 45 }, (_, i) => { const x = -5.4 + i * 10.8 / 44; return [x, fio(x) + 0.085 * Math.cos(x * 4.2), 0.085 * Math.sin(x * 4.2)]; }), 0.025, '#6f8a3a', 4);
  // a cortina: fios que descem do cipó, com folhas dos dois lados e uma flor na ponta de alguns
  const cai = (x, z, fundo, flor) => {
    const alto = fio(x) - 0.04, n = Math.max(2, Math.round((alto - fundo) / 0.13)), w = 0.011, c = linear('#4f7a2c'), balanco = (y) => 0.03 * Math.sin((alto - y) * 6 + x * 3);
    face(m, [x - w, alto, z], [x - w, fundo + 0.04, z + balanco(fundo)], [x + w, fundo + 0.04, z + balanco(fundo)], [x + w, alto, z], c);
    for (let i = 0; i < n; i++) { const y = alto - (i + 0.3 + r() * 0.4) * (alto - fundo - 0.1) / n, s = (i + (r() < 0.2 ? 1 : 0)) % 2 ? 1 : -1, comp = Math.min(0.24 + r() * 0.08, y - fundo), d = V.norm([s * (0.55 + r() * 0.35), -1, (r() - 0.5) * 0.5]);
      if (comp > 0.05) folha(m, [x, y, z + balanco(y)], d, [0.2 * s, 0.5, 0.3], comp, 0.085, verdes[Math.floor(r() * 4)], V.norm([s * 0.2, 0.3, 1])); }
    if (flor) for (const g of [0, 1]) folha(m, [x, fundo + 0.16, z + balanco(fundo)], [0, -1, 0], g ? [1, 0, 0] : [0, 0, 1], 0.14, 0.085, flor, V.norm([g ? 0 : 1, 0.3, g ? 1 : 0]));
  };
  for (let i = 0, x = -5.05; x <= 5.05; i++, x += 0.15 + r() * 0.06) cai(x, (r() - 0.5) * 0.14, i % 3 === 0 ? FUNDO : FUNDO + 0.03 + r() * 0.22, i % 5 === 2 ? (i % 2 ? '#ff5fa0' : '#ffb21e') : null);
  return m;
}
/** Monte de terra batida com tábuas por cima: sobe de z = comprida até a borda, em z = 0. */
export function monte({ meia, comprida, alta }) {
  const m = nova(), plano = (z) => alta * (1 - z / comprida), r = semente(31), tabua = () => tom(['#e9b56c', '#dba155', '#e2ab60', '#d1964c'][Math.floor(r() * 4)], 0.94 + r() * 0.12), n = 6, w = 2 * meia / n;
  deitado(m, [[-meia, 0], [meia, 0], [meia, comprida], [-meia, comprida]], (x, z) => plano(z) - 0.014, '#7a3c22');
  for (let i = 0; i < n; i++) { const x = -meia + i * w, emenda = [0, 0.9 + (i * 0.63) % 1 * 1.3, comprida]; for (let j = 0; j < 2; j++) deitado(m, [[x + 0.012, emenda[j] + (j ? 0.012 : 0)], [x + w - 0.012, emenda[j] + (j ? 0.012 : 0)], [x + w - 0.012, emenda[j + 1]], [x + 0.012, emenda[j + 1]]], (a, z) => plano(z), tabua()); }
  // setas cor-de-rosa que apontam para a borda
  [0.45, 1.25, 2.05].forEach((z) => { for (const s of [-1, 1]) deitado(m, [[0, z], [0, z + 0.26], [s * 0.8, z + 0.74], [s * 0.8, z + 0.48]], (a, b) => plano(b) + 0.012, '#ff4f86'); });
  // a terra: desce das tábuas até o chão pelos dois lados e por trás da borda (os pontos de cima, em volta, e para que lado a terra se espalha)
  const volta = [];
  for (let i = 0; i <= 5; i++) volta.push([[-meia, plano(comprida * (1 - i / 5)), comprida * (1 - i / 5)], [-1, 0, i === 0 ? 0.6 : 0]]);
  volta.push([[-meia, alta, 0], [-0.7, 0, -0.7]]); for (let i = 0; i <= 4; i++) volta.push([[meia * (i / 2 - 1), alta, 0], [0, 0, -1]]); volta.push([[meia, alta, 0], [0.7, 0, -0.7]]);
  for (let i = 5; i >= 0; i--) volta.push([[meia, plano(comprida * (1 - i / 5)), comprida * (1 - i / 5)], [1, 0, i === 0 ? 0.6 : 0]]);
  const em = (u) => { const t = Math.max(0, Math.min(1, u)) * (volta.length - 1), i = Math.min(volta.length - 2, Math.floor(t)), f = t - i; return [0, 1].map((k) => volta[i][k].map((a, q) => a + (volta[i + 1][k][q] - a) * f)); };
  pano(m, (u, v) => { const [p, o] = em(u), h = p[1], d = (0.2 + 0.44 * h) * (1 + 0.25 * ruido(u * 9, 2, 0)); return [p[0] + o[0] * d * v, v >= 1 ? -0.03 : Math.max(0.025, h * (1 - Math.abs(v) ** 1.5) - 0.012) + 0.05 * h * Math.sin(v * Math.PI) * ruido(u * 14, v * 3, 4), p[2] + o[2] * d * v]; }, volta.length - 1, 3,
    (u, v, p) => tom(misto(linear('#a8552d'), linear('#cf7646'), 0.5 + 0.5 * ruido(p[0] * 2.5, p[1] * 5, p[2] * 2.5)), 0.78 + 0.3 * (1 - v)));
  // dois troncos finos seguram as tábuas pelos lados; pedras e capim no pé do monte
  for (const s of [-1, 1]) tubo(m, [0.1, 1, 2, comprida - 0.05].map((z) => [s * (meia - 0.02), plano(z) - 0.015, z]), 0.055, (t, j) => tom('#8a623a', j % 2 ? 0.8 : 1), 6, true);
  for (const [x, z, t] of [[1.72, 2.2, 0.15], [-1.78, 1.1, 0.19], [1.9, 0.3, 0.13], [-1.62, 2.75, 0.11]]) bola(m, [x, t * 0.45, z], [t, t * 0.7, t * 0.85], '#dba070', 7, 4);
  capim(m, 22, (r2, i) => { const s = i % 2 ? 1 : -1, z = -0.5 + r2() * (comprida + 0.6); return { p: [s * (meia + 0.3 + 0.42 * plano(Math.max(0, Math.min(comprida, z))) + r2() * 0.12), -0.02, z], d: V.norm([s * 0.3, 1, (r2() - 0.5) * 0.4]) }; }, { alto: 0.34, larg: 0.022, cores: OURO, seed: 13, cai: 0.25 });
  return m;
}
export const estrela = dourada;

// ---------- a beira da trilha ----------
/** Árvore torta do cerrado, toda florida de amarelo. Fica no lugar "árvore". */
export function arvore() {
  const m = nova(), cas = (t, j) => tom(misto(linear('#6b4a34'), linear('#a07a56'), t), j % 2 ? 0.82 : 1);
  tubo(m, curva([[0, -0.2, 0], [0.16, 0.7, 0.06], [-0.18, 1.45, -0.1], [0.1, 2.15, 0.1], [0.3, 2.75, 0]], 10), (t) => 0.3 - 0.15 * t, cas, 7);
  for (const g of [[[0.3, 2.75, 0], [0.9, 3.05, 0.2], [1.25, 3.6, 0.3], [1.55, 4.1, 0.2]], [[-0.18, 1.45, -0.1], [-0.8, 2.0, -0.3], [-1.1, 2.7, -0.2], [-1.45, 3.3, -0.25]], [[0.1, 2.15, 0.1], [0.05, 2.8, -0.6], [0.2, 3.5, -0.95], [-0.1, 4.2, -1.0]], [[0.3, 2.75, 0], [0.1, 3.4, 0.5], [0.4, 4.0, 0.75], [0.3, 4.6, 0.7]]]) tubo(m, curva(g, 6), (t) => 0.14 - 0.09 * t, cas, 5, true);
  const copa = folhas([{ c: [1.5, 4.3, 0.2], r: 1.15 }, { c: [-1.5, 3.55, -0.25], r: 1.0 }, { c: [-0.1, 4.45, -1.0], r: 1.05 }, { c: [0.3, 4.9, 0.7], r: 1.2 }, { c: [0, 4.2, 0], r: 0.9 }], { n: 250, tam: 0.62, cores: ['#d98a0c', '#ffc414', '#ffe45a'], seed: 17 });
  const verde = folhas([{ c: [1.1, 3.6, 0.3], r: 0.6 }, { c: [-1.0, 2.9, -0.2], r: 0.55 }, { c: [0.1, 3.7, -0.3], r: 0.7 }], { n: 36, tam: 0.45, cores: ['#3f7a2a', '#6fa83a', '#a8c84a'], seed: 19 });
  return juntar(m, copa, verde);
}
/** Buriti: palmeira alta de folha em leque. Fica no lugar "palmeira". */
export function palmeira() {
  const m = nova(), r = semente(43), eixo = (t) => [0.3 * t * t, -0.3 + 6.3 * t, 0.12 * Math.sin(t * 2.6)], K = eixo(1);
  tubo(m, Array.from({ length: 15 }, (_, i) => eixo(i / 14)), (t) => (0.25 - 0.08 * Math.min(1, t * 4) - 0.03 * t) * (Math.round(t * 14) % 2 ? 1.06 : 0.96), (t) => tom(misto(linear('#7d705e'), linear('#b3a48c'), t), Math.round(t * 14) % 2 ? 1 : 0.76), 8);
  bola(m, V.add(K, [0, 0.02, 0]), [0.24, 0.26, 0.24], '#6f6a3a', 8, 4);
  for (let i = 0; i < 11; i++) {
    const a = i / 11 * TAU + (r() - 0.5) * 0.3, velha = i % 5 === 4, jovem = i % 3 === 0 && !velha, sobe = velha ? -0.75 : jovem ? 1.05 : 0.15 + r() * 0.35, L = velha ? 0.9 : 1.35 + r() * 0.45, Rf = velha ? 0.7 : 0.95 + r() * 0.2;
    const d = V.norm([Math.cos(a), sobe, Math.sin(a)]), lado = [-Math.sin(a), 0, Math.cos(a)], F = V.add(K, V.mul(d, L)), cima = V.norm(cruz(lado, d)), c1 = velha ? '#a8863a' : '#3f8a2e', c2 = velha ? '#c9a85a' : '#86bb3c';
    tubo(m, [K, V.add(V.add(K, V.mul(d, L * 0.5)), [0, 0.08, 0]), F], 0.032, velha ? '#8a7a4a' : '#7fae3a', 4);
    // o leque: raios em volta da ponta do talo, cada um uma pipa, dobrados um para cada lado
    for (let q = 0, NR = 11; q < NR; q++) { const b = (q + 0.5) / NR * 4.9 - 2.45, b0 = b - 2.45 / NR, b1 = b + 2.45 / NR, pt = (ang, raio) => V.add(V.add(F, V.add(V.mul(d, Math.cos(ang) * raio), V.mul(lado, Math.sin(ang) * raio))), [0, -0.22 * raio * raio * (velha ? 1.6 : 1), 0]);
      const k = m.pos.length, cor = misto(linear(c1), linear(c2), 0.3 + 0.5 * r()), nn = V.norm(V.add(cima, V.mul(lado, q % 2 ? 0.35 : -0.35)));
      m.pos.push(F, pt(b0, Rf * 0.6), pt(b, Rf * (0.9 + r() * 0.12)), pt(b1, Rf * 0.6)); m.nor.push(nn, nn, nn, nn); m.cor.push(tom(cor, 0.6), tom(cor, q % 2 ? 0.8 : 1), tom(cor, 1.15), tom(cor, q % 2 ? 0.8 : 1)); m.idx.push(k, k + 1, k + 2, k, k + 2, k + 3); }
  }
  // dois cachos de coquinhos
  for (const a of [0.8, 3.6]) { const p = V.add(K, [Math.cos(a) * 0.3, -0.55, Math.sin(a) * 0.3]); tubo(m, [K, V.add(K, [Math.cos(a) * 0.32, -0.1, Math.sin(a) * 0.32]), p], 0.025, '#8a7a4a', 4); bola(m, V.add(p, [0, -0.18, 0]), [0.15, 0.3, 0.15], (pp) => tom('#a8402a', 0.85 + 0.3 * (ruido(pp[0] * 22, pp[1] * 22, pp[2] * 22) > 0 ? 1 : 0)), 8, 5); }
  return m;
}
/** Touceira de capim dourado. Fica no lugar "moita". */
export function moita() {
  const m = nova();
  capim(m, 40, (r) => roda(r, 0.38), { alto: 0.95, larg: 0.05, cores: OURO, seed: 47, cai: 0.4 });
  capim(m, 9, (r) => roda(r, 0.3, 1.4), { alto: 0.75, larg: 0.045, cores: ['#5f7a2e', '#8f9648', '#b8b85a'], seed: 49, cai: 0.3 });
  // três pendões claros, mais altos que as folhas
  const r = semente(51); for (let i = 0; i < 3; i++) { const a = i * 2.2 + 0.4, p = [Math.cos(a) * 0.1, 0, Math.sin(a) * 0.1], q = [Math.cos(a) * 0.3, 1.2 + r() * 0.2, Math.sin(a) * 0.3]; tubo(m, [p, q], 0.012, '#d9b85a', 3); folha(m, q, V.norm([Math.cos(a) * 0.4, 1, Math.sin(a) * 0.4]), [-Math.sin(a), 0, Math.cos(a)], 0.34, 0.06, '#fff0b8', [0, 1, 0]); }
  return m;
}
/** Barranco baixo de terra vermelha, 2,4 de comprido: o lado -x olha para a trilha. As pontas se encaixam nas do pedaço seguinte. Fica no lugar "beira". */
export function beira() {
  const m = nova(), fase = (z) => z / 2.4 * TAU, alto = (z) => 0.3 + 0.07 * Math.sin(fase(z)) + 0.04 * Math.sin(2 * fase(z) + 1), topo = (z) => 0.15 + 0.12 * Math.sin(fase(z) + 2), X = [-0.52, -0.27, 0, 0.42, 0.9, 1.4], Y = [-0.03, 0.5, 1, 0.86, 0.36, -0.03];
  pano(m, (u, v) => { const z = 1.2 - 2.4 * v, i = Math.max(0, Math.min(4, Math.floor(u * 5))), f = u * 5 - i, y = Y[i] + (Y[i + 1] - Y[i]) * f; return [X[i] + (X[i + 1] - X[i]) * f + (i > 0 && i < 4 ? topo(z) : 0) + (u > 0 && u < 0.5 ? 0.05 * Math.sin(3 * fase(z)) : 0), y < 0 ? y : y * alto(z), z]; }, 5, 6,
    (u, v, p) => { const z = p[2], q = 0.5 + 0.5 * Math.sin(3 * fase(z) + u * 5); return u < 0.25 ? tom(misto(linear('#a8482a'), linear('#c05e36'), q), 0.9) : u < 0.5 ? misto(linear('#d9784a'), linear('#e89a64'), q) : misto(misto(linear('#c97a44'), linear('#d99a52'), q), linear('#dcae4c'), (u - 0.5) * 1.9); });
  for (const [x, z, t, c] of [[-0.36, 0.62, 0.13, '#dba070'], [-0.42, -0.18, 0.08, '#c98458'], [-0.3, -0.85, 0.1, '#e2ab7c'], [0.95, 0.2, 0.12, '#cf8e5e']]) bola(m, [x, t * 0.4, z], [t, t * 0.68, t * 0.9], c, 6, 4);
  capim(m, 22, (r, i) => { const z = (r() * 2 - 1) * 1.1, x = i % 3 ? 0.55 + r() * 0.7 : 0.1 + r() * 0.2; return { p: [x, alto(z) * (x < 0.4 ? 0.9 : Math.max(0, 1.25 - x)) - 0.03, z], d: V.norm([(r() - 0.3) * 0.5, 1, (r() - 0.5) * 0.6]) }; }, { alto: 0.42, larg: 0.03, cores: OURO, seed: 53, cai: 0.3 });
  return m;
}
/** Pedras de arenito com um mandacaru em flor. Fica no lugar "pedra". */
export function pedra() {
  const ped = [[0, 0.4, 0.05, 0.56, 0.44, 0.42, 0.3, '#c9683e', '#dd8a56'], [0.66, 0.22, 0.3, 0.33, 0.25, 0.3, -0.4, '#d9905c', '#e9a878'], [-0.52, 0.15, 0.42, 0.26, 0.17, 0.22, 0.7, '#c47a4e', '#dba070'], [0.1, 0.86, 0, 0.3, 0.1, 0.27, -0.2, '#e2a06c', '#f1c08e']];
  const m = escultura(ped.map(([x, y, z, a, b, c, g, c1, c2]) => ({ f: tosco(girado(caixa([0, y, 0], [a, b, c], 0.15), g, [x, z]), 4, 0.03), cor: arenito(c1, c2) })), { min: [-1, -0.1, -0.7], max: [1.2, 1.1, 0.9], passo: 0.105, chao: 0 });
  // mandacaru: três colunas de gomos, a do meio com flor
  const gomo = (pts, raio) => { const P = curva(pts, 8); tubo(m, P, (t, j) => raio * (j % 2 ? 0.8 : 1.08) * (t > 0.86 ? Math.sqrt(Math.max(0.02, 1 - ((t - 0.86) / 0.14) ** 2)) : 1), (t, j) => tom(j % 2 ? '#3f8a3c' : '#74bf5c', 0.9 + 0.2 * t), 10, true); return P[P.length - 1]; };
  const O = [-0.42, 0, -0.5], em = (x, y, z) => V.add(O, [x, y, z]), ponta = gomo([em(0, -0.1, 0), em(0.02, 1.1, 0), em(0, 2.25, 0)], 0.17);
  gomo([em(0, 0.85, 0), em(0.42, 0.95, 0.05), em(0.5, 1.3, 0.05), em(0.5, 1.75, 0.05)], 0.12); gomo([em(0, 1.2, 0), em(-0.36, 1.32, -0.05), em(-0.42, 1.6, -0.05), em(-0.42, 2.0, -0.05)], 0.11);
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; folha(m, V.add(ponta, [0, -0.02, 0]), V.norm([Math.cos(a), 0.75, Math.sin(a)]), [-Math.sin(a), 0, Math.cos(a)], 0.2, 0.065, i % 2 ? '#ff6fa3' : '#ff93bb', V.norm([Math.cos(a) * 0.4, 1, Math.sin(a) * 0.4])); } bola(m, V.add(ponta, [0, 0.03, 0]), 0.05, '#ffe45a', 6, 3);
  capim(m, 16, (r) => { const a = r() * TAU; return { p: [0.1 + Math.cos(a) * 0.85, -0.02, 0.1 + Math.sin(a) * 0.62], d: V.norm([Math.cos(a) * 0.3, 1, Math.sin(a) * 0.3]) }; }, { alto: 0.4, larg: 0.03, cores: OURO, seed: 57, cai: 0.3 });
  return m;
}
/** Arara vermelha pousada num toco seco. Fica no lugar "bicho". */
export function bicho() {
  let m = nova(); const O = [0.5, 1.33, 0.07], em = (x, y, z) => V.add(O, [x, y, z]), VERM = '#e2262e', AZUL = '#2a6fe0', AMAR = '#ffd23f';
  tubo(m, curva([[0, -0.15, 0], [0.06, 0.5, 0.03], [-0.04, 1.0, 0], [0.02, 1.45, -0.03]], 6), (t) => 0.17 - 0.09 * t, (t, j) => tom(misto(linear('#6e5f50'), linear('#a8988a'), t), j % 2 ? 0.84 : 1), 7, true);
  tubo(m, curva([[-0.02, 0.95, 0], [0.22, 1.2, 0.04], [0.5, 1.29, 0.07], [0.82, 1.33, 0.1]], 6), (t) => 0.06 - 0.03 * t, (t, j) => tom('#8a7a68', j % 2 ? 0.84 : 1), 6, true);
  // a arara, de frente para +z: corpo, peito, cabeça, cara branca, bico, asas de três cores e rabo comprido
  const toco = m; m = nova();
  bola(m, em(0, 0.21, -0.02), [0.105, 0.18, 0.115], VERM); bola(m, em(0, 0.2, 0.035), [0.078, 0.135, 0.088], AMAR, 8, 4); bola(m, em(0, 0.43, 0.015), 0.09, VERM);
  for (const s of [-1, 1]) { bola(m, em(s * 0.05, 0.44, 0.055), [0.04, 0.047, 0.04], '#fff4e4', 6, 4); bola(m, em(s * 0.078, 0.452, 0.075), 0.016, '#1c1c22', 5, 3);
    bola(m, em(s * 0.105, 0.2, -0.035), [0.036, 0.17, 0.1], (p) => { const h = p[1] - O[1]; return h > 0.24 ? linear(VERM) : h > 0.15 ? linear(AMAR) : linear(AZUL); }, 8, 6); bola(m, em(s * 0.04, 0.015, 0.02), [0.022, 0.02, 0.04], '#4a4a52', 5, 3); }
  tubo(m, [em(0, 0.44, 0.085), em(0, 0.425, 0.15), em(0, 0.375, 0.175), em(0, 0.335, 0.16)], (t) => 0.048 - 0.04 * t, (t) => linear(t < 0.55 ? '#f2e6c8' : '#2a2a30'), 6, true);
  [[0, VERM, 0.62], [-0.045, AZUL, 0.5], [0.045, AZUL, 0.5], [-0.02, VERM, 0.56], [0.02, AMAR, 0.4]].forEach(([x, c, comp], i) => folha(m, em(x * 0.4, 0.1, -0.09), V.norm([x * 1.2, -1, -0.38]), [1, 0, 0], comp, 0.03, c, V.norm([0, 0.4, -1 + i * 0.01])));
  m.pos = m.pos.map((p) => V.add(O, V.mul(V.sub(p, O), 1.45)));
  return juntar(toco, m);
}
/** Montinho de três pedras. É o lugar "enfeite", que a trilha da chapada ainda não usa. */
export function enfeite() { const m = nova(); bola(m, [0, 0.09, 0], [0.2, 0.11, 0.17], '#d9a273', 7, 4); bola(m, [0.03, 0.24, 0], [0.14, 0.08, 0.13], '#c98458', 7, 4); bola(m, [0, 0.36, 0.01], [0.09, 0.06, 0.09], '#e2ab7c', 6, 3); return m; }
/** Marco da trilha: mourão de madeira com três faixas pintadas e uma flâmula que aponta para a trilha (+x), e um montinho de pedras no pé. Fica no lugar "mourão". */
export function mourao() {
  const m = nova(), eixo = (y) => [0.03 * Math.sin(y * 1.3), y, 0.02 * Math.sin(y * 2)];
  tubo(m, Array.from({ length: 9 }, (_, i) => eixo(-0.15 + i * 3.35 / 8)), (t) => 0.1 - 0.025 * t, (t, j) => tom(misto(linear('#6b4a2c'), linear('#a87a4a'), t), j % 2 ? 0.84 : 1), 7, true);
  [['#ff4f86', 1.45], ['#ffd23a', 1.62], ['#21b5b0', 1.79]].forEach(([c, y]) => tubo(m, [eixo(y), eixo(y + 0.12)], 0.097, c, 8));
  pano(m, (u, v) => [0.09 + u * 0.95, 3.0 - 0.27 * u - v * 0.5 * (1 - u), 0.07 * Math.sin(u * 5) * u], 6, 2, (u, v) => tom(v > 0.34 && v < 0.67 ? '#ffd23a' : '#ff4f86', 0.85 + 0.15 * Math.cos(u * 5)));
  for (const [y, t, c] of [[0.1, 0.24, '#d9a273'], [0.27, 0.17, '#c98458'], [0.4, 0.11, '#e2ab7c']]) bola(m, [0.34, y, 0.24], [t, t * 0.5, t * 0.85], c, 7, 4);
  capim(m, 12, (r) => roda(r, 0.3), { alto: 0.4, larg: 0.03, cores: OURO, seed: 61, cai: 0.3 });
  return m;
}
/** Pedaço do paredão de arenito, em três degraus, com as camadas pintadas: 6,9 de frente (x), a frente olha para +z, 5,6 de altura. O degrau de baixo encosta no dos vizinhos; os de cima são mais estreitos, e entre um pedaço e outro fica uma fenda.
 *  Fica no lugar "paredão": na disposição de rua (uma fila de cada lado) é ele que fecha os lados da tela quando o celular está deitado. */
export function paredao() {
  const m = nova(), FUNDO = -4.2, CAMADAS = ['#b8432a', '#c8522e', '#d9643a', '#e8935c', '#cf5a33', '#c04a2c', '#dd7a45', '#f1c08e', '#c24e2c', '#e9a878', '#a93c27', '#d9643a', '#cf5a33', '#e8935c', '#b8432a', '#dd7a45', '#f1c08e', '#c9583a'];
  /** O contorno de um andar, visto de cima: lado esquerdo, canto, frente, canto, lado direito. Devolve o ponto e para onde é "fora". */
  const contorno = (u, zf, w, rc) => {
    if (u < 0.12) return [[-w, FUNDO + (zf - rc - FUNDO) * u / 0.12], [-1, 0]]; if (u > 0.88) return [[w, zf - rc + (FUNDO - zf + rc) * (u - 0.88) / 0.12], [1, 0]];
    if (u < 0.2) { const a = Math.PI - (u - 0.12) / 0.08 * Math.PI / 2; return [[-w + rc + rc * Math.cos(a), zf - rc + rc * Math.sin(a)], [Math.cos(a), Math.sin(a)]]; }
    if (u > 0.8) { const a = Math.PI / 2 - (u - 0.8) / 0.08 * Math.PI / 2; return [[w - rc + rc * Math.cos(a), zf - rc + rc * Math.sin(a)], [Math.cos(a), Math.sin(a)]]; }
    return [[(-w + rc) + (u - 0.2) / 0.6 * 2 * (w - rc), zf], [0, 1]];
  };
  // de baixo para cima: as divisas (altura, frente, meia largura e quanto a pedra salta para fora ali) e, entre uma divisa e a seguinte, uma faixa de uma cor só (camada da pedra ou piso do degrau)
  const B = [], S = []; let qual = 0;
  const sobe = (y1, z1, faixas) => { const { y: y0, z: z0, w } = B[B.length - 1], tot = faixas.reduce((a, b) => a + b, 0); let a = 0; faixas.forEach((f, i) => { a += f; const fina = f < 0.2; if (fina) B[B.length - 1].s = 0.09; B.push({ y: y0 + (y1 - y0) * a / tot, z: z0 + (z1 - z0) * a / tot, w, s: fina ? 0.09 : i % 2 ? -0.04 : 0.03 }); S.push({ cor: CAMADAS[qual++ % CAMADAS.length] }); }); };
  const piso = (y, z, w, cor) => { B.push({ y, z, w, s: 0 }); S.push({ piso: cor }); };
  B.push({ y: -0.06, z: 1.78, w: 3.45, s: 0.03 }); sobe(1.38, 1.5, [0.42, 0.12, 0.46, 0.1, 0.34]); piso(1.5, 0.5, 3.3, '#e9b27c');
  sobe(3.3, 0.2, [0.5, 0.1, 0.56, 0.12, 0.52]); piso(3.42, -0.92, 3.08, '#eab886'); sobe(5.6, -1.28, [0.56, 0.12, 0.6, 0.1, 0.5, 0.3]); piso(5.72, -2.7, 2.9, '#dcae4c'); piso(5.55, FUNDO + 0.1, 2.7, '#c9a24a');
  const rugoso = (x, y) => 0.2 * ruido(x * 0.8 + 3, y * 0.6, 7) + 0.1 * ruido(x * 2.1, y * 1.3, 2), entre = (a, b, v) => a + (b - a) * v;
  S.forEach((f, k) => { const a = B[k], b = B[k + 1];
    pano(m, (u, v) => { const y = entre(a.y, b.y, v), [p, o] = contorno(u, entre(a.z, b.z, v), entre(a.w, b.w, v), 0.75), d = entre(a.s, b.s, v) + rugoso(p[0], y); return [p[0] + o[0] * d, y, p[1] + o[1] * d]; }, 25, 1,
      (u, v, p) => (f.piso ? tom(misto(linear(f.piso), linear('#dcae4c'), 0.5 + 0.5 * ruido(p[0] * 1.2, 5, p[2] * 1.2)), 0.92 + 0.12 * v) : tom(f.cor, (0.88 + 0.12 * v) * (0.93 + 0.14 * ruido(p[0] * 0.9, a.y * 3, 1))))); });
  // capim e arbustos nos degraus e na beirada de cima
  capim(m, 20, (r) => ({ p: [(r() * 2 - 1) * 3, 1.42, 0.6 + r() * 0.8], d: V.norm([(r() - 0.5) * 0.5, 1, 0.2 + r() * 0.3]) }), { alto: 0.55, larg: 0.045, cores: OURO, seed: 71, cai: 0.35 });
  capim(m, 16, (r) => ({ p: [(r() * 2 - 1) * 2.8, 3.34, -0.75 + r() * 0.8], d: V.norm([(r() - 0.5) * 0.5, 1, 0.2 + r() * 0.3]) }), { alto: 0.6, larg: 0.05, cores: OURO, seed: 73, cai: 0.35 });
  capim(m, 16, (r) => ({ p: [(r() * 2 - 1) * 2.6, 5.62, -1.5 + r() * 0.3], d: V.norm([(r() - 0.5) * 0.5, 1, 0.3 + r() * 0.3]) }), { alto: 0.7, larg: 0.055, cores: OURO, seed: 75, cai: 0.4 });
  for (const [x, y, z, t, c] of [[-1.9, 1.5, 0.95, 0.42, '#6f8a3a'], [2.2, 3.42, -0.45, 0.46, '#8f9648'], [-0.6, 5.7, -1.9, 0.6, '#6f8a3a'], [1.6, 5.7, -2.2, 0.5, '#8f9648']]) bola(m, [x, y + t * 0.45, z], [t, t * 0.62, t * 0.8], (p) => tom(c, 0.9 + 0.3 * ruido(p[0] * 6, p[1] * 6, p[2] * 6)), 8, 4);
  return m;
}
