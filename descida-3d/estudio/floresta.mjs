// As coisas da mata, o segundo lugar da descida de bicicleta (FICHA-CAMADA-11.md, fatia 2, RN-127). Ocupam na trilha os mesmos lugares das da chapada (terra.mjs): o jogo troca o desenho e o lugar fica.
// O toco é o "cone" da regra (regras.js), do tamanho do cupinzeiro da chapada. Os outros obstáculos (pedras, tronco, cipó, monte) continuam os de terra.mjs.
// A mata é plantada cheia, dos dois lados: as árvores, a samambaia, a beira e a cortina são baratas (poucos triângulos), de folha grande e cor chapada.
// Três verdes que não se confundem: copa (escuro, puxado para o azul), samambaia (claro e vivo) e musgo (amarelado).
// As ferramentas de montar são as mesmas de terra.mjs e rua.mjs.
import { V, semente, caixa, ruido, linear, misto, escultura, folhas, juntar } from './sdf.mjs';
const TAU = Math.PI * 2, cruz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], ponto = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const nova = () => ({ pos: [], nor: [], cor: [], idx: [], oss: [], pes: [] }), C = (c) => (typeof c === 'string' ? linear(c) : c), tom = (c, k) => V.mul(C(c), k);
const tosco = (f, q, a) => (p) => f(p) + a * ruido(p[0] * q, p[1] * q, p[2] * q);
const girado = (f, ang, [x, z]) => { const c = Math.cos(ang), s = Math.sin(ang); return (p) => f([(p[0] - x) * c - (p[2] - z) * s, p[1], (p[0] - x) * s + (p[2] - z) * c]); };
const CASCA = ['#5d4634', '#8a6a4c'], COPA = ['#1b5530', '#2c7a34', '#52a83e'], COPA_CLARA = ['#34822e', '#58b03c', '#a8d84c'], SAMAMBAIA = ['#2f9a3a', '#5fc83e', '#b4ec52'], MUSGO = ['#6f8f22', '#93b02e', '#c0cc4a'], SECA = ['#c9a23a', '#b5652a', '#d98a2a'], CIPO = ['#4c5a2a', '#6f8a3a'];
const casca = (t, j) => tom(misto(C(CASCA[0]), C(CASCA[1]), t * 0.7), j % 2 ? 0.8 : 1), musgo = (q) => misto(C(MUSGO[0]), C(MUSGO[1]), q);

// ---------- ferramentas de montar ----------
function tri(m, a, b, c, cor, cor2 = cor) { const n = V.norm(cruz(V.sub(b, a), V.sub(c, a))), k = m.pos.length; m.pos.push(a, b, c); m.nor.push(n, n, n); m.cor.push(C(cor), C(cor), C(cor2)); m.idx.push(k, k + 1, k + 2); }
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
/** Folha em losango: sai de p na direção d, com a largura para o lado l. */
function folha(m, p, d, l, comp, larg, cor, nn) { const k = m.pos.length, c = C(cor), q = V.add(p, V.mul(d, comp * 0.45)); m.pos.push(p, V.add(q, V.mul(l, larg)), V.add(p, V.mul(d, comp)), V.sub(q, V.mul(l, larg))); for (let j = 0; j < 4; j++) m.nor.push(nn); m.cor.push(tom(c, 0.7), c, tom(c, 1.14), c); m.idx.push(k, k + 1, k + 2, k, k + 2, k + 3); }
/** Folha de samambaia: sai de p para o lado d (deitado), sobe e cai; de cada lado do talo, folhinhas de um triângulo só, que vão diminuindo até a ponta. */
function fronde(m, p, d, comp, { sobe = 1.4, cai = 0.85, pares = 5, larg = 0.26, cores = SAMAMBAIA, claro = 1 } = {}) {
  const l = [-d[2], 0, d[0]], em = (u) => [p[0] + d[0] * comp * u, p[1] + comp * (sobe * u - cai * u * u), p[2] + d[2] * comp * u], passo = 0.86 / pares;
  for (let i = 0; i < pares; i++) for (const s of [-1, 1]) {
    const u = 0.1 + passo * i, w = comp * larg * Math.sin(Math.PI * Math.min(1, u * 0.9 + 0.14)) ** 0.8, a = em(u), b = em(u + passo * 1.05), q = V.add(em(u + passo * 0.7), [l[0] * s * w, -w * 0.32, l[2] * s * w]);
    const k = m.pos.length, c = tom(misto(C(cores[0]), C(cores[1]), u * 1.2), claro * (s > 0 ? 1 : 0.86)), nn = V.norm([d[0] * 0.35 + l[0] * s * 0.45, 1, d[2] * 0.35 + l[2] * s * 0.45]);
    m.pos.push(a, b, q); m.nor.push(nn, nn, nn); m.cor.push(tom(c, 0.8), c, misto(c, tom(cores[2], claro), 0.75)); m.idx.push(k, k + 1, k + 2);
  }
}
/** Tufo de samambaia: n folhas em roda, saindo de p. */
function tufo(m, p, n, comp, seed, o = {}) { const r = semente(seed); for (let i = 0; i < n; i++) { const a = i / n * TAU + r() * 0.6; fronde(m, p, [Math.cos(a), 0, Math.sin(a)], comp * (0.75 + r() * 0.45), { ...o, cai: (o.cai ?? 0.85) * (0.85 + r() * 0.4) }); } }
/** Cipó pendurado: fita fina e torcida que desce de p até a altura fim, com umas folhas dos dois lados. */
function cipo(m, p, fim, r, { larg = 0.06, quantas = 3, trechos = 3 } = {}) {
  const fase = r() * TAU, em = (t) => [p[0] + 0.16 * Math.sin(t * 4 + fase) * t, p[1] + (fim - p[1]) * t, p[2] + 0.13 * Math.cos(t * 3 + fase) * t], k = m.pos.length;
  for (let i = 0; i <= trechos; i++) { const t = i / trechos, a = fase + i * 1.1, w = [Math.cos(a) * larg, 0, Math.sin(a) * larg], c = em(t), nn = [-Math.sin(a), 0.2, Math.cos(a)]; m.pos.push(V.sub(c, w), V.add(c, w)); m.nor.push(nn, nn); m.cor.push(C(CIPO[i % 2]), C(CIPO[i % 2])); if (i) { const b = k + 2 * i; m.idx.push(b - 2, b - 1, b + 1, b - 2, b + 1, b); } }
  for (let i = 0; i < quantas; i++) { const t = (i + 0.5 + r() * 0.4) / quantas, s = i % 2 ? 1 : -1, a = r() * TAU, d = V.norm([s * Math.cos(a) * 0.7, -1, Math.sin(a) * 0.7]); folha(m, em(t), d, V.norm(cruz(d, [0.3, 0, 1])), 0.5 + r() * 0.2, 0.17, COPA_CLARA[1 + (i % 2)], V.norm([d[0], 0.5, d[2]])); }
}
/** Cogumelo vermelho de pinta branca, de pé em p. */
function cogumelo(m, p, t = 1, tomba = [0, 0]) {
  const q = V.add(p, [tomba[0] * t, 0.085 * t, tomba[1] * t]); tubo(m, [p, q], 0.02 * t, '#f4ead8', 4);
  bola(m, V.add(q, [0, 0.012 * t, 0]), [0.075 * t, 0.05 * t, 0.075 * t], (pp, nn) => (nn[1] < -0.2 ? linear('#f4ead8') : ruido(pp[0] * 40, pp[1] * 40, pp[2] * 40) > 0.42 ? linear('#ffffff') : linear('#e8322e')), 6, 3);
}
/** Gomo de copa: uma bola de poucos lados, escura embaixo e clara em cima (as cores vão da primeira à última do alto ao pé da copa inteira, de y0 a y1). */
function gomo(m, c, r, cores, y0, y1, na = 6, nb = 3) { bola(m, c, r, (p) => { const t = Math.max(0, Math.min(1, (p[1] - y0) / (y1 - y0))); return t < 0.5 ? misto(C(cores[0]), C(cores[1]), t * 2) : misto(C(cores[1]), C(cores[2]), (t - 0.5) * 1.5); }, na, nb); }
/** Raiz em tábua: uma cunha que sai do pé do tronco (raio r0) e vai até fora, no chão, com a quina em cima. */
function tabua(m, ang, fora, alto, r0, esp = 0.14) {
  const d = [Math.cos(ang), 0, Math.sin(ang)], l = [-d[2], 0, d[0]], pe = [d[0] * fora, -0.15, d[2] * fora], cima = [d[0] * r0 * 0.7, alto, d[2] * r0 * 0.7], meio = [d[0] * fora * 0.5, alto * 0.22, d[2] * fora * 0.5];
  for (const s of [-1, 1]) { const dentro = [d[0] * r0 * 0.5 + l[0] * s * esp, -0.15, d[2] * r0 * 0.5 + l[2] * s * esp]; tri(m, s > 0 ? cima : meio, s > 0 ? meio : cima, dentro, tom(CASCA[1], s > 0 ? 0.95 : 0.7), tom(CASCA[0], 0.8)); tri(m, s > 0 ? meio : pe, s > 0 ? pe : meio, dentro, tom(CASCA[1], s > 0 ? 0.85 : 0.62), tom(CASCA[0], 0.8)); }
}

// ---------- o obstáculo ----------
/** Toco de árvore quebrada, com musgo e cogumelos: 0,4 de raio no pé e 1,2 de altura (o "cone" da regra; na chapada é o cupinzeiro). */
export function toco() {
  const m = nova(), NA = 12, Y = [-0.1, 0.07, 0.24, 0.52, 0.8, 1], R = [0.36, 0.34, 0.3, 0.28, 0.275, 0.27], lobo = [0.05, 0.045, 0.025, 0.008, 0, 0];
  // a borda quebrada: sobe e desce em volta, com uma lasca alta
  const borda = (a) => 0.94 + 0.05 * Math.sin(a * 3 + 1) + 0.035 * Math.sin(a * 7) + 0.2 * Math.max(0, Math.cos(a - 2.2)) ** 6;
  const pele = (u, v) => { const a = u * TAU, t = v * 5, i = Math.min(4, Math.floor(t)), f = t - i, y = Y[i] + (Y[i + 1] - Y[i]) * f, r = (R[i] + (R[i + 1] - R[i]) * f + (lobo[i] + (lobo[i + 1] - lobo[i]) * f) * Math.max(0, Math.cos(a * 5 + 0.6))) * (1 + 0.03 * Math.sin(a * 4 + y * 5)); return [Math.cos(a) * r, v >= 1 ? borda(a) : y, -Math.sin(a) * r]; };
  pano(m, pele, NA, 5, (u, v, p) => { const a = u * TAU, verde = 0.5 + 0.5 * Math.cos(a - 5.2), q = ruido(p[0] * 7, p[1] * 5, p[2] * 7);
    if ((v > 0.25 && verde > 0.55 + 0.25 * q) || (v > 0.7 && q > -0.25 && verde > 0.12)) return tom(musgo(0.5 + 0.5 * q), 0.9 + 0.3 * v);
    return tom(misto(C('#7a583c'), C('#a8825a'), 0.5 + 0.5 * q), (Math.round(u * NA) % 2 ? 0.8 : 1) * (0.72 + 0.34 * v)); });
  // o miolo: a madeira clara, um pouco abaixo da borda, com os anéis
  const k = m.pos.length; m.pos.push([0, 0.9, 0]); m.nor.push([0, 1, 0]); m.cor.push(linear('#b98148'));
  for (let j = 0; j <= NA; j++) { const a = j / NA * TAU; m.pos.push([Math.cos(a) * 0.17, 0.9 + 0.012 * Math.sin(a * 2), -Math.sin(a) * 0.17], [Math.cos(a) * 0.256, borda(a) - 0.015, -Math.sin(a) * 0.256]); m.nor.push([0, 1, 0], V.norm([-Math.cos(a), 0.8, Math.sin(a)])); m.cor.push(linear(j % 2 ? '#e9c890' : '#d9ac6c'), linear(j % 2 ? '#f2d8a4' : '#c99a5e')); if (j) { const b = k + 1 + 2 * j; m.idx.push(k, b - 2, b, b - 2, b - 1, b + 1, b - 2, b + 1, b); } }
  // almofada de musgo em cima, cogumelos no pé e na casca, e samambaia pequena
  bola(m, [-0.07, 0.915, 0.06], [0.16, 0.065, 0.14], (p) => musgo(0.6 + 0.4 * ruido(p[0] * 20, 3, p[2] * 20)), 7, 3);
  cogumelo(m, [0.3, 0, 0.26], 1.1); cogumelo(m, [0.39, 0, 0.1], 0.75); cogumelo(m, [-0.2, 0, 0.36], 0.9);
  for (const [a, y, t] of [[0.5, 0.56, 0.9], [0.95, 0.66, 0.7]]) { const p = [Math.cos(a) * 0.27, y, -Math.sin(a) * 0.27]; bola(m, V.add(p, [Math.cos(a) * 0.05 * t, 0, -Math.sin(a) * 0.05 * t]), [0.085 * t, 0.028 * t, 0.085 * t], (pp, nn) => (nn[1] < 0 ? linear('#f4ead8') : linear('#e8862e')), 6, 2); }
  tufo(m, [-0.26, -0.03, -0.12], 4, 0.17, 5, { pares: 3 }); tufo(m, [0.08, -0.03, -0.28], 3, 0.15, 6, { pares: 3 });
  return m;
}

// ---------- a beira da trilha ----------
/** Árvore grande da mata: tronco grosso com raízes em tábua e copa larga, verde-escura. Fica no lugar "árvore" (a mata planta muitas: até 500 triângulos). */
export function arvore() {
  const m = nova(), r = semente(101), topo = [0.06, 5.3, 0.04];
  tubo(m, curva([[0, -0.3, 0], [0.07, 1.6, 0.04], [-0.09, 3.5, -0.05], topo], 5), (t) => 0.44 - 0.2 * t, casca, 7);
  for (let i = 0; i < 5; i++) tabua(m, i / 5 * TAU + 0.3 + r() * 0.5, 1.15 + r() * 0.45, 1.5 + r() * 0.8, 0.44);
  const B = [{ c: [0, 8.0, 0], r: 2.5 }, { c: [2.3, 7.1, 0.6], r: 1.8 }, { c: [-2.1, 7.3, -0.9], r: 1.9 }, { c: [0.5, 7.0, -2.3], r: 1.7 }, { c: [-0.6, 6.9, 2.2], r: 1.8 }];
  for (const b of B.slice(1, 4)) tubo(m, curva([topo, V.add(V.mul(V.add(topo, b.c), 0.5), [0, 0.4, 0]), V.add(b.c, [0, -0.6, 0])], 2), (t) => 0.2 - 0.1 * t, casca, 4);
  // a copa: cinco gomos largos, escuros embaixo e claros em cima, e folhas grandes na beirada para quebrar o contorno
  B.forEach((b, i) => gomo(m, b.c, [b.r, b.r * 0.72, b.r], COPA, 5.6, 9.6, i ? 6 : 7, i ? 3 : 4));
  return juntar(m, folhas(B, { n: 72, tam: 1.5, cores: COPA, seed: 103, abre: 0.5 }));
}
/** Árvore fina e alta, de copa clara lá em cima, com cipós pendurados. Fica no lugar "palmeira" (também até 500 triângulos). */
export function arvoreFina() {
  const m = nova(), r = semente(107), topo = [0.1, 9.9, -0.05];
  tubo(m, curva([[0, -0.3, 0], [0.05, 2.2, 0.03], [-0.12, 5, -0.08], [0.16, 7.6, 0.1], topo], 7), (t) => 0.2 - 0.08 * t, (t, j) => tom(misto(C('#5d4c3a'), C('#9a8468'), t * 0.8), j % 2 ? 0.82 : 1), 6);
  const B = [{ c: [0.1, 11.6, 0], r: 1.8 }, { c: [1.7, 10.9, 0.4], r: 1.3 }, { c: [-1.5, 11.0, -0.7], r: 1.35 }, { c: [0.2, 10.8, 1.5], r: 1.2 }];
  for (const b of B.slice(1)) tubo(m, [topo, V.add(V.mul(V.add(topo, b.c), 0.5), [0, 0.2, 0]), V.add(b.c, [0, -0.4, 0])], (t) => 0.1 - 0.05 * t, CASCA[1], 4);
  B.forEach((b, i) => gomo(m, b.c, [b.r, b.r * 0.7, b.r], COPA_CLARA, 9.9, 12.8, i ? 6 : 7, i ? 3 : 4));
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + r() * 0.5, q = 1.2 + r() * 1.1; cipo(m, [0.1 + Math.cos(a) * q, 10.6, Math.sin(a) * q], 4.4 + r() * 2.4, r, { larg: 0.07, trechos: 4 }); }
  return juntar(m, folhas(B, { n: 52, tam: 1.25, cores: COPA_CLARA, seed: 109, abre: 0.5 }));
}
/** Moita de samambaia. Fica no lugar "moita" (até 200 triângulos). */
export function moita() {
  const m = nova(); tufo(m, [0, -0.03, 0], 9, 1.3, 113, { pares: 7, sobe: 1.5, cai: 0.9, larg: 0.24 }); tufo(m, [0.03, -0.03, -0.02], 6, 0.95, 115, { pares: 5, sobe: 2.4, cai: 1.2, larg: 0.22, claro: 1.12 });
  return m;
}
/** Barranco baixo de terra escura, com musgo por cima, raízes, folhas caídas e pedra: 2,4 de comprido, o lado -x olha para a trilha, as pontas se encaixam nas do pedaço seguinte.
 *  É o barranco da chapada (terra.mjs, beira) com outra roupa: fica no lugar "beira". */
export function beira() {
  const m = nova(), r = semente(127), fase = (z) => z / 2.4 * TAU, alto = (z) => 0.3 + 0.07 * Math.sin(fase(z) + 1.2) + 0.04 * Math.sin(2 * fase(z)), topo = (z) => 0.15 + 0.12 * Math.sin(fase(z) + 3.4), X = [-0.52, -0.27, 0, 0.42, 0.9, 1.4], Y = [-0.03, 0.5, 1, 0.86, 0.36, -0.03];
  const pele = (u, z) => { const i = Math.max(0, Math.min(4, Math.floor(u * 5))), f = u * 5 - i, y = Y[i] + (Y[i + 1] - Y[i]) * f; return [X[i] + (X[i + 1] - X[i]) * f + (i > 0 && i < 4 ? topo(z) : 0) + (u > 0 && u < 0.5 ? 0.05 * Math.sin(3 * fase(z)) : 0), y < 0 ? y : y * alto(z), z]; };
  pano(m, (u, v) => pele(u, 1.2 - 2.4 * v), 5, 6, (u, v, p) => { const q = 0.5 + 0.5 * Math.sin(3 * fase(p[2]) + u * 5); return u < 0.25 ? misto(C('#4a3222'), C('#6b4a30'), q) : u < 0.7 ? tom(musgo(q), u < 0.5 ? 1.05 : 0.9) : misto(C('#5a3e28'), C('#6f4e32'), q); });
  // raízes que descem o barranco, pedras com musgo no pé, folhas caídas, samambaia e um cogumelo
  for (const [z, s] of [[0.52, 1], [-0.7, -1]]) tubo(m, curva([pele(0.62, z), V.add(pele(0.4, z + 0.1 * s), [0, 0.03, 0]), V.add(pele(0.22, z + 0.22 * s), [-0.03, 0.02, 0]), [-0.62, -0.04, z + 0.4 * s]], 3), (t) => 0.05 - 0.02 * t, (t, j) => tom(CASCA[1], j % 2 ? 0.75 : 1), 4);
  for (const [x, z, t] of [[-0.4, 0.05, 0.14], [-0.34, -0.98, 0.09]]) bola(m, [x, t * 0.4, z], [t, t * 0.7, t * 0.95], (p, n) => (n[1] > 0.35 ? musgo(0.3) : linear('#8a867c')), 6, 3);
  for (let i = 0; i < 10; i++) { const z = (r() * 2 - 1) * 1.05, u = i % 3 ? 0.5 + r() * 0.45 : 0.3 + r() * 0.15, p = V.add(pele(u, z), [0, 0.02, 0]), a = r() * TAU; folha(m, p, [Math.cos(a), 0, Math.sin(a)], [-Math.sin(a), 0, Math.cos(a)], 0.2 + r() * 0.08, 0.06, SECA[i % 3], [0, 1, 0]); }
  tufo(m, V.add(pele(0.8, 0.75), [0, -0.02, 0]), 3, 0.5, 131, { pares: 3 }); tufo(m, V.add(pele(0.55, -0.25), [0, -0.02, 0]), 3, 0.42, 133, { pares: 3 }); cogumelo(m, V.add(pele(0.36, 0.86), [0, -0.01, 0]), 1.1);
  return m;
}
/** Pedras cinzentas cobertas de musgo, com cogumelos e samambaia. Fica no lugar "pedra". */
export function pedra() {
  const ped = [[0, 0.36, 0.05, 0.6, 0.4, 0.46, 0.3], [0.7, 0.2, 0.3, 0.32, 0.24, 0.3, -0.4], [-0.55, 0.14, 0.4, 0.26, 0.17, 0.22, 0.7]], pedra_ = (p, n) => (n[1] > 0.25 + 0.35 * ruido(p[0] * 3, p[1] * 3, p[2] * 3) ? tom(musgo(0.5 + 0.5 * ruido(p[0] * 9, p[1] * 9, p[2] * 9)), 1) : tom(misto(C('#6f6d68'), C('#9a978c'), 0.5 + 0.5 * ruido(p[0] * 4, p[1] * 6, p[2] * 4)), 1));
  const m = escultura(ped.map(([x, y, z, a, b, c, g]) => ({ f: tosco(girado(caixa([0, y, 0], [a, b, c], 0.2), g, [x, z]), 4, 0.03), cor: pedra_ })), { min: [-1, -0.14, -0.7], max: [1.2, 1.0, 0.95], passo: 0.14, chao: 0 });
  cogumelo(m, [0.52, 0.42, 0.42], 1.5, [0.03, 0.02]); cogumelo(m, [0.34, 0.6, 0.5], 1.1, [-0.02, 0.03]); cogumelo(m, [-0.72, 0, 0.66], 1.3); cogumelo(m, [0.95, 0, 0.62], 1);
  tufo(m, [-0.3, 0.1, -0.5], 6, 1.0, 137, { pares: 4, sobe: 1.5, cai: 0.8 }); tufo(m, [0.9, -0.03, -0.3], 4, 0.6, 139, { pares: 3 });
  return m;
}
/** Tucano pousado num toco de galho com musgo. Fica no lugar "bicho" (na chapada, a arara). */
export function bicho() {
  let m = nova(); const O = [0.5, 1.33, 0.07], em = (x, y, z) => V.add(O, [x, y, z]), PRETO = '#17181c', PEITO = '#fff3c8';
  const pau = (t, j) => (j < 2 && t > 0.25 ? tom(musgo(t), 1) : tom(misto(C('#54402e'), C('#8a7058'), t), j % 2 ? 0.84 : 1));
  tubo(m, curva([[0, -0.15, 0], [0.06, 0.5, 0.03], [-0.04, 1.0, 0], [0.02, 1.45, -0.03]], 6), (t) => 0.17 - 0.09 * t, pau, 7, true);
  tubo(m, curva([[-0.02, 0.95, 0], [0.22, 1.2, 0.04], [0.5, 1.29, 0.07], [0.82, 1.33, 0.1]], 6), (t) => 0.06 - 0.03 * t, pau, 6, true);
  tufo(m, [0.02, 1.4, -0.03], 4, 0.3, 149, { pares: 3 }); tufo(m, [0.14, -0.03, 0.12], 4, 0.4, 151, { pares: 3 });
  // o tucano, de frente para +z: corpo preto, papo claro, bico grande laranja de ponta preta, olho de roda azul, rabo com vermelho embaixo
  const toco_ = m; m = nova();
  bola(m, em(0, 0.2, -0.02), [0.1, 0.17, 0.115], PRETO); bola(m, em(0, 0.25, 0.045), [0.075, 0.11, 0.08], PEITO, 8, 4); bola(m, em(0, 0.41, 0.02), 0.088, PRETO);
  for (const s of [-1, 1]) { bola(m, em(s * 0.058, 0.43, 0.06), [0.03, 0.034, 0.03], '#3fa9e0', 6, 4); bola(m, em(s * 0.078, 0.435, 0.075), 0.014, '#101014', 5, 3); bola(m, em(s * 0.1, 0.19, -0.035), [0.034, 0.15, 0.1], PRETO, 8, 5); bola(m, em(s * 0.04, 0.015, 0.02), [0.022, 0.02, 0.04], '#5a6a8a', 5, 3); }
  tubo(m, [em(0, 0.42, 0.09), em(0, 0.435, 0.2), em(0, 0.415, 0.31), em(0, 0.37, 0.39), em(0, 0.33, 0.41)], (t, j) => (0.05 - 0.03 * t * t) * [0.55, 0.85, 1.15, 0.85][j % 4], (t, j) => linear(t > 0.86 ? '#1c1c22' : t < 0.12 ? '#2a2a30' : j > 4 ? '#ffb52e' : '#ff8a1e'), 8, true);
  [[0, PRETO, 0.3], [-0.04, PRETO, 0.26], [0.04, PRETO, 0.26], [0, '#e2262e', 0.16]].forEach(([x, c, comp], i) => folha(m, em(x * 0.4, 0.08, -0.1 + (i === 3 ? 0.03 : 0)), V.norm([x * 1.2, -1, -0.5]), [1, 0, 0], comp, 0.04, c, V.norm([0, 0.4, -1 + i * 0.01])));
  { const d = V.norm([0, -1, -0.5]); folha(m, em(0, 0.08, -0.1), d, V.norm(cruz(d, [1, 0, 0])), 0.29, 0.035, PRETO, [1, 0, 0]); }   // o rabo visto de lado também tem corpo
  bola(m, em(0, 0.085, -0.07), [0.05, 0.04, 0.05], '#fff8ec', 6, 3);
  m.pos = m.pos.map((p) => V.add(O, V.mul(V.sub(p, O), 1.5)));
  return juntar(toco_, m);
}
/** Cortina de mata: um pedaço de mata fechada, com o fundo escuro, troncos, copas no alto, cipós e samambaias no pé. 6,9 de frente (x), a frente olha para +z, uns 7 de altura e 4 de fundo.
 *  Fica no lugar "paredão" e é posta como o paredão de arenito da chapada: uma fila de cada lado, quase sem vão, para fechar a vista (até 1.500 triângulos). */
export function cortina() {
  const m = nova(), r = semente(157);
  // o fundo: um pano escuro que entra para trás nas duas pontas; em cima, recortado; riscos mais claros lembram troncos lá dentro
  const alto = (u) => 5.0 + 0.7 * Math.sin(u * 9 + 1) + 0.5 * Math.sin(u * 23 + 2);
  pano(m, (u, v) => { const x = -3.4 + 6.8 * u, e = Math.abs(2 * u - 1) ** 3; return [x, v ? alto(u) * v ** 0.9 : -0.2, -0.75 - 1.5 * e + 0.25 * Math.sin(u * 14) + 0.5 * v * (1 - v)]; }, 12, 4, (u, v, p) => tom(misto(C('#123a1e'), C(COPA[1]), v * v), (Math.sin(p[0] * 5.3) > 0.55 ? 1.3 : 1) * (0.8 + 0.4 * ruido(p[0] * 0.9, p[1] * 0.7, 3))));
  // troncos, do mais grosso (com raízes em tábua) ao mais fino
  const T = [[-2.55, 0.75, 0.3, 6.3], [-0.95, 0.1, 0.17, 5.4], [0.35, 1.15, 0.24, 6.0], [1.7, 0.3, 0.15, 5.2], [2.75, 0.9, 0.21, 5.7]];
  for (const [x, z, g, h] of T) tubo(m, curva([[x, -0.2, z], [x + 0.08, h * 0.35, z + 0.04], [x - 0.07, h * 0.7, z - 0.05], [x + 0.05, h, z]], 3), (t) => g * (1 - 0.4 * t), casca, 5);
  for (const [a, f] of [[0.9, 0.95], [2.6, 0.8], [1.7, 0.9]]) { const k = m.pos.length; tabua(m, a, f, 1.2, 0.3, 0.1); for (let i = k; i < m.pos.length; i++) m.pos[i] = V.add(m.pos[i], [-2.55, 0, 0.75]); }
  // as copas: gomos de alturas diferentes (o alto da cortina sobe e desce); mais embaixo, a folhagem do meio
  const B = [{ c: [-1.95, 5.5, 0.5], r: 1.3 }, { c: [-0.7, 4.7, 0.1], r: 1.2 }, { c: [0.55, 6.1, 0.6], r: 1.4 }, { c: [1.9, 4.9, 0.2], r: 1.25 }, { c: [-1.2, 3.6, 0.7], r: 1.0 }, { c: [1.2, 3.5, 0.8], r: 1.05 }, { c: [2.4, 2.9, 0.6], r: 0.8 }, { c: [-2.5, 2.8, 0.9], r: 0.8 }];
  B.forEach((b, i) => gomo(m, b.c, [b.r * 1.05, b.r * 0.8, b.r * 0.9], COPA, 2, 7.6, 6, 3));
  // cipós que descem das copas, samambaias e moitas escuras no pé
  for (const [x, z, y0, y1] of [[-2.9, 1.2, 5.4, 2.4], [-1.6, 1.3, 4.6, 1.6], [-0.3, 1.0, 4.9, 2.9], [0.9, 1.6, 5.9, 2.2], [1.5, 1.2, 4.3, 1.3], [2.6, 1.3, 4.9, 2.6], [-0.9, 1.35, 3.6, 1.2], [2.1, 1.5, 3.2, 0.9]]) cipo(m, [x, y0, z], y1, r, { larg: 0.07, quantas: 3 });
  for (const [x, z, t] of [[-2.7, 1.1, 0.8], [-1.5, 1.2, 0.85], [-0.2, 1.1, 0.75], [1.1, 1.2, 0.85], [2.6, 1.1, 0.8]]) tufo(m, [x, -0.05, z], 5, t, 163 + Math.round(x * 10), { pares: 3 });
  for (const [x, z, t] of [[-2.1, 0.9, 0.75], [0.5, 0.7, 0.9], [2.0, 0.8, 0.7]]) bola(m, [x, t * 0.6, z], [t * 1.25, t * 0.85, t * 0.8], (p) => tom(COPA[1], 0.8 + 0.3 * ruido(p[0] * 3, p[1] * 3, p[2] * 3)), 6, 3);
  const tudo = juntar(m, folhas(B, { n: 210, tam: 1.05, cores: COPA, seed: 167, abre: 0.5 })); tudo.pos = tudo.pos.map((p) => [p[0], p[1], p[2] - 0.45]);   // as copas avançam; a frente fica onde fica a do paredão
  return tudo;
}
