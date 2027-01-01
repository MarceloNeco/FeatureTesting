/** Esqueleto inventado (33 pontos, 0 a 1). e e d: quantos troncos cada punho está acima (+) ou abaixo (-) do ombro. */
export function corpoFalso(e = -0.8, d = -0.8) {
  const l = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, visibility: 1 })), p = (i, x, y) => { l[i] = { x, y, visibility: 1 }; };
  p(0, 0.5, 0.2); p(11, 0.6, 0.3); p(12, 0.4, 0.3); p(23, 0.57, 0.5); p(24, 0.43, 0.5); p(27, 0.56, 0.85); p(28, 0.44, 0.85);
  p(13, 0.63, 0.3 - 0.1 * e); p(14, 0.37, 0.3 - 0.1 * d); p(15, 0.65, 0.3 - 0.2 * e); p(16, 0.35, 0.3 - 0.2 * d);
  return l;
}
/** O mesmo corpo com um punho mal visto e no lugar errado (caído), como o leitor faz quando se perde. */
export function punhoPerdido(l, k) { const c = l.map((v) => ({ ...v })); c[k] = { x: c[k].x, y: 0.55, visibility: 0.2 }; return c; }
