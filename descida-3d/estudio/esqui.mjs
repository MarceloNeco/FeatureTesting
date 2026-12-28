// A mesma menina, agora de esqui, já na posição de descer (joelhos dobrados). Frente = -z; a câmera vê as costas. Ossos com os mesmos nomes da outra.
import { V, elipse, cano, ruido, linear, misto, escultura, juntar } from './sdf.mjs';
const PE = 0.15, OSSOS = [['quadril', -1, [0, 0.66, 0.05]], ['barriga', 0, [0, 0.78, 0.02]], ['peito', 1, [0, 0.94, -0.02]], ['cabeca', 2, [0, 1.16, -0.05]], ['rabo1', 3, [0, 1.2, 0.13]], ['rabo2', 4, [0, 1.03, 0.22]],
  ['bracoE', 2, [-0.17, 1.07, -0.02]], ['maoE', 6, [-0.35, 0.88, 0.02]], ['bracoD', 2, [0.17, 1.07, -0.02]], ['maoD', 8, [0.35, 0.88, 0.02]],
  ['coxaE', 0, [-0.1, 0.62, 0.04]], ['canelaE', 10, [-0.15, 0.4, -0.12]], ['coxaD', 0, [0.1, 0.62, 0.04]], ['canelaD', 12, [0.15, 0.4, -0.12]], ['peE', 11, [-PE, 0.13, 0]], ['peD', 13, [PE, 0.13, 0]]].map(([nome, pai, em]) => ({ nome, pai, em }));
const o = Object.fromEntries(OSSOS.map((b, i) => [b.nome, i]));
const CABELO = linear('#5a3119'), CLARO = linear('#94582c'), CASACO = linear('#e8364a'), CLARO2 = linear('#ff7a5c'), CALCA = linear('#24407c'), CAPACETE = linear('#ffc21f'), PELE = '#d6956a';
const fioRabo = (p) => misto(CABELO, CLARO, 0.3 + 0.4 * Math.sin(Math.atan2(p[0], p[2] - 0.2) * 6 + p[1] * 9));
/** Peça fina e dura (esqui, bastão): malha direta, presa a um osso só. */
function dura(pos, cor, idx, osso) { const nor = pos.map(() => [0, 0, 0]); for (let i = 0; i < idx.length; i += 3) { const [a, b, c] = [idx[i], idx[i + 1], idx[i + 2]], u = V.sub(pos[b], pos[a]), w = V.sub(pos[c], pos[a]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; for (const q of [a, b, c]) nor[q] = V.add(nor[q], n); } return { pos, nor: nor.map(V.norm), cor, idx, oss: pos.map(() => [osso, 0, 0, 0]), pes: pos.map(() => [1, 0, 0, 0]) }; }
function haste(a, b, r, cor, osso) { const d = V.norm(V.sub(b, a)), l = V.norm([d[1], -d[0], 0.001]), m = [d[1] * l[2] - d[2] * l[1], d[2] * l[0] - d[0] * l[2], d[0] * l[1] - d[1] * l[0]], pos = [], idx = [], N = 6; for (const c of [a, b]) for (let i = 0; i < N; i++) { const t = i / N * 6.2832; pos.push(V.add(c, V.add(V.mul(l, Math.cos(t) * r), V.mul(m, Math.sin(t) * r)))); } for (let i = 0; i < N; i++) { const j = (i + 1) % N; idx.push(i, i + N, j, j, i + N, j + N); } return dura(pos, pos.map(() => linear(cor)), idx, osso); }
function prancha(s, osso) {                                              // esqui: 1,6 de comprido, ponta levantada, listra clara
  const pos = [], cor = [], idx = [], N = 22; for (let j = 0; j <= N; j++) { const u = j / N, z = -0.98 + u * 1.62, w = 0.058 * Math.min(1, 0.25 + Math.sqrt(u * 9)) * (1 - 0.12 * Math.sin(u * Math.PI)), y = 0.035 + Math.max(0, 0.2 - u) ** 2 * 5 + Math.max(0, u - 0.96) * 0.4, c = linear(u < 0.17 || u > 0.93 ? '#fff4d6' : Math.floor(u * 16) % 4 === 0 ? '#ffd23c' : '#12a5a0');
    for (const [x, k, t] of [[-w, 0, 1], [w, 0, 1], [w, -0.025, 0.45], [-w, -0.025, 0.45]]) { pos.push([s * PE + x, y + k, z]); cor.push(V.mul(c, t)); } if (j) { const b = j * 4, a = b - 4; for (let i = 0; i < 4; i++) { const k = (i + 1) % 4; idx.push(a + i, b + i, a + k, a + k, b + i, b + k); } } }
  idx.push(0, 1, 2, 0, 2, 3); const b = N * 4; idx.push(b, b + 2, b + 1, b, b + 3, b + 2); return dura(pos, cor, idx, osso);
}
export function esquiadora() {
  const gomo = (p) => 0.012 * Math.abs(Math.sin(p[1] * 27)) - 0.008, casaco = (p) => misto(misto(CASACO, CLARO2, 0.25 + 0.5 * (p[1] - 0.8)), linear('#ffffff'), Math.abs(p[1] - 0.93 - 0.02 * Math.sin(p[0] * 9)) < 0.026 ? 0.9 : 0), fofo = (f) => (p) => f(p) - gomo(p);
  const partes = [
    { f: elipse([0, 0.65, 0.055], [0.182, 0.13, 0.165]), cor: CALCA, osso: o.quadril },
    { f: fofo(elipse([0, 0.79, 0.025], [0.196, 0.13, 0.165])), cor: casaco, k: 0.03, osso: o.barriga },
    { f: fofo(elipse([0, 0.96, -0.02], [0.2, 0.18, 0.15])), cor: casaco, k: 0.08, osso: o.peito },
    { f: cano([0, 1.1, -0.03], [0, 1.17, -0.04], 0.1), cor: '#2fb3c9', k: 0.03, osso: o.peito },
    { f: elipse([0, 1.32, -0.075], [0.168, 0.185, 0.17]), cor: PELE, osso: o.cabeca },
    { f: (p) => Math.max(elipse([0, 1.36, -0.045], [0.215, 0.205, 0.225])(p), 1.21 - p[1], -0.2 - p[2] - Math.max(0, p[1] - 1.42) * 1.6), cor: (p) => misto(CAPACETE, linear('#ffffff'), Math.abs(p[0]) < 0.035 || Math.abs(Math.abs(p[0]) - 0.075) < 0.012 ? 1 : 0), osso: o.cabeca },
    { f: (p) => Math.max(Math.abs(elipse([0, 1.36, -0.045], [0.222, 0.212, 0.232])(p)) - 0.012, Math.abs(p[1] - 1.355 - p[2] * 0.12) - 0.026), cor: '#22252e', osso: o.cabeca },
    { f: elipse([0, 1.34, -0.225], [0.135, 0.06, 0.05]), cor: '#3b2a7a', osso: o.cabeca },
    { f: elipse([0, 1.22, 0.14], [0.045, 0.045, 0.034]), cor: '#ff5a86', osso: o.rabo1 },
    { f: (p) => cano([0, 1.21, 0.16], [0, 1.03, 0.22], 0.05, 0.062)(p) + 0.006 * Math.sin(Math.atan2(p[0], p[2] - 0.2) * 6 + p[1] * 9), cor: fioRabo, osso: o.rabo1 },
    { f: (p) => cano([0, 1.03, 0.22], [0.01, 0.85, 0.215], 0.062, 0.012)(p) + 0.005 * Math.sin(Math.atan2(p[0], p[2] - 0.2) * 6 + p[1] * 9), cor: fioRabo, k: 0.04, osso: o.rabo2 },
  ];
  for (const s of [-1, 1]) { const l = s < 0 ? 'E' : 'D'; partes.push(
    { f: fofo(cano([s * 0.155, 1.05, -0.02], [s * 0.35, 0.88, 0.02], 0.08, 0.068)), cor: casaco, k: 0.05, osso: o['braco' + l] },
    { f: fofo(cano([s * 0.35, 0.88, 0.02], [s * 0.4, 0.8, -0.17], 0.066, 0.056)), cor: casaco, k: 0.03, osso: o['mao' + l] },
    { f: elipse([s * 0.41, 0.785, -0.225], [0.058, 0.062, 0.066]), cor: '#2a2f3d', k: 0.015, osso: o['mao' + l] },
    { f: cano([s * 0.1, 0.63, 0.04], [s * 0.15, 0.4, -0.12], 0.105, 0.086), cor: CALCA, k: 0.05, osso: o['coxa' + l] },
    { f: cano([s * 0.15, 0.4, -0.12], [s * PE, 0.21, -0.02], 0.084, 0.078), cor: (p) => (Math.abs(p[1] - 0.25) < 0.014 ? linear('#ffffff') : CALCA), k: 0.03, osso: o['canela' + l] },
    { f: cano([s * PE, 0.2, -0.015], [s * PE, 0.12, 0], 0.076, 0.07), cor: '#e9eef6', osso: o['pe' + l] },
    { f: elipse([s * PE, 0.095, -0.05], [0.066, 0.055, 0.135]), cor: '#e9eef6', k: 0.03, osso: o['pe' + l] }); }
  const m = juntar(escultura(partes, { min: [-0.52, 0.01, -0.36], max: [0.52, 1.6, 0.36], passo: 0.0245, ossos: OSSOS.length, chao: 0.02, mole: 0.026 }), ...[-1, 1].flatMap((s) => { const l = s < 0 ? 'E' : 'D', M = o['mao' + l]; return [prancha(s, o['pe' + l]), haste([s * 0.41, 0.86, -0.24], [s * 0.52, 0.12, 0.36], 0.013, '#d9e2ee', M), haste([s * 0.51, 0.19, 0.303], [s * 0.514, 0.165, 0.323], 0.05, '#2a2f3d', M)]; })); m.ossos = OSSOS; return m;
}
