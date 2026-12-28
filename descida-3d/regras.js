/* Descida 3D: as regras da descida, sem tela (ficha: FICHA.md). Medidas em metros e segundos.
   x = lado (direita positivo), dist = quanto já desceu. */
export const PADRAO = { vel: 14, largura: 10, espaco: 24, camera: 6, lateral: 7, boneco: 'pe' };
export const FAIXAS = { vel: [6, 26], largura: [6, 16], espaco: [14, 40], camera: [3, 12], lateral: [4, 14] };
export const RAIO = { boneco: 0.45, cone: 0.4, cubo: 0.7 };
const FOLGA = 0.35, PRIMEIRA = 40, SEM_BATER = 1.2;

// sorteio que se repete: a mesma semente dá a mesma pista
function sorteio(n) { let a = n >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

export function criarDescida(aj, semente) {
  return { dist: 0, x: 0, vx: 0, vel: aj.vel * 0.4, t: 0, livreAte: 0, batidas: 0, filas: [], sorte: sorteio(semente), semObstaculos: false };
}

/** Fileira i: a passagem livre e os obstáculos. A passagem fica ao alcance da anterior, e um obstáculo cai no caminho de quem não se mexe. */
export function fileira(d, aj, i) {
  while (d.filas.length <= i) {
    const n = d.filas.length, r = d.sorte, antes = n ? d.filas[n - 1].passagem : 0;
    const lim = aj.largura / 2 - RAIO.boneco, alcance = aj.lateral * (aj.espaco / aj.vel) * 0.6;
    const min = (t) => RAIO.boneco + RAIO[t] + FOLGA;
    // muda de lado quando dá; perto da borda, volta para dentro
    const lado = antes > lim * 0.5 ? -1 : antes < -lim * 0.5 ? 1 : r() < 0.5 ? -1 : 1;
    const passagem = Math.max(-lim, Math.min(lim, antes + lado * Math.min(alcance, 1.6 + r() * 3)));
    const itens = [];
    const por = (x, tipo) => { if (Math.abs(x) <= aj.largura / 2 && Math.abs(x - passagem) >= min(tipo) && itens.every((o) => Math.abs(o.x - x) > 1.5)) itens.push({ x, tipo }); };
    por(antes, 'cubo'); por(antes, 'cone');
    for (let k = 0; k < 3; k++) por((r() * 2 - 1) * aj.largura / 2, r() < 0.5 ? 'cone' : 'cubo');
    if (!itens.length) por(passagem > 0 ? passagem - min('cone') : passagem + min('cone'), 'cone');
    d.filas.push({ z: PRIMEIRA + n * aj.espaco, passagem, itens });
  }
  return d.filas[i];
}

/** Anda dt segundos com a direção dir (-1 a 1). Devolve o que aconteceu: 'bateu', 'borda'. */
export function passo(d, aj, dir, dt) {
  const eventos = [], antes = d.dist, xAntes = d.x;
  d.t += dt;
  d.vx += (dir * aj.lateral - d.vx) * (1 - Math.exp(-dt / 0.12));
  d.x += d.vx * dt;
  const lim = aj.largura / 2 - RAIO.boneco;
  let alvo = aj.vel;
  if (Math.abs(d.x) >= lim) { d.x = Math.sign(d.x) * lim; d.vx = 0; alvo *= 0.7; eventos.push('borda'); }
  d.vel += (alvo - d.vel) * (1 - Math.exp(-dt / 0.8));
  d.dist += d.vel * dt;
  if (!d.semObstaculos && d.t >= d.livreAte) {
    const i0 = Math.max(0, Math.floor((antes - PRIMEIRA) / aj.espaco)), i1 = Math.ceil((d.dist + 2 - PRIMEIRA) / aj.espaco);
    procura: for (let i = i0; i <= i1; i++) for (const o of fileira(d, aj, i).itens) {
      const r = RAIO.boneco + RAIO[o.tipo], z = d.filas[i].z;
      if (z + r < antes || z - r > d.dist) continue;                       // passou longe, na descida
      const k = d.dist > antes ? Math.max(0, Math.min(1, (z - antes) / (d.dist - antes))) : 1;
      const x = xAntes + (d.x - xAntes) * k, dz = z - (antes + (d.dist - antes) * k);
      if ((x - o.x) ** 2 + dz * dz < r * r) { d.vel = aj.vel * 0.35; d.livreAte = d.t + SEM_BATER; d.batidas++; eventos.push('bateu'); break procura; }
    }
  }
  return eventos;
}

/** Mede os quadros: média por segundo, o pior 5 % e quantos passaram de 50 ms. */
export function medidor() {
  let ant = null, v = [];
  return {
    quadro(ms) { if (ant != null) v.push(ms - ant); ant = ms; if (v.length > 36000) v = v.slice(-18000); },
    parar() { ant = null; },
    zerar() { ant = null; v = []; },
    resumo(ultimos) {
      const a = ultimos ? v.slice(-ultimos) : v; if (!a.length) return { quadros: 0, pior: 0, engasgos: 0 };
      const o = [...a].sort((x, y) => x - y), soma = a.reduce((x, y) => x + y, 0);
      return { quadros: Math.round(1e4 * a.length / soma) / 10, pior: Math.round(o[Math.min(o.length - 1, Math.floor(o.length * 0.95))]), engasgos: Math.round(100 * a.filter((x) => x > 50).length / a.length) };
    }
  };
}

/** Dos que chegam a 30 quadros, o de mais leituras; se nenhum chega, o de mais quadros. Abaixo de 10 leituras não serve de controle. */
export function escolherModo(r) {
  const l = ['separada', 'separadaCPU', 'junto15', 'junto'].filter((k) => r[k] && r[k].leituras >= 10), bons = l.filter((k) => r[k].quadros >= 29.5);
  if (bons.length) return bons.reduce((a, k) => (r[k].leituras > r[a].leituras + 1 ? k : a));
  return l.length ? l.reduce((a, k) => (r[k].quadros > r[a].quadros ? k : a)) : 'junto15';
}
