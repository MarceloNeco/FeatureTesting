// As coisas da roça, o terceiro lugar da descida de bicicleta (FICHA-CAMADA-11.md, fatia 3, RN-128). Ocupam na trilha os mesmos lugares das da chapada (terra.mjs): o jogo troca o desenho e o lugar fica.
// Cerca de madeira, mangueira, bananeira (no lugar "palmeira"), capim com flores, abóboras, vaca malhada, um bloco de milharal (no lugar do paredão) e três coisas só da roça:
// a porteira aberta, a torre do cata-vento e a roda dele, à parte, para o jogo girar. Os obstáculos são os da terra.
// Tudo é peça montada (pano, cano, bola), de quina viva e cor chapada, como na chapada e na mata. As ferramentas de montar são as mesmas de terra.mjs.
import { V, semente, ruido, linear, misto, folhas, juntar } from './sdf.mjs';
const TAU = Math.PI * 2, cruz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], ponto = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const nova = () => ({ pos: [], nor: [], cor: [], idx: [], oss: [], pes: [] }), C = (c) => (typeof c === 'string' ? linear(c) : c), tom = (c, k) => V.mul(C(c), k);

// ---------- ferramentas de montar ----------
function face(m, a, b, c, d, cor, cor2 = cor) { const n = V.norm(cruz(V.sub(b, a), V.sub(d, a))), k = m.pos.length; m.pos.push(a, b, c, d); m.nor.push(n, n, n, n); m.cor.push(C(cor), C(cor), C(cor2), C(cor2)); m.idx.push(k, k + 1, k + 2, k, k + 2, k + 3); }
function tri(m, a, b, c, cor, cor2 = cor, nn = null) { const n = nn || V.norm(cruz(V.sub(b, a), V.sub(c, a))), k = m.pos.length; m.pos.push(a, b, c); m.nor.push(n, n, n); m.cor.push(C(cor), C(cor), C(cor2)); m.idx.push(k, k + 1, k + 2); }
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
    for (let j = 0; j <= lados; j++) { const a = j / lados * TAU, d = V.add(V.mul(u, Math.cos(a)), V.mul(w, Math.sin(a))), r = typeof raio === 'function' ? raio(i / (n - 1), j % lados) : raio; m.pos.push(V.add(pts[i], V.mul(d, r))); m.nor.push(d); m.cor.push(typeof cor === 'function' ? cor(i / (n - 1), j % lados, m.pos[m.pos.length - 1]) : C(cor)); }
    if (i) for (let j = 0; j < lados; j++) { const a = k + (i - 1) * (lados + 1) + j, b = a + lados + 1; m.idx.push(a, b, a + 1, a + 1, b, b + 1); }
  }
  if (tampa) { const b = m.pos.length - lados - 1, q = m.pos.length; m.pos.push(pts[n - 1]); m.nor.push(t); m.cor.push(m.cor[b]); for (let j = 0; j < lados; j++) m.idx.push(b + j, b + j + 1, q); }
}
/** Bola (ou ovo, com três raios), mais escura embaixo. ruga(a) aperta e solta o raio em volta (os gomos da abóbora). Sem os triângulos vazios dos polos. */
function bola(m, c, r, cor, na = 8, nb = 5, ruga = null) {
  const R = typeof r === 'number' ? [r, r, r] : r, k = m.pos.length;
  for (let j = 0; j <= nb; j++) for (let i = 0; i <= na; i++) { const b = j / nb * Math.PI, a = i / na * TAU, q = ruga ? ruga(i % na) : 1, d = [Math.sin(b) * Math.cos(a), Math.cos(b), Math.sin(b) * Math.sin(a)], p = [c[0] + d[0] * R[0] * q, c[1] + d[1] * R[1], c[2] + d[2] * R[2] * q], n = V.norm([d[0] / R[0], d[1] / R[1], d[2] / R[2]]); m.pos.push(p); m.nor.push(n); m.cor.push(tom(typeof cor === 'function' ? cor(p, n, i % na) : cor, 0.74 + 0.26 * (n[1] * 0.5 + 0.5))); }
  for (let j = 0; j < nb; j++) for (let i = 0; i < na; i++) { const a = k + j * (na + 1) + i, b = a + na + 1; if (j) m.idx.push(a, a + 1, b + 1); if (j < nb - 1) m.idx.push(a, b + 1, b); else if (!j) m.idx.push(a, b + 1, b); }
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
/** Tábua ou viga de a até b, de seção l (de lado) x h (de pé); tampas: se fecha as pontas. */
function viga(m, a, b, l, h, cor, tampas = true) {
  const t = V.norm(V.sub(b, a)), u = V.norm(Math.abs(t[1]) > 0.9 ? cruz(t, [0, 0, 1]) : cruz(t, [0, 1, 0])), w = V.norm(cruz(u, t)), q = (p, i, j) => V.add(p, V.add(V.mul(u, i * l / 2), V.mul(w, j * h / 2)));
  const Q = [[-1, -1], [1, -1], [1, 1], [-1, 1]], A = Q.map(([i, j]) => q(a, i, j)), B = Q.map(([i, j]) => q(b, i, j));
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; face(m, A[i], A[j], B[j], B[i], tom(cor, [0.66, 0.86, 1.1, 0.92][i])); }
  if (tampas) { face(m, A[3], A[2], A[1], A[0], tom(cor, 0.8)); face(m, B[0], B[1], B[2], B[3], tom(cor, 1.05)); }
}

// ---------- a cerca ----------
const MADEIRA = ['#8a5c34', '#c08c54', '#d9aa70'];
/** Um lance de cerca de 2,4: um moirão grosso no meio e três travessas que vão de ponta a ponta (a seção é igual em z = -1,2 e z = +1,2), com capim no pé. O lado -x olha para a pista. */
export function cerca() {
  const m = nova();
  [0.34, 0.64, 0.93].forEach((y, k) => {
    const em = (i) => { const z = -1.2 + i * 0.6, onda = Math.sin(i / 4 * Math.PI) ** 2; return [0.028 * onda * (k - 1), y + 0.035 * onda * (k === 1 ? -1 : 1), z]; }, secao = [[-0.04, -0.062], [0.04, -0.062], [0.04, 0.062], [-0.04, 0.062]];
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const a = em(i), b = em(i + 1), s = secao[j], t = secao[(j + 1) % 4], p = (c, q) => [c[0] + q[0], c[1] + q[1], c[2]];
      face(m, p(a, s), p(a, t), p(b, t), p(b, s), tom(MADEIRA[(i + k) % 2 + 1], [0.62, 0.82, 1.12, 0.96][j])); }
  });
  tubo(m, [[0.1, -0.12, 0], [0.095, 0.55, 0.005], [0.1, 1.08, 0], [0.1, 1.13, 0]], (t) => (t > 0.9 ? 0.07 : 0.112 - 0.016 * t), (t, j) => tom(misto(C(MADEIRA[0]), C(MADEIRA[1]), t), j % 2 ? 0.82 : 1.05), 6, true);
  capim(m, 24, (r, i) => { const z = i < 9 ? (r() - 0.5) * 0.4 : (r() * 2 - 1) * 0.92, x = 0.05 + (r() - 0.5) * 0.4; return { p: [x, -0.04, z], d: V.norm([(r() - 0.5) * 0.7, 1, (r() - 0.5) * 0.7]) }; }, { alto: 0.34, larg: 0.03, cores: ['#3f7f24', '#63a834', '#a5d24a'], seed: 203, cai: 0.3 });
  return m;
}

// ---------- árvores ----------
/** Uma manga: seis pontos, a luz de bola; alaranjada embaixo e amarela em cima. */
function manga(m, c, rx, ry) {
  const k = m.pos.length;
  for (const d of [[0, 1, 0], [1, 0, 0], [0, 0, 1], [-1, 0, 0], [0, 0, -1], [0, -1, 0]]) { m.pos.push([c[0] + d[0] * rx, c[1] + d[1] * ry, c[2] + d[2] * rx]); m.nor.push(d); m.cor.push(linear(d[1] > 0 ? '#ffe02e' : d[1] < 0 ? '#ff7a1e' : '#ffc21e')); }
  for (let i = 0; i < 4; i++) { const a = k + 1 + i, b = k + 1 + (i + 1) % 4; m.idx.push(k, b, a, k + 5, a, b); }
}
/** Mangueira: tronco curto e grosso, copa redonda e cerrada, verde-escura, com mangas amarelas penduradas. Uns 6 m. */
export function mangueira() {
  const m = nova(), r = semente(211), casca = (t, j) => tom(misto(C('#6b4a30'), C('#96704a'), t), j % 2 ? 0.8 : 1);
  tubo(m, curva([[0, -0.3, 0], [0.04, 0.8, 0.02], [-0.03, 1.6, 0], [0, 2.5, 0]], 4), (t) => 0.52 - 0.2 * t - (t < 0.01 ? -0.12 : 0), casca, 7);
  const B = [{ c: [0, 4.15, 0], r: 1.85 }, { c: [1.45, 3.35, 0.45], r: 1.25 }, { c: [-1.45, 3.4, -0.35], r: 1.3 }, { c: [-0.35, 3.25, 1.35], r: 1.2 }, { c: [0.4, 3.3, -1.4], r: 1.2 }, { c: [0.15, 5.15, 0.1], r: 1.1 }];
  for (const b of [B[1], B[2], B[3]]) tubo(m, [[0, 1.8, 0], V.add(V.mul(V.add([0, 2.2, 0], b.c), 0.5), [0, 0.15, 0]), b.c], (t) => 0.2 - 0.1 * t, casca, 4);
  const cor = (p) => { const t = Math.max(0, Math.min(1, (p[1] - 2.2) / 3.9)); return t < 0.5 ? misto(C('#17512a'), C('#2b7a2c'), t * 2) : misto(C('#2b7a2c'), C('#62ac36'), (t - 0.5) * 2); };
  B.forEach((b, i) => bola(m, b.c, [b.r, b.r * 0.82, b.r], cor, i ? 7 : 9, 4));
  // as mangas: penduradas por fora da copa, em volta toda, grandes como num desenho
  for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + r() * 0.4, d = [Math.cos(a), 0, Math.sin(a)], R = 2.3 + r() * 0.2, p = [d[0] * R, 2.7 + r() * 1.3, d[2] * R];
    manga(m, p, 0.19, 0.27); }
  return juntar(m, folhas(B, { n: 82, tam: 0.95, cores: ['#1d5c28', '#368a2c', '#78bc38'], seed: 213, abre: 0.5, baixo: 2.2 }));
}
/** Uma folha de bananeira: a nervura sai de p para o lado d, sobe e cai; dobrada em V, com a beirada rasgada. */
function folhaDeBanana(m, p, ang, comp, sobe, cai, larg, cor, r) {
  const d = [Math.cos(ang), 0, Math.sin(ang)], l = [-d[2], 0, d[0]], em = (u) => [p[0] + d[0] * comp * u, p[1] + comp * (sobe * u - cai * u * u), p[2] + d[2] * comp * u], U = [0.06, 0.3, 0.56, 0.8, 1], W = [0.12, 0.8, 1, 0.72, 0];
  const k = m.pos.length;
  U.forEach((u, i) => { const c = em(u), w = larg * W[i];
    for (const s of [-1, 0, 1]) { const q = V.add(c, [l[0] * s * w, Math.abs(s) * w * (0.35 - 0.6 * u) - (s && i % 2 ? 0.05 : 0), l[2] * s * w]), qq = s && i === 2 ? V.add(q, V.mul(d, (r() - 0.5) * 0.3)) : q; m.pos.push(qq); m.nor.push(V.norm([d[0] * (u - 0.4) * 0.8 - l[0] * s * 0.3, 1, d[2] * (u - 0.4) * 0.8 - l[2] * s * 0.3])); m.cor.push(tom(s ? misto(C(cor[0]), C(cor[1]), u) : C(cor[2]), s < 0 ? 0.86 : 1)); } });
  for (let i = 0; i < U.length - 1; i++) for (let j = 0; j < 2; j++) { const a = k + i * 3 + j, b = a + 3; if (i < U.length - 2) m.idx.push(a, b + 1, a + 1, a, b, b + 1); else m.idx.push(a, b, a + 1); }
}
/** Touceira de bananeira: quatro pés (um novinho), folhas largas e claras em arco e um cacho. Fica no lugar "palmeira". Uns 4 m. */
export function bananeira() {
  const m = nova(), r = semente(223), PES = [[0, 0, 2.6, 6, 1], [0.55, 0.35, 1.9, 5, 0.85], [-0.6, 0.15, 1.6, 4, 0.8], [0.1, -0.6, 0.8, 3, 0.55]], VERDES = [['#3c9e30', '#6cc63a', '#aede60'], ['#4bb236', '#8cd646', '#b8e266'], ['#2f8a2c', '#55b434', '#a4d254']];
  PES.forEach(([x, z, h, n, t], k) => {
    const topo = [x * 1.25, h, z * 1.25];
    tubo(m, curva([[x, -0.25, z], [x * 1.08, h * 0.55, z * 1.08], topo], 2), (u) => (0.17 - 0.08 * u) * (0.6 + 0.4 * t), (u, j) => tom(misto(C('#7a8a34'), C('#a8c454'), u), j % 2 ? 0.8 : 1.05), 4);
    for (let i = 0; i < n; i++) { const a = i / n * TAU + k * 1.7 + (r() - 0.5) * 0.5, alta = i % 3 === 0;
      folhaDeBanana(m, V.add(topo, [0, -0.08 - (i % 2) * 0.15, 0]), a, (alta ? 1.5 : 1.95) * t * (0.9 + r() * 0.2), alta ? 1.55 : 0.85 + r() * 0.4, alta ? 0.85 : 0.95 + r() * 0.35, 0.46 * t, VERDES[(i + k) % 3], r); }
  });
  // o cacho: pende do pé grande, para +z, com bananas viradas para cima e o coração roxo embaixo
  const O = [0.12, 2.32, 0.5]; tubo(m, curva([[0, 2.45, 0], [0.08, 2.62, 0.3], O, [0.13, 1.5, 0.56]], 4), 0.035, '#6f8a2e', 4);
  for (let i = 0; i < 9; i++) { const fila = Math.floor(i / 3), a = i * TAU / 3 + fila * 1.05 + 0.5, p = [0.12 + Math.cos(a) * 0.08, 2.16 - fila * 0.22, 0.53 + Math.sin(a) * 0.08], f = [Math.cos(a), 0, Math.sin(a)];
    tubo(m, [p, V.add(p, V.add(V.mul(f, 0.19), [0, -0.01, 0])), V.add(p, V.add(V.mul(f, 0.27), [0, 0.2, 0]))], (u) => [0.06, 0.085, 0.015][Math.round(u * 2)], (u) => linear(u > 0.8 ? '#d8d82e' : '#ffd21e'), 3); }
  bola(m, [0.13, 1.42, 0.56], [0.1, 0.17, 0.1], '#8a2e5a', 6, 4);
  return m;
}
/** Touceira de capim alto, com florezinhas amarelas e brancas. Fica no lugar "moita". */
export function moita() {
  const m = nova();
  capim(m, 36, (r) => { const a = r() * TAU, q = Math.sqrt(r()) * 0.36; return { p: [Math.cos(a) * q, -0.03, Math.sin(a) * q], d: V.norm([Math.cos(a) * (0.18 + q * 1.4), 1, Math.sin(a) * (0.18 + q * 1.4)]) }; }, { alto: 0.8, larg: 0.055, cores: ['#2f7a22', '#55a82c', '#a8d63e'], seed: 227, cai: 0.35 });
  const r = semente(229);
  for (let i = 0; i < 12; i++) { const a = i * 2.4, q = 0.22 + r() * 0.42, c = [Math.cos(a) * q, 0.34 + r() * 0.4, Math.sin(a) * q], cor = i % 2 ? '#ffd81e' : '#fffdf2', R = 0.085, n = V.norm([Math.cos(a) * 0.35, 1, Math.sin(a) * 0.35 + 0.5]), u = V.norm(cruz(n, [1, 0, 0])), w = cruz(n, u), k = m.pos.length;
    m.pos.push(V.add(c, V.mul(n, 0.015))); m.nor.push(n); m.cor.push(linear(i % 2 ? '#ff9a1e' : '#ffd81e'));
    for (let j = 0; j <= 5; j++) { const b = j / 5 * TAU; m.pos.push(V.add(c, V.add(V.mul(u, Math.cos(b) * R), V.mul(w, Math.sin(b) * R)))); m.nor.push(n); m.cor.push(linear(cor)); if (j) m.idx.push(k, k + j, k + j + 1); } }
  return m;
}
/** Três abóboras entre folhas largas, deitadas no chão. Fica no lugar "pedra" (fora da pista: baixas e moles, para não parecer obstáculo). */
export function aboboras() {
  const m = nova(), r = semente(233);
  [[0.05, 0.05, 0.46, 0.3, '#f57a14'], [0.72, 0.36, 0.3, 0.21, '#ff9a1e'], [-0.52, 0.42, 0.26, 0.18, '#e8620e']].forEach(([x, z, R, h, cor], k) => {
    bola(m, [x, h * 0.86, z], [R, h, R], (p, n, i) => tom(cor, i % 2 ? 0.76 : 1.12), 14, 5, (i) => (i % 2 ? 0.88 : 1.04));
    tubo(m, [[x, h * 1.75, z], [x + 0.02, h * 1.86 + 0.06, z], [x + 0.08, h * 1.86 + 0.1, z + 0.02 * k]], (t) => 0.045 - 0.02 * t, (t, j) => tom('#7a8a2a', j % 2 ? 0.8 : 1), 4, true);
  });
  // as folhas: cada uma um leque de cinco pontas, no alto de um talo curto
  [[-0.62, -0.1, 0.32, 0.34], [-0.2, -0.55, 0.36, 0.4], [0.5, -0.36, 0.28, 0.36], [1.0, 0.0, 0.2, 0.28], [0.34, 0.66, 0.16, 0.26], [-0.15, 0.68, 0.13, 0.24], [-0.85, 0.3, 0.17, 0.27], [0.72, -0.1, 0.38, 0.22], [-0.55, -0.42, 0.2, 0.3], [1.05, 0.55, 0.12, 0.2]].forEach(([x, z, y, R], i) => {
    const giro = r() * TAU, c = [x, y, z], k = m.pos.length, verde = i % 2 ? '#3f9a2c' : '#62b836';
    m.pos.push(c); m.nor.push([0, 1, 0]); m.cor.push(linear('#c4e066'));
    for (let j = 0; j <= 8; j++) { const a = j / 8 * TAU + giro, q = R * (j % 2 ? 0.66 : 1.05), p = [x + Math.cos(a) * q, Math.max(0.02, y - R * 0.34 + (j % 2 ? 0.05 : 0)), z + Math.sin(a) * q]; m.pos.push(p); m.nor.push(V.norm([Math.cos(a) * 0.5, 1, Math.sin(a) * 0.5])); m.cor.push(linear(verde)); if (j) m.idx.push(k, k + j + 1, k + j); }
  });
  return m;
}

// ---------- a vaca ----------
/** Vaca branca malhada de preto, de pé, virada para +x, a cabeça levantada e um pouco de lado, olhando quem passa. Fica no lugar "bicho". */
export function vaca() {
  const m = nova(), BRANCO = '#fbf6ea', PRETO = '#26211f', ROSA = '#eaa294', CASCO = '#3a302a';
  // as malhas: bolas de mancha em volta do corpo, com a beirada tremida
  const MANCHAS = [[0.42, 1.34, 0.42, 0.31], [-0.6, 1.2, 0.3, 0.29], [-0.25, 1.62, 0, 0.27], [0.05, 0.95, -0.45, 0.33], [-0.75, 1.4, -0.3, 0.31], [0.7, 1.35, -0.3, 0.26], [-1.0, 1.1, 0.1, 0.2]];
  const pelo = (t, j, p) => linear(MANCHAS.some(([x, y, z, R]) => Math.hypot(p[0] - x, p[1] - y, p[2] - z) < R + 0.07 * ruido(p[0] * 6, p[1] * 6, p[2] * 6)) ? PRETO : BRANCO);
  // o corpo: um barril deitado, fechado nas duas pontas
  const X = [-1.02, -0.99, -0.86, -0.64, -0.44, -0.24, -0.04, 0.16, 0.36, 0.56, 0.74, 0.86, 0.92], RY = [0.02, 0.22, 0.36, 0.42, 0.42, 0.42, 0.43, 0.43, 0.43, 0.42, 0.35, 0.22, 0.02], k0 = m.pos.length, L = 14;
  X.forEach((x, i) => { for (let j = 0; j <= L; j++) { const a = j / L * TAU, c = Math.cos(a), s = Math.sin(a), p = [x, 1.13 + c * RY[i] + (i > 2 && i < 8 && c < 0 ? c * 0.05 : 0), s * RY[i] * 0.93]; const n = V.norm([i < 2 ? -1 : i > 10 ? 1 : 0, c, s]); m.pos.push(p); m.nor.push(n); m.cor.push(tom(pelo(0, 0, p), 0.8 + 0.2 * (c * 0.5 + 0.5))); }
    if (i) for (let j = 0; j < L; j++) { const a = k0 + (i - 1) * (L + 1) + j, b = a + L + 1; m.idx.push(a, a + 1, b, a + 1, b + 1, b); } });
  // o pescoço e a cabeça
  tubo(m, curva([[0.6, 1.2, 0], [0.95, 1.42, 0.03], [1.1, 1.6, 0.08]], 3), (t) => 0.26 - 0.1 * t, pelo, 8);
  const H = [1.14, 1.64, 0.1], olha = V.norm([0.82, -0.22, 0.5]), lado = V.norm(cruz(olha, [0, 1, 0])), em = (a, b, c) => V.add(H, V.add(V.mul(olha, a), V.add([0, b, 0], V.mul(lado, c))));
  tubo(m, [em(-0.2, 0, 0), em(-0.06, 0.03, 0), em(0.12, 0, 0), em(0.28, -0.05, 0), em(0.4, -0.08, 0)], (t) => [0.08, 0.2, 0.185, 0.12, 0.115][Math.round(t * 4)], (t, j, p) => linear(t > 0.7 ? ROSA : ponto(V.sub(p, H), lado) * (t < 0.6 ? 1 : 0) > 0.07 ? PRETO : BRANCO), 9);
  bola(m, em(0.4, -0.08, 0), [0.11, 0.095, 0.11], ROSA, 8, 4);
  for (const s of [-1, 1]) {
    bola(m, em(0.1, 0.09, s * 0.15), 0.036, '#14110f', 5, 3);
    bola(m, em(0.47, -0.06, s * 0.05), 0.022, '#8a4a42', 4, 3);
    const o = em(-0.09, 0.06, s * 0.17), f = V.add(o, V.add(V.mul(lado, s * 0.25), [0, -0.02, 0])), meio = V.add(o, V.add(V.mul(lado, s * 0.12), [0, 0.07, 0])), baixo = V.add(o, V.add(V.mul(lado, s * 0.12), [0, -0.07, 0]));
    tri(m, o, meio, f, PRETO, PRETO, olha); tri(m, o, f, baixo, PRETO, ROSA, olha);
    tubo(m, [em(-0.05, 0.14, s * 0.1), em(-0.06, 0.24, s * 0.16), em(-0.02, 0.33, s * 0.15)], (t) => 0.045 - 0.032 * t, '#e0c89a', 5, true);
  }
  // as pernas, os cascos, o úbere e o rabo
  for (const [x, z, dx] of [[0.6, 0.24, 0.03], [0.52, -0.24, 0.1], [-0.66, 0.25, -0.08], [-0.76, -0.25, -0.02]]) {
    tubo(m, [[x, 1.0, z * 0.85], [x + dx * 0.4, 0.52, z], [x + dx * 0.3, 0.3, z], [x + dx, 0.11, z]], (t) => [0.17, 0.095, 0.085, 0.08][Math.round(t * 3)], pelo, 6);
    tubo(m, [[x + dx, 0.14, z], [x + dx + 0.015, -0.03, z]], (t) => 0.092 + 0.018 * t, CASCO, 6);
  }
  bola(m, [-0.34, 0.72, 0], [0.24, 0.16, 0.2], ROSA, 8, 4);
  for (const s of [-1, 1]) tubo(m, [[-0.34 + s * 0.08, 0.62, s * 0.07], [-0.34 + s * 0.08, 0.5, s * 0.07]], 0.028, ROSA, 4, true);
  tubo(m, curva([[-0.96, 1.38, 0], [-1.15, 1.2, 0.02], [-1.17, 0.85, 0.05], [-1.14, 0.62, 0.07]], 4), 0.028, BRANCO, 4);
  bola(m, [-1.14, 0.54, 0.07], [0.065, 0.14, 0.065], PRETO, 6, 4);
  return m;
}

// ---------- o milharal ----------
/** Um pé de milho em p: talo, folhas compridas em arco, espiga e pendão. cheio: os da frente, com mais folha e a espiga. */
function pe(m, p, h, r, cheio) {
  const [x, , z] = p, torto = [(r() - 0.5) * 0.12, (r() - 0.5) * 0.1], topo = [x + torto[0], h, z + torto[1]], claro = 0.86 + r() * 0.28;
  tubo(m, [[x, -0.1, z], topo], (t) => 0.065 - 0.03 * t, (t) => tom('#7aaa30', 0.7 + 0.45 * t), 3);
  const n = cheio ? 6 : 5, giro = r() * TAU;
  for (let i = 0; i < n; i++) {
    const t = 0.1 + 0.72 * (i + r() * 0.5) / n, a = giro + i * 2.4, d = [Math.cos(a), 0, Math.sin(a)], l = [-d[2], 0, d[0]], c = V.add([x, -0.1, z], V.mul(V.sub(topo, [x, -0.1, z]), t)), L = 0.46 + r() * 0.2, w = 0.135 + r() * 0.03;
    const meio = V.add(c, [d[0] * L * 0.55, 0.24 + r() * 0.08, d[2] * L * 0.55]), ponta = V.add(c, [d[0] * L * 1.15, -0.04 - r() * 0.14, d[2] * L * 1.15]);
    const cor = tom(misto(C('#246e1e'), C('#6cae2a'), t + (r() - 0.5) * 0.4), claro), nn = V.norm([d[0] * 0.4, 1, d[2] * 0.4]), k = m.pos.length;
    m.pos.push(c, V.add(meio, V.mul(l, w)), V.sub(meio, V.mul(l, w)), ponta); for (let j = 0; j < 4; j++) m.nor.push(nn); m.cor.push(tom(cor, 0.62), cor, tom(cor, 0.84), tom(cor, 1.2)); m.idx.push(k, k + 1, k + 2, k + 2, k + 1, k + 3);
  }
  if (cheio) {                                                                // a espiga, meio aberta na palha, virada para a frente
    const a = (r() - 0.5) * 2.2, d = [Math.sin(a), 0, Math.cos(a)], l = [d[2], 0, -d[0]], b = [x + d[0] * 0.13, h * (0.46 + r() * 0.16), z + d[2] * 0.13], alto = V.norm([d[0] * 0.45, 1, d[2] * 0.45]), meio = V.add(b, V.mul(alto, 0.19)), fim = V.add(b, V.mul(alto, 0.45));
    const k = m.pos.length, P = [b, V.add(meio, V.mul(l, 0.125)), V.add(meio, V.mul(d, 0.125)), V.sub(meio, V.mul(l, 0.125)), V.sub(meio, V.mul(d, 0.1)), fim], N = [V.mul(alto, -1), l, d, V.mul(l, -1), V.mul(d, -1), alto];
    P.forEach((q, i) => { m.pos.push(q); m.nor.push(V.norm(V.add(N[i], [0, 0.35, 0]))); m.cor.push(linear(['#b4cc4a', '#ffbc14', '#ffcc22', '#f5ac10', '#e89c10', '#ffe85a'][i])); });
    for (let i = 0; i < 4; i++) { const a1 = k + 1 + i, b1 = k + 1 + (i + 1) % 4; m.idx.push(k, b1, a1, a1, b1, k + 5); }
  }
  const k = m.pos.length;                                                     // o pendão: três fios que saem do mesmo pé
  for (const i of [0, 1, 2]) { const a = giro + i * TAU / 3; m.pos.push(V.add(topo, [Math.cos(a) * 0.04, -0.02, Math.sin(a) * 0.04])); m.nor.push([0, 1, 0]); m.cor.push(linear('#efe0a8')); }
  for (const i of [0, 1, 2]) { const a = giro + i * TAU / 3 + 0.5; m.pos.push(V.add(topo, [Math.cos(a) * 0.21, 0.24 + 0.12 * (i === 0), Math.sin(a) * 0.21])); m.nor.push([0, 1, 0]); m.cor.push(linear('#f9f0c8')); m.idx.push(k + i, k + (i + 1) % 3, k + 3 + i); }
}
/** Um bloco de milharal: 7 m de frente (x), 4 de fundo, a frente para +z, o alto irregular. Fica no lugar "paredão", com vãos de pasto entre um bloco e outro. */
export function milharal() {
  const m = nova(), r = semente(239);
  // [z da fileira, quantos pés, com espiga]
  for (const [z, n, cheio, desloca] of [[0.62, 13, true, 0], [-0.4, 12, true, 0.27], [-1.55, 12, false, 0], [-2.75, 10, false, 0.3]])
    for (let i = 0; i < n; i++) { const x = -3.15 + 6.3 * i / (n - 1) + desloca * (i < n - 1 ? 0.6 : -0.6) + (r() - 0.5) * 0.14; pe(m, [x, 0, z + (r() - 0.5) * 0.22], 1.9 + 0.28 * Math.sin(x * 1.25 + 0.6) + r() * 0.18, r, cheio); }
  // o miolo do bloco: moitas de folha em ponta, verdes, uma colada na outra, para não se ver o pasto através dele
  for (let i = 0; i < 22; i++) { const x = -3.05 + i * 6.1 / 21, h = 1.15 + (i % 2 ? 0.45 : 0) + r() * 0.2, z = -0.95 - (i % 3) * 0.12;
    tri(m, [x - 0.3, -0.1, z], [x + 0.3, -0.1, z], [x + (r() - 0.5) * 0.3, h, z], '#2c6a1e', i % 2 ? '#5a9a2a' : '#478a24', [0, 0.6, 0.8]); }
  return m;
}

// ---------- a porteira ----------
/** A porteira aberta na entrada da roça, atravessada na pista (origem no meio): dois moirões em x = ±6,3, uma viga por cima com um telhadinho e uma roda de carro de boi,
 *  e as duas folhas abertas para fora, indo para -z. Nada dela entre -5,6 e 5,6 abaixo de 4 m. */
export function porteira() {
  const m = nova(), TRONCO = (t, j) => tom(misto(C('#6b4428'), C('#a8743e'), t), j % 2 ? 0.8 : 1.04), TABUA = '#c28a4e', TELHA = ['#d8502c', '#b93e22'];
  for (const s of [-1, 1]) {
    tubo(m, [[s * 6.3, -0.3, 0], [s * 6.3, 2.4, 0], [s * 6.3, 4.85, 0], [s * 6.3, 5.0, 0]], (t) => (t > 0.9 ? 0.17 : 0.29 - 0.05 * t), TRONCO, 8, true);
    // o chapeuzinho de telha no alto do moirão
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, b = (i + 1) / 6 * TAU, q = (g) => [s * 6.3 + Math.cos(g) * 0.46, 4.96, Math.sin(g) * 0.46]; tri(m, q(b), q(a), [s * 6.3, 5.45, 0], TELHA[i % 2]); }
    // a folha: quatro tábuas, três montantes e a travessa de viés
    const P = (t, y) => [s * (6.18 + 0.24 * t), y, -0.25 - 3.9 * t];
    for (const y of [0.34, 0.67, 1.0, 1.33]) viga(m, P(0, y), P(1, y), 0.07, 0.17, TABUA, false);
    for (const t of [0.02, 0.5, 0.98]) viga(m, P(t, 0), P(t, 1.55), 0.13, 0.13, '#8a5c34');
    viga(m, V.add(P(0.02, 0.34), [-s * 0.05, 0, 0]), V.add(P(0.96, 1.33), [-s * 0.05, 0, 0]), 0.05, 0.13, '#e0b070', false);
  }
  viga(m, [-6.62, 4.27, 0], [6.62, 4.27, 0], 0.3, 0.3, '#8a5c34'); viga(m, [-6.3, 4.72, 0], [6.3, 4.72, 0], 0.14, 0.12, TABUA, false);
  for (const x of [-4.2, -2.1, 2.1, 4.2]) viga(m, [x, 4.35, 0], [x, 4.7, 0], 0.12, 0.12, '#8a5c34', false);
  // o telhadinho sobre o meio, em duas águas, de telhas em listras
  for (let i = 0; i < 8; i++) { const a = -1.6 + i * 0.4, b = a + 0.4; for (const s of [-1, 1]) { const q = [[a, 5.55, s * 0.55], [b, 5.55, s * 0.55], [b, 5.98, 0], [a, 5.98, 0]]; face(m, ...(s > 0 ? q : q.reverse()), TELHA[i % 2]); } }
  for (const x of [-1.35, 1.35]) viga(m, [x, 4.4, 0], [x, 5.75, 0], 0.13, 0.13, '#8a5c34', false);
  // a roda de carro de boi, de pé em cima da viga
  const Cr = [0, 4.98, 0.04], em = (a, q) => V.add(Cr, [Math.cos(a) * q, Math.sin(a) * q, 0]);
  tubo(m, Array.from({ length: 15 }, (_, i) => em(i / 14 * TAU, 0.52)), 0.075, (t, j) => tom('#6b4428', j % 2 ? 0.9 : 1.2), 4);
  for (let i = 0; i < 8; i++) viga(m, Cr, em(i / 8 * TAU, 0.5), 0.07, 0.07, '#d9a55e', false);
  bola(m, Cr, [0.13, 0.13, 0.1], '#ffd23f', 8, 4);
  return m;
}

// ---------- o cata-vento ----------
/** A torre de ferro do cata-vento, sem as pás: quatro pés com travessas, caixa d'água no pé, o leme atrás e a ponta do eixo em (0, 8, 0,35), virado para +z. */
export function catavento() {
  const m = nova(), FERRO = '#5d7088', CLARO = '#8fa3bc', meia = (y) => 1.15 - 0.93 * (y + 0.1) / 7.7, canto = (i, y) => [[-1, -1], [1, -1], [1, 1], [-1, 1]][i % 4].map((s) => s * meia(y)), P = (i, y) => { const [x, z] = canto(i, y); return [x, y, z]; };
  for (let i = 0; i < 4; i++) {
    tubo(m, [P(i, -0.1), P(i, 7.6)], 0.075, (t, j) => tom(FERRO, j % 2 ? 0.85 : 1.15), 4);
    for (const [a, b] of [[0.9, 3.1], [3.1, 5.3], [5.3, 7.5]]) { tubo(m, [P(i, a), P(i + 1, a)], 0.04, FERRO, 3); tubo(m, [P(i, a), P(i + 1, b)], 0.032, CLARO, 3); }
    viga(m, P(i, 7.55), P(i + 1, 7.55), 0.14, 0.09, FERRO, false);
  }
  // a cabeça: o poste do meio, a caixa das engrenagens, o eixo para a frente e a haste do leme para trás
  tubo(m, [[0, 7.5, 0], [0, 7.95, -0.02]], 0.11, FERRO, 6);
  viga(m, [0, 8, -0.34], [0, 8, 0.12], 0.3, 0.3, CLARO);
  tubo(m, [[0, 8, 0.1], [0, 8, 0.35]], 0.06, '#3a4658', 6, true);
  viga(m, [0, 8, -0.3], [0, 8.05, -1.5], 0.07, 0.07, FERRO, false);
  // o leme: vermelho com uma faixa branca, de dupla face
  const leme = (z) => 0.34 + 0.34 * (-1.2 - z), faixa = [[-1.2, '#e2362e'], [-1.6, '#fff4e4'], [-1.9, '#e2362e'], [-2.3]];
  for (let i = 0; i < 3; i++) { const [za, cor] = faixa[i], zb = faixa[i + 1][0]; face(m, [0.012, 8.05 - leme(za), za], [0.012, 8.05 - leme(zb), zb], [0.012, 8.05 + leme(zb), zb], [0.012, 8.05 + leme(za), za], cor); }
  // a caixa d'água no pé, com a água à vista e o cano que desce da torre
  const T = [2.0, 0, 0.15], R = 0.72;
  tubo(m, [V.add(T, [0, -0.1, 0]), V.add(T, [0, 0.45, 0]), V.add(T, [0, 0.55, 0]), V.add(T, [0, 1.05, 0])], (t) => (Math.round(t * 3) === 1 || Math.round(t * 3) === 2 ? R * 1.05 : R), (t, j) => tom(misto(C('#2f7fc4'), C('#58a6e0'), t), j % 2 ? 0.9 : 1.05), 12);
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, b = (i + 1) / 12 * TAU, q = (g) => V.add(T, [Math.cos(g) * R, 1.02, Math.sin(g) * R]); tri(m, V.add(T, [0, 1.02, 0]), q(b), q(a), '#a8e4f4', '#7fcdea'); }
  tubo(m, [[0, 7.4, 0], [0, 1.6, 0], [1.45, 1.25, 0.12]], 0.035, CLARO, 4);
  return m;
}
/** A roda do cata-vento: 14 pás um pouco torcidas, raio 1,5, centradas na origem e viradas para +z (o jogo gira em volta de z). Uma ponta é vermelha, para se ver que gira. */
export function roda() {
  const m = nova(), N = 14, MEIA = 0.14;                                      // metade da abertura de cada pá, em radianos
  const pa = (a, r0, r1, nr, cor) => { const k = m.pos.length;
    for (let j = 0; j <= nr; j++) { const q = r0 + (r1 - r0) * j / nr; for (let i = 0; i <= 3; i++) { const u = i / 3 * 2 - 1, g = a + u * MEIA; m.pos.push([Math.cos(g) * q, Math.sin(g) * q, u * 0.085 * q / 1.5]); m.nor.push(V.norm([Math.sin(g) * 0.35, -Math.cos(g) * 0.35, 1])); m.cor.push(tom(cor, 0.82 + 0.13 * (i % 3))); } }
    for (let j = 0; j < nr; j++) for (let i = 0; i < 3; i++) { const p = k + j * 4 + i, b = p + 4; m.idx.push(p, b, b + 1, p, b + 1, p + 1); } };
  for (let i = 0; i < N; i++) { const a = i / N * TAU + Math.PI / 2; if (i) pa(a, 0.34, 1.5, 3, i % 2 ? '#eef3f8' : '#b4c4da'); else { pa(a, 0.34, 0.98, 2, '#eef3f8'); pa(a, 0.98, 1.5, 1, '#f0281e'); } }
  tubo(m, Array.from({ length: N + 1 }, (_, i) => { const a = i / N * TAU; return [Math.cos(a) * 0.82, Math.sin(a) * 0.82, 0.02]; }), 0.035, '#5d7088', 3);
  bola(m, [0, 0, 0.03], [0.24, 0.24, 0.09], '#3a4658', 8, 3);
  bola(m, [0, 0, 0.1], [0.09, 0.09, 0.07], '#f0281e', 6, 2);
  return m;
}

/** As peças da roça, com o nome que o jogo procura no pacote ("cerca@roca"). */
export const pecas = () => ({ 'cerca@roca': cerca(), 'mangueira@roca': mangueira(), 'jacaranda@roca': bananeira(), 'moita@roca': moita(), 'pedra@roca': aboboras(), 'vaca@roca': vaca(), 'casa@roca': milharal(),
  'porteira@roca': porteira(), 'catavento@roca': catavento(), 'roda@roca': roda() });
