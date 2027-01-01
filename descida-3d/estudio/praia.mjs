// As coisas da praia, o quarto e último lugar da descida de bicicleta (FICHA-CAMADA-11.md, fatia 3, RN-129). Ocupam na trilha os mesmos lugares das da chapada (terra.mjs): o jogo troca o desenho e o lugar fica.
// Castelo de areia = "cubo" da regra (regras.js); guarda-sol fechado = "cone"; coqueiro caído, bandeirinhas e monte de areia são os outros obstáculos, do tamanho dos da chapada.
// A faixa branca da ciclovia quem pinta é o chão do jogo, na beira da pista: a "cerca" é só o barranco de areia do lado de fora.
// Quase tudo é peça montada (pano, cano, bola, torno), de cor chapada, como brinquedo; as ferramentas de montar são as mesmas de terra.mjs.
import { V, semente, ruido, linear, misto, juntar } from './sdf.mjs'; import { monte } from './terra.mjs'; import { RAMPA, VAO } from '../regras.js';
const TAU = Math.PI * 2, cruz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], ponto = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const nova = () => ({ pos: [], nor: [], cor: [], idx: [], oss: [], pes: [] }), C = (c) => (typeof c === 'string' ? linear(c) : c), tom = (c, k) => V.mul(C(c), k);
const AREIA = '#f4d993', AREIA_CLARA = '#fae8b4', AREIA_MOLHADA = '#c89a5a', VIVAS = ['#ff4f86', '#ffd23f', '#14b8c4', '#ff7a1f', '#8a55e0', '#49b82f', '#2f8dff'], FOLHA = ['#1d7a33', '#4fb236', '#b6dc48'], COCO = '#5ea32a';

// ---------- ferramentas de montar ----------
function tri(m, a, b, c, cor, cor2 = cor) { const n = V.norm(cruz(V.sub(b, a), V.sub(c, a))), k = m.pos.length; m.pos.push(a, b, c); m.nor.push(n, n, n); m.cor.push(C(cor), C(cor), C(cor2)); m.idx.push(k, k + 1, k + 2); }
/** Quatro cantos em volta; cor vale para a e b, cor2 para c e d. */
function face(m, a, b, c, d, cor, cor2 = cor) { const n = V.norm(cruz(V.sub(b, a), V.sub(d, a))), k = m.pos.length; m.pos.push(a, b, c, d); m.nor.push(n, n, n, n); m.cor.push(C(cor), C(cor), C(cor2), C(cor2)); m.idx.push(k, k + 1, k + 2, k, k + 2, k + 3); }
/** Caixa de cantos vivos, sem o fundo. */
function caixote(m, [x0, x1], [y0, y1], [z0, z1], cor, cima = cor) {
  face(m, [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], cor); face(m, [x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], tom(cor, 0.8));
  face(m, [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], tom(cor, 0.9)); face(m, [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], tom(cor, 0.9)); face(m, [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], cima);
}
/** Folha de pontos P(u, v), u e v de 0 a 1, lisa. */
function pano(m, P, nu, nv, cor) {
  const k = m.pos.length, e = 0.004;
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = i / nu, v = j / nv, p = P(u, v), n = V.norm(cruz(V.sub(P(u + e, v), P(u - e, v)), V.sub(P(u, v + e), P(u, v - e)))); m.pos.push(p); m.nor.push(ponto(n, n) > 0.5 ? n : [0, 1, 0]); m.cor.push(typeof cor === 'function' ? cor(u, v, p) : C(cor)); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = k + j * (nu + 1) + i, b = a + nu + 1; m.idx.push(a, a + 1, b + 1, a, b + 1, b); }
}
/** Cano que segue os pontos; raio e cor podem mudar ao longo dele (t de 0 a 1) e em volta (número do lado). */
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
/** Bola (ou ovo), mais escura embaixo. */
function bola(m, c, r, cor, na = 8, nb = 5) {
  const R = typeof r === 'number' ? [r, r, r] : r, k = m.pos.length;
  for (let j = 0; j <= nb; j++) for (let i = 0; i <= na; i++) { const b = j / nb * Math.PI, a = i / na * TAU, d = [Math.sin(b) * Math.cos(a), Math.cos(b), Math.sin(b) * Math.sin(a)], p = [0, 1, 2].map((q) => c[q] + d[q] * R[q]), n = V.norm([d[0] / R[0], d[1] / R[1], d[2] / R[2]]); m.pos.push(p); m.nor.push(n); m.cor.push(tom(typeof cor === 'function' ? cor(p, n) : cor, 0.74 + 0.26 * (n[1] * 0.5 + 0.5))); }
  for (let j = 0; j < nb; j++) for (let i = 0; i < na; i++) { const a = k + j * (na + 1) + i, b = a + na + 1; if (j) m.idx.push(a, a + 1, b + 1); if (j < nb - 1) m.idx.push(a, b + 1, b); }
}
/** Sólido de rotação em volta do eixo de pé: faixas [raio, altura] de baixo para cima; cada faixa tem a sua cor e a quina viva. */
function torno(m, [cx, cz], perfil, lados, cor) {
  for (let f = 0; f + 1 < perfil.length; f++) {
    const [r0, y0] = perfil[f], [r1, y1] = perfil[f + 1], k = m.pos.length, c = typeof cor === 'function' ? cor(f) : cor;
    for (let j = 0; j <= lados; j++) { const a = j / lados * TAU, d = [Math.cos(a), 0, Math.sin(a)], n = V.norm([d[0] * (y1 - y0), r0 - r1, d[2] * (y1 - y0)]); m.pos.push([cx + d[0] * r0, y0, cz + d[2] * r0], [cx + d[0] * r1, y1, cz + d[2] * r1]); m.nor.push(n, n); m.cor.push(C(c), C(c)); }
    for (let j = 0; j < lados; j++) { const a = k + 2 * j; if (r0 > 0) m.idx.push(a, a + 1, a + 2); if (r1 > 0) m.idx.push(a + 1, a + 3, a + 2); }
  }
}
/** Capim: n folhas compridas de duas dobras, que caem para fora, saindo em roda de p. */
function capim(m, p, n, { alto, larg = 0.03, abre = 0.6, seed, cores = ['#5f8f2a', '#86b23a', '#d6d466'] }) {
  const r = semente(seed);
  for (let i = 0; i < n; i++) {
    const a = i / n * TAU + r(), d = V.norm([Math.cos(a) * abre, 1, Math.sin(a) * abre]), h = alto * (0.65 + r() * 0.55), l = V.mul(V.norm(cruz(d, [0.01, 1, 0.02])), larg), meio = V.add(p, V.mul(d, h * 0.6)), ponta = V.add(V.add(p, V.mul(d, h)), [Math.cos(a) * h * 0.35, -h * 0.18, Math.sin(a) * h * 0.35]);
    const k = m.pos.length, nn = V.norm([d[0] * 0.5, 1, d[2] * 0.5]), c = misto(C(cores[1]), C(cores[2]), r()); m.pos.push(V.sub(p, l), V.add(p, l), V.add(meio, V.mul(l, 0.6)), V.sub(meio, V.mul(l, 0.6)), ponta); for (let j = 0; j < 5; j++) m.nor.push(nn); m.cor.push(C(cores[0]), C(cores[0]), c, c, tom(c, 1.15)); m.idx.push(k, k + 1, k + 2, k, k + 2, k + 3, k + 3, k + 2, k + 4);
  }
}
/** Concha em leque, meio enterrada. */
function concha(m, [x, y, z], t, ang, cor = '#fff4ea') { const P = (a, r, h) => [x + Math.cos(a + ang) * r, y + h, z + Math.sin(a + ang) * r], pe = P(0, -t * 0.6, t * 0.15); for (let i = 0; i < 5; i++) tri(m, pe, P(-1.1 + (i + 1) * 0.44, t * 0.6, t * (i === 0 || i === 4 ? 0.1 : 0.35)), P(-1.1 + i * 0.44, t * 0.6, t * (i < 1 ? 0.1 : 0.3)), tom(cor, 0.85), i % 2 ? cor : '#f7b9a6'); }
/** Coco verde. */
const coco = (m, c, r, na = 6, nb = 4) => bola(m, c, [r, r * 1.14, r], (p, n) => misto(C(COCO), C('#9ccc3a'), n[1] * 0.5 + 0.5), na, nb);

// ---------- a beira ----------
/** Um lance da beira da ciclovia, 2,4 de comprido: barranco baixo de areia clara, capim de praia, duas conchas e um mourão com a corda que emenda no lance vizinho. */
export function beira() {
  const m = nova(), X = [-0.6, -0.3, 0.1, 0.55, 0.95, 1.4], Y = [0.0, 0.035, 0.2, 0.3, 0.17, -0.08], Z = [-1.2, -0.9, -0.6, -0.3, 0, 0.3, 0.6, 0.9, 1.2];
  const alt = (i, z) => Y[i] + (i > 1 && i < 5 ? 0.07 * Math.sin(Math.PI * (z + 1.2) / 2.4) * ruido(i * 2.7, z * 2.2, 3) : 0), k = m.pos.length;
  Z.forEach((z, j) => X.forEach((x, i) => { const n = V.norm([-(alt(Math.min(5, i + 1), z) - alt(Math.max(0, i - 1), z)), X[Math.min(5, i + 1)] - X[Math.max(0, i - 1)], 0]), ponta = j === 0 || j === Z.length - 1; m.pos.push([x, alt(i, z), z]); m.nor.push(n); m.cor.push(tom(i === 0 ? '#e9c886' : i === 3 ? AREIA_CLARA : AREIA, ponta || i === 0 ? 1 : 0.96 + 0.07 * ruido(x * 5, z * 5, 1))); }));
  for (let j = 0; j + 1 < Z.length; j++) for (let i = 0; i + 1 < X.length; i++) { const a = k + j * X.length + i, b = a + X.length; m.idx.push(a, b, b + 1, a, b + 1, a + 1); }
  capim(m, [0.78, 0.2, -0.55], 6, { alto: 0.42, seed: 5 }); capim(m, [1.12, 0.06, 0.82], 3, { alto: 0.3, seed: 8 });
  concha(m, [0.05, 0.19, 0.55], 0.14, 0.7, '#ffd9b0'); concha(m, [0.35, 0.27, -0.95], 0.1, -1.9, '#ffd9c2');
  // o mourão no meio do lance e a corda, que chega às duas pontas na mesma altura
  tubo(m, [[0.62, 0.15, 0.1], [0.62, 0.72, 0.1]], 0.055, (t) => tom('#cf9f5e', 0.85 + 0.25 * t), 6, true);
  for (const [za, zb, ya, yb] of [[-1.2, -0.55, 0.52, 0.5], [-0.55, 0.1, 0.5, 0.66], [0.1, 0.65, 0.66, 0.5], [0.65, 1.2, 0.5, 0.52]]) face(m, [0.62, ya - 0.022, za], [0.62, yb - 0.022, zb], [0.62, yb + 0.022, zb], [0.62, ya + 0.022, za], '#e8bd72');
  return m;
}

// ---------- coqueiros ----------
/** Folha de pena do coqueiro: sai de K para o lado do ângulo a, sobe e cai; de cada lado do talo, pontas que dão o serrilhado. */
function fronde(m, K, a, L, { sobe = 0.55, cai = 0.95, gomos = 7, larg = 0.24, cores = FOLHA, claro = 1 } = {}) {
  const d = [Math.cos(a), 0, Math.sin(a)], l = [-d[2], 0, d[0]], em = (t) => V.add(K, [d[0] * L * t, L * (sobe * t - cai * t * t), d[2] * L * t]);
  for (const s of [-1, 1]) for (let i = 0; i < gomos; i++) {
    const u = i / gomos, v = (i + 1) / gomos, w = (t) => L * larg * Math.sin(Math.PI * Math.min(1, 0.12 + 0.84 * t)) ** 0.6, p = em(u), q = em(v), c = tom(misto(C(cores[0]), C(cores[1]), 0.25 + u), claro * (s > 0 ? 1.06 : 0.86));
    const ponta = V.add(V.add(q, V.mul(l, s * w(v))), V.add(V.mul(d, L * 0.07), [0, -w(v) * 0.55, 0])), dentro = V.add(V.add(p, V.mul(l, s * w(u) * 0.62)), [0, -w(u) * 0.3, 0]);
    const k = m.pos.length, n = V.norm([d[0] * 0.3 + l[0] * s * 0.45, 1, d[2] * 0.3 + l[2] * s * 0.45]); m.pos.push(p, q, ponta, dentro); for (let j = 0; j < 4; j++) m.nor.push(n); m.cor.push(tom(cores[2], claro * 0.85), tom(cores[2], claro * 0.85), misto(c, tom(cores[2], claro), 0.5 * u), c); m.idx.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
}
/** Um pé de coqueiro: tronco curvo de anéis, folhas em roda e cocos verdes. */
function pe(m, { base = [0, 0], alto, pende, ang = 0, raio = 0.24, folhas = 9, comp = 2.6, cocos = 4, aneis = 24, lados = 7, gomos = 7, seed }) {
  const r = semente(seed), dx = Math.cos(ang), dz = Math.sin(ang), eixo = (t) => [base[0] + dx * pende * t * t, -0.2 + (alto + 0.2) * t, base[1] + dz * pende * t * t], K = eixo(1);
  tubo(m, Array.from({ length: aneis + 1 }, (_, i) => eixo(i / aneis)), (t) => raio * (1.25 - 0.55 * Math.min(1, t * 4) - 0.12 * t) * (Math.round(t * aneis) % 2 ? 1.1 : 0.92), (t) => tom(misto(C('#8a6440'), C('#c49a66'), t), Math.round(t * aneis) % 2 ? 1 : 0.7), lados);
  for (let i = 0; i < folhas; i++) { const nova_ = i % 3 === 2; fronde(m, V.add(K, [0, nova_ ? 0.12 : 0, 0]), i / folhas * TAU + (r() - 0.5) * 0.35, comp * (nova_ ? 0.75 : 0.95 + r() * 0.15), { sobe: nova_ ? 1.05 : 0.5 + r() * 0.2, cai: nova_ ? 0.85 : 0.95 + r() * 0.2, gomos, claro: nova_ ? 1.2 : 1 }); }
  for (let i = 0; i < cocos; i++) { const a = i / cocos * TAU + 0.5; coco(m, V.add(K, [Math.cos(a) * 0.24, -0.24 - 0.07 * (i % 2), Math.sin(a) * 0.24]), 0.2, 6, 3); }
}
export function coqueiro() { const m = nova(); pe(m, { alto: 6.6, pende: 1.15, comp: 2.75, raio: 0.23, seed: 41 }); return m; }
/** Dois coqueiros novos, um para cada lado, com uma touceira no pé. */
export function coqueiros() {
  const m = nova(); pe(m, { base: [0.15, 0], alto: 3.95, pende: 1.1, ang: Math.PI, raio: 0.17, folhas: 7, comp: 1.85, cocos: 3, aneis: 12, lados: 6, gomos: 5, seed: 57 }); pe(m, { base: [0.45, 0.15], alto: 2.55, pende: 0.85, ang: 0.4, raio: 0.13, folhas: 6, comp: 1.45, cocos: 0, aneis: 7, lados: 6, gomos: 5, seed: 61 });
  capim(m, [0.3, -0.03, 0.05], 8, { alto: 0.55, larg: 0.045, seed: 63 }); return m;
}

// ---------- a moita, a bola e o guarda-sol ----------
/** Moita de praia: folha redonda e flor cor-de-rosa e roxa. */
export function moita() {
  const m = nova(), r = semente(71), montes = [[0, 0.3, 0, 0.55], [0.55, 0.2, 0.15, 0.38], [-0.5, 0.22, -0.12, 0.42]];
  for (const [x, y, z, t] of montes) bola(m, [x, y, z], [t, t * 0.85, t], (p, n) => misto(C('#1f7a34'), C('#58b13c'), n[1]), 7, 4);
  for (let i = 0; i < 14; i++) { const [x, y, z, t] = montes[i % 3], a = r() * TAU, sobe = 0.15 + r() * 0.75, q = Math.sqrt(1 - sobe * sobe), d = [Math.cos(a) * q, sobe, Math.sin(a) * q], c = [x + d[0] * t * 1.02, y + d[1] * t * 0.9, z + d[2] * t * 1.02], u = V.norm(cruz(d, [0.2, 0.1, 1])), w = cruz(d, u), e = 0.12; face(m, V.add(c, V.mul(u, e * 1.3)), V.add(c, V.mul(w, e)), V.add(c, V.mul(u, -e * 0.5)), V.add(c, V.mul(w, -e)), i % 2 ? '#7fce46' : '#44a838'); }
  for (let i = 0; i < 9; i++) { const [x, y, z, t] = montes[i % 3], a = i * 2.4 + 0.6, sobe = 0.45 + 0.5 * r(), q = Math.sqrt(1 - sobe * sobe), d = [Math.cos(a) * q, sobe, Math.sin(a) * q], c = [x + d[0] * t * 1.12, y + d[1] * t, z + d[2] * t * 1.12], u = V.norm(cruz(d, [0.2, 0.1, 1])), w = cruz(d, u), cor = i % 3 === 2 ? '#a25cf0' : '#ff3f96', P = (j) => { const g = j / 5 * TAU; return V.add(c, V.add(V.mul(u, Math.cos(g) * 0.11), V.mul(w, Math.sin(g) * 0.11))); };
    for (let j = 0; j < 5; j++) tri(m, P(j), P(j + 1), V.add(c, V.mul(d, 0.03)), cor, '#ffe066'); }
  return m;
}
/** Bola de praia em cima da canga, com dois cocos de canudo e uma estrela-do-mar. Baixa e fora da pista: enfeite, não obstáculo. */
export function bolaDePraia() {
  const m = nova(), R = 0.36, c = [-0.2, 0.37, 0], gomos = ['#ff3b3b', '#fff8ea', '#ffd23f', '#fff8ea', '#2f8dff', '#fff8ea'];
  for (let g = 0; g < 6; g++) pano(m, (u, v) => { const a = (g + u) / 6 * TAU, b = (1 - v) * Math.PI, inc = 0.45, p = [Math.sin(b) * Math.cos(a) * R, Math.cos(b) * R, Math.sin(b) * Math.sin(a) * R]; return [c[0] + p[0], c[1] + p[1] * Math.cos(inc) - p[2] * Math.sin(inc), c[2] + p[1] * Math.sin(inc) + p[2] * Math.cos(inc)]; }, 2, 6, (u, v) => tom(gomos[g], 0.8 + 0.2 * v));
  for (let i = 0; i < 6; i++) { const x0 = -0.85 + i * 0.3, x1 = x0 + 0.3; face(m, [x0, 0.012, 0.65], [x1, 0.012, 0.65], [x1, 0.012, -0.55], [x0, 0.012, -0.55], i % 2 ? '#fff8ea' : '#14b8c4'); }
  for (const [x, z, t] of [[0.42, 0.18, 0.17], [0.6, -0.2, 0.15]]) { coco(m, [x, t, z], t, 8, 5); tubo(m, [[x, t * 2, z], [x + 0.1, t * 2 + 0.22, z + 0.03]], 0.014, '#ff4f86', 4); }
  for (let i = 0; i < 5; i++) { const P = (a, r) => [0.1 + Math.cos(a) * r, 0.03 + (r ? 0 : 0.05), 0.5 + Math.sin(a) * r], a = i / 5 * TAU; tri(m, P(0, 0), P(a, 0.22), P(a - 0.63, 0.08), '#ff7a1f'); tri(m, P(0, 0), P(a + 0.63, 0.08), P(a, 0.22), '#ff9a3a'); }
  return m;
}
/** Guarda-sol aberto, inclinado, de gomos coloridos, com uma cadeira de praia embaixo. */
export function guardaSol() {
  const m = nova(), topo = [0.28, 2.33, 0], eixo = V.norm([0.2, 1, 0.06]), u = V.norm(cruz(eixo, [0, 0, 1])), w = cruz(eixo, u), N = 12, cores = ['#ff3f5e', '#ffd23f', '#14b8c4', '#ff7a1f', '#8a55e0', '#fff8ea'];
  const P = (a, r, desce) => V.add(topo, V.add(V.add(V.mul(u, Math.cos(a) * r), V.mul(w, Math.sin(a) * r)), V.mul(eixo, -desce)));
  for (let i = 0; i < N; i++) { const a = i / N * TAU, b = (i + 1) / N * TAU, c = cores[i % 6], meio = (a + b) / 2;
    tri(m, topo, P(b, 0.7, 0.14), P(a, 0.7, 0.14), tom(c, 1.05), c); face(m, P(a, 0.7, 0.14), P(b, 0.7, 0.14), P(b, 1.33, 0.47), P(a, 1.33, 0.47), c, tom(c, 0.92));
    tri(m, P(a, 1.33, 0.47), P(b, 1.33, 0.47), P(meio, 1.36, 0.66), tom(c, 0.86)); }
  tubo(m, [[-0.2, -0.15, -0.07], V.add(topo, V.mul(eixo, 0.04))], 0.038, '#fff8ea', 6); bola(m, V.add(topo, V.mul(eixo, 0.08)), 0.07, '#ff3f5e', 6, 4);
  // a cadeira: assento e encosto de lona listrada, pés de madeira, virada para a frente
  const listra = (i) => (i % 2 ? '#fff8ea' : '#2f8dff'), x = (i) => 0.12 + i * 0.13;
  for (let i = 0; i < 5; i++) { face(m, [x(i), 0.34, 0.55], [x(i + 1), 0.34, 0.55], [x(i + 1), 0.3, 0.05], [x(i), 0.3, 0.05], listra(i)); face(m, [x(i), 0.3, 0.05], [x(i + 1), 0.3, 0.05], [x(i + 1), 0.86, -0.34], [x(i), 0.86, -0.34], listra(i)); }
  for (const px of [x(0), x(5)]) { tubo(m, [[px, -0.05, -0.3], [px, 0.38, 0.55]], 0.028, '#b9783c', 4); tubo(m, [[px, -0.05, 0.5], [px, 0.9, -0.37]], 0.028, '#b9783c', 4); }
  return m;
}

// ---------- o quiosque ----------
/** Quiosque de água de coco: esteios de bambu, balcão de tábuas coloridas, telhado de palha em duas camadas, bandeirinhas e cocos. Frente para +z. */
export function quiosque() {
  const m = nova(), r = semente(83), bambu = (x, z, alto) => tubo(m, Array.from({ length: 7 }, (_, i) => [x, -0.2 + (alto + 0.2) * i / 6, z]), (t) => 0.1 * (Math.round(t * 6) % 2 ? 1.1 : 0.92), (t) => tom('#c99a4a', Math.round(t * 6) % 2 ? 1 : 0.76), 6);
  for (const x of [-1.95, 1.95]) for (const z of [-1.0, 0.8]) bambu(x, z, 2.65);
  // o balcão: tábuas de cores, tampo de madeira; atrás, a parede com prateleira
  for (let i = 0; i < 10; i++) { const x0 = -2 + i * 0.4; const c = VIVAS[[2, 1, 0, 6, 3][i % 5]]; face(m, [x0, -0.05, 0.9], [x0 + 0.4, -0.05, 0.9], [x0 + 0.4, 0.28, 0.9], [x0, 0.28, 0.9], tom(c, 0.7)); face(m, [x0, 0.28, 0.9], [x0 + 0.4, 0.28, 0.9], [x0 + 0.4, 1.0, 0.9], [x0, 1.0, 0.9], tom(c, 0.9), c); face(m, [x0, 0.5, 0.91], [x0 + 0.4, 0.5, 0.91], [x0 + 0.4, 0.66, 0.91], [x0, 0.66, 0.91], i % 2 ? '#fff8ea' : c); }
  for (const s of [-1, 1]) face(m, [s * 2, -0.05, -0.2], [s * 2, -0.05, 0.9], [s * 2, 1.0, 0.9], [s * 2, 1.0, -0.2], tom('#14b8c4', 0.8));
  caixote(m, [-2.14, 2.14], [1.0, 1.14], [0.5, 1.08], '#a8672f', '#d79a54'); caixote(m, [-1.95, 1.95], [-0.05, 2.2], [-1.1, -0.95], '#8fd6d2'); caixote(m, [-1.6, 1.6], [1.55, 1.64], [-0.95, -0.7], '#a8672f', '#d79a54');
  for (let i = 0; i < 5; i++) coco(m, [-1.2 + i * 0.6, 1.79, -0.82], 0.135, 6, 3);
  for (const [x, t] of [[-1.55, 0.2], [-1.12, 0.2], [-1.33, 0], [1.35, 0.2], [1.72, 0.19]]) { const y = t ? 1.14 + t : 1.62; coco(m, [x, y, 0.8], 0.2, 7, 4); if (t) tubo(m, [[x, y + 0.18, 0.8], [x + 0.12, y + 0.45, 0.86]], 0.018, '#ff4f86', 4); }
  // o telhado: duas saias de palha, com franja, e o topo amarrado
  const saia = (rx, rz, y0, tx, tz, y1, n, c) => {
    const volta = (t, a, b) => { const q = t * 4, i = Math.floor(q) % 4, f = q - Math.floor(q), P = [[-a, b], [a, b], [a, -b], [-a, -b]], p = P[i], s = P[(i + 1) % 4]; return [p[0] + (s[0] - p[0]) * f, p[1] + (s[1] - p[1]) * f]; };
    for (let i = 0; i < n; i++) { const t = i / n, u = (i + 1) / n, [ax, az] = volta(t, rx, rz), [bx, bz] = volta(u, rx, rz), [cx, cz] = volta(u, tx, tz), [dx, dz] = volta(t, tx, tz), [mx, mz] = volta((t + u) / 2, rx * 1.05, rz * 1.07), k = tom(c, i % 2 ? 1 : 0.86);
      face(m, [ax, y0, az], [bx, y0, bz], [cx, y1, cz - 0.001], [dx, y1, dz - 0.001], k, tom(k, 1.14)); tri(m, [ax, y0, az], [mx, y0 - 0.2 - 0.09 * r(), mz], [bx, y0, bz], tom(k, 0.82)); }
  };
  saia(2.4, 1.45, 2.5, 1.15, 0.55, 3.22, 24, '#d8a43e'); saia(1.5, 0.85, 3.05, 0.08, 0.05, 3.85, 16, '#e4b44c');
  torno(m, [0, 0], [[0.14, 3.78], [0.1, 3.92], [0, 4.02]], 7, '#b0782c');
  // um coco grande de placa na frente e as bandeirinhas na beira do telhado
  bola(m, [0, 2.92, 1.22], [0.36, 0.38, 0.2], (p, n) => misto(C(COCO), C('#a8d63c'), n[1] * 0.5 + 0.5), 10, 6); tubo(m, [[0.06, 3.22, 1.28], [0.3, 3.62, 1.34]], 0.035, '#ff4f86', 5, true); bola(m, [-0.12, 3.02, 1.42], [0.07, 0.09, 0.03], '#fff8ea', 6, 3);
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const z = -1.2 + i * 0.5; tri(m, [s * 2.3, 2.4, z], [s * 2.3, 2.06, z + 0.2], [s * 2.3, 2.4, z + 0.4], VIVAS[(i * 2 + (s > 0 ? 1 : 0)) % 7]); }
  for (let i = 0; i < 14; i++) { const x = -1.95 + i * 0.3, y = (q) => 2.38 - 0.16 * Math.sin(Math.PI * ((q + 1.95) % 1.95) / 1.95), c = VIVAS[i % 7]; tri(m, [x, y(x), 1.3], [x + 0.13, y(x + 0.13) - 0.36, 1.3], [x + 0.27, y(x + 0.27), 1.3], c); face(m, [x, y(x), 1.3], [x + 0.3, y(x + 0.3), 1.3], [x + 0.3, y(x + 0.3) + 0.025, 1.3], [x, y(x) + 0.025, 1.3], '#fff8ea'); }
  return m;
}

// ---------- obstáculos ----------
/** Castelo de areia: quatro torres com ameias, muralha, torre do meio com bandeira. 1,26 x 1,2 (o "cubo" da regra). Pé de areia molhada, mais escura, para recortar na pista vermelha. */
export function castelo() {
  const m = nova(), ESC = '#6e4a26', X = 0.43, Z = 0.36, R = 0.2;
  const ameias = (cx, cz, raio, y, n, t) => { for (let i = 0; i < n; i++) { const a = (i + 0.5) / n * TAU, x = cx + Math.cos(a) * raio, z = cz + Math.sin(a) * raio; caixote(m, [x - t, x + t], [y, y + 0.11], [z - t, z + t], '#eccb80', AREIA_CLARA); } };
  const torre = (cx, cz, raio, alto, lados) => { torno(m, [cx, cz], [[raio * 1.02, -0.08], [raio * 1.02, 0.16], [raio * 0.92, 0.18], [raio * 0.86, alto - 0.1], [raio, alto - 0.08], [raio, alto], [0, alto]], lados, (f) => (f === 0 ? AREIA_MOLHADA : f === 1 ? '#dcb470' : f === 3 ? '#e6c078' : f === 5 ? AREIA_CLARA : AREIA)); };
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { torre(sx * X, sz * Z, R, 0.68, 9); ameias(sx * X, sz * Z, R * 0.76, 0.68, 4, 0.05); }
  // a muralha entre as torres, com a sua areia molhada no pé e as suas ameias
  for (const [xs, zs] of [[[-X, X], [Z - 0.08, Z + 0.07]], [[-X, X], [-Z - 0.07, -Z + 0.08]], [[-X - 0.07, -X + 0.08], [-Z, Z]], [[X - 0.08, X + 0.07], [-Z, Z]]]) { caixote(m, xs, [-0.08, 0.16], zs, AREIA_MOLHADA); caixote(m, xs, [0.16, 0.48], zs, AREIA, AREIA_CLARA); }
  for (const x of [-0.14, 0.14]) for (const z of [-Z, Z]) caixote(m, [x - 0.06, x + 0.06], [0.48, 0.58], [z - 0.06, z + 0.06], '#eccb80', AREIA_CLARA);
  for (const z of [-0.08, 0.1]) for (const x of [-X, X]) caixote(m, [x - 0.06, x + 0.06], [0.48, 0.58], [z - 0.05, z + 0.05], '#eccb80', AREIA_CLARA);
  torre(0, -0.04, 0.24, 0.82, 10); ameias(0, -0.04, 0.19, 0.82, 5, 0.045); torno(m, [0, -0.04], [[0.14, 0.82], [0.115, 0.9], [0, 1.04]], 9, (f) => (f ? '#d9ab62' : AREIA));
  // a porta e as janelinhas, na frente
  const porta = (x, y0, w, h, z) => { face(m, [x - w, y0, z], [x + w, y0, z], [x + w, y0 + h, z], [x - w, y0 + h, z], ESC); tri(m, [x - w, y0 + h, z], [x + w, y0 + h, z], [x, y0 + h + w * 0.9, z], ESC); };
  porta(0, -0.02, 0.11, 0.24, Z + 0.075); porta(-X, 0.38, 0.035, 0.1, Z + 0.197); porta(X, 0.38, 0.035, 0.1, Z + 0.197); porta(0, 0.6, 0.04, 0.1, 0.212);
  // bandeiras: a grande, vermelha, e uma em cada torre da frente
  const bandeira = (x, z, y0, y1, c, t) => { tubo(m, [[x, y0, z], [x, y1, z]], 0.012, '#7a4c22', 4); pano(m, (u, v) => [x + u * t * 1.8, y1 - t * (u / 2 + (1 - u) * (1 - v)), z + 0.03 * Math.sin(u * 5)], 6, 2, (u, v) => tom(c, 0.85 + 0.15 * v)); };
  bandeira(-0.04, -0.04, 1.0, 1.2, '#ff2440', 0.17); bandeira(-X, Z, 0.68, 0.98, '#14b8c4', 0.11); bandeira(X - 0.03, Z, 0.68, 0.98, '#8a55e0', 0.1); bandeira(-X, -Z, 0.68, 0.98, '#ff2440', 0.14);
  concha(m, [0.3, 0.06, Z + 0.17], 0.09, 1.6, '#ff8fb0'); concha(m, [-0.27, 0.05, Z + 0.19], 0.08, 1.3, '#fff4ea');
  return m;
}
/** Guarda-sol fechado, listrado, fincado num montinho de areia: 0,4 de raio e 1,2 de altura (o "cone" da regra). */
export function fechado() {
  const m = nova(), N = 8, cores = ['#ffd23f', '#14b8c4'];
  torno(m, [0, 0], [[0.4, -0.08], [0.37, 0.05], [0.22, 0.17], [0.09, 0.22], [0, 0.23]], 12, (f) => [AREIA_MOLHADA, AREIA, AREIA_CLARA, AREIA_CLARA][f]);
  tubo(m, [[0, 0.1, 0], [0, 1.12, 0]], 0.03, '#fff8ea', 5);
  // o pano fechado: solto embaixo, com a fita branca na cintura, e fino até a ponta
  const perfil = [[0.05, 0.3], [0.25, 0.35], [0.3, 0.52], [0.21, 0.74], [0.205, 0.81], [0.14, 0.95], [0.012, 1.14]];
  for (let i = 0; i < N; i++) { const c = cores[i % 2];
    for (let f = 0; f + 1 < perfil.length; f++) { const P = (a, [r, y], dobra) => [Math.cos(a) * r * dobra, y, Math.sin(a) * r * dobra], a = i / N * TAU, b = (i + 1) / N * TAU, meio = (a + b) / 2, k = f === 3 ? '#fff8ea' : c;
      face(m, P(meio, perfil[f], 1.1), P(a, perfil[f], 0.86), P(a, perfil[f + 1], 0.86), P(meio, perfil[f + 1], 1.1), k, tom(k, 1.04)); face(m, P(b, perfil[f], 0.86), P(meio, perfil[f], 1.1), P(meio, perfil[f + 1], 1.1), P(b, perfil[f + 1], 0.86), tom(k, 0.82), tom(k, 0.86)); } }
  bola(m, [0, 1.16, 0], 0.045, '#ff2f68', 6, 4); concha(m, [0.24, 0.12, 0.2], 0.08, 0.7);
  return m;
}
/** Coqueiro caído de lado a lado, de anéis, com palhas secas nas pontas e cocos verdes: 10 de comprido, 0,45 de altura. */
export function caido() {
  const m = nova(), cy = (x) => 0.225 + 0.008 * Math.sin(x * 1.7), cz = (x) => 0.04 * Math.sin(x * 1.1), N = 45, anel = (i) => i % 3 === 0, raio = (x) => (anel(Math.round((x + 5) * N / 10)) ? 0.212 : 0.197) - 0.014 * (x + 5) / 10;
  pano(m, (u, v) => { const x = -5 + 10 * u, a = v * TAU, q = raio(x); return [x, cy(x) + q * Math.cos(a), cz(x) - q * Math.sin(a)]; }, N, 8, (u, v, p) => tom(misto(C('#9c7a52'), C('#d9ba86'), 0.5 + 0.5 * ruido(p[0] * 2.4, v * 9, 1)), (anel(Math.round(u * N)) ? 0.42 : 1) * (0.68 + 0.32 * (Math.cos(v * TAU) * 0.5 + 0.5))));
  for (const s of [-1, 1]) { const c = [s * 5, cy(s * 5), cz(s * 5)], P = (j) => [s * 5, c[1] + 0.2 * Math.cos(j / 8 * TAU), c[2] - 0.2 * Math.sin(j / 8 * TAU)]; for (let j = 0; j < 8; j++) tri(m, c, P(j), P(j + 1), '#f0d09a', j % 2 ? '#c99a5e' : '#a8743c'); }
  for (const [x, a, L] of [[-4.55, 1.8, 0.9], [-4.2, -1.3, 0.95], [4.5, 1.35, 0.9], [4.25, -1.85, 0.95]]) fronde(m, [x, 0.2, Math.sin(a) * 0.15], a, L, { sobe: 0.5, cai: 0.66, gomos: 5, larg: 0.2, cores: ['#9a7426', '#d8a93c', '#e9c65c'] });
  for (const [x, z] of [[-3.55, 0.3], [-3.25, 0.28], [-0.9, 0.31], [1.75, 0.3], [2.05, 0.33], [3.75, -0.3]]) coco(m, [x, 0.13, z], 0.14, 8, 5);
  return m;
}
/** Bandeirinhas baixas entre dois bambus: passa quem agacha. Nada abaixo de VAO, e as pontas das bandeiras chegam até ele de lado a lado. */
export function bandeirinhas(VAO) {
  const m = nova(), X = 5.45, fio = (x) => VAO + 0.6 + 0.12 * (x / X) ** 2, alto = (x) => 2.3 + 0.25 * (x / X) ** 2, FUNDO = VAO + 0.015;
  for (const s of [-1, 1]) { tubo(m, Array.from({ length: 13 }, (_, i) => [s * (X + 0.1 * (i / 12) ** 2), -0.12 + 2.95 * i / 12, 0]), (t) => (0.13 - 0.04 * t) * (Math.round(t * 12) % 2 ? 1.12 : 0.9), (t, j) => tom('#d9b04a', (Math.round(t * 12) % 2 ? 1 : 0.7) * (j % 2 ? 0.9 : 1)), 7, true); capim(m, [s * X, -0.03, 0], 9, { alto: 0.38, seed: 90 + s }); }
  const corda = (f, grossura, cor, n) => tubo(m, Array.from({ length: n }, (_, i) => { const x = -X + 2 * X * i / (n - 1); return [x, f(x), 0]; }), grossura, cor, 5);
  corda(fio, 0.045, (t) => C(Math.round(t * 24) % 2 ? '#ff2f68' : '#fff8ea'), 25); corda(alto, 0.018, '#fff8ea', 17);
  for (let i = 0, x = -5.2; x < 5.05; i++, x += 0.345) {                 // a fila de baixo: bandeiras compridas, com o recorte na ponta
    const a = [x, fio(x), 0], b = [x + 0.31, fio(x + 0.31), 0], c = VIVAS[i % 7], z = 0.05 * Math.sin(i * 2.1), A = [x, FUNDO, z], B = [x + 0.31, FUNDO, z], M = [x + 0.155, FUNDO + 0.14, z];
    tri(m, a, A, M, c, tom(c, 0.9)); tri(m, a, M, b, c); tri(m, b, M, B, c, tom(c, 0.9)); }
  for (let i = 0, x = -5.2; x < 5.1; i++, x += 0.52) { const c = VIVAS[(i + 3) % 7]; tri(m, [x, alto(x), 0], [x + 0.13, alto(x + 0.13) - 0.3, 0.02], [x + 0.26, alto(x + 0.26), 0], c); }
  return m;
}
/** A rampa da chapada (o mesmo monte, as mesmas tábuas e setas), de areia: a terra vira areia, mais escura no pé para recortar na pista, e as pedrinhas e o capim seco viram os da praia. */
export function monteDeAreia(rampa) {
  const m = monte(rampa);
  m.cor = m.cor.map((c, i) => { const [r, g, b] = c, p = m.pos[i];
    if (b > g) return c;                                                  // a seta cor-de-rosa
    if (g < r * 0.36) return misto(C('#c29a5c'), C('#f6de9c'), Math.min(1, p[1] / 0.45) * 0.8 + 0.2 * (0.5 + 0.5 * ruido(p[0] * 3, p[1] * 6, p[2] * 3)));
    return c; });
  concha(m, [-rampa.meia - 0.45, 0.02, 2.4], 0.12, 2.4); concha(m, [rampa.meia + 0.4, 0.02, 1.8], 0.1, 0.6, '#ffd9c2');
  return m;
}

/** As peças da praia, com o nome que o jogo procura no pacote ("cerca@praia"). */
export const pecas = () => ({ 'cerca@praia': beira(), 'mangueira@praia': coqueiro(), 'jacaranda@praia': coqueiros(), 'moita@praia': moita(), 'pedra@praia': bolaDePraia(), 'vaca@praia': guardaSol(), 'casa@praia': quiosque(),
  'feno@praia': castelo(), 'cupim@praia': fechado(), 'tronco@praia': caido(), 'galho@praia': bandeirinhas(VAO), 'rampa@praia': monteDeAreia(RAMPA) });
