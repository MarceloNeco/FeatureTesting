/* Descida 3D: as regras da descida, sem tela (ficha: FICHA.md). Medidas em metros e segundos.
   x = lado (direita positivo), dist = quanto já desceu. */
export const PADRAO = { vel: 14, largura: 10, espaco: 24, camera: 6, lateral: 7, boneco: 'pe' };
export const FAIXAS = { vel: [6, 26], largura: [6, 16], espaco: [14, 40], camera: [3, 12], lateral: [4, 14] };
export const RAIO = { boneco: 0.45, cone: 0.4, cubo: 0.7 };
const FOLGA = 0.35, PRIMEIRA = 40, SEM_BATER = 1.2;

// sorteio que se repete: a mesma semente dá a mesma pista
function sorteio(n) { let a = n >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/** partida = false: descida livre, sem fim, que a medição usa. partida = true: a camada 2 (FICHA-CAMADA-2.md). */
export function criarDescida(aj, semente, partida = false) {
  return { dist: 0, x: 0, vx: 0, vel: aj.vel * 0.4, t: 0, livreAte: 0, batidas: 0, filas: [], sorte: sorteio(semente), semObstaculos: false,
    partida, acabou: false, pontos: 0, sequencia: 0, melhorSequencia: 0, limpas: 0, estrelas: 0, proxima: 0 };
}
export const PARTIDA = 60;                       // segundos
const DIFICIL_EM = 750, PONTO = 10;              // metros até a dificuldade cheia; pontos de cada fileira limpa ou estrela
/** Quão difícil está, de 0 a 1. Depende da distância, e não do tempo: quem bate demora mais a chegar na parte difícil. */
const dificuldade = (d, dist) => (d.partida ? Math.min(1, dist / DIFICIL_EM) : 0);
export const velocidade = (d, aj) => aj.vel * (d.partida ? 0.85 + 0.5 * dificuldade(d, d.dist) : 1);
export const multiplicador = (sequencia) => Math.min(4, 1 + Math.floor(sequencia / 5));
/** Com a pista facilitada nos ajustes o recorde não vale. Boneco e câmera são livres. */
export const valeRecorde = (aj) => ['vel', 'largura', 'espaco', 'lateral'].every((k) => aj[k] === PADRAO[k]);

/** Fileira i: a passagem livre e os obstáculos. A passagem fica ao alcance da anterior, e um obstáculo cai no caminho de quem não se mexe. */
export function fileira(d, aj, i) {
  while (d.filas.length <= i) {
    const n = d.filas.length, r = d.sorte, ant = n ? d.filas[n - 1] : { passagem: 0, z: PRIMEIRA - aj.espaco }, antes = ant.passagem;
    const k = dificuldade(d, ant.z), espaco = n && d.partida ? aj.espaco * (1.1 - 0.2 * k) : aj.espaco, z = ant.z + espaco;
    const lim = aj.largura / 2 - RAIO.boneco, alcance = aj.lateral * (espaco / velocidade({ partida: d.partida, dist: z }, aj)) * 0.6;
    const folga = d.partida ? 0.9 - 0.25 * k : FOLGA, min = (t) => RAIO.boneco + RAIO[t] + folga;
    // muda de lado quando dá; perto da borda, volta para dentro
    const lado = antes > lim * 0.5 ? -1 : antes < -lim * 0.5 ? 1 : r() < 0.5 ? -1 : 1;
    const passagem = Math.max(-lim, Math.min(lim, antes + lado * Math.min(alcance, d.partida ? 2.1 + r() * 2.5 : 1.6 + r() * 3)));
    const itens = [], muro = d.partida && z > DIFICIL_EM / 2 && n % 4 === 0;
    const livre = (x, tipo) => Math.abs(x) <= aj.largura / 2 && Math.abs(x - passagem) >= min(tipo);
    const por = (x, tipo) => { if (livre(x, tipo) && itens.every((o) => Math.abs(o.x - x) > 1.5)) itens.push({ x, tipo }); };
    if (muro) {                                                          // de borda a borda, sem fresta: a única abertura é a passagem
      const meio = aj.largura / 2 - RAIO.cubo, blocos = Math.ceil(2 * meio / 1.45);
      for (let j = 0; j <= blocos; j++) { const x = -meio + 2 * meio * j / blocos; if (livre(x, 'cubo')) itens.push({ x, tipo: 'cubo' }); }
    }
    else {
      por(antes, 'cubo'); por(antes, 'cone');
      for (let j = d.partida ? 1 + Math.round(3 * k) : 3; j > 0; j--) por((r() * 2 - 1) * aj.largura / 2, r() < 0.5 ? 'cone' : 'cubo');
    }
    if (!itens.length) por(passagem > 0 ? passagem - min('cone') : passagem + min('cone'), 'cone');
    d.filas.push({ z, passagem, itens, muro, estrela: d.partida && r() < 0.67 });
  }
  return d.filas[i];
}
/** A primeira fileira que ainda não ficou para trás do ponto z. */
export function primeiraDesde(d, aj, z) { let i = Math.max(0, Math.floor((z - PRIMEIRA) / (aj.espaco * 1.1))); while (fileira(d, aj, i).z < z) i++; return i; }

/** Anda dt segundos com a direção dir (-1 a 1). Devolve o que aconteceu: 'bateu', 'borda' e, na partida, 'limpa', 'estrela', 'fim'. */
export function passo(d, aj, dir, dt) {
  if (d.acabou) return [];
  const eventos = [], antes = d.dist, xAntes = d.x;
  d.t += dt;
  d.vx += (dir * aj.lateral - d.vx) * (1 - Math.exp(-dt / 0.12));
  d.x += d.vx * dt;
  const lim = aj.largura / 2 - RAIO.boneco;
  let alvo = velocidade(d, aj);
  if (Math.abs(d.x) >= lim) { d.x = Math.sign(d.x) * lim; d.vx = 0; alvo *= 0.7; eventos.push('borda'); }
  d.vel += (alvo - d.vel) * (1 - Math.exp(-dt / 0.8));
  d.dist += d.vel * dt;
  const em = (z) => (d.dist > antes ? Math.max(0, Math.min(1, (z - antes) / (d.dist - antes))) : 1);   // em que ponto do quadro cruzou z
  if (!d.semObstaculos && d.t >= d.livreAte) {
    procura: for (let i = primeiraDesde(d, aj, antes - 2); fileira(d, aj, i).z <= d.dist + 2; i++) for (const o of d.filas[i].itens) {
      const r = RAIO.boneco + RAIO[o.tipo], z = d.filas[i].z;
      if (z + r < antes || z - r > d.dist) continue;                       // passou longe, na descida
      const k = em(z), x = xAntes + (d.x - xAntes) * k, dz = z - (antes + (d.dist - antes) * k);
      if ((x - o.x) ** 2 + dz * dz < r * r) { d.vel = aj.vel * 0.35; d.livreAte = d.t + SEM_BATER; d.batidas++; d.sequencia = 0; eventos.push('bateu'); break procura; }
    }
  }
  if (d.partida) pontuar(d, aj, eventos, antes, (z) => xAntes + (d.x - xAntes) * em(z));
  return eventos;
}
function pontuar(d, aj, eventos, antes, xEm) {
  const ganha = (e) => { d.pontos += PONTO * multiplicador(d.sequencia); eventos.push(e); };
  if (!d.semObstaculos) {
    for (let i = primeiraDesde(d, aj, antes); fileira(d, aj, i).z < d.dist; i++) {
      const f = d.filas[i]; if (f.estrela && d.t >= d.livreAte && Math.abs(xEm(f.z) - f.passagem) < 0.9) { f.estrela = false; d.estrelas++; ganha('estrela'); }
    }
    // na proteção depois da batida nada conta, e ela dura mais do que sair da fileira batida; a fileira só conta depois que o boneco saiu inteiro dela
    for (; fileira(d, aj, d.proxima).z < d.dist - 1.2; d.proxima++) {
      if (d.t < d.livreAte) continue;
      ganha('limpa'); d.limpas++; d.sequencia++; d.melhorSequencia = Math.max(d.melhorSequencia, d.sequencia);
    }
  }
  if (d.t >= PARTIDA) { d.acabou = true; eventos.push('fim'); }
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
