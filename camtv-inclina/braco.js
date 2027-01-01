/* Braço para cima: uma subida vale uma vez só, mesmo que o leitor perca o punho no meio.
   Mede a altura contra a linha dos ombros, que inclina junto com a pessoa; punho mal visto, vale o cotovelo.
   Ideia e fórmula do jogo Slide (descida-3d/comandos.js), onde o defeito foi achado. */
const EMBAIXO = 0.1;   // troncos acima da linha: abaixo disso o braço desceu de verdade

/** lim = { braco, visivel }. Devolve a função que recebe os pontos de cada leitura e diz se há um braço no alto. */
export function criarBraco(lim) {
  let noAlto = null;   // qual braço está no alto: 0, 1 ou nenhum
  return (l) => {
    if (!l) return noAlto !== null;
    const ve = (i) => l[i].visibility == null || l[i].visibility >= lim.visivel;
    if (![11, 12, 23, 24].every(ve)) return noAlto !== null;   // sem ver o tronco, fica valendo o que já se sabia
    const E = l[11], D = l[12], meio = (E.y + D.y) / 2, T = Math.max(0.01, (l[23].y + l[24].y) / 2 - meio);
    const larg = E.x - D.x, caida = Math.abs(larg) > 0.02 ? (E.y - D.y) / larg : 0;
    const acima = (i, o) => (Math.min(o.y + caida * (l[i].x - o.x), meio) - l[i].y) / T;
    const altura = ([o, cotovelo, punho]) => (ve(punho) ? acima(punho, l[o]) : ve(cotovelo) ? 2 * acima(cotovelo, l[o]) : null);   // null: não dá para saber
    const alturas = [[11, 13, 15], [12, 14, 16]].map(altura);
    if (noAlto === null) { const i = alturas.findIndex((a) => a !== null && a > lim.braco); if (i >= 0) noAlto = i; }
    else if (alturas[noAlto] !== null && alturas[noAlto] < EMBAIXO && !(alturas[1 - noAlto] > lim.braco)) noAlto = null;
    return noAlto !== null;
  };
}
