/* Slide: o jogo fica com quem começou (FICHA-CAMADA-10.md, RN-99 e RN-100). Guarda onde e de que tamanho estava quem joga; leitura que pula para longe é de outra pessoa. Só números. */
const PULO = 0.7, CORRE = 1.6, MAIOR = 1.5, LIVRE = 2500, LADO = 1.4;     // em troncos: quanto pode andar entre duas leituras, mais isto por segundo; quanto o tamanho pode mudar; ms até o lugar ficar livre; quanto se vê para cada lado
/** A leitura.js recusa o quadril que passa da borda de baixo, mesmo visto com certeza: quem joga perto, ou agacha perto, sumia (RN-101).
    Só nesse caso ela recebe a pessoa menor, encostada em cima, o tanto que basta: os ângulos e as proporções não mudam (RN-113). */
const BORDA = 0.98;
export function afastar(l) { const q = Math.max(l[23].y, l[24].y), k = q > BORDA ? BORDA / q : 1; return k === 1 ? l : l.map((p) => ({ ...p, x: 0.5 + (p.x - 0.5) * k, y: p.y * k })); }
export function criarDono() {
  let d = null;                                                           // { x, y (meio do tronco, em alturas da imagem), T, t, forma }
  const vivo = (t) => d !== null && t - d.t <= LIVRE;
  return {
    /** l: os pontos da leitura (ou null); forma: largura / altura da imagem. Devolve os pontos, ou null se for outra pessoa. */
    confere(l, t, forma) {
      if (!l) return null;
      const m = (a, b, k) => (l[a][k] + l[b][k]) / 2, ox = m(11, 12, 'x') * forma, oy = m(11, 12, 'y'), qx = m(23, 24, 'x') * forma, qy = m(23, 24, 'y'), T = Math.hypot(ox - qx, oy - qy), x = (ox + qx) / 2, y = (oy + qy) / 2, visto = Math.min(l[11].visibility, l[12].visibility, l[23].visibility, l[24].visibility) >= 0.5;
      if (vivo(t)) {
        const folga = PULO + CORRE * Math.min(0.6, (t - d.t) / 1000), regua = Math.max(d.T, 0.05);
        if (Math.hypot(x - d.x, y - d.y) > folga * regua || (visto && T > d.T * MAIOR)) return null;   // ficar menor pode: agachou ou dobrou o corpo
      }
      if (visto) d = { x, y, T: vivo(t) ? Math.max(T, d.T * 0.96) : T, t, forma };
      return l;
    },
    /** A parte da imagem que interessa, de 0 a 1; null = tudo. */
    caixa(t) { if (!vivo(t)) return null; const w = LADO * d.T / d.forma, x = d.x / d.forma; return { x0: Math.max(0, x - w), x1: Math.min(1, x + w) }; },
    esquecer() { d = null; }
  };
}
