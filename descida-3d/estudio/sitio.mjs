// As coisas do sítio. As que o jogo usa como obstáculo têm o tamanho da regra (regras.js).
import { V, elipse, cano, caixa, ruido, linear, misto, escultura, folhas, juntar, semente } from './sdf.mjs';
const tosco = (f, q, a) => (p) => f(p) + a * ruido(p[0] * q, p[1] * q, p[2] * q);
const casca = (escura, clara) => (p) => misto(linear(escura), linear(clara), 0.5 + 0.35 * ruido(p[0] * 5, p[1] * 22, p[2] * 22) + 0.25 * ruido(p[0] * 2, p[1] * 5, p[2] * 5));
/** Fios soltos (palha, capim): triângulos finos que saem da superfície. */
function fios(n, onde, { tam, larg, cores, seed }) {
  const r = semente(seed), m = { pos: [], nor: [], cor: [], idx: [], oss: [], pes: [] };
  for (let i = 0; i < n; i++) { const { p, d, nn } = onde(r), t = tam * (0.6 + r() * 0.8), l = V.norm([d[2] + r() * 0.4 - 0.2, 0.1, -d[0] + r() * 0.4 - 0.2]), k = m.pos.length, c = V.mul(misto(linear(cores[0]), linear(cores[1]), r()), 0.8 + r() * 0.3);
    m.pos.push(V.sub(p, V.mul(l, larg)), V.add(p, V.mul(l, larg)), V.add(p, V.mul(d, t))); m.nor.push(nn || d, nn || d, nn || d); m.cor.push(V.mul(c, 0.7), V.mul(c, 0.7), V.mul(c, 1.15)); m.idx.push(k, k + 1, k + 2); }
  return m;
}
/** Fardo de feno: 1,26 x 1,2 x 1,12, amarrado com duas cordas. */
export function feno() {
  const palha = (p) => misto(misto(linear('#b98325'), linear('#f0c457'), 0.5 + 0.5 * ruido(p[0] * 7, p[1] * 34, p[2] * 34)), linear('#fbe08d'), 0.25 + 0.3 * ruido(p[0] * 20, p[1] * 60, p[2] * 9));
  const corpo = (p) => caixa([0, 0.58, 0], [0.61, 0.58, 0.54], 0.13)(p) + 0.022 * ruido(p[0] * 5, p[1] * 12, p[2] * 12) + 0.03 * Math.max(0, 1 - Math.abs(Math.abs(p[0]) - 0.28) / 0.07);
  const m = escultura([{ f: corpo, cor: palha }, ...[-0.28, 0.28].map((x) => ({ f: (p) => Math.max(Math.abs(caixa([0, 0.58, 0], [0.61, 0.58, 0.54], 0.13)(p)) - 0.014, Math.abs(p[0] - x) - 0.017), cor: '#b5402f' }))], { min: [-0.75, -0.1, -0.7], max: [0.75, 1.3, 0.7], passo: 0.108, chao: 0 });
  return juntar(m, fios(70, (r) => { const f = Math.floor(r() * 3), a = r() * 2 - 1, b = r() * 2 - 1, s = r() < 0.5 ? -1 : 1, n = f === 0 ? [s, 0, 0] : f === 1 ? [0, 1, 0] : [0, 0, 1]; return { p: f === 0 ? [s * 0.6, 0.58 + a * 0.5, b * 0.46] : f === 1 ? [a * 0.54, 1.14, b * 0.46] : [a * 0.54, 0.58 + b * 0.5, 0.53], d: V.norm(V.add(n, [(r() - 0.5) * 2.4, (r() - 0.3) * 1.6, (r() - 0.5) * 2.4])), nn: n }; }, { tam: 0.1, larg: 0.012, cores: ['#d9a53b', '#ffe9a0'], seed: 5 }));
}
/** Cupinzeiro: monte de terra vermelha, 0,4 de raio e 1,3 de altura. */
export function cupim() {
  const terra = (p) => misto(linear('#84482c'), linear('#cf8453'), 0.42 + 0.45 * ruido(p[0] * 6, p[1] * 6, p[2] * 6) + p[1] * 0.15);
  const m = escultura([{ f: cano([0, 0.16, 0], [0.03, 1.08, 0.02], 0.37, 0.17), cor: terra }, { f: cano([0.14, 0.1, 0.08], [0.17, 0.66, 0.1], 0.2, 0.12), cor: terra, k: 0.12 }, { f: cano([-0.17, 0.1, 0.04], [-0.16, 0.48, 0.06], 0.18, 0.1), cor: terra, k: 0.12 }].map((s) => ({ ...s, f: tosco(tosco(s.f, 7, 0.03), 17, 0.014) })), { min: [-0.62, -0.12, -0.6], max: [0.62, 1.36, 0.6], passo: 0.064, chao: 0 });
  return juntar(m, fios(46, (r) => { const a = r() * 6.28; return { p: [Math.cos(a) * 0.4, 0, Math.sin(a) * 0.4], d: V.norm([Math.cos(a) * 0.5, 1, Math.sin(a) * 0.5]), nn: [0, 1, 0] }; }, { tam: 0.24, larg: 0.022, cores: ['#5f8f2a', '#a9c94a'], seed: 9 }));
}
/** Tronco caído, 10 de comprido (o jogo estica até a largura da pista), 0,45 de altura. */
export function tronco() {
  const x0 = 5, cas = casca('#5b3a22', '#a87848'), pt = (x) => [x, 0.215 + 0.012 * Math.sin(x * 1.7), 0.03 * Math.sin(x * 1.1)];
  const f = (p) => { const c = pt(p[0]); const r = Math.hypot(p[1] - c[1], p[2] - c[2]), a = Math.atan2(p[1] - c[1], p[2] - c[2]); return Math.max(r - 0.205 - 0.012 * Math.sin(a * 9 + ruido(p[0] * 1.5, 0, 0) * 5) - 0.012 * ruido(p[0] * 4, p[1] * 9, p[2] * 9), Math.abs(p[0]) - x0); };
  const corte = (p, n) => (Math.abs(n[0]) > 0.7 ? misto(linear('#e9c48c'), linear('#b98148'), 0.5 + 0.5 * Math.sin(Math.hypot(p[1] - 0.215, p[2]) * 90)) : n[1] > 0.45 && ruido(p[0] * 1.6, 3, p[2] * 3) > 0.12 ? misto(linear('#6f9a35'), linear('#a4c456'), 0.5 + 0.5 * ruido(p[0] * 14, p[1] * 14, p[2] * 14)) : cas(p));
  const m = escultura([{ f, cor: corte }, { f: cano([-2.6, 0.25, 0.12], [-2.8, 0.36, 0.42], 0.075, 0.055), cor: corte, k: 0.05 }, { f: cano([1.9, 0.25, 0.1], [2.1, 0.33, 0.4], 0.08, 0.06), cor: corte, k: 0.05 }], { min: [-5.15, -0.05, -0.4], max: [5.15, 0.5, 0.6], passo: 0.096, chao: 0 });
  return juntar(m, fios(130, (r) => ({ p: [(r() * 2 - 1) * 4.9, 0, r() < 0.7 ? 0.24 : -0.24], d: V.norm([(r() - 0.5) * 0.9, 1, r() * 0.5]), nn: [0, 1, 0] }), { tam: 0.2, larg: 0.022, cores: ['#5f8f2a', '#a9c94a'], seed: 11 }));
}
/** Galho que atravessa a pista: nada abaixo de VAO entre os dois troncos. */
export function galho(VAO) {
  const cas = casca('#4c3322', '#8d6a49'), eixo = (x) => VAO + 0.16 + 0.05 * Math.sin(x * 0.9 + 1) + 0.03;
  const partes = [{ f: (p) => Math.max(Math.hypot(p[1] - eixo(p[0]), p[2] - 0.06 * Math.sin(p[0] * 1.3)) - 0.085 - 0.012 * ruido(p[0] * 3, p[1] * 9, p[2] * 9), Math.abs(p[0]) - 5.35), cor: cas }];
  for (const s of [-1, 1]) partes.push({ f: cano([s * 5.45, -0.1, 0], [s * 5.3, 1.15, 0], 0.21, 0.15), cor: cas, k: 0.12 }, { f: cano([s * 5.3, 1.1, 0], [s * 5.55, 2.2, 0.05], 0.13, 0.07), cor: cas, k: 0.1 });
  for (const [x, y, z] of [[-3.2, 0.5, -0.1], [-1.1, 0.45, 0.12], [1.4, 0.5, -0.1], [3.4, 0.45, 0.1]]) partes.push({ f: cano([x, eixo(x), 0], [x + 0.35, eixo(x) + y * 0.7, z], 0.05, 0.025), cor: cas, k: 0.05 });
  const bolas = []; for (let x = -5; x <= 5; x += 0.72) bolas.push({ c: [x + 0.15 * Math.sin(x * 7), VAO + 0.47 + 0.12 * Math.sin(x * 2.3), 0.12 * Math.sin(x * 5)], r: 0.33 + 0.07 * Math.sin(x * 3.1) });
  for (const s of [-1, 1]) bolas.push({ c: [s * 5.6, 2.35, 0], r: 0.75 }, { c: [s * 6.1, 1.95, 0.1], r: 0.5 });
  return juntar(escultura(partes, { min: [-5.9, -0.15, -0.4], max: [5.9, 2.4, 0.4], passo: 0.09, chao: 0 }), folhas(bolas, { n: 1250, tam: 0.235, cores: ['#234d1c', '#4f8f2a', '#a5cc45'], seed: 21, baixo: VAO + 0.13 }));
}
/** Barranco de terra: a face de cima é a rampa da regra (3 de comprida, 0,9 de alta, 2,6 de larga). A crista fica em z = 0. */
export function rampa({ meia, comprida, alta }) {
  const plano = (z) => alta * (1 - z / comprida), terra = (p, n) => (n[1] > 0.8 && Math.abs(p[0]) < meia - 0.16 ? misto(misto(linear('#b8682f'), linear('#e8a565'), 0.5 + 0.4 * ruido(p[0] * 3, 1, p[2] * 1.5)), linear('#8d4a22'), Math.abs(Math.abs(p[0]) - 0.42) < 0.13 ? 0.45 : 0) : n[1] > 0.55 ? misto(linear('#5c8d2b'), linear('#97bd45'), 0.5 + 0.5 * ruido(p[0] * 9, p[1] * 9, p[2] * 9)) : misto(linear('#7d3f1e'), linear('#b9632f'), 0.5 + 0.5 * ruido(p[0] * 5, p[1] * 9, p[2] * 5)));
  const f = (p) => { const h = plano(p[2]) + 0.05 * Math.max(0, Math.abs(p[0]) - meia + 0.2) / 0.2, lado = Math.abs(p[0]) - meia - 0.22 * Math.max(0, h - p[1]) - 0.03 * ruido(p[1] * 4, p[2] * 4, 1); return Math.max((p[1] - h) * 0.95, lado * 0.95, -p[2] - 0.12 * Math.max(0, alta - p[1]) + 0.04 * ruido(p[0] * 4, p[1] * 5, 7), p[2] - comprida - 0.1); };
  const m = escultura([{ f, cor: terra }], { min: [-1.75, -0.12, -0.35], max: [1.75, 1.12, 3.2], passo: 0.115, chao: 0, ao: 0.7 });
  return juntar(m, fios(240, (r) => { const s = r() < 0.5 ? -1 : 1, z = r() * comprida, alto = r() < 0.6; return { p: [s * (meia + (alto ? -0.08 + r() * 0.12 : 0.12 + 0.2 * plano(z))), alto ? plano(z) : 0, z], d: V.norm([s * 0.35 + r() * 0.3 - 0.15, 1, r() * 0.6 - 0.3]), nn: [0, 1, 0] }; }, { tam: 0.2, larg: 0.024, cores: ['#5f8f2a', '#b0cf50'], seed: 13 }));
}
/** Estrela fofa de cinco pontas. */
export function estrela() {
  const f = (p) => { const a = Math.atan2(p[0], p[1]), r = Math.hypot(p[0], p[1]), k = Math.PI / 5, t = Math.abs(((a / (2 * k)) - Math.round(a / (2 * k))) * 2 * k), px = r * Math.sin(t), py = r * Math.cos(t), A = [0, 0.44], B = [0.215 * Math.sin(k), 0.215 * Math.cos(k)], n = V.norm([A[1] - B[1], B[0] - A[0], 0]); return ((px - A[0]) * n[0] + (py - A[1]) * n[1]) * 0.8 + Math.abs(p[2]) * 1.15 - 0.09 + r * 0.02 ; };
  return escultura([{ f: (p) => Math.max(f(p), Math.abs(p[2]) - 0.12), cor: (p) => misto(linear('#ffb400'), linear('#fff09a'), 0.35 + p[1] * 0.9) }], { min: [-0.62, -0.62, -0.25], max: [0.62, 0.68, 0.25], passo: 0.062, ao: 0 });
}
function arvore({ alto, grosso, bolas, tam, n, cores, seed, galhos = [], pele = ['#4b3425', '#8c6a4c'] }) {
  const cas = casca(...pele), t = escultura([{ f: cano([0, -0.3, 0], [0.1, alto, 0], grosso, grosso * 0.6), cor: cas }, ...[0, 2.1, 4.2].map((a) => ({ f: cano([0, 0.25, 0], [Math.cos(a) * grosso * 2.1, -0.15, Math.sin(a) * grosso * 2.1], grosso * 0.6, grosso * 0.3), cor: cas, k: 0.2 })), ...galhos.map(([a, b, r]) => ({ f: cano(a, b, r, r * 0.6), cor: cas, k: 0.15 }))].map((s) => ({ ...s, f: tosco(s.f, 4, 0.03) })), { min: [-1.8, -0.4, -1.6], max: [1.8, alto + 1.2, 1.6], passo: 0.17, chao: 0 });
  const miolo = escultura(bolas.map((b, i) => ({ f: tosco(elipse(b.c, [b.r * 0.84, b.r * 0.8, b.r * 0.84]), 1.6, 0.12), cor: V.mul(linear(cores[0]), 0.75), k: i ? 0.3 : 0 })), { min: [-4.2, alto - 1.6, -4.2], max: [4.2, alto + 5.2, 4.2], passo: 0.42, ao: 0.5 });
  return juntar(t, miolo, folhas(bolas, { n, tam, cores, seed }));
}
export const mangueira = () => arvore({ alto: 2.1, grosso: 0.34, tam: 0.54, n: 1200, seed: 31, cores: ['#1f4a1c', '#3f7f27', '#9cc63f'], galhos: [[[0, 1.5, 0], [1, 2.6, 0.2], 0.18], [[0, 1.5, 0], [-0.9, 2.7, -0.2], 0.18]], bolas: [{ c: [0, 4.1, 0], r: 1.75 }, { c: [1.45, 3.3, 0.3], r: 1.25 }, { c: [-1.45, 3.35, -0.2], r: 1.3 }, { c: [0.2, 3.2, 1.3], r: 1.2 }, { c: [-0.1, 3.3, -1.3], r: 1.2 }, { c: [0.7, 5.1, 0.2], r: 1 }, { c: [-0.8, 5, 0.3], r: 1 }] });
export const jacaranda = () => arvore({ alto: 2.7, grosso: 0.22, tam: 0.46, n: 1000, seed: 37, pele: ['#5c4637', '#a08468'], cores: ['#5b3a8c', '#9a6fd0', '#d3b2f2'], galhos: [[[0, 2, 0], [1.3, 3.5, 0.3], 0.13], [[0, 2, 0], [-1.2, 3.6, -0.3], 0.13], [[0, 2.3, 0], [0.1, 3.9, -1], 0.1]], bolas: [{ c: [0, 4.9, 0], r: 1.2 }, { c: [1.7, 4.2, 0.4], r: 1.05 }, { c: [-1.65, 4.3, -0.3], r: 1.1 }, { c: [0.2, 4.2, 1.5], r: 0.95 }, { c: [0.1, 4.4, -1.6], r: 1 }, { c: [0.9, 5.5, -0.5], r: 0.8 }] });
export function moita() {
  const b = [{ c: [0, 0.42, 0], r: 0.62 }, { c: [0.62, 0.3, 0.15], r: 0.45 }, { c: [-0.58, 0.32, -0.1], r: 0.48 }]; return juntar(escultura(b.map((x) => ({ f: tosco(elipse(x.c, [x.r * 0.8, x.r * 0.8, x.r * 0.8]), 3, 0.06), cor: V.mul(linear('#234d1c'), 0.8), k: 0.1 })), { min: [-1.3, -0.3, -0.8], max: [1.3, 1.2, 0.8], passo: 0.2, ao: 0.4 }), folhas(b, { n: 330, tam: 0.27, cores: ['#2b5a20', '#5d9a2f', '#b5d650'], seed: 41, baixo: 0 }));
}
/** Um lance de cerca, 2,5 de comprido: mourão e duas travessas de madeira. */
export function cerca() {
  const cas = casca('#6b5138', '#b7946a');
  return escultura([{ f: tosco(caixa([0, 0.55, 0], [0.085, 0.68, 0.085], 0.03), 5, 0.012), cor: cas }, ...[0.45, 0.92].map((y, i) => ({ f: tosco((p) => caixa([0.1, y, 0], [0.035, 0.068, 1.3], 0.02)([p[0], p[1] - 0.025 * Math.sin(p[2] * 1.2 + i * 2), p[2]]), 4, 0.01), cor: (p) => casca('#6b5138', '#b7946a')([p[2], p[1], p[0]]) }))], { min: [-0.2, -0.2, -1.36], max: [0.25, 1.32, 1.36], passo: 0.1, chao: 0 });
}
export function pedra() { return escultura([{ f: tosco(tosco(elipse([0, 0.1, 0], [0.5, 0.3, 0.36]), 3, 0.09), 9, 0.02), cor: (p, n) => misto(linear('#77736a'), linear('#c3bba8'), 0.4 + n[1] * 0.4 + 0.3 * ruido(p[0] * 9, p[1] * 9, p[2] * 9)) }], { min: [-0.75, -0.3, -0.6], max: [0.75, 0.6, 0.6], passo: 0.1, chao: 0 }); }
/** Vaca malhada pastando, 1,45 de altura no lombo, virada para +x. */
export function vaca() {
  const pelo = (p) => (ruido(p[0] * 3 + 4, p[1] * 3, p[2] * 2.4 + 2) > 0.06 ? linear('#5a3524') : linear('#f4ead8')), casco = '#3a2a22', rosa = '#d99a8c', q = [];
  q.push({ f: elipse([0, 1.05, 0], [0.82, 0.42, 0.36]), cor: pelo }, { f: elipse([-0.52, 1.1, 0], [0.4, 0.38, 0.35]), cor: pelo, k: 0.2 }, { f: elipse([0.55, 1.12, 0], [0.36, 0.38, 0.32]), cor: pelo, k: 0.2 });
  q.push({ f: cano([0.75, 1.15, 0], [1.18, 0.72, 0.02], 0.23, 0.15), cor: pelo, k: 0.2 }, { f: cano([1.16, 0.7, 0.02], [1.36, 0.34, 0.03], 0.165, 0.1), cor: pelo, k: 0.1 }, { f: elipse([1.39, 0.27, 0.03], [0.1, 0.09, 0.105]), cor: rosa, k: 0.05 }, { f: elipse([-0.3, 0.68, 0], [0.18, 0.13, 0.16]), cor: rosa, k: 0.08 });
  for (const l of [-1, 1]) { q.push({ f: elipse([1.1, 0.88, l * 0.24], [0.07, 0.07, 0.14]), cor: pelo, k: 0.05 }, { f: cano([1.02, 0.94, l * 0.1], [1.04, 1.1, l * 0.17], 0.04, 0.02), cor: '#e9ddc0', k: 0.02 }); for (const [x, d] of [[0.55, 0.06 * l], [-0.62, -0.08 * l]]) q.push({ f: cano([x, 0.85, l * 0.2], [x + d, 0.12, l * 0.2], 0.125, 0.075), cor: pelo, k: 0.12 }, { f: cano([x + d, 0.1, l * 0.2], [x + d, 0.02, l * 0.2], 0.085, 0.09), cor: casco, k: 0.01 }); }
  q.push({ f: cano([-0.88, 1.2, 0], [-0.98, 0.6, 0.04], 0.04, 0.03), cor: pelo, k: 0.04 }, { f: elipse([-0.99, 0.52, 0.04], [0.06, 0.13, 0.06]), cor: casco, k: 0.03 });
  return escultura(q, { min: [-1.2, -0.1, -0.55], max: [1.65, 1.65, 0.55], passo: 0.088, chao: 0, ao: 0.8 });
}
/** Casa de telha, só para a pintura do fundo. */
export function casa() {
  const telha = (p) => misto(linear('#8f3a1f'), linear('#d9764a'), 0.45 + 0.3 * Math.sin(p[0] * 14) + 0.35 * ruido(p[0] * 3, p[1] * 6, p[2] * 3)), br = '#f6ead2', mad = '#6b4a30';
  const agua = (w, h, z, b) => (p) => { const y = p[1] - b; return Math.max(Math.abs(p[2]) * h / z + y - h, Math.abs(p[0]) - w + y * 0.35, -y) * 0.8 + 0.03 * Math.sin(p[0] * 14); };
  const s = [{ f: caixa([0, 1.5, 0], [5, 1.5, 3.2]), cor: br }, { f: agua(6.8, 1.9, 5, 2.75), cor: telha }];
  for (let x = -6; x <= 6; x += 2) s.push({ f: caixa([x, 1.4, 4.4], [0.11, 1.4, 0.11]), cor: mad }); s.push({ f: caixa([0, 0.15, 0], [6.4, 0.2, 4.7]), cor: '#b9a184' }, { f: caixa([0, 0.95, 4.42], [6, 0.06, 0.05]), cor: mad });
  for (const x of [-3.2, 0, 3.2]) s.push({ f: caixa([x, x ? 1.7 : 1.35, 3.2], [x ? 0.6 : 0.55, x ? 0.6 : 1.1, 0.09]), cor: '#3b6fa3' });
  s.push({ f: caixa([3.4, 4.6, -0.6], [0.4, 0.9, 0.4]), cor: '#d8c4a4' }); return escultura(s, { min: [-7.4, -0.3, -5.4], max: [7.4, 5.8, 5.4], passo: 0.13, chao: 0 });
}
