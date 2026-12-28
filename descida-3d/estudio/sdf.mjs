// Escultura por programa: formas que se fundem (campo de distância), viram malha lisa, com cor e sombra de canto já pintadas.
export const V = { sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], mul: (a, s) => [a[0] * s, a[1] * s, a[2] * s], len: (a) => Math.hypot(a[0], a[1], a[2]), norm: (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; } };
export const semente = (s) => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const h3 = (x, y, z) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1274126177); n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
export function ruido(x, y, z) {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), s = (t) => t * t * (3 - 2 * t), a = s(x - X), b = s(y - Y), c = s(z - Z), L = (p, q, t) => p + (q - p) * t;
  const f = (k) => L(L(h3(X, Y, Z + k), h3(X + 1, Y, Z + k), a), L(h3(X, Y + 1, Z + k), h3(X + 1, Y + 1, Z + k), a), b);
  return L(f(0), f(1), c) * 2 - 1;
}
export const linear = (hex) => [1, 3, 5].map((i) => { const c = parseInt(hex.slice(i, i + 2), 16) / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
export const misto = (a, b, t) => a.map((v, i) => v + (b[i] - v) * Math.max(0, Math.min(1, t)));
// formas
export const elipse = (c, r) => (p) => { const q = V.sub(p, c), k0 = Math.hypot(q[0] / r[0], q[1] / r[1], q[2] / r[2]), k1 = Math.hypot(q[0] / r[0] ** 2, q[1] / r[1] ** 2, q[2] / r[2] ** 2); return k1 ? k0 * (k0 - 1) / k1 : -Math.min(...r); };
export const cano = (a, b, ra, rb = ra) => { const ab = V.sub(b, a), l2 = ab[0] ** 2 + ab[1] ** 2 + ab[2] ** 2; return (p) => { const q = V.sub(p, a), t = Math.max(0, Math.min(1, (q[0] * ab[0] + q[1] * ab[1] + q[2] * ab[2]) / l2)); return Math.hypot(q[0] - ab[0] * t, q[1] - ab[1] * t, q[2] - ab[2] * t) - (ra + (rb - ra) * t); }; };
export const caixa = (c, m, r = 0) => (p) => { const q = [Math.abs(p[0] - c[0]) - m[0] + r, Math.abs(p[1] - c[1]) - m[1] + r, Math.abs(p[2] - c[2]) - m[2] + r]; return Math.hypot(Math.max(q[0], 0), Math.max(q[1], 0), Math.max(q[2], 0)) + Math.min(Math.max(...q), 0) - r; };
const suave = (a, b, k) => { if (k <= 0) return Math.min(a, b); const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k / 4; };
/** partes: [{ f, cor (hex, linear ou função), k (fusão com o que veio antes), osso, corta }] */
export function escultura(partes, { min, max, passo, ossos = 0, ao = 1, chao = null, detalhe = null, mole = 0.03 }) {
  const campo = (p) => { let d = 1e9; for (const s of partes) { const e = s.f(p); d = s.corta ? Math.max(d, -e) : suave(d, e, s.k || 0); } return d; };
  const n = [0, 1, 2].map((i) => Math.ceil((max[i] - min[i]) / passo) + 1), id = (i, j, k) => i + n[0] * (j + n[1] * k), g = new Float32Array(n[0] * n[1] * n[2]);
  for (let k = 0; k < n[2]; k++) for (let j = 0; j < n[1]; j++) for (let i = 0; i < n[0]; i++) g[id(i, j, k)] = campo([min[0] + i * passo, min[1] + j * passo, min[2] + k * passo]);
  const pos = [], idx = [], cel = new Int32Array(g.length).fill(-1);
  for (let k = 0; k < n[2] - 1; k++) for (let j = 0; j < n[1] - 1; j++) for (let i = 0; i < n[0] - 1; i++) {
    let sx = 0, sy = 0, sz = 0, c = 0;
    const v = (a, b, e) => g[id(i + a, j + b, k + e)];
    for (const [a, b] of ARESTAS) { const u = v(...a), w = v(...b); if (u < 0 !== w < 0) { const t = u / (u - w); sx += a[0] + (b[0] - a[0]) * t; sy += a[1] + (b[1] - a[1]) * t; sz += a[2] + (b[2] - a[2]) * t; c++; } }
    if (c) { cel[id(i, j, k)] = pos.length; pos.push([min[0] + (i + sx / c) * passo, min[1] + (j + sy / c) * passo, min[2] + (k + sz / c) * passo]); }
  }
  for (let k = 1; k < n[2] - 1; k++) for (let j = 1; j < n[1] - 1; j++) for (let i = 1; i < n[0] - 1; i++) {
    const a = g[id(i, j, k)] < 0;
    const q = (o, A, B, C, D) => { if (o === a) return; const f = [A, B, C, D].map((e) => cel[id(...e)]); if (a) idx.push(f[0], f[1], f[2], f[0], f[2], f[3]); else idx.push(f[0], f[2], f[1], f[0], f[3], f[2]); };
    q(g[id(i + 1, j, k)] < 0, [i, j - 1, k - 1], [i, j, k - 1], [i, j, k], [i, j - 1, k]);
    q(g[id(i, j + 1, k)] < 0, [i - 1, j, k - 1], [i - 1, j, k], [i, j, k], [i, j, k - 1]);
    q(g[id(i, j, k + 1)] < 0, [i - 1, j - 1, k], [i, j - 1, k], [i, j, k], [i - 1, j, k]);
  }
  const e = passo * 0.35, grad = (p) => V.norm([campo([p[0] + e, p[1], p[2]]) - campo([p[0] - e, p[1], p[2]]), campo([p[0], p[1] + e, p[2]]) - campo([p[0], p[1] - e, p[2]]), campo([p[0], p[1], p[2] + e]) - campo([p[0], p[1], p[2] - e])]);
  const nor = [], cor = [], oss = [], pes = [];
  for (let i = 0; i < pos.length; i++) {
    let p = pos[i], m = grad(p); p = V.sub(p, V.mul(m, Math.max(-passo, Math.min(passo, campo(p))))); m = grad(p);
    let perto = 1e9, dono = null; const dOsso = new Map();
    for (const s of partes) { if (s.corta) continue; const d = s.f(p); if (d < perto - 1e-6) { perto = d; dono = s; } if (ossos && d < (dOsso.get(s.osso) ?? 1e9)) dOsso.set(s.osso, d); }
    let c = typeof dono.cor === 'function' ? dono.cor(p, m) : typeof dono.cor === 'string' ? linear(dono.cor) : dono.cor;
    let o = 0; for (let j = 1; j <= 5; j++) { const h = passo * 2.2 * j; let d = campo(V.add(p, V.mul(m, h))); if (chao != null) d = Math.min(d, p[1] + m[1] * h - chao); o += Math.max(0, h - d) / h / 2 ** (j * 0.5); }
    c = V.mul(c, 1 - ao * Math.min(0.75, o * 0.42));
    if (detalhe) p = detalhe(p, m);
    pos[i] = p; nor.push(m); cor.push(c);
    if (ossos) { const t = [...dOsso].map(([b, d]) => [b, Math.exp(-(d - perto) / mole)]).sort((a, b) => b[1] - a[1]).slice(0, 4), soma = t.reduce((a, b) => a + b[1], 0); while (t.length < 4) t.push([0, 0]); oss.push(t.map((x) => x[0])); pes.push(t.map((x) => x[1] / soma)); }
  }
  return { pos, nor, cor, idx, oss, pes };
}
const ARESTAS = []; for (let a = 0; a < 8; a++) for (let b = 0; b < 3; b++) if (!(a >> b & 1)) { const f = (n) => [n & 1, n >> 1 & 1, n >> 2 & 1]; ARESTAS.push([f(a), f(a | 1 << b)]); }
export function juntar(...ms) { const r = { pos: [], nor: [], cor: [], idx: [], oss: [], pes: [] }; for (const m of ms) { const b = r.pos.length; r.pos.push(...m.pos); r.nor.push(...m.nor); r.cor.push(...m.cor); for (const i of m.idx) r.idx.push(i + b); r.oss.push(...m.oss); r.pes.push(...m.pes); } return r; }
/** Folhas: losangos espalhados sobre bolas, com a luz da bola (a copa parece fofa) e o miolo escuro. */
export function folhas(bolas, { n, tam, cores, seed = 1, baixo = null, abre = 0.5 }) {
  const r = semente(seed), m = { pos: [], nor: [], cor: [], idx: [], oss: [], pes: [] }, tot = bolas.reduce((a, b) => a + b.r ** 2, 0), centro = bolas.reduce((a, b) => V.add(a, V.mul(b.c, b.r ** 2 / tot)), [0, 0, 0]);
  const alto = Math.max(...bolas.map((b) => b.c[1] + b.r)), base = Math.min(...bolas.map((b) => b.c[1] - b.r));
  for (const b of bolas) for (let i = Math.round(n * b.r ** 2 / tot); i > 0; i--) {
    const u = r() * 2 - 1, a = r() * 6.2832, s = Math.sqrt(1 - u * u), d = [s * Math.cos(a), u, s * Math.sin(a)], p = V.add(b.c, V.mul(d, b.r * (0.86 + r() * 0.24)));
    if (bolas.some((o) => o !== b && V.len(V.sub(p, o.c)) < o.r * 0.8) || (baixo != null && p[1] < baixo)) continue;
    const nn = V.norm(V.add(V.mul(d, 0.65), V.mul(V.norm(V.sub(p, centro)), 0.5)));
    const g = V.norm([d[0] + (r() - 0.5) * abre * 2, d[1] - 0.45 + (r() - 0.5) * abre * 2, d[2] + (r() - 0.5) * abre * 2]);
    let l = V.norm([g[1] * d[2] - g[2] * d[1] + (r() - 0.5) * 0.5, g[2] * d[0] - g[0] * d[2] + (r() - 0.5) * 0.5, g[0] * d[1] - g[1] * d[0] + (r() - 0.5) * 0.5]);
    const t = tam * (0.7 + r() * 0.6), k = m.pos.length, alt = (p[1] - base) / (alto - base), c = misto(linear(cores[0]), misto(linear(cores[1]), linear(cores[2]), r()), 0.25 + alt * 0.75), cc = V.mul(c, 0.8 + r() * 0.35);
    m.pos.push(V.sub(p, V.mul(g, t * 0.5)), V.add(p, V.mul(l, t * 0.36)), V.add(p, V.mul(g, t * 0.6)), V.sub(p, V.mul(l, t * 0.36)));
    for (let j = 0; j < 4; j++) { m.nor.push(nn); m.cor.push(V.mul(cc, j === 0 ? 0.72 : j === 2 ? 1.12 : 1)); } m.idx.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  return m;
}
/** Grava tudo num arquivo só: um cabeçalho em texto e os números apertados. */
export function empacotar(modelos) {
  const partes = [], cab = {}; let onde = 0;
  const poe = (ta) => { const b = Buffer.from(ta.buffer, ta.byteOffset, ta.byteLength), f = (4 - b.length % 4) % 4, o = onde; partes.push(b, Buffer.alloc(f)); onde += b.length + f; return o; };
  for (const [nome, m] of Object.entries(modelos)) {
    const n = m.pos.length; if (n > 65535) throw new Error(nome + ' tem pontos demais'); const e = Math.max(...m.pos.flat().map(Math.abs));
    const P = new Int16Array(n * 3), N = new Int8Array(n * 3), C = new Uint8Array(n * 3);
    for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) { P[i * 3 + j] = Math.round(m.pos[i][j] / e * 32767); N[i * 3 + j] = Math.round(m.nor[i][j] * 127); C[i * 3 + j] = Math.round(Math.sqrt(Math.max(0, Math.min(1, m.cor[i][j]))) * 255); }
    cab[nome] = { n, i: m.idx.length, escala: e, pos: poe(P), nor: poe(N), cor: poe(C), idx: poe(new Uint16Array(m.idx)) };
    if (m.uv) cab[nome].uv = poe(new Uint16Array(m.uv.flat().map((v) => Math.round(Math.max(0, Math.min(1, v)) * 65535))));
    if (m.oss.length) { cab[nome].oss = poe(new Uint8Array(m.oss.flat())); cab[nome].pes = poe(new Uint8Array(m.pes.map((w) => { const q = w.map((x) => Math.round(x * 255)); q[0] += 255 - q.reduce((a, b) => a + b); return q; }).flat())); cab[nome].ossos = m.ossos; }
  }
  let t = Buffer.from(JSON.stringify(cab)); t = Buffer.concat([t, Buffer.alloc((4 - t.length % 4) % 4, 32)]); const l = Buffer.alloc(4); l.writeUInt32LE(t.length); return Buffer.concat([l, t, ...partes]);
}
