/* Slide: segue o corpo na imagem entre duas leituras, para aparelho em que cada leitura demora (FICHA-CAMADA-10.md). Só números; a imagem pequena não sai daqui.
   Guarda a foto do momento da leitura e, a cada quadro, procura os ombros e o quadril na foto nova. Quanto cada um andou é somado aos pontos da leitura. */
const LENTA = 130, VELHA = 1200, ALCANCE = 13, RUIM = 30, PARECE = 0.62;                  // ms: leitura que pede ajuda; idade máxima da leitura; pontos procurados para cada lado; diferença média que já não é a mesma pessoa; o achado tem que se destacar da vizinhança
/** Borra um pouco: estampa miúda não engana a comparação. */
export function borrar(g, W, H) {
  const a = new Uint8Array(g), b = new Uint8Array(g);
  for (let y = 0; y < H; y++) for (let x = 1, i = y * W + 1; x < W - 1; x++, i++) a[i] = (g[i - 1] + 2 * g[i] + g[i + 1]) >> 2;
  for (let y = 1; y < H - 1; y++) for (let x = 0, i = y * W; x < W; x++, i++) b[i] = (a[i - W] + 2 * a[i] + a[i + W]) >> 2;
  return b;
}
/** Onde o pedaço q (x, y, w, h: centro e metades) da foto A está na foto B, perto do palpite. Devolve o deslocamento, com fração, e a diferença média. */
function achar(A, B, W, H, q, px, py) {
  const x0 = Math.max(0, Math.round(q.x - q.w)), x1 = Math.min(W - 1, Math.round(q.x + q.w)), y0 = Math.max(0, Math.round(q.y - q.h)), y1 = Math.min(H - 1, Math.round(q.y + q.h)), L = 2 * ALCANCE + 1, notas = new Float32Array(L * L).fill(1e9);
  let melhor = 1e9, total = 0, quantas = 0, mi = ALCANCE, mj = ALCANCE; px = Math.round(px); py = Math.round(py);
  const provar = (i, j, salto) => {
    if (i < 0 || j < 0 || i >= L || j >= L || notas[j * L + i] < 1e8) return;
    const dx = px + i - ALCANCE, dy = py + j - ALCANCE; let soma = 0, n = 0;
    for (let y = y0; y <= y1; y += salto) { const yb = y + dy; if (yb < 0 || yb >= H) continue; for (let x = x0; x <= x1; x += salto) { const xb = x + dx; if (xb < 0 || xb >= W) continue; const d = A[y * W + x] - B[yb * W + xb]; soma += d < 0 ? -d : d; n++; } }
    if (n < 12 || n < (x1 - x0 + 1) * (y1 - y0 + 1) / (2 * salto * salto)) return 1e9;        // quase tudo fora da imagem
    return soma / n + 0.06 * (Math.abs(i - ALCANCE) + Math.abs(j - ALCANCE));   // empate: fica o mais perto
  };
  // primeiro de 2 em 2, olhando poucos pontos; depois, de perto, em volta dos dois melhores
  let a = null, b = null;
  for (let j = 1; j < L; j += 2) for (let i = 1; i < L; i += 2) { const v = provar(i, j, 3); if (!(v < 1e8)) continue; total += v; quantas++; if (!a || v < a.v) { if (a && Math.abs(a.i - i) + Math.abs(a.j - j) > 4) b = a; a = { i, j, v }; } else if ((!b || v < b.v) && Math.abs(a.i - i) + Math.abs(a.j - j) > 4) b = { i, j, v }; }
  for (const c of [a, b]) if (c) for (let j = c.j - 2; j <= c.j + 2; j++) for (let i = c.i - 2; i <= c.i + 2; i++) { const v = provar(i, j, 2); if (!(v < 1e8)) continue; notas[j * L + i] = v; if (v < melhor) { melhor = v; mi = i; mj = j; } }
  const fino = (a, b, c) => (a > 1e8 || c > 1e8 || a + c - 2 * b < 1e-3 ? 0 : Math.max(-0.5, Math.min(0.5, (a - c) / (2 * (a + c - 2 * b)))));
  const fx = mi > 0 && mi < L - 1 ? fino(notas[mj * L + mi - 1], melhor, notas[mj * L + mi + 1]) : 0, fy = mj > 0 && mj < L - 1 ? fino(notas[(mj - 1) * L + mi], melhor, notas[(mj + 1) * L + mi]) : 0;
  if (!quantas) return { dx: 0, dy: 0, nota: 99 };
  return { dx: px + mi - ALCANCE + fx, dy: py + mj - ALCANCE + fy, nota: melhor > 8 && melhor > PARECE * total / quantas ? 99 : melhor };
}
/** fotografar() devolve { g (cinza), W, H } do quadro de agora. pediu: a leitura começou neste quadro. chegou: a leitura ficou pronta. recusou: era outra pessoa. quadro: chegou imagem nova. */
export function criarSeguidor(fotografar) {
  let demora = 0, pedida = null, base = null, agora = null, rolo = [];      // rolo: as fotos desde que a leitura foi pedida
  const lento = () => demora > LENTA;
  function preparar(l, foto, t) {
    const { W, H } = foto, m = (a, b) => ({ x: (l[a].x + l[b].x) / 2 * W, y: (l[a].y + l[b].y) / 2 * H }), o = m(11, 12), q = m(23, 24), T = Math.hypot(o.x - q.x, o.y - q.y), larg = Math.max(T * 0.35, Math.abs(l[11].x - l[12].x) * W * 0.6);
    if (T < 6) return null;
    const po = { x: o.x + (q.x - o.x) * 0.12, y: o.y + (q.y - o.y) * 0.12, w: larg, h: T * 0.26 }, hq = T * 0.22, f = q.y > o.y ? Math.min(0.92, (H - 1 - hq * 0.7 - o.y) / (q.y - o.y)) : 0.92, pq = { x: o.x + (q.x - o.x) * f, y: o.y + (q.y - o.y) * f, w: larg * 0.9, h: hq };   // quadril fora da imagem: olha a barriga e calcula o resto
    if (f < 0.45) return null;
    return { l, t, W, H, o: { de: po, dx: 0, dy: 0, kx: 0, ky: 0 }, q: { de: pq, dx: 0, dy: 0, kx: 0, ky: 0 }, f, chave: foto, falhas: 0, perdido: false };
  }
  /** Um passo: compara com a foto-chave; andou 3 pontos, a foto de agora vira a chave (assim a inclinação do corpo não estraga a comparação). */
  function andar(foto) {
    if (!base || base.perdido || foto.W !== base.W || foto.H !== base.H) return;
    let longe = false; const novo = {};
    for (const n of ['o', 'q']) {
      const p = base[n], r = achar(base.chave.g, foto.g, base.W, base.H, { x: p.de.x + p.kx, y: p.de.y + p.ky, w: p.de.w, h: p.de.h }, p.dx - p.kx + (p.vx || 0), p.dy - p.ky + (p.vy || 0));
      if (r.nota > RUIM) { if (++base.falhas > 3) base.perdido = true; return; }      // borrou um quadro: tenta no próximo
      novo[n] = r; if (Math.hypot(r.dx, r.dy) > 3) longe = true;
    }
    base.falhas = 0;
    for (const n of ['o', 'q']) { const p = base[n], x = p.dx, y = p.dy; p.vx = (p.kx + novo[n].dx - x) * 0.5; p.vy = (p.ky + novo[n].dy - y) * 0.5; p.dx = p.kx + novo[n].dx; p.dy = p.ky + novo[n].dy; }
    if (longe) { base.chave = foto; for (const n of ['o', 'q']) { base[n].kx = base[n].dx; base[n].ky = base[n].dy; } }
  }
  function pontos() {
    const { W, H, l, f } = base, reta = (k) => ({ dx: base.o.dx + (base.q.dx - base.o.dx) * (k - 0.12) / (f - 0.12), dy: base.o.dy + (base.q.dy - base.o.dy) * (k - 0.12) / (f - 0.12) }), o = reta(0), q = reta(1);
    return l.map((p, i) => { const k = i < 23 ? o : i < 25 ? q : i < 27 ? { dx: q.dx / 2, dy: q.dy / 2 } : { dx: 0, dy: 0 }; return { ...p, x: p.x + k.dx / W, y: p.y + k.dy / H }; });
  }
  const tirar = (t) => { if (!agora || agora.t !== t) { agora = fotografar(); agora.t = t; if (rolo.push(agora) > 40) rolo.shift(); } return agora; };
  const conta = (t) => { const p = pedida; pedida = null; if (p) demora = demora ? demora + (t - p.t - demora) * 0.3 : t - p.t; return p; };
  return {
    lento, esquecer() { demora = 0; pedida = base = agora = null; rolo = []; },
    pediu(t) { pedida = { t, foto: lento() ? tirar(t) : null }; rolo = pedida.foto ? [pedida.foto] : []; },
    recusou(t) { conta(t); },
    chegou(l, t) {
      const p = conta(t); base = null; if (!l || !p || !p.foto) return l;
      base = preparar(l, p.foto, p.t); if (!base) return l;
      for (const f of rolo) if (f !== p.foto) andar(f);
      return base.perdido || base.falhas ? l : pontos();
    },
    quadro(t) {
      if (!lento()) { agora = base = null; return null; }
      andar(tirar(t)); return base && !base.perdido && !base.falhas && t - base.t <= VELHA ? pontos() : null;
    }
  };
}
/** A foto pequena, em cinza, do vídeo da câmera. */
export function fotoDoVideo(video) {
  const c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true });
  return () => {
    const k = 160 / Math.max(video.videoWidth, video.videoHeight, 1), W = Math.max(1, Math.round(video.videoWidth * k)), H = Math.max(1, Math.round(video.videoHeight * k)); if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
    x.drawImage(video, 0, 0, W, H); const d = x.getImageData(0, 0, W, H).data, g = new Uint8Array(W * H); for (let i = 0, j = 0; i < g.length; i++, j += 4) g[i] = (d[j] * 77 + d[j + 1] * 150 + d[j + 2] * 29) >> 8;
    return { g: borrar(g, W, H), W, H };
  };
}

