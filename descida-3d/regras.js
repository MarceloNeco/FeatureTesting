/* Descida 3D: as regras da descida, sem tela (ficha: FICHA.md). Medidas em metros e segundos.
   x = lado (direita positivo), y = altura dos pés, dist = quanto já desceu. */
export const PADRAO = { vel: 14, largura: 10, espaco: 24, camera: 6, lateral: 7 };
export const FAIXAS = { vel: [6, 26], largura: [6, 16], espaco: [14, 40], camera: [5, 12], lateral: [4, 14] };
export const RAIO = { boneco: 0.45, cone: 0.4, cubo: 0.7 };
const FOLGA = 0.35, PRIMEIRA = 40, SEM_BATER = 1.2;

// sorteio que se repete: a mesma semente dá a mesma pista
function sorteio(n) { let a = n >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/** partida = false: descida livre, sem fim, que a medição usa. partida = true: a camada 2 (FICHA-CAMADA-2.md). */
export function criarDescida(aj, semente, partida = false) {
  return { dist: 0, x: 0, vx: 0, vel: aj.vel * 0.4, t: 0, livreAte: 0, batidas: 0, filas: [], sorte: sorteio(semente), semObstaculos: false,
    partida, acabou: false, pontos: 0, sequencia: 0, melhorSequencia: 0, limpas: 0, estrelas: 0, proxima: 0,
    municao: partida ? TIROS : 0, tiros: [], quebras: [], jogouEm: -9, jogouLado: 1, y: 0, vy: 0, noAr: false, pousou: -9, agachado: false, agachaAte: 0, pendente: null, sacola: [], ultimo: null, gestos: { tronco: [0, 0], galho: [0, 0], rampa: [0, 0] } };
}
export const TIROS = 5;                          // coisas para jogar em cada partida (FICHA-CAMADA-4.md)
export const PARTIDA = 60;                       // segundos
const DIFICIL_EM = 750, PONTO = 10;              // metros até a dificuldade cheia; pontos de cada fileira limpa ou estrela
// Pulo de 0,9 s e 1 m. A rampa tem 3 m, larga da borda a 0,9 m do chão e lança por mais de 1 s.
const PULO = 0.9, G = 8 / (PULO * PULO), V_PULO = G * PULO / 2, V_RAMPA = 5.4;
export const RAMPA = { meia: 1.3, comprida: 3, alta: 0.9 };
export const VAO = 1.02;                                                  // altura livre debaixo do galho: só agachada cabe
const ALTO = { cone: 1.2, cubo: 1.2, tronco: 0.45, galho: 2.2 };          // acima disto, passa voando
const ATRASO = 0.15, ATRASO_GALHO = 0.25, SEGURA_AGACHADO = 0.6;                              // a câmera percebe o gesto um pouco depois
const AVISO = { tronco: 1, galho: 1.2 };                                  // segundos antes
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
    const folga = d.partida ? 0.9 - 0.25 * k : FOLGA, min = (t) => RAIO.boneco + RAIO[t] + (tipo === 'rampa' ? RAMPA.meia + 0.05 : folga);   // a rampa inteira fica livre
    // muda de lado quando dá; perto da borda, volta para dentro
    const lado = antes > lim * 0.5 ? -1 : antes < -lim * 0.5 ? 1 : r() < 0.5 ? -1 : 1;
    const tipo = d.partida ? sortearTipo(d, n, espaco / velocidade({ partida: true, dist: z }, aj)) : 'desvio', reto = tipo === 'tronco' || tipo === 'galho';
    let passagem = Math.max(-lim, Math.min(lim, antes + lado * Math.min(alcance, d.partida ? 2.1 + r() * 2.5 : 1.6 + r() * 3)));
    if (reto || ant.tipo === 'rampa') passagem = antes;                    // no tronco, no galho e na descida do voo, ninguém precisa mudar de lado
    if (tipo === 'rampa') passagem = Math.max(RAMPA.meia - aj.largura / 2, Math.min(aj.largura / 2 - RAMPA.meia, passagem));
    const itens = [], muro = d.partida && z > DIFICIL_EM / 2 && n % 6 === 5;
    const livre = (x, tipo) => Math.abs(x) <= aj.largura / 2 && Math.abs(x - passagem) >= min(tipo);
    const por = (x, tipo) => { if (livre(x, tipo) && itens.every((o) => Math.abs(o.x - x) > 1.5)) itens.push({ x, tipo }); };
    if (muro) {                                                          // de borda a borda, sem fresta: a única abertura é a passagem
      const meio = aj.largura / 2 - RAIO.cubo, blocos = Math.ceil(2 * meio / 1.45);
      for (let j = 0; j <= blocos; j++) { const x = -meio + 2 * meio * j / blocos; if (livre(x, 'cubo')) itens.push({ x, tipo: 'cubo' }); }
    }
    else if (!reto) {
      por(antes, 'cubo'); por(antes, 'cone');
      for (let j = d.partida ? 1 + Math.round(3 * k) : 3; j > 0; j--) por((r() * 2 - 1) * aj.largura / 2, r() < 0.5 ? 'cone' : 'cubo');
    }
    if (!itens.length && !reto) por(passagem > 0 ? passagem - min('cone') : passagem + min('cone'), 'cone');
    const estrelas = [], v = velocidade({ partida: d.partida, dist: z }, aj);
    if (tipo === 'rampa') for (const t of [0.35, 0.65, 0.95]) estrelas.push({ x: passagem, z: z + v * t, y: RAMPA.alta + V_RAMPA * t - G * t * t / 2 });
    else if (d.partida && r() < 0.67) estrelas.push({ x: passagem, z, y: tipo === 'tronco' ? 0.8 : 0 });
    d.filas.push({ z, passagem, itens, muro, tipo, estrelas });
  }
  return d.filas[i];
}
/** Três fileiras de aquecimento; depois, uma em cada três pede um gesto, em rodízio sorteado. */
function sortearTipo(d, n, seg) {
  if (n < 3 || n % 3) return 'desvio';
  if (!d.sacola.length) { const s = ['tronco', 'galho', 'rampa']; while (s.length) d.sacola.push(s.splice(Math.floor(d.sorte() * s.length), 1)[0]); }
  let tipo = d.sacola.pop();
  if (tipo === 'tronco' && d.ultimo === 'rampa' && 3 * seg < 1.7) tipo = 'galho';   // ainda estaria no ar: não daria para pular
  return (d.ultimo = tipo);
}
/** O próximo tronco ou galho: em quantos segundos chega, e se já é hora de avisar. */
export function proximoGesto(d, aj) {
  if (!d.partida || d.semObstaculos || d.acabou) return null;
  for (let i = primeiraDesde(d, aj, d.dist); fileira(d, aj, i).z < d.dist + 45; i++) {
    const { tipo, z } = d.filas[i]; if ((tipo !== 'tronco' && tipo !== 'galho') || d.filas[i].mirado) continue;
    const em = (z - d.dist) / Math.max(1, d.vel); return { i, tipo, em, avisar: em < AVISO[tipo] };
  }
  return null;
}
/** Altura do chão embaixo do boneco: zero, ou a subida da rampa. */
function piso(d, aj) {
  if (!d.partida || d.semObstaculos) return 0;
  const f = fileira(d, aj, primeiraDesde(d, aj, d.dist)), falta = f.z - d.dist;
  return f.tipo === 'rampa' && falta < RAMPA.comprida && Math.abs(d.x - f.passagem) < RAMPA.meia ? RAMPA.alta * (1 - falta / RAMPA.comprida) : 0;
}

/** A primeira fileira que ainda não ficou para trás do ponto z. */
export function primeiraDesde(d, aj, z) { let i = Math.max(0, Math.floor((z - PRIMEIRA) / (aj.espaco * 1.1))); while (fileira(d, aj, i).z < z) i++; return i; }

/** O primeiro obstáculo no caminho dela (perto demais não dá tempo): a fileira e o que quebra nela. No paredão, o bastante para passar. */
function alvoDoTiro(d, aj) {
  for (let i = primeiraDesde(d, aj, d.dist + 2.6); fileira(d, aj, i).z < d.dist + 45; i++) {
    const f = d.filas[i]; if (f.mirado || f.tipo === 'rampa') continue;
    if (f.tipo === 'tronco' || f.tipo === 'galho') return { f, itens: [], x: d.x };
    const vivos = f.itens.filter((o) => !o.mirado); if (!vivos.length) continue;
    const o = vivos.reduce((a, b) => (Math.abs(b.x - d.x) < Math.abs(a.x - d.x) ? b : a)); if (Math.abs(o.x - d.x) < 1.9) return { f, itens: f.muro ? vivos.filter((q) => Math.abs(q.x - o.x) < 2.3) : [o], x: o.x };
  }
  return null;
}
/** Arremesso: sai da mão dela e chega ao alvo antes dela. */
function arremessar(d, aj, eventos, gesto) {
  if (gesto.joga && d.municao > 0 && d.duelo && d.duelo.jogar(d, gesto.lado || 1)) { d.municao--; d.jogouEm = d.t; d.jogouLado = gesto.lado || 1; eventos.push('jogou'); }   // no jogo de dois, o outro é o primeiro alvo
  else if (gesto.joga && d.municao > 0 && !d.semObstaculos) {
    const a = alvoDoTiro(d, aj);
    if (a) {
      d.municao--; d.jogouEm = d.t; d.jogouLado = gesto.lado || 1; const reto = !a.itens.length; if (reto) a.f.mirado = true; for (const o of a.itens) o.mirado = true;
      d.tiros.push({ ...a, z: a.f.z, y: a.f.tipo === 'galho' ? VAO + 0.25 : reto ? 0.3 : 0.7, xDe: d.x + 0.35 * d.jogouLado, yDe: d.y + 1.1, t: d.t, dura: Math.min(0.45, 0.45 * (a.f.z - d.dist) / Math.max(6, d.vel)) }); eventos.push('jogou'); if (d.duelo) d.duelo.anotar(d, a.f, a.itens, d.jogouLado);
    }
  }
  d.tiros = d.tiros.filter((q) => {
    if (d.t < q.t + q.dura) return true; if (q.rival) return false;
    if (q.itens.length) for (const o of q.itens) o.quebrado = true; else q.f.quebrado = true;
    d.quebras.push({ tipo: q.itens.length ? q.itens[0].tipo : q.f.tipo, x: q.x, y: q.y, z: q.z, xs: q.itens.map((o) => o.x) }); ganhar(d, eventos, 'quebrou'); return false;
  });
}
function bater(d, aj, eventos) { d.vel = aj.vel * 0.35; d.livreAte = d.t + SEM_BATER; d.batidas++; d.sequencia = 0; d.pendente = null; eventos.push('bateu'); }
/** Anda dt segundos com a direção dir (-1 a 1) e o gesto { pulo, agacha }. Devolve o que aconteceu: 'bateu', 'borda' e, na partida,
    'pulou', 'rampa', 'gesto' (tronco ou galho vencido), 'jogou', 'quebrou', 'limpa', 'estrela', 'fim'. */
export function passo(d, aj, dir, dt, gesto = {}) {
  if (d.acabou) return [];
  const eventos = [], antes = d.dist, xAntes = d.x;
  d.t += dt;
  d.vx += (dir * aj.lateral - d.vx) * (1 - Math.exp(-dt / (gesto.agil ? 0.06 : 0.12)));   // com o corpo, a câmera já atrasa: o boneco responde mais depressa
  d.x += d.vx * dt;
  const lim = aj.largura / 2 - RAIO.boneco;
  let alvo = velocidade(d, aj) * (d.vacuo || 1);
  if (Math.abs(d.x) >= lim) { d.x = Math.sign(d.x) * lim; d.vx = 0; alvo *= 0.7; eventos.push('borda'); }
  d.vel += (alvo - d.vel) * (1 - Math.exp(-dt / 0.8));
  d.dist += d.vel * dt;
  const em = (z) => (d.dist > antes ? Math.max(0, Math.min(1, (z - antes) / (d.dist - antes))) : 1);   // em que ponto do quadro cruzou z
  if (d.partida) { mover(d, aj, eventos, antes, dt, gesto); arremessar(d, aj, eventos, gesto); }
  if (!d.semObstaculos && d.t >= d.livreAte) {
    procura: for (let i = primeiraDesde(d, aj, antes - 2); fileira(d, aj, i).z <= d.dist + 2; i++) for (const o of d.filas[i].itens) {
      if (o.quebrado) continue;
      const r = RAIO.boneco + RAIO[o.tipo], z = d.filas[i].z;
      if (z + r < antes || z - r > d.dist || d.y > ALTO[o.tipo]) continue;                       // passou longe, na descida
      const k = em(z), x = xAntes + (d.x - xAntes) * k, dz = z - (antes + (d.dist - antes) * k);
      if ((x - o.x) ** 2 + dz * dz < r * r) { bater(d, aj, eventos); break procura; }
    }
  }
  if (d.partida) pontuar(d, aj, eventos, antes, (z) => xAntes + (d.x - xAntes) * em(z));
  return eventos;
}
/** Altura: pulo, rampa, queda e agachamento. */
function mover(d, aj, eventos, antes, dt, gesto) {
  if (gesto.agacha) d.agachaAte = d.t + SEGURA_AGACHADO;
  d.agachado = d.t < d.agachaAte;
  if (gesto.pulo && !d.noAr) { d.noAr = true; d.vy = V_PULO; if (!gesto.agacha) { d.agachaAte = 0; d.agachado = false; } eventos.push('pulou'); }
  if (d.noAr) { d.y += d.vy * dt - G * dt * dt / 2; d.vy -= G * dt; }
  if (!d.semObstaculos) {
    const f = fileira(d, aj, primeiraDesde(d, aj, antes + 1e-9));
    if (f.tipo === 'rampa' && f.z <= d.dist) {
      const pega = Math.abs(d.x - f.passagem) < RAMPA.meia && d.y < RAMPA.alta + 0.6;
      if (d.t >= d.livreAte) d.gestos.rampa[1]++;
      if (pega) { d.noAr = true; d.y = Math.max(d.y, RAMPA.alta); d.vy = V_RAMPA; if (d.t >= d.livreAte) { d.gestos.rampa[0]++; ganhar(d, eventos, 'rampa', 3); } }
    }
  }
  const chao = piso(d, aj);
  if (!d.noAr || (d.vy <= 0 && d.y <= chao)) { if (d.noAr) d.pousou = d.t; d.noAr = false; d.vy = 0; d.y = chao; }
}
const ganhar = (d, eventos, e, vezes = 1) => { d.pontos += PONTO * vezes * multiplicador(d.sequencia); eventos.push(e); };
/** Tronco e galho vão de borda a borda: só o gesto passa. No tronco vale o pulo inteiro, do
    primeiro quadro ao pouso; quem se atrasou ou se adiantou um pouquinho ainda se salva. */
function barreiras(d, aj, eventos, antes) {
  const passou = (tipo) => (tipo === 'tronco' ? d.noAr || d.t - d.pousou < ATRASO : d.agachado || d.y > ALTO.galho);
  const venceu = (tipo) => { d.gestos[tipo][0]++; ganhar(d, eventos, 'gesto'); d.pendente = null; };
  if (d.pendente) {
    const { tipo, ate } = d.pendente;
    if (tipo === 'tronco' ? eventos.includes('pulou') : d.agachado) venceu(tipo); else if (d.t >= ate) bater(d, aj, eventos);
  }
  const f = fileira(d, aj, primeiraDesde(d, aj, antes + 1e-9));
  if ((f.tipo !== 'tronco' && f.tipo !== 'galho') || f.quebrado || f.z > d.dist || d.t < d.livreAte) return;
  d.gestos[f.tipo][1]++;
  if (passou(f.tipo)) venceu(f.tipo); else d.pendente = { tipo: f.tipo, ate: d.t + (f.tipo === 'galho' ? ATRASO_GALHO : ATRASO) };
}
function pontuar(d, aj, eventos, antes, xEm) {
  if (!d.semObstaculos) {
    barreiras(d, aj, eventos, antes);
    for (let i = primeiraDesde(d, aj, antes - 45); fileira(d, aj, i).z < d.dist; i++) for (const s of d.filas[i].estrelas) {
      if (s.z > antes && s.z <= d.dist && d.t >= d.livreAte && !d.pendente && Math.abs(xEm(s.z) - s.x) < 0.9 && Math.abs(d.y - s.y) < 0.9) { s.pega = true; d.estrelas++; ganhar(d, eventos, 'estrela'); }
    }
    // na proteção depois da batida nada conta, e ela dura mais do que sair da fileira batida; a fileira só conta depois que o boneco saiu inteiro dela
    for (; !d.pendente && fileira(d, aj, d.proxima).z < d.dist - 1.2; d.proxima++) {
      if (d.t < d.livreAte) continue;
      ganhar(d, eventos, 'limpa'); d.limpas++; d.sequencia++; d.melhorSequencia = Math.max(d.melhorSequencia, d.sequencia);
    }
  }
  if (d.t >= PARTIDA) { d.acabou = true; eventos.push('fim'); }
}

/** Mede os quadros: média por segundo, o pior 5 % e quantos passaram de 50 ms. */
export function medidor() {
  let ant = null, v = [], marca = 0;
  return {
    quadro(ms) { if (ant != null) v.push(ms - ant); ant = ms; if (v.length > 36000) { marca = Math.max(0, marca - v.length + 18000); v = v.slice(-18000); } },
    /** Começo de um trecho novo (o desenho mudou): recentes() só olha dali para a frente, e não opina com menos de 20 quadros. */
    marcar() { marca = v.length; },
    recentes() { const n = Math.min(60, v.length - marca); return n < 20 ? null : this.resumo(n); },
    parar() { ant = null; },
    zerar() { ant = null; v = []; marca = 0; },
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
