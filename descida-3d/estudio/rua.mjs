// As coisas da ladeira de skate (rua brasileira em festa). As que são obstáculo têm o tamanho da regra (regras.js), igual às do sítio e da neve.
// Aqui quase tudo é peça montada (tábua, pano, peça de torno), com quina viva e cor chapada, como brinquedo; só o que é bicho ou tronco é esculpido.
import { V, semente, elipse, cano, caixa, ruido, linear, misto, escultura, folhas, juntar } from './sdf.mjs'; import { estrela as dourada } from './sitio.mjs';
const TAU = Math.PI * 2, cruz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], ponto = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const nova = () => ({ pos: [], nor: [], cor: [], idx: [], oss: [], pes: [] }), C = (c) => (typeof c === 'string' ? linear(c) : c), tom = (c, k) => V.mul(C(c), k);
const tosco = (f, q, a) => (p) => f(p) + a * ruido(p[0] * q, p[1] * q, p[2] * q);
const casca = (e, c) => (p) => misto(linear(e), linear(c), 0.5 + 0.35 * ruido(p[0] * 5, p[1] * 22, p[2] * 22) + 0.25 * ruido(p[0] * 2, p[1] * 5, p[2] * 5));

// ---------- ferramentas de montar ----------
/** Face de quatro cantos, em volta no sentido contrário ao do relógio para quem olha de fora. cor vale para a e b, cor2 para c e d. */
function face(m, a, b, c, d, cor, cor2 = cor) { const n = V.norm(cruz(V.sub(b, a), V.sub(d, a))), k = m.pos.length; m.pos.push(a, b, c, d); m.nor.push(n, n, n, n); m.cor.push(C(cor), C(cor), C(cor2), C(cor2)); m.idx.push(k, k + 1, k + 2, k, k + 2, k + 3); }
function tri(m, a, b, c, cor, cor2 = cor) { const n = V.norm(cruz(V.sub(b, a), V.sub(c, a))), k = m.pos.length; m.pos.push(a, b, c); m.nor.push(n, n, n); m.cor.push(C(cor), C(cor), C(cor2)); m.idx.push(k, k + 1, k + 2); }
/** Desenho deitado (no chão ou numa rampa): pontos [x, z] em volta, altura dada por y(x, z); a face sempre olha para cima. */
function deitado(m, pts, y, cor, cor2 = cor) { const P = pts.map(([x, z]) => [x, y(x, z), z]); if (cruz(V.sub(P[1], P[0]), V.sub(P[P.length - 1], P[0]))[1] < 0) P.reverse(); if (P.length === 3) tri(m, ...P, cor, cor2); else face(m, ...P, cor, cor2); }
/** Bloco: centro e as três metades (X, Y, Z, na ordem da mão direita). Em pé fica mais escuro embaixo. sem: faces que não aparecem ('+y-z'...). */
function bloco(m, c, X, Y, Z, cor, sem = '') {
  const P = (a, b, e) => [0, 1, 2].map((i) => c[i] + a * X[i] + b * Y[i] + e * Z[i]), k = C(cor), em = tom(k, 0.74), al = tom(k, 0.95), tem = (f) => !sem.includes(f);
  if (tem('+x')) face(m, P(1, -1, 1), P(1, -1, -1), P(1, 1, -1), P(1, 1, 1), em, al); if (tem('-x')) face(m, P(-1, -1, -1), P(-1, -1, 1), P(-1, 1, 1), P(-1, 1, -1), em, al);
  if (tem('+z')) face(m, P(-1, -1, 1), P(1, -1, 1), P(1, 1, 1), P(-1, 1, 1), em, al); if (tem('-z')) face(m, P(1, -1, -1), P(-1, -1, -1), P(-1, 1, -1), P(1, 1, -1), em, al);
  if (tem('+y')) face(m, P(-1, 1, 1), P(1, 1, 1), P(1, 1, -1), P(-1, 1, -1), tom(k, 1.06)); if (tem('-y')) face(m, P(-1, -1, -1), P(1, -1, -1), P(1, -1, 1), P(-1, -1, 1), tom(k, 0.5));
}
const reto = (m, c, h, cor, sem) => bloco(m, c, [h[0], 0, 0], [0, h[1], 0], [0, 0, h[2]], cor, sem);
/** Viga de a até b, com as metades l (de lado) e g (grossura). */
function viga(m, a, b, l, g, cor, sem) { const Y = V.mul(V.sub(b, a), 0.5), d = V.norm(Y), lado = V.norm(cruz(Math.abs(d[1]) > 0.95 ? [0, 0, 1] : [0, 1, 0], d)), X = V.mul(lado, l), Z = V.mul(V.norm(cruz(X, Y)), g); bloco(m, V.add(a, Y), X, Y, Z, cor, sem); }
/** Pano: uma folha de pontos P(u, v), u e v de 0 a 1, com a luz certa em cada dobra. */
function pano(m, P, nu, nv, cor) {
  const k = m.pos.length, e = 0.004;
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = i / nu, v = j / nv, p = P(u, v), n = V.norm(cruz(V.sub(P(u + e, v), P(u - e, v)), V.sub(P(u, v + e), P(u, v - e)))); m.pos.push(p); m.nor.push(n); m.cor.push(typeof cor === 'function' ? cor(u, v, p) : C(cor)); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = k + j * (nu + 1) + i, b = a + nu + 1; m.idx.push(a, a + 1, b + 1, a, b + 1, b); }
}
/** Peça de torno: perfil [raio, altura, cor] de baixo para cima por fora. Ponto repetido com outra cor = faixa de beira viva. */
function torno(m, perfil, lados, c = [0, 0, 0]) {
  const seg = []; for (let i = 0; i + 1 < perfil.length; i++) { const [r0, y0, c0] = perfil[i], [r1, y1, c1] = perfil[i + 1], l = Math.hypot(r1 - r0, y1 - y0); if (l > 1e-6) seg.push({ r0, y0, r1, y1, c0: C(c0), c1: C(c1 ?? c0), n: [(y1 - y0) / l, (r0 - r1) / l] }); }
  seg.forEach((s, q) => {
    const liso = (o) => (o && o.n[0] * s.n[0] + o.n[1] * s.n[1] > 0.7 ? V.norm([o.n[0] + s.n[0], o.n[1] + s.n[1], 0]) : s.n), k = m.pos.length;
    for (const [r, y, cor, n] of [[s.r0, s.y0, s.c0, liso(seg[q - 1])], [s.r1, s.y1, s.c1, liso(seg[q + 1])]]) for (let i = 0; i <= lados; i++) { const a = i / lados * TAU; m.pos.push([c[0] + Math.cos(a) * r, c[1] + y, c[2] + Math.sin(a) * r]); m.nor.push([Math.cos(a) * n[0], n[1], Math.sin(a) * n[0]]); m.cor.push(cor); }
    for (let i = 0; i < lados; i++) { const a = k + i, b = a + lados + 1; m.idx.push(a, b, a + 1, a + 1, b, b + 1); }
  });
}
/** Cano que segue os pontos. raio e cor podem mudar ao longo dele (função de 0 a 1). */
function tubo(m, pts, raio, cor, lados = 6, tampa = false) {
  const n = pts.length, k = m.pos.length; let u = null, t;
  for (let i = 0; i < n; i++) {
    t = V.norm(V.sub(pts[Math.min(n - 1, i + 1)], pts[Math.max(0, i - 1)])); u = u ? V.norm(V.sub(u, V.mul(t, ponto(u, t)))) : V.norm(cruz(t, Math.abs(t[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]));
    const w = cruz(t, u), r = typeof raio === 'function' ? raio(i / (n - 1)) : raio, c = typeof cor === 'function' ? cor(i / (n - 1)) : C(cor);
    for (let j = 0; j <= lados; j++) { const a = j / lados * TAU, d = V.add(V.mul(u, Math.cos(a)), V.mul(w, Math.sin(a))); m.pos.push(V.add(pts[i], V.mul(d, r))); m.nor.push(d); m.cor.push(c); }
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

// ---------- obstáculos ----------
/** Um caixote de feira de ripas, com a base no chão e o meio na origem. w, d = metades; por dentro é escuro e tem um leito para as frutas. */
function caixote(w, h, d, seed) {
  const m = nova(), r = semente(seed), ripa = () => ['#c98c4a', '#b87a3b', '#d9a560', '#c2843f'][Math.floor(r() * 4)], e = 0.022, n = 3, hs = h / n;
  for (let i = 0; i < n; i++) for (const s of [-1, 1]) { const y = (i + 0.5) * hs; reto(m, [0, y, s * (d - e)], [w, hs * 0.4, e], ripa(), s > 0 ? '-z' : '+z'); reto(m, [s * (w - e), y, 0], [e, hs * 0.4, d - 2 * e], ripa(), (s > 0 ? '-x' : '+x') + '+z-z'); }
  for (const a of [-1, 1]) for (const b of [-1, 1]) reto(m, [a * (w - 2 * e - 0.03), h / 2, b * (d - 2 * e - 0.03)], [0.03, h / 2, 0.03], '#a86c32', '-y');
  reto(m, [0, (h - 0.075) / 2, 0], [w - 2 * e - 0.004, (h - 0.075) / 2, d - 2 * e - 0.004], '#4a2f18', '-y'); return m;
}
/** Frutas arrumadas num retângulo, com um montinho no meio. */
function frutas(m, [x0, x1, z0, z1], y, raio, cores, seed) {
  const r = semente(seed), nx = Math.max(1, Math.round((x1 - x0) / (raio * 1.9))), nz = Math.max(1, Math.round((z1 - z0) / (raio * 1.9)));
  const uma = (x, z, h) => bola(m, [x, h, z], raio * (0.9 + r() * 0.2), tom(cores[Math.floor(r() * cores.length)], 0.9 + r() * 0.2), 7, 4);
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) uma(x0 + (i + 0.5) / nx * (x1 - x0) + (r() - 0.5) * raio * 0.3, z0 + (j + 0.5) / nz * (z1 - z0) + (r() - 0.5) * raio * 0.3, y + raio * (0.25 + r() * 0.2));
  for (let i = 0; i < nx - 1; i++) for (let j = 0; j < nz - 1; j++) if ((i + j) % 2 === 0 || r() < 0.35) uma(x0 + (i + 1) / nx * (x1 - x0), z0 + (j + 1) / nz * (z1 - z0), y + raio * 1.5);
}
/** Pilha de caixotes de feira com frutas: 1,26 x 1,2 x 1,12 (o "cubo" da regra). */
export function caixotes() {
  const baixo = caixote(0.63, 0.56, 0.56, 3), cima = caixote(0.41, 0.46, 0.43, 7);
  frutas(baixo, [0.26, 0.57, -0.49, 0.49], 0.485, 0.085, ['#ff9a1f', '#ffab2e', '#ff8a12'], 5); frutas(baixo, [-0.57, 0.2, -0.52, -0.36], 0.485, 0.085, ['#ff9a1f', '#ffab2e'], 6);
  frutas(cima, [-0.35, 0.35, -0.37, 0.37], 0.385, 0.09, ['#e02b2b', '#c81f2a', '#8fc93a', '#ffd23a', '#e02b2b'], 9);
  return juntar(baixo, levar(cima, [-0.17, 0.56, 0.04], 'y', 0.13));
}
/** Cone de trânsito laranja com duas faixas brancas: base de 0,84 de lado, 1,29 de altura. */
export function cone() {
  const m = nova(), L = '#ff6a1f', E = '#d9480f', B = '#ffffff', r = (y) => 0.36 - (y - 0.07) * 0.285 / 1.2;
  reto(m, [0, 0.035, 0], [0.42, 0.035, 0.42], '#f2591a');
  torno(m, [[0.405, 0.07, E], [0.36, 0.1, E], [0.36, 0.1, E], [r(0.31), 0.31, '#f25f1a'], [r(0.5), 0.5, L], [r(0.5), 0.5, B], [r(0.68), 0.68, B], [r(0.68), 0.68, L], [r(0.86), 0.86, L], [r(0.86), 0.86, B], [r(1), 1, B], [r(1), 1, L], [r(1.27), 1.27, L], [0.05, 1.29, E], [0, 1.29, '#7a2a0c']], 20);
  return m;
}
/** Cavalete de obra: tábua listrada de vermelho e branco, 10 de comprido (o jogo estica até a largura da pista), 0,45 de altura. */
export function cavalete() {
  const m = nova(), y0 = 0.2, y1 = 0.45, w = 0.3, g = 0.03, X = (x) => Math.max(-5, Math.min(5, x));
  for (let k = -1, i = 0; -5 + k * w < 5; k++, i++) { const a = -5 + k * w, cor = i % 2 ? '#ffffff' : '#e2261c';
    for (const s of [1, -1]) { const q = [[X(a), y0, s * g], [X(a + w), y0, s * g], [X(a + w + 0.25), y1, s * g], [X(a + 0.25), y1, s * g]]; if (s < 0) q.reverse(); face(m, ...q, tom(cor, 0.94)); } }
  face(m, [-5, y1, g], [5, y1, g], [5, y1, -g], [-5, y1, -g], '#fff3ea'); face(m, [-5, y0, -g], [5, y0, -g], [5, y0, g], [-5, y0, g], '#7a1a14');
  for (const s of [-1, 1]) face(m, [s * 5, y0, s * g], [s * 5, y0, -s * g], [s * 5, y1, -s * g], [s * 5, y1, s * g], '#c9c0b8');
  for (const x of [-4.3, -1.45, 1.45, 4.3]) { for (const s of [-1, 1]) viga(m, [x, 0, s * 0.27], [x, 0.44, s * 0.045], 0.05, 0.022, '#f2b632'); reto(m, [x, 0.12, 0], [0.03, 0.02, 0.2], '#d99a1f'); bola(m, [x, 0.47, 0], 0.052, '#ffa400', 8, 5); }
  return m;
}
/** Varal de roupa de calçada a calçada: nada abaixo de VAO entre os dois paus; toalha e lençol descem até o vão. */
export function varal(VAO) {
  const m = nova(), corda = (x) => VAO + 0.84 + 0.2 * (x / 5.45) ** 2, r = semente(17), fundo = VAO + 0.03;
  for (const s of [-1, 1]) { tubo(m, [[s * 5.45, -0.1, 0], [s * 5.45, 1.1, 0], [s * 5.47, 2.2, 0]], (t) => 0.075 - 0.02 * t, (t) => misto(linear('#6b4a2c'), linear('#b98a55'), t), 7, true); reto(m, [s * 5.4, corda(5.4), 0], [0.12, 0.022, 0.022], '#8a623a'); }
  tubo(m, Array.from({ length: 23 }, (_, i) => { const x = -5.45 + i * 10.9 / 22; return [x, corda(x), 0]; }), 0.014, '#f4f1e6', 4);
  // cada peça: [tipo, largura, cor, cor da listra ou do detalhe]
  const pecas = [['camiseta', 0.6, '#ffd23a', '#e89a00'], ['lencol', 1.1, '#21b5b0', '#ffffff'], ['camiseta', 0.58, '#ffffff', '#3b7fe0'], ['toalha', 0.78, '#ff7fb6', '#ffffff'], ['camiseta', 0.6, '#3b7fe0', '#ffffff'], ['short', 0.52, '#8a4fd0', '#ffd23a'], ['toalha', 0.8, '#ff8a1f', '#ffe08a'], ['camiseta', 0.6, '#58c53c', '#ffffff'], ['lencol', 1.05, '#f24a6a', '#ffd0dc'], ['short', 0.5, '#2a6fd0', '#ffffff'], ['camiseta', 0.58, '#e2302a', '#ffd23a'], ['toalha', 0.74, '#ffffff', '#21b5b0']];
  const folga = (9.5 - pecas.reduce((a, p) => a + p[1], 0)) / (pecas.length - 1); let x0 = -4.75;
  for (const [tipo, w, cor, cor2] of pecas) {
    const fase = r() * 6, alto = Math.min(corda(x0), corda(x0 + w)) - 0.012, onda = (u, v) => 0.055 * Math.sin(u * 6.5 + fase) * Math.max(0, v) ** 0.7 + 0.03 * v * Math.sin(fase), luz = (u) => 0.84 + 0.16 * Math.cos(u * 6.5 + fase);
    const folha = (xa, wa, ya, h, nu, nv, pinta = () => cor) => pano(m, (u, v) => [xa + u * wa, ya - v * h, onda((xa + u * wa - x0) / w, (alto - ya + v * h) / 0.8)], nu, nv, (u, v) => tom(pinta(u, v), luz((xa + u * wa - x0) / w) * (1 - 0.12 * v)));
    if (tipo === 'toalha') folha(x0, w, alto, alto - fundo, 8, 6, (u, v) => (Math.abs(v - 0.14) < 0.035 || Math.abs(v - 0.86) < 0.035 || (cor === '#ffffff' && Math.abs(v - 0.5) < 0.1) ? cor2 : cor));
    if (tipo === 'lencol') folha(x0, w, alto, alto - fundo, 10, 6, (u, v) => (cor2 !== cor && (Math.floor(u * 7.999) + Math.floor(v * 5.999)) % 3 === 0 && v > 0.17 ? misto(C(cor), C(cor2), 0.35) : cor));
    if (tipo === 'camiseta') { const h = 0.74, y = alto; folha(x0 + 0.11, w - 0.22, y, h, 6, 6, (u, v) => (Math.abs(v - 0.42) < 0.07 ? cor2 : cor));
      for (const s of [-1, 1]) { const xo = s < 0 ? x0 + 0.11 : x0 + w - 0.11, q = [[xo, y, 0], [xo + s * 0.13, y - 0.1, 0.01], [xo + s * 0.1, y - 0.3, 0.02], [xo, y - 0.24, 0.006]]; if (s > 0) q.reverse(); face(m, ...q, tom(cor, 0.9)); face(m, ...[[xo + s * 0.115, y - 0.2, 0.012], [xo + s * 0.1, y - 0.3, 0.02], [xo, y - 0.24, 0.007], [xo, y - 0.16, 0.007]].map((p) => [p[0], p[1], p[2] + 0.004]), cor2); }
      for (const s of [-1, 1]) tri(m, [x0 + w / 2 - 0.1, y + 0.001, s * 0.008], [x0 + w / 2 + 0.1, y + 0.001, s * 0.008], [x0 + w / 2, y - 0.085, s * 0.008], tom(cor2, 0.8)); }
    if (tipo === 'short') { folha(x0, w, alto, 0.2, 5, 2, (u, v) => (v < 0.3 ? cor2 : cor)); for (const s of [0, 1]) folha(x0 + s * w * 0.53, w * 0.47, alto - 0.2, 0.3, 3, 3); }
    for (const x of tipo === 'camiseta' ? [x0 + 0.16, x0 + w - 0.16] : [x0 + 0.07, x0 + w - 0.07]) reto(m, [x, corda(x) - 0.012, 0], [0.014, 0.045, 0.024], '#e9c78a');
    x0 += w + folga;
  }
  return m;
}
/** Rampa de madeira com setas pintadas: a face de cima é a rampa da regra (3 de comprida, 0,9 de alta, 2,6 de larga). A crista fica em z = 0. */
export function rampa({ meia, comprida, alta }) {
  const m = nova(), plano = (z) => alta * (1 - z / comprida), r = semente(23), madeira = () => tom(['#d9a35c', '#cf9650', '#e2b06a', '#c98c48'][Math.floor(r() * 4)], 0.94 + r() * 0.12), n = 6, w = 2 * meia / n;
  deitado(m, [[-meia, 0], [meia, 0], [meia, comprida], [-meia, comprida]], (x, z) => plano(z) - 0.012, '#5a3a1e');
  for (let i = 0; i < n; i++) { const x = -meia + i * w, emenda = [0, 1 + (i * 0.77) % 1 * 1.1, comprida]; for (let j = 0; j < 2; j++) deitado(m, [[x + 0.008, emenda[j] + (j ? 0.008 : 0)], [x + w - 0.008, emenda[j] + (j ? 0.008 : 0)], [x + w - 0.008, emenda[j + 1]], [x + 0.008, emenda[j + 1]]], (a, z) => plano(z), madeira()); }
  // setas que apontam para a crista
  [0.42, 1.2, 1.98].forEach((z, i) => { for (const s of [-1, 1]) deitado(m, [[0, z], [0, z + 0.24], [s * 0.82, z + 0.74], [s * 0.82, z + 0.5]], (a, b) => plano(b) + 0.012, i % 2 ? '#8a4fd0' : '#ff4fa3'); });
  for (const s of [-1, 1]) deitado(m, [[s * (meia - 0.1), 0.04], [s * (meia - 0.03), 0.04], [s * (meia - 0.03), comprida - 0.04], [s * (meia - 0.1), comprida - 0.04]], (a, b) => plano(b) + 0.012, '#ffd23a');
  // lados (tábuas em pé, cada vez mais baixas), fundo e os dois pés de trás
  for (const s of [-1, 1]) { for (let i = 0; i < 8; i++) { const z0 = i * comprida / 8, z1 = z0 + comprida / 8, c = madeira(), q = [[s * meia, -0.02, z0], [s * meia, -0.02, z1], [s * meia, plano(z1) - 0.012, z1], [s * meia, plano(z0) - 0.012, z0]]; if (s > 0) q.reverse(); face(m, q[0], q[1], q[2], q[3], s > 0 ? tom(c, 0.86) : tom(c, 0.62), s > 0 ? tom(c, 0.62) : tom(c, 0.86)); }
    viga(m, [s * (meia + 0.025), plano(0.05) - 0.07, 0.05], [s * (meia + 0.025), plano(comprida - 0.1) - 0.045, comprida - 0.1], 0.02, 0.05, '#a8703a'); reto(m, [s * (meia + 0.02), (alta + 0.03) / 2 - 0.02, 0.05], [0.05, (alta + 0.03) / 2, 0.05], '#a8703a', '-y'); }
  for (let i = 0; i < 3; i++) { const c = madeira(); face(m, [meia, i * alta / 3 - (i ? 0 : 0.02), 0], [-meia, i * alta / 3 - (i ? 0 : 0.02), 0], [-meia, (i + 1) * alta / 3, 0], [meia, (i + 1) * alta / 3, 0], tom(c, 0.6), tom(c, 0.8)); }
  viga(m, [-meia + 0.1, 0.06, -0.012], [meia - 0.1, alta - 0.08, -0.012], 0.05, 0.012, '#a8703a'); viga(m, [meia - 0.1, 0.06, -0.012], [-meia + 0.1, alta - 0.08, -0.012], 0.05, 0.012, '#b87a40');
  return m;
}
export const estrela = dourada;

// ---------- a calçada ----------
/** Ipê amarelo de calçada. cheio: 1 = mais flores (para a pintura do fundo). */
export function ipe(cheio = 0) {
  const cas = casca('#3d2a20', '#7d5e48'), g = 0.2, galhos = [[[0.05, 1.7, 0], [1.05, 3.1, 0.2], 0.11], [[0.05, 1.8, 0], [-1, 3.2, -0.25], 0.11], [[0.08, 2.2, 0], [0.2, 3.3, 0.95], 0.09], [[0.08, 2.3, 0], [-0.1, 3.4, -0.95], 0.09]];
  const t = escultura([{ f: cano([0, -0.3, 0], [0.1, 3.3, 0], g, g * 0.5), cor: cas }, ...[0, 2.1, 4.2].map((a) => ({ f: cano([0, 0.2, 0], [Math.cos(a) * g * 2, -0.15, Math.sin(a) * g * 2], g * 0.6, g * 0.3), cor: cas, k: 0.15 })), ...galhos.map(([a, b, r]) => ({ f: cano(a, b, r, r * 0.55), cor: cas, k: 0.12 }))].map((s) => ({ ...s, f: tosco(s.f, 4, 0.025) })), { min: [-1.5, -0.4, -1.4], max: [1.5, 3.7, 1.4], passo: cheio ? 0.09 : 0.13, chao: 0 });
  const bolas = [{ c: [0, 4.3, 0], r: 1.45 }, { c: [1.25, 3.7, 0.2], r: 1.05 }, { c: [-1.2, 3.75, -0.25], r: 1.1 }, { c: [0.2, 3.65, 1.15], r: 1 }, { c: [-0.1, 3.7, -1.15], r: 1 }, { c: [0.55, 5.15, 0.1], r: 0.85 }, { c: [-0.6, 5.05, 0.2], r: 0.85 }];
  const miolo = escultura(bolas.map((b, i) => ({ f: tosco(elipse(b.c, [b.r * 0.82, b.r * 0.78, b.r * 0.82]), 1.6, 0.1), cor: (p) => tom('#f0b000', 0.6 + 0.3 * (p[1] - 2.6) / 3), k: i ? 0.3 : 0 })), { min: [-3, 2.2, -3], max: [3, 6.4, 3], passo: cheio ? 0.25 : 0.4, ao: 0.4 });
  return juntar(t, miolo, folhas(bolas, { n: cheio ? 2600 : 1050, tam: cheio ? 0.36 : 0.5, cores: ['#d99200', '#ffc400', '#ffe86a'], seed: 31 }), folhas(bolas.slice(0, 5), { n: cheio ? 260 : 60, tam: 0.34, cores: ['#3f7f27', '#5d9a2f', '#9cc63f'], seed: 33 }));
}
/** Coqueiro: tronco curvo de anéis, folhas de pena que caem, cocos. */
export function coqueiro() {
  const m = nova(), r = semente(41), eixo = (t) => [0.95 * t * t, -0.3 + 6.6 * t, 0.25 * Math.sin(t * 2.4)], K = eixo(1);
  tubo(m, Array.from({ length: 29 }, (_, i) => eixo(i / 28)), (t) => (0.3 - 0.13 * Math.min(1, t * 5) - 0.05 * t) * (Math.round(t * 28) % 2 ? 1.07 : 0.96), (t) => tom(misto(linear('#7a6248'), linear('#b89a72'), t), Math.round(t * 28) % 2 ? 1 : 0.72), 8);
  bola(m, V.add(K, [0, 0.05, 0]), [0.24, 0.2, 0.24], '#6b5a34', 8, 4);
  for (let i = 0; i < 11; i++) {
    const a = i / 11 * TAU + (r() - 0.5) * 0.3, novo = i % 4 === 3, L = novo ? 1.9 : 2.7 + r() * 0.5, d = [Math.cos(a), 0, Math.sin(a)], lado = [-d[2], 0, d[0]], sobe = novo ? 1.15 : 0.42 + r() * 0.2, cai = novo ? 0.7 : 1.05 + r() * 0.2;
    const talo = (t) => V.add(K, V.add(V.mul(d, L * (0.08 + t * (1 - 0.18 * t))), [0, 0.1 + L * (sobe * t - cai * t * t), 0])), N = 15;
    tubo(m, Array.from({ length: 8 }, (_, q) => talo(q / 7)), (t) => 0.035 - 0.022 * t, '#8fbf3a', 4);
    for (let q = 1; q <= N; q++) { const t = q / (N + 0.5), p = talo(t), f = V.norm(V.sub(talo(t + 0.02), talo(t - 0.02))), c = Math.sin(Math.PI * (0.1 + 0.88 * t)) ** 0.6 * (0.62 + r() * 0.16), cor = misto(linear('#1f6f2a'), linear('#5fae35'), r() * 0.8 + t * 0.3);
      for (const s of [-1, 1]) { const ponta = V.add(V.add(p, V.mul(lado, s * c * 0.85)), V.add(V.mul(f, c * 0.3), [0, -c * (0.5 + 0.35 * t), 0])), n = V.norm(V.add(V.mul(lado, s * 0.6), [0, 0.8, 0])), k = m.pos.length;
        m.pos.push(V.sub(p, V.mul(f, 0.085)), V.add(p, V.mul(f, 0.085)), ponta); m.nor.push(n, n, n); m.cor.push(tom('#a5d44a', 0.95), tom(cor, 1.05), tom(cor, 0.62)); m.idx.push(k, k + 1, k + 2); } }
  }
  for (let i = 0; i < 4; i++) { const a = i * 1.7 + 0.4; bola(m, V.add(K, [Math.cos(a) * 0.24, -0.22 - 0.05 * (i % 2), Math.sin(a) * 0.24]), 0.16, i % 2 ? '#7a9a2f' : '#8a6a3a', 7, 4); }
  return m;
}
/** Vaso grande de barro com planta e flores. */
export function vaso() {
  const m = nova(), B = '#c8643a', E = '#9c4424', A = '#f6ead2';
  torno(m, [[0.27, 0, E], [0.3, 0.03, E], [0.345, 0.26, B], [0.345, 0.26, A], [0.36, 0.34, A], [0.36, 0.34, B], [0.395, 0.5, B], [0.44, 0.5, '#d97a4c'], [0.44, 0.58, '#e08a5a'], [0.37, 0.58, '#d97a4c'], [0.36, 0.53, E], [0, 0.53, '#3a2616']], 14);
  for (let i = 0; i < 7; i++) { const a = (i + 0.5) / 7 * TAU, x = Math.cos(a), z = Math.sin(a), t = [-z, 0, x], p = (y, s) => V.add([x * (0.352 + (y - 0.3) * 0.2) * 1.004, y, z * (0.352 + (y - 0.3) * 0.2) * 1.004], V.mul(t, s)); face(m, p(0.26, 0), p(0.3, 0.05), p(0.34, 0), p(0.3, -0.05), '#2a6fd0'); }
  const b = [{ c: [0, 0.98, 0], r: 0.44 }, { c: [0.3, 0.8, 0.1], r: 0.3 }, { c: [-0.28, 0.82, -0.12], r: 0.31 }, { c: [0.02, 0.8, -0.28], r: 0.28 }];
  for (const x of b) bola(m, x.c, x.r * 0.8, '#2c6424', 8, 5);
  const flores = nova(), r = semente(47); for (let i = 0; i < 9; i++) { const u = r() * 2 - 1, a = r() * TAU, s = Math.sqrt(1 - u * u), d = [s * Math.cos(a), Math.abs(u) * 0.8 + 0.2, s * Math.sin(a)]; bola(flores, V.add([0, 0.95, 0], V.mul(d, 0.47)), 0.06, i % 3 ? '#ff5fa8' : '#ffd23a', 6, 3); }
  return juntar(m, folhas(b, { n: 300, tam: 0.22, cores: ['#2b5a20', '#4f9a2f', '#a5d650'], seed: 43, baixo: 0.56 }), flores);
}
/** Hidrante vermelho de calçada, com as tampas amarelas. */
export function hidrante() {
  const m = nova(), R = '#e0261c', E = '#a3160f', A = '#ffc61a';
  torno(m, [[0.2, 0, E], [0.2, 0.05, R], [0.14, 0.07, R], [0.13, 0.5, R], [0.165, 0.52, R], [0.165, 0.58, R], [0.13, 0.6, R], [0.12, 0.67, R], [0.085, 0.73, R], [0.05, 0.755, R], [0.05, 0.755, A], [0.05, 0.82, A], [0, 0.82, A]], 12);
  for (const [d, r, l] of [[[1, 0, 0], 0.062, 0.215], [[-1, 0, 0], 0.062, 0.215], [[0, 0, 1], 0.08, 0.235]]) { tubo(m, [V.mul(d, 0.1), V.mul(d, l)].map((p) => V.add(p, [0, 0.4, 0])), r, R, 9); tubo(m, [V.mul(d, l), V.mul(d, l + 0.035)].map((p) => V.add(p, [0, 0.4, 0])), r * 1.18, A, 9, true); }
  return m;
}
/** Um lance de calçada, 2,4 de comprido: meio-fio de pedra e as ondas pretas e brancas de pedra portuguesa. O lado de -x olha para a rua. */
export function calcada() {
  const m = nova(), z0 = -1.2, N = 12, alto = 0.17, x0 = -0.27, x1 = 1.3, w = 0.262, onda = (z) => 0.1 * Math.sin(z * TAU / 1.2), X = (x) => Math.max(x0, Math.min(x1, x)), dz = 2.4 / N;
  face(m, [x0, alto - 0.004, -z0], [x1, alto - 0.004, -z0], [x1, alto - 0.004, z0], [x0, alto - 0.004, z0], '#d8d3c6');
  for (let j = 0; j < 3; j++) reto(m, [-0.36, alto / 2 - 0.2, z0 + 0.4 + j * 0.8], [0.09, alto / 2 + 0.2, 0.394], j % 2 ? '#c9c6bc' : '#b9b6ac', '-y+x');
  for (let k = -1; k < 7; k++) for (let i = 0; i < N; i++) { const za = z0 + i * dz, zb = za + dz, a = [x0 + k * w + onda(za), x0 + (k + 1) * w + onda(za)].map(X), b = [x0 + k * w + onda(zb), x0 + (k + 1) * w + onda(zb)].map(X); if (a[1] - a[0] + b[1] - b[0] < 1e-4) continue;
    const c = tom((k + 8) % 2 ? '#f1ece0' : '#2f3238', 0.93 + 0.1 * ruido(k * 3.3, i * 2.7, 1)); face(m, [a[0], alto, za], [b[0], alto, zb], [b[1], alto, zb], [a[1], alto, za], c); for (let q = 1; q <= 4; q++) m.nor[m.nor.length - q] = [0, 1, 0]; }   // na beira a faixa vira bico: a luz é sempre a de cima
  face(m, [x1, alto, z0], [x1, alto, -z0], [x1, -0.4, -z0], [x1, -0.4, z0], '#8f8a80', '#5f5a52'); return m;
}
/** Cachorro caramelo sentado, de coleira vermelha, virado para +x. 1,15 de altura. */
export function cachorro() {
  const pelo = (p) => misto(linear('#c47a2c'), linear('#e6a04c'), 0.5 + 0.3 * ruido(p[0] * 6, p[1] * 6, p[2] * 6) + 0.25 * (p[1] - 0.5)), claro = (p) => misto(linear('#f2d3a0'), linear('#fff0d0'), 0.5 + 0.4 * ruido(p[0] * 7, p[1] * 7, p[2] * 7)), peito = (p) => (p[0] > 0.2 && Math.abs(p[2]) < 0.13 ? claro(p) : pelo(p)), escuro = '#7a4a1c', preto = '#1d1512', q = [];
  q.push({ f: elipse([-0.12, 0.25, 0], [0.31, 0.25, 0.27]), cor: pelo }, { f: cano([-0.1, 0.3, 0], [0.13, 0.64, 0], 0.235, 0.19), cor: peito, k: 0.1 }, { f: elipse([0.17, 0.6, 0], [0.18, 0.22, 0.195]), cor: peito, k: 0.1 });
  q.push({ f: cano([0.14, 0.72, 0], [0.2, 0.9, 0], 0.145, 0.125), cor: peito, k: 0.08 }, { f: elipse([0.26, 0.99, 0], [0.19, 0.17, 0.175]), cor: pelo, k: 0.06 }, { f: cano([0.36, 0.95, 0], [0.5, 0.91, 0], 0.1, 0.075), cor: claro, k: 0.05 }, { f: elipse([0.565, 0.935, 0], [0.045, 0.04, 0.05]), cor: preto, k: 0.01 });
  q.push({ f: elipse([0.47, 0.855, 0], [0.07, 0.03, 0.06]), cor: '#e2607a', k: 0.01 }, { f: cano([-0.38, 0.16, 0], [-0.6, 0.3, 0.06], 0.055, 0.045), cor: pelo, k: 0.06 }, { f: cano([-0.6, 0.3, 0.06], [-0.62, 0.5, 0.1], 0.045, 0.028), cor: (p) => (p[1] > 0.44 ? claro(p) : pelo(p)), k: 0.04 });
  { const c = [0.165, 0.79, 0], d = V.norm([0.3, 1, 0]); q.push({ f: (p) => { const v = V.sub(p, c), h = ponto(v, d); return Math.hypot(V.len(V.sub(v, V.mul(d, h))) - 0.155, h * 0.75) - 0.036; }, cor: '#e2261c' }, { f: elipse([0.335, 0.71, 0], [0.04, 0.05, 0.045]), cor: '#ffc61a', k: 0.01 }); }
  for (const s of [-1, 1]) {
    q.push({ f: elipse([0.415, 1.04, s * 0.088], [0.034, 0.04, 0.034]), cor: preto }, { f: cano([0.22, 1.11, s * 0.12], [0.15, 0.9, s * 0.215], 0.065, 0.05), cor: escuro, k: 0.03 }, { f: elipse([0.36, 1.1, s * 0.085], [0.05, 0.02, 0.04]), cor: escuro, k: 0.02 });
    q.push({ f: cano([0.2, 0.5, s * 0.115], [0.27, 0.07, s * 0.125], 0.072, 0.056), cor: pelo, k: 0.06 }, { f: elipse([0.32, 0.045, s * 0.125], [0.095, 0.05, 0.07]), cor: claro, k: 0.03 });
    q.push({ f: elipse([-0.03, 0.2, s * 0.23], [0.21, 0.18, 0.1]), cor: pelo, k: 0.08 }, { f: cano([0.02, 0.055, s * 0.26], [0.2, 0.05, s * 0.27], 0.058, 0.055), cor: claro, k: 0.04 });
  }
  return escultura(q, { min: [-0.75, -0.08, -0.45], max: [0.68, 1.26, 0.45], passo: 0.042, chao: 0, ao: 0.8 });
}
/** Poste de luz de rua, 7,3 de altura: cruzetas de madeira com isoladores, braço com lâmpada para +x e transformador. meio > 0 põe os fios, que vão meio para cada lado em z (meio = metade da distância entre os postes). */
export function poste(meio = 13) {
  const m = nova(), P = '#a8a39a', M = '#6b4a2c';
  torno(m, [[0.2, -0.5, '#7f7a72'], [0.17, 0.6, P], [0.11, 7.3, '#c2bdb2'], [0, 7.3, P]], 8);
  for (const [y, w] of [[6.95, 1.3], [6.25, 1.05]]) { reto(m, [0, y, 0.13], [w, 0.06, 0.05], M); for (const s of [-1, 1]) for (const k of [0.45, 0.93]) torno(m, [[0.035, 0, '#3f6f5a'], [0.05, 0.05, '#6fae8f'], [0.03, 0.13, '#8fd0ae'], [0, 0.13, '#8fd0ae']], 6, [s * w * k, y + 0.06, 0.13]); }
  tubo(m, [[0.1, 5.3, 0], [0.6, 5.75, 0], [1.3, 5.9, 0], [1.75, 5.85, 0]], 0.04, '#7f7a72', 6); bola(m, [1.95, 5.8, 0], [0.3, 0.08, 0.14], '#8a857c', 8, 4); bola(m, [1.97, 5.75, 0], [0.2, 0.06, 0.1], '#fff2b0', 8, 3);
  torno(m, [[0.2, 0, '#6f7780'], [0.22, 0.04, '#8a929c'], [0.22, 0.62, '#9aa2ac'], [0.18, 0.68, '#8a929c'], [0, 0.68, '#7a828c']], 10, [-0.45, 4.9, 0]); reto(m, [-0.16, 5.2, 0], [0.14, 0.04, 0.04], '#5f6770');
  if (meio) for (const [y, w] of [[6.95, 1.3], [6.25, 1.05]]) for (const s of [-1, 1]) for (const k of [0.45, 0.93]) tubo(m, Array.from({ length: 17 }, (_, i) => { const t = i / 8 - 1; return [s * w * k, y + 0.2 - 0.55 * (1 - (1 - Math.abs(t)) ** 2), 0.13 + t * meio]; }), 0.016, '#2a2c33', 3);
  return m;
}
/** Uma fileira curta de bandeirinhas de festa junina, 3 de comprida em x. O cordão passa em y = 0 nas pontas. */
export function bandeirinhas() {
  const m = nova(), cores = ['#e2302a', '#ffd23a', '#2a8fe0', '#58c53c', '#ff7fb6', '#ff8a1f', '#8a4fd0', '#21b5b0', '#ffffff'], cai = (x) => -0.14 * (1 - (x / 1.5) ** 2), n = 9, w = 3 / n;
  tubo(m, Array.from({ length: 13 }, (_, i) => { const x = -1.5 + i / 4; return [x, cai(x), 0]; }), 0.011, '#f4f1e6', 3);
  for (let i = 0; i < n; i++) { const a = -1.5 + i * w + 0.035, b = a + w - 0.07, c = (a + b) / 2, z = 0.035 * Math.sin(i * 2.3), h = 0.36, P = (x, y, k) => [x, cai(x) - 0.012 - y, z * k], k = m.pos.length, cor = C(cores[i % cores.length]), nn = V.norm([0, 0.15, 1]);
    m.pos.push(P(a, 0, 0), P(b, 0, 0), P(b, h, 1), P(c, h * 0.68, 0.8), P(a, h, 1)); for (let j = 0; j < 5; j++) { m.nor.push(nn); m.cor.push(tom(cor, j < 2 ? 1.05 : 0.86)); } m.idx.push(k, k + 1, k + 3, k + 1, k + 2, k + 3, k, k + 3, k + 4); }
  return m;
}

/** Meio disco em pé virado para +z (bandeira de porta, frontão): centro c, raio r, com a beirada até z = 0. */
function leque(m, c, r, cor, n = 8, beira = cor) {
  for (let i = 0; i < n; i++) { const a = i / n * Math.PI, b = (i + 1) / n * Math.PI, A = [c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r, c[2]], B = [c[0] + Math.cos(b) * r, c[1] + Math.sin(b) * r, c[2]];
    tri(m, c, A, B, typeof cor === 'function' ? cor(i) : cor); if (beira) face(m, A, [A[0], A[1], 0], [B[0], B[1], 0], B, beira); }
}
/** Sobrado colonial para o jogo repetir dos dois lados da rua: 6 de largura, 7,45 de altura, 5 de fundo. Origem no chão, no meio da fachada, que olha para +z.
    Paredes quase brancas (o jogo multiplica cada cópia por um tom); sem fundo e sem detalhe nos lados. */
export function casa() {
  const m = nova(), W = 3, A = 5.9, F = -5, P = '#e6e2da', B = '#ffffff', VEN = '#3f8f86', MAD = '#9a5a34', FERRO = '#3a3d46', CUME = 7.2;
  face(m, [-W, 0, 0], [W, 0, 0], [W, A, 0], [-W, A, 0], tom(P, 0.88), P);
  for (const s of [-1, 1]) { const q = [[s * W, 0, 0], [s * W, 0, F], [s * W, A, F], [s * W, A, 0]]; if (s < 0) q.reverse(); face(m, q[0], q[1], q[2], q[3], s > 0 ? tom(P, 0.8) : tom(P, 0.92), s > 0 ? tom(P, 0.92) : tom(P, 0.8)); tri(m, ...(s > 0 ? [[s * W, A, -0.2], [s * W, A, F], [s * W, CUME, F / 2 - 0.1]] : [[s * W, A, F], [s * W, A, -0.2], [s * W, CUME, F / 2 - 0.1]]), tom(P, 0.9)); }
  reto(m, [0, 0.28, 0.035], [W + 0.03, 0.28, 0.035], '#9d978c', '-z-y'); reto(m, [0, 3.27, 0.05], [W, 0.08, 0.05], B, '-z');
  for (const s of [-1, 1]) reto(m, [s * (W - 0.19), A / 2 + 0.28, 0.05], [0.19, A / 2 - 0.28, 0.05], B, '-z-y+y');
  // cimalha, platibanda com frontão redondo e pinhas
  reto(m, [0, A + 0.02, 0.06], [W + 0.1, 0.05, 0.1], B, '-z'); reto(m, [0, A + 0.14, 0], [W + 0.22, 0.07, 0.24], B); for (const s of [-1, 1]) reto(m, [s * (W + 0.1), A + 0.14, F / 2 - 0.12], [0.12, 0.07, -F / 2 - 0.12], B, '+z-z');
  reto(m, [0, A + 0.5, -0.08], [W, 0.3, 0.1], P, '-y'); reto(m, [0, A + 0.84, -0.08], [W + 0.05, 0.045, 0.15], B);
  leque(m, [0, A + 0.885, 0.03], 0.72, B, 10); leque(m, [0, A + 0.885, 0.045], 0.56, P, 10, null); leque(m, [0, A + 0.885, 0.06], 0.3, (i) => tom(VEN, i % 2 ? 1 : 0.8), 6, null);
  for (const s of [-1, 1]) { reto(m, [s * (W - 0.19), A + 0.95, -0.08], [0.17, 0.06, 0.17], B, '-y'); bola(m, [s * (W - 0.19), A + 1.2, -0.08], [0.14, 0.2, 0.14], B, 8, 5); }
  // telhado de telha em duas águas, atrás da platibanda
  for (const [za, zb] of [[-0.18, F / 2 - 0.1], [F - 0.15, F / 2 - 0.1]]) pano(m, (u, v) => [-W - 0.12 + u * (2 * W + 0.24), A + 0.2 + v * (CUME - A - 0.2) + 0.035 * Math.cos(u * 26 * TAU), za + v * (zb - za)], 52, 3, (u, v) => tom(misto(linear('#b0492a'), linear('#e88656'), 0.5 + 0.5 * Math.cos(u * 26 * TAU)), 0.82 + 0.2 * v + 0.1 * ruido(u * 9, v * 3, 2)));
  reto(m, [0, CUME + 0.02, F / 2 - 0.1], [W + 0.14, 0.06, 0.1], '#c45c36');
  // vãos: moldura branca, bandeira de vidro em arco, duas folhas de veneziana (ou de porta)
  const vao = (x, y0, w, h, cor, ripas) => {
    reto(m, [x, y0 + h / 2, 0.035], [w + 0.12, h / 2, 0.035], B, '-z-y+y'); leque(m, [x, y0 + h, 0.07], w + 0.12, B, 10); leque(m, [x, y0 + h, 0.09], w, (i) => tom('#9fd3ea', i % 2 ? 1 : 0.82), 8, null); reto(m, [x, y0 + h, 0.1], [w, 0.03, 0.012], B, '-z');
    for (const s of [-1, 1]) for (let i = 0; i < ripas; i++) { const xa = x + (s < 0 ? -w : 0.015), xb = xa + w - 0.015, ya = y0 + 0.02 + i * (h - 0.04) / ripas, yb = ya + (h - 0.04) / ripas, c = tom(cor, ripas > 4 ? (i % 2 ? 0.74 : 1.04) : 1); face(m, [xa, ya, 0.085 + (ripas > 4 ? 0.025 : 0)], [xb, ya, 0.085 + (ripas > 4 ? 0.025 : 0)], [xb, yb, 0.085], [xa, yb, 0.085], tom(c, 0.9), c); if (ripas <= 4) face(m, [xa + 0.09, ya + 0.09, 0.1], [xb - 0.09, ya + 0.09, 0.1], [xb - 0.09, yb - 0.07, 0.1], [xa + 0.09, yb - 0.07, 0.1], tom(cor, 0.72), tom(cor, 0.82)); }
  };
  vao(-1.8, 0.12, 0.56, 2.25, MAD, 2); bola(m, [-1.72, 1.25, 0.12], 0.045, '#ffc61a', 6, 3); reto(m, [-1.8, 0.07, 0.2], [0.8, 0.07, 0.2], '#b8b2a6', '-z-y');
  for (const x of [0.25, 1.85]) { vao(x, 1.25, 0.46, 1.4, VEN, 8); reto(m, [x, 1.2, 0.09], [0.66, 0.05, 0.09], B, '-z'); }
  for (const x of [-1.9, 0, 1.9]) { vao(x, 3.5, 0.48, 1.75, VEN, 10); reto(m, [x, 3.42, 0.24], [0.8, 0.05, 0.24], B, '-z');
    reto(m, [x, 4.3, 0.45], [0.8, 0.028, 0.028], FERRO); reto(m, [x, 3.6, 0.45], [0.8, 0.02, 0.02], FERRO); for (const s of [-1, 1]) { reto(m, [x + s * 0.78, 4.3, 0.22], [0.025, 0.025, 0.22], FERRO, '+z-z'); reto(m, [x + s * 0.78, 3.88, 0.45], [0.028, 0.41, 0.028], FERRO, '+y-y'); } for (let i = -4; i <= 4; i++) reto(m, [x + i * 0.156, 3.95, 0.45], [0.014, 0.34, 0.014], FERRO, '+y-y'); }
  return m;
}

// ---------- só para a pintura do fundo ----------
/** Sobrado colonial de dois andares: porta, janelas de veneziana, sacadas de ferro, cimalha, platibanda com pinhas e telhado de telha. A frente olha para +z. */
export function sobrado(parede = '#f3b94a', veneziana = '#2f7d6d', porta = '#7a3b22') {
  const br = (p) => misto(linear('#e9e2d2'), linear('#ffffff'), 0.6 + 0.4 * ruido(p[0] * 3, p[1] * 3, p[2] * 3)), cal = (p) => misto(tom(parede, 0.86), tom(parede, 1.06), 0.5 + 0.5 * ruido(p[0] * 1.3, p[1] * 1.3, p[2] * 1.3) + 0.08 * (p[1] - 3));
  const ripas = (c) => (p) => tom(c, Math.sin(p[1] * 31) > 0.2 ? 1.08 : 0.7), telha = (p) => misto(linear('#9a3f22'), linear('#e07a48'), 0.45 + 0.3 * Math.sin(p[0] * 13) + 0.35 * ruido(p[0] * 3, p[1] * 6, p[2] * 3));
  const arco = (x, y, r, z, g) => (p) => Math.max(Math.hypot(p[0] - x, p[1] - y) - r, Math.abs(p[2] - z) - g, y - p[1] - 0.01), agua = (w, h, z, b) => (p) => { const y = p[1] - b; return Math.max(Math.abs(p[2]) * h / z + y - h, Math.abs(p[0]) - w + y * 0.9, -y) * 0.75 + 0.03 * Math.sin(p[0] * 13); };
  const s = [{ f: caixa([0, 3.3, 0], [3.5, 3.3, 3]), cor: cal }, { f: caixa([0, 0.3, 0], [3.56, 0.3, 3.07]), cor: (p) => tom('#8f8a84', 0.85 + 0.25 * ruido(p[0] * 2, p[1] * 5, p[2] * 2)) }, { f: agua(3.75, 1.5, 3.3, 6.55), cor: telha }];
  s.push({ f: caixa([0, 3.25, 3.03], [3.5, 0.1, 0.1]), cor: br }, { f: caixa([0, 6.38, 0], [3.62, 0.08, 3.12]), cor: br }, { f: caixa([0, 6.55, 0], [3.76, 0.11, 3.26]), cor: br });
  for (const x of [-3.36, 3.36]) s.push({ f: caixa([x, 3.3, 3.03], [0.2, 3.3, 0.1]), cor: br }, { f: elipse([x * 0.985, 7.82, 2.95], [0.17, 0.26, 0.17]), cor: br }, { f: caixa([x * 0.985, 7.55, 2.95], [0.2, 0.06, 0.2]), cor: br });
  // platibanda com o frontão redondo no meio
  s.push({ f: caixa([0, 7.05, 2.95], [3.5, 0.42, 0.14]), cor: cal }, { f: caixa([0, 7.5, 2.95], [3.6, 0.07, 0.2]), cor: br }, { f: arco(0, 7.5, 1.05, 2.95, 0.16), cor: cal }, { f: (p) => Math.max(Math.abs(Math.hypot(p[0], p[1] - 7.5) - 1.05) - 0.08, Math.abs(p[2] - 2.95) - 0.2, 7.5 - p[1]), cor: br }, { f: elipse([0, 7.95, 3.1], [0.3, 0.3, 0.08]), cor: veneziana });
  for (const z of [-1.2, 1.2]) for (const x of [-3.5, 3.5]) s.push({ f: caixa([x, 7, z + 0.6], [0.12, 0.38, 1.9]), cor: cal });
  // térreo: porta com bandeira em arco e duas janelas; em cima: três portas de sacada
  const vao = (x, y, w, h, cor, z = 3) => { s.push({ f: caixa([x, y, z + 0.04], [w + 0.14, h + 0.12, 0.09]), cor: br }, { f: arco(x, y + h, w + 0.14, z + 0.04, 0.09), cor: br }, { f: caixa([x, y, z + 0.1], [w, h, 0.06]), cor }, { f: arco(x, y + h, w, z + 0.1, 0.06), cor: (p) => tom('#bfe3f2', 0.7 + 0.5 * Math.abs(Math.sin(Math.atan2(p[1] - y - h, p[0] - x) * 3))) }, { f: caixa([x, y, z + 0.13], [0.03, h, 0.05]), cor: br }); };
  vao(-2, 1.75, 0.55, 1.15, (p) => tom(porta, Math.abs(Math.abs(p[0] + 2) - 0.27) < 0.16 && Math.abs((p[1] - 0.6) % 1.1 - 0.55) < 0.38 ? 0.78 : 1.05)); vao(0.35, 2.05, 0.48, 0.72, ripas(veneziana)); vao(2.1, 2.05, 0.48, 0.72, ripas(veneziana));
  for (const x of [0.35, 2.1]) s.push({ f: caixa([x, 1.2, 3.1], [0.7, 0.06, 0.14]), cor: br });
  for (const x of [-2.1, 0, 2.1]) { vao(x, 4.75, 0.5, 1, ripas(veneziana)); s.push({ f: caixa([x, 3.6, 3.32], [0.88, 0.07, 0.34]), cor: br }); }
  for (const l of [-1, 1]) for (const y of [2.05, 4.9]) s.push({ f: caixa([l * 3.5, y, 0], [0.09, 0.85, 0.62]), cor: br }, { f: caixa([l * 3.55, y, 0], [0.07, 0.72, 0.48]), cor: ripas(veneziana) });
  const m = escultura(s, { min: [-4.1, -0.3, -3.6], max: [4.1, 8.4, 3.9], passo: 0.105, chao: 0 }), ferro = nova(), F = '#23262e';
  for (const x of [-2.1, 0, 2.1]) { reto(ferro, [x, 4.55, 3.62], [0.86, 0.03, 0.03], F); reto(ferro, [x, 3.75, 3.62], [0.86, 0.025, 0.025], F); for (const l of [-1, 1]) { reto(ferro, [x + l * 0.84, 4.55, 3.33], [0.03, 0.03, 0.3], F); reto(ferro, [x + l * 0.84, 4.1, 3.62], [0.03, 0.45, 0.03], F); } for (let i = -4; i <= 4; i++) reto(ferro, [x + i * 0.17, 4.15, 3.62], [0.016, 0.4, 0.016], F, '+y-y'); }
  return juntar(m, ferro);
}
