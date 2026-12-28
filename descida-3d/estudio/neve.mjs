// As coisas da montanha com neve. As que são obstáculo têm o tamanho da regra (regras.js), igual às do sítio.
import { V, elipse, cano, caixa, ruido, linear, misto, escultura, juntar } from './sdf.mjs'; import { estrela as dourada, tronco as lenha } from './sitio.mjs';
const NEVE = linear('#ffffff'), AZULADA = linear('#c3daf4'), tosco = (f, q, a) => (p) => f(p) + a * ruido(p[0] * q, p[1] * q, p[2] * q);
const neve = (p, n) => misto(AZULADA, NEVE, 0.45 + 0.55 * (n ? n[1] : 0.5) + 0.12 * ruido(p[0] * 7, p[1] * 7, p[2] * 7));
const casca = (e, c) => (p) => misto(linear(e), linear(c), 0.5 + 0.35 * ruido(p[0] * 5, p[1] * 22, p[2] * 22) + 0.25 * ruido(p[0] * 2, p[1] * 5, p[2] * 5));
const nevada = (cor, quanto = 0.45) => (p, n) => (n[1] > quanto + 0.18 * ruido(p[0] * 5, p[1] * 5, p[2] * 5) ? neve(p, n) : typeof cor === 'function' ? cor(p, n) : linear(cor));
/** Boneco de neve: três bolas, cenoura, cachecol, balde. 0,4 de raio, 1,3 de altura. Olha para quem desce. */
export function boneco() {
  const f = (c, r) => tosco(elipse(c, [r, r * 0.94, r]), 5, 0.02), q = [{ f: f([0, 0.33, 0], 0.4), cor: neve }, { f: f([0, 0.78, 0], 0.27), cor: neve, k: 0.05 }, { f: f([0, 1.1, 0], 0.19), cor: neve, k: 0.03 }];
  q.push({ f: cano([0, 1.1, 0.17], [0.02, 1.09, 0.4], 0.045, 0.012), cor: '#ff7a1c' }, { f: (p) => Math.hypot(Math.hypot(p[0], p[2]) - 0.19, (p[1] - 0.95) * 1.1) - 0.06, cor: (p) => linear(Math.sin(Math.atan2(p[0], p[2]) * 9) > 0 ? '#e23a3a' : '#ffffff') }, { f: cano([0.12, 0.93, 0.2], [0.17, 0.66, 0.29], 0.055, 0.06), cor: (p) => linear(Math.sin(p[1] * 60) > 0 ? '#e23a3a' : '#ffffff'), k: 0.02 });
  q.push({ f: (p) => Math.max(Math.abs(p[1] - 1.33) - 0.1, (Math.hypot(p[0], p[2]) - 0.17 + (p[1] - 1.33) * 0.25) * 0.95), cor: '#2f6fd0' }, { f: (p) => Math.max(Math.abs(p[1] - 1.235) - 0.02, Math.hypot(p[0], p[2]) - 0.235), cor: '#2458a8' });
  for (const [x, y, z] of [[-0.075, 1.16, 0.17], [0.075, 1.16, 0.17], [0, 0.88, 0.25], [0, 0.75, 0.28], [0, 0.5, 0.4]]) q.push({ f: elipse([x, y, z], [0.032, 0.032, 0.028]), cor: '#1b1d24' }); for (const s of [-1, 1]) q.push({ f: cano([s * 0.22, 0.82, 0], [s * 0.52, 1.02, 0.05], 0.03, 0.02), cor: '#6b4527' });
  return escultura(q, { min: [-0.62, -0.12, -0.5], max: [0.62, 1.5, 0.5], passo: 0.05, chao: 0 });
}
/** Bloco de gelo: 1,26 x 1,2 x 1,12, com rachaduras claras e neve por cima. */
export function gelo() {
  const racha = (p) => Math.min(Math.abs(ruido(p[0] * 2.4, p[1] * 2.4, p[2] * 2.4)), Math.abs(ruido(p[0] * 3.1 + 7, p[1] * 3.1, p[2] * 3.1)) * 1.3), cor = (p, n) => { if (n[1] > 0.55 && p[1] > 0.95) return neve(p, n);
    const quina = Math.max(0, 1 - ([0.61 - Math.abs(p[0]), 1.12 - p[1], 0.54 - Math.abs(p[2])].sort((x, y) => x - y)[1]) / 0.11), c = misto(linear('#1f86cf'), linear('#8fdcfa'), 0.2 + p[1] * 0.4 + 0.45 * ruido(p[0] * 2, p[1] * 2, p[2] * 2)); return misto(c, linear('#eafaff'), racha(p) < 0.045 ? 0.75 : quina * 0.7); };
  return escultura([{ f: tosco(caixa([0, 0.56, 0], [0.61, 0.56, 0.54], 0.07), 2.2, 0.03), cor }, { f: tosco(elipse([0.05, 1.12, 0], [0.55, 0.12, 0.47]), 4, 0.03), cor: neve, k: 0.06 }], { min: [-0.75, -0.1, -0.7], max: [0.75, 1.4, 0.7], passo: 0.085, chao: 0 });
}
/** O tronco do sítio, com um cobertor de neve. */
export function tronco() {
  const m = lenha(), n = Math.min(m.pos.length, m.pos.length); for (let i = 0; i < n; i++) if (m.nor[i][1] > 0.15) { m.cor[i] = neve(m.pos[i], m.nor[i]); if (m.pos[i][1] > 0.25) m.pos[i] = V.add(m.pos[i], [0, 0.035 + 0.02 * ruido(m.pos[i][0] * 3, 0, 1), 0]); }
  return juntar(m, escultura([{ f: (p) => { const y = 0.02 * ruido(p[0] * 2, 0, 0); return Math.max(Math.hypot(p[1] + 0.12 - y, (p[2] - 0.26) * 0.8) - 0.24 - 0.04 * ruido(p[0] * 2.5, 1, 1), Math.abs(p[0]) - 5) * 0.8; }, cor: neve }], { min: [-5.15, -0.05, -0.1], max: [5.15, 0.3, 0.7], passo: 0.12, chao: 0 }));
}
/** Galho de pinheiro nevado que atravessa a pista: nada abaixo de VAO entre os dois troncos. */
export function galho(VAO) {
  const cas = casca('#4c3322', '#8d6a49'), eixo = (x) => VAO + 0.19 + 0.05 * Math.sin(x * 0.9 + 1), q = [{ f: (p) => Math.max(Math.hypot(p[1] - eixo(p[0]), p[2]) - 0.09, Math.abs(p[0]) - 5.35), cor: nevada(cas, 0.5) }];
  for (const s of [-1, 1]) { q.push({ f: cano([s * 5.5, -0.1, 0], [s * 5.42, 2.5, 0], 0.22, 0.13), cor: nevada(cas, 0.6), k: 0.12 }); for (const [y, r] of [[1.75, 1.05], [2.35, 0.8], [2.95, 0.5]]) q.push({ f: saia([s * 5.45, y, 0], r, r * 1.05), cor: nevada(agulha) }); }
  for (let x = -4.7, i = 0; x < 4.8; x += 0.62, i++) q.push({ f: tosco(elipse([x, eixo(x) + 0.16 + 0.03 * Math.sin(i * 2.4), 0.05 * Math.sin(i * 5)], [0.46, 0.17 + 0.04 * Math.sin(i * 1.7), 0.27]), 6, 0.03), cor: nevada(agulha, 0.1), k: 0.06, });
  return escultura(q, { min: [-6.6, -0.15, -1.1], max: [6.6, 4.1, 1.1], passo: 0.115, chao: 0 });
}
const agulha = (p) => misto(linear('#123c33'), linear('#2f7a57'), 0.5 + 0.4 * ruido(p[0] * 6, p[1] * 9, p[2] * 6));
/** Uma saia de pinheiro: cone de beira recortada. c = centro da base. */
function saia(c, r, h) { return (p) => { const x = p[0] - c[0], y = p[1] - c[1], z = p[2] - c[2], a = Math.atan2(x, z), R = Math.hypot(x, z), recorte = 1 + 0.13 * Math.sin(a * 7 + c[1] * 3) + 0.06 * Math.sin(a * 13), cai = 0.16 * r * (R / r) ** 2; return Math.max((R - r * recorte * Math.max(0, 1 - (y + cai) / h)) * 0.62, -(y + cai) - 0.02 * r) ; }; }
export function pinheiro(alto = 6.2, saias = 6, larg = 1.75, passo = 0.15) {
  const q = [{ f: cano([0, -0.4, 0], [0, 1.6, 0], 0.2, 0.15), cor: casca('#4c3322', '#8d6a49') }]; for (let i = 0; i < saias; i++) { const u = i / (saias - 1), r = larg * (1 - u * 0.74); q.push({ f: saia([0.05 * Math.sin(i * 2), 0.75 + (alto - 2) * u ** 0.92, 0], r, r * 0.95 + 0.55), cor: nevada(agulha, 0.42) }); }
  return escultura(q, { min: [-larg * 1.25, -0.5, -larg * 1.25], max: [larg * 1.25, alto + 0.6, larg * 1.25], passo, chao: 0, ao: 0.8 });
}
/** Montinho de neve com um pinheirinho saindo. */
export function moita() { return escultura([{ f: tosco(elipse([0, 0, 0], [1.05, 0.42, 0.7]), 2.5, 0.07), cor: neve }, { f: saia([0.25, 0.42, 0], 0.5, 0.6), cor: nevada(agulha) }, { f: saia([0.25, 0.75, 0], 0.36, 0.5), cor: nevada(agulha) }], { min: [-1.3, -0.3, -0.9], max: [1.3, 1.4, 0.9], passo: 0.1, chao: 0 }); }
export function pedra() { return escultura([{ f: tosco(tosco(elipse([0, 0.1, 0], [0.55, 0.38, 0.4]), 3, 0.1), 9, 0.02), cor: nevada((p) => misto(linear('#55617a'), linear('#8f9cb5'), 0.5 + 0.4 * ruido(p[0] * 9, p[1] * 9, p[2] * 9)), 0.4) }], { min: [-0.8, -0.3, -0.7], max: [0.8, 0.75, 0.7], passo: 0.1, chao: 0 }); }
/** Um lance de cerca, 2,5 de comprido, com neve em cima. */
export function cerca() {
  const cas = casca('#5f4228', '#a87d4e'), g = (p, n) => (n[1] > 0.6 ? neve(p, n) : cas([p[2], p[1], p[0]]));
  return escultura([{ f: tosco(caixa([0, 0.52, 0], [0.085, 0.62, 0.085], 0.03), 5, 0.012), cor: g }, { f: elipse([0, 1.16, 0], [0.13, 0.08, 0.13]), cor: neve, k: 0.03 }, ...[0.42, 0.88].flatMap((y, i) => [{ f: (p) => caixa([0.1, y, 0], [0.035, 0.06, 1.3], 0.02)([p[0], p[1] - 0.025 * Math.sin(p[2] * 1.2 + i * 2), p[2]]), cor: g }, { f: (p) => caixa([0.1, y + 0.085, 0], [0.055, 0.035, 1.29], 0.03)([p[0], p[1] - 0.025 * Math.sin(p[2] * 1.2 + i * 2) - 0.014 * Math.sin(p[2] * 9), p[2]]), cor: neve, k: 0.02 }])], { min: [-0.22, -0.2, -1.36], max: [0.28, 1.35, 1.36], passo: 0.09, chao: 0 });
}
/** Salto de neve: a face de cima é a rampa da regra. Listras azuis pintadas, como nas pistas. A crista fica em z = 0. */
export function rampa({ meia, comprida, alta }) {
  const plano = (z) => alta * (1 - z / comprida), f = (p) => { const h = plano(p[2]) + 0.05 * Math.max(0, Math.abs(p[0]) - meia + 0.2) / 0.2, lado = Math.abs(p[0]) - meia - 0.22 * Math.max(0, h - p[1]) - 0.03 * ruido(p[1] * 4, p[2] * 4, 1); return Math.max((p[1] - h) * 0.95, lado * 0.95, -p[2] - 0.12 * Math.max(0, alta - p[1]), p[2] - comprida - 0.1); };
  const cor = (p, n) => { const cima = n[1] > 0.8 && Math.abs(p[0]) < meia - 0.05; if (!cima) return misto(linear('#7fb0e2'), linear('#e8f4ff'), 0.35 + 0.5 * n[1] + 0.2 * ruido(p[0] * 5, p[1] * 7, p[2] * 5)); return Math.abs(Math.abs(p[0]) - meia + 0.22) < 0.07 || Math.abs((p[2] + Math.abs(p[0]) * 0.8) % 0.95 - 0.35) < 0.12 ? linear('#ff5a2c') : linear('#f7fbff'); };
  return escultura([{ f, cor }], { min: [-1.75, -0.12, -0.35], max: [1.75, 1.12, 3.2], passo: 0.085, chao: 0, ao: 0.6 });
}
export const estrela = dourada;
/** Cervo parado, olhando de lado, virado para +x. */
export function cervo() {
  const pelo = (p) => misto(linear(p[1] < 0.85 && Math.abs(p[0]) < 0.5 ? '#e8d3b4' : '#8d5a35'), linear('#c08a57'), 0.3 + 0.4 * ruido(p[0] * 5, p[1] * 5, p[2] * 5)), q = [{ f: elipse([0, 1.05, 0], [0.56, 0.27, 0.22]), cor: pelo }, { f: elipse([0.36, 1.1, 0], [0.26, 0.28, 0.2]), cor: pelo, k: 0.12 }, { f: cano([0.48, 1.2, 0], [0.72, 1.7, 0], 0.16, 0.1), cor: pelo, k: 0.12 }, { f: cano([0.72, 1.74, 0], [0.98, 1.66, 0], 0.11, 0.065), cor: pelo, k: 0.05 }, { f: elipse([1.03, 1.65, 0], [0.045, 0.045, 0.05]), cor: '#2a1c17', k: 0.01 }, { f: elipse([-0.56, 1.14, 0], [0.07, 0.12, 0.06]), cor: '#fff6e6', k: 0.04 }];
  for (const s of [-1, 1]) { for (const [x, d] of [[0.38, 0.03 * s], [-0.4, -0.05 * s]]) q.push({ f: cano([x, 0.92, s * 0.12], [x + d, 0.05, s * 0.12], 0.085, 0.045), cor: (p) => (p[1] < 0.1 ? linear('#2a1c17') : pelo(p)), k: 0.08 }); q.push({ f: cano([0.68, 1.8, s * 0.07], [0.6, 1.88, s * 0.2], 0.045, 0.025), cor: pelo, k: 0.03 }, { f: cano([0.7, 1.82, s * 0.05], [0.58, 2.12, s * 0.2], 0.035, 0.03), cor: '#d9c39c', k: 0.02 }, { f: cano([0.58, 2.12, s * 0.2], [0.66, 2.42, s * 0.3], 0.032, 0.02), cor: '#d9c39c', k: 0.02 }, { f: cano([0.6, 2.08, s * 0.18], [0.82, 2.26, s * 0.2], 0.03, 0.02), cor: '#d9c39c', k: 0.02 }); }
  return escultura(q, { min: [-0.75, -0.08, -0.42], max: [1.2, 2.55, 0.42], passo: 0.066, chao: 0 });
}
/** Cadeirinha do teleférico (o cabo passa em y = 0) e o poste que segura o cabo. */
export function cadeira() { const f = '#3a4152', v = '#e2432f'; return escultura([{ f: cano([0, 0.08, 0], [0, -1.7, 0.12], 0.05), cor: f }, { f: caixa([0, -2.1, 0.02], [0.85, 0.05, 0.28], 0.03), cor: v }, { f: caixa([0, -1.72, 0.3], [0.85, 0.34, 0.05], 0.03), cor: v }, ...[-0.8, 0.8].flatMap((x) => [{ f: cano([x, -1.4, 0.3], [x, -2.1, 0.02], 0.04), cor: f }, { f: cano([x, -2.1, -0.24], [x * 0.9, -2.55, -0.3], 0.035), cor: f }]), { f: cano([-0.85, -1.42, 0.3], [0.85, -1.42, 0.3], 0.05), cor: f }], { min: [-1, -2.7, -0.45], max: [1, 0.2, 0.5], passo: 0.09 }); }
export function poste() { return escultura([{ f: cano([0, -0.5, 0], [0, 7.3, 0], 0.2, 0.14), cor: nevada('#5d6a80', 0.7) }, { f: caixa([0, 7.15, 0], [1.5, 0.1, 0.12], 0.04), cor: nevada('#5d6a80', 0.6) }], { min: [-1.7, -0.6, -0.4], max: [1.7, 7.6, 0.4], passo: 0.15, chao: 0 }); }
/** Chalé de madeira com telhado nevado, só para a pintura do fundo. */
export function chale() {
  const mad = casca('#6b3f20', '#b0713c'), agua = (w, h, z, b, e) => (p) => { const y = p[1] - b; return Math.max(Math.abs(p[0]) * h / w + y - h, Math.abs(p[2]) - z, -(Math.abs(p[0]) * h / w + y - h) - e) * 0.75; }, s = [{ f: caixa([0, 1.7, 0], [4, 1.7, 3.6]), cor: (p) => misto(mad([p[0], p[1] * 0.4, p[2]]), linear('#3a2212'), Math.abs(p[1] % 0.55) < 0.06 ? 0.7 : 0) }, { f: (p) => Math.max(Math.abs(p[0]) * 0.72 + p[1] - 6.2, Math.abs(p[2]) - 3.6, 3 - p[1]) * 0.75, cor: mad }, { f: agua(5.6, 4, 4.8, 2.6, 0.75), cor: neve }];
  for (const [x, y] of [[-2.1, 1.7], [2.1, 1.7], [0, 4.1]]) s.push({ f: caixa([x, y, 3.6], [0.62, 0.7, 0.09]), cor: '#ffd873' }); s.push({ f: caixa([0, 1.1, 3.6], [0.55, 1.1, 0.1]), cor: '#7a2a20' }, { f: caixa([0, 2.95, 4], [4, 0.12, 0.5]), cor: mad }, { f: caixa([2.2, 5.8, -0.6], [0.45, 1.3, 0.45]), cor: nevada('#8f8a86', 0.6) }); return escultura(s, { min: [-6, -0.3, -5.2], max: [6, 7.6, 5.2], passo: 0.14, chao: 0 });
}
