// A menina, já sentada (é a pose em que ela passa o jogo). Frente = -z; a câmera vê as costas.
import { V, elipse, cano, ruido, linear, misto, escultura } from './sdf.mjs';
export const OSSOS = [['quadril', -1, [0, 0.2, 0]], ['barriga', 0, [0, 0.36, 0.02]], ['peito', 1, [0, 0.54, 0.02]], ['cabeca', 2, [0, 0.82, 0]], ['rabo1', 3, [0, 1.13, 0.215]], ['rabo2', 4, [0, 0.96, 0.33]],
  ['bracoE', 2, [-0.18, 0.72, 0.01]], ['maoE', 6, [-0.35, 0.53, 0.01]], ['bracoD', 2, [0.18, 0.72, 0.01]], ['maoD', 8, [0.35, 0.53, 0.01]],
  ['coxaE', 0, [-0.12, 0.2, -0.06]], ['canelaE', 10, [-0.17, 0.36, -0.46]], ['coxaD', 0, [0.12, 0.2, -0.06]], ['canelaD', 12, [0.17, 0.36, -0.46]]].map(([nome, pai, em]) => ({ nome, pai, em }));
const o = Object.fromEntries(OSSOS.map((b, i) => [b.nome, i]));
const PELE = '#d6956a', CABELO = linear('#5a3119'), CLARO = linear('#94582c'), CAMISA = linear('#ffc928'), JEANS = linear('#3f6fb0'), TENIS = '#f4efe6';
const mecha = (p, c, n) => { const a = Math.atan2(p[0] - c[0], p[1] - c[1]); return Math.sin(a * n + ruido(p[0] * 9, p[1] * 9, p[2] * 9) * 1.5); };
const NO = [0, 1.12, 0.2];
const fio = (p) => misto(CABELO, CLARO, 0.3 + 0.35 * mecha(p, NO, 11) + 0.2 * ruido(p[0] * 30, p[1] * 8, p[2] * 30));
const fioRabo = (p) => misto(CABELO, CLARO, 0.3 + 0.4 * Math.sin(Math.atan2(p[0], p[2] - 0.32) * 6 + p[1] * 9));
const calo = (f, s, cor, x) => ({ f, cor, k: s, osso: x });
export function menina() {
  const dobra = (p) => 0.006 * Math.sin(p[1] * 34 + p[0] * 14 + ruido(p[0] * 6, p[1] * 6, p[2] * 6) * 4) * Math.max(0, 1 - Math.abs(p[1] - 0.36) / 0.16);
  const pano = (f) => (p) => f(p) + dobra(p), camisa = (p) => misto(CAMISA, linear('#f7a81c'), 0.45 - (p[1] - 0.3) * 1.1);
  const partes = [
    { f: elipse([0, 0.2, 0], [0.205, 0.15, 0.175]), cor: JEANS, osso: o.quadril },
    { f: pano(elipse([0, 0.37, 0.018], [0.204, 0.15, 0.172])), cor: camisa, k: 0.05, osso: o.barriga },
    { f: pano(elipse([0, 0.6, 0.012], [0.182, 0.19, 0.128])), cor: camisa, k: 0.09, osso: o.peito },
    { f: cano([0, 0.74, 0.01], [0, 0.88, 0], 0.062), cor: PELE, k: 0.03, osso: o.peito },
    // cabeça e rosto
    { f: elipse([0, 1.02, -0.012], [0.196, 0.205, 0.19]), cor: PELE, k: 0.02, osso: o.cabeca },
    { f: elipse([0, 0.99, -0.205], [0.024, 0.02, 0.024]), cor: '#cf8860', k: 0.02, osso: o.cabeca },
  ];
  for (const s of [-1, 1]) {
    const l = s < 0 ? 'E' : 'D';
    partes.push({ f: elipse([s * 0.198, 1.0, 0.0], [0.028, 0.045, 0.034]), cor: PELE, k: 0.01, osso: o.cabeca },
      { f: elipse([s * 0.075, 1.03, -0.187], [0.021, 0.029, 0.012]), cor: '#2a1710', osso: o.cabeca }, 
      // manga, braço, mão
      { f: cano([s * 0.145, 0.7, 0.01], [s * 0.262, 0.615, 0.01], 0.072, 0.082), cor: camisa, k: 0.05, osso: o['braco' + l] },
      { f: cano([s * 0.2, 0.69, 0.01], [s * 0.35, 0.53, 0.01], 0.046, 0.042), cor: PELE, osso: o['braco' + l] },
      { f: cano([s * 0.35, 0.53, 0.01], [s * 0.475, 0.37, 0.0], 0.042, 0.033), cor: PELE, k: 0.02, osso: o['mao' + l] },
      { f: elipse([s * 0.5, 0.325, 0.0], [0.043, 0.055, 0.036]), cor: PELE, k: 0.03, osso: o['mao' + l] },
      { f: cano([s * 0.485, 0.335, -0.02], [s * 0.465, 0.295, -0.045], 0.016), cor: PELE, k: 0.015, osso: o['mao' + l] },
      // short, perna, tênis
      { f: cano([s * 0.105, 0.2, -0.05], [s * 0.145, 0.285, -0.27], 0.112, 0.105), cor: (p) => misto(JEANS, linear('#86aede'), p[2] < -0.31 ? 0.8 : 0.1 + 0.2 * ruido(p[0] * 30, p[1] * 30, p[2] * 30)), k: 0.05, osso: o['coxa' + l] },
      { f: cano([s * 0.14, 0.275, -0.25], [s * 0.17, 0.355, -0.46], 0.075, 0.062), cor: PELE, osso: o['coxa' + l] },
      { f: cano([s * 0.17, 0.355, -0.46], [s * 0.185, 0.17, -0.77], 0.062, 0.043), cor: PELE, k: 0.02, osso: o['canela' + l] },
      { f: cano([s * 0.182, 0.205, -0.71], [s * 0.185, 0.155, -0.795], 0.053), cor: '#ffffff', osso: o['canela' + l] },
      { f: elipse([s * 0.19, 0.135, -0.86], [0.062, 0.058, 0.115]), cor: (p) => linear(p[1] < 0.108 ? '#ffffff' : p[2] < -0.93 ? '#fff3f6' : '#e8567e'), k: 0.03, osso: o['canela' + l] });
  }
  for (const s of [-1, 1]) partes.push({ f: cano([0, 0.93, -0.19], [s * 0.048, 0.946, -0.176], 0.009), cor: '#9c4238', osso: o.cabeca });   // sorriso
  // cabelo: capacete penteado para trás, com sulcos que correm para o elástico
  partes.push({ f: (p) => Math.max(elipse([0, 1.052, 0.018], [0.217, 0.214, 0.212])(p) + 0.005 * mecha(p, NO, 11), -0.075 - p[2] - Math.max(0, p[1] - 1.1) * 0.9 + Math.max(0, 1 - p[1]) * 0.6, 0.9 - p[1]), cor: fio, osso: o.cabeca },
    { f: cano([-0.13, 1.17, -0.135], [0.09, 1.19, -0.125], 0.05, 0.045), cor: fio, k: 0.06, osso: o.cabeca },
    { f: elipse([0, 1.12, 0.225], [0.056, 0.056, 0.034]), cor: '#ff5a86', osso: o.rabo1 },
    { f: (p) => cano([0, 1.12, 0.25], [0, 1.03, 0.335], 0.05, 0.075)(p) + 0.006 * Math.sin(Math.atan2(p[0], p[2] - 0.32) * 6 + p[1] * 9), cor: fioRabo, osso: o.rabo1 },
    { f: (p) => cano([0, 1.03, 0.335], [0, 0.84, 0.35], 0.075, 0.062)(p) + 0.007 * Math.sin(Math.atan2(p[0], p[2] - 0.32) * 6 + p[1] * 9), cor: fioRabo, k: 0.04, osso: o.rabo1 },
    { f: (p) => cano([0, 0.84, 0.35], [0.01, 0.67, 0.31], 0.062, 0.012)(p) + 0.005 * Math.sin(Math.atan2(p[0], p[2] - 0.32) * 6 + p[1] * 9), cor: fioRabo, k: 0.04, osso: o.rabo2 });
  const m = escultura(partes, { min: [-0.6, 0, -1.02], max: [0.6, 1.32, 0.46], passo: 0.024, ossos: OSSOS.length, chao: 0.04, mole: 0.028 }); m.ossos = OSSOS; return m;
}
/** O papelão: caixa aberta, com vincos, borda ondulada e a frente levantada. Folha fina: malha direta, não escultura. */
export function papelao() {
  const NX = 18, NZ = 26, m = { pos: [], nor: [], cor: [], idx: [], oss: [], pes: [] }, W = 0.48, F = 0.68, GROSSO = 0.026;
  const alto = (x, z) => 0.055 + 0.008 * Math.sin(x * 6 + 1) * Math.sin(z * 4) + (z < -0.46 ? (-0.46 - z) * 0.6 : 0) + Math.max(0, Math.abs(x) - 0.36) * 0.35 * Math.max(0, z + 0.1);
  const onde = (i, j) => { const u = i / NX * 2 - 1, w = j / NZ * 2 - 1; return [u * (W + 0.012 * ruido(w * 5, 1, 1)), w * F + 0.02 * ruido(u * 4, w < 0 ? 5 : 9, 1) * Math.abs(w) - 0.02]; };
  const cor = (x, z) => { const c = misto(linear('#b98249'), linear('#dcae70'), 0.5 + 0.4 * ruido(x * 6, 1, z * 6)); return V.mul(c, Math.abs(z - 0.2) < 0.03 || Math.abs(z + 0.46) < 0.03 ? 0.72 : 1); };
  const ponto = (p, n, c) => { m.pos.push(p); m.nor.push(V.norm(n)); m.cor.push(c); return m.pos.length - 1; };
  for (const lado of [1, -1]) { const b = m.pos.length;
    for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) { const [x, z] = onde(i, j), e = 0.01; ponto([x, alto(x, z) - (lado < 0 ? GROSSO : 0), z], [-(alto(x + e, z) - alto(x - e, z)) / (2 * e) * lado, lado, -(alto(x, z + e) - alto(x, z - e)) / (2 * e) * lado], V.mul(cor(x, z), lado < 0 ? 0.6 : 1)); }
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const q = b + j * (NX + 1) + i, k = [q, q + NX + 1, q + 1, q + 1, q + NX + 1, q + NX + 2]; m.idx.push(...(lado > 0 ? k : k.reverse())); } }
  const volta = []; for (let i = 0; i < NX; i++) volta.push([i, 0, i + 1, 0, 0, -1], [i + 1, NZ, i, NZ, 0, 1]); for (let j = 0; j < NZ; j++) volta.push([0, j + 1, 0, j, -1, 0], [NX, j, NX, j + 1, 1, 0]);
  for (const [a, b, c, d, nx, nz] of volta) { const p = onde(a, b), q = onde(c, d), k = [p, q].flatMap(([x, z]) => [ponto([x, alto(x, z), z], [nx, 0, nz], linear('#e2b87c')), ponto([x, alto(x, z) - GROSSO, z], [nx, 0, nz], linear('#8d5f30'))]); m.idx.push(k[0], k[2], k[1], k[1], k[2], k[3]); }
  return m;
}
