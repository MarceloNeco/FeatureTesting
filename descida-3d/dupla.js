/* Descida 3D: o jogo de dois, cada um no seu aparelho (FICHA-CAMADA-7.md). Aqui moram a sala, o relógio comum e o movimento do outro entre um recado e outro.
   Só números passam por aqui, pelo mesmo cano da TV (canal.js), e só depois do toque em "Jogar de dois". */
import { abrirCanal, codigoNovo, apelido } from './canal.js'; import { TEMAS } from './temas.js';
const RITMO = 125, SUMIU = 5000, SALA = 30000, DEMORA = 5000, ACHA = 60000, ESPERA = 600000, LENTA = 300, LARGADA = 3600, G = 8 / 0.81;   // ms: entre dois "estou aqui"; o outro caiu, na descida e na sala; avisa que não achou; desiste de achar; sala esquecida fecha; rede lenta; até o "vai"
const num = (v, a, b) => typeof v === 'number' && v >= a && v <= b, int = (v, a, b) => num(v, a, b) && Number.isInteger(v), bit = (v) => v === 0 || v === 1;
const valeR = (m) => int(m.n, 0, 1e9) && num(m.h, 0, 1e13) && num(m.e, -1, 1e13) && num(m.d, 0, 1e7) && int(m.k, 0, 1e6) && int(m.q, 0, 1e6) && num(m.em, 0, 1e13) && int(m.g, 0, 1e9) && num(m.fd, -1, 1e5) && int(m.fp, -1, 1e7);
const valeA = (m) => int(m.n, 0, 1e9) && int(m.q, 1, 1e6) && num(m.h, 0, 61) && num(m.z, 0, 1e4) && num(m.x, -8, 8) && num(m.y, 0, 9) && num(m.v, 0, 60) && num(m.u, -30, 30) && num(m.w, -30, 30) && bit(m.g) && bit(m.c) && bit(m.o) && int(m.p, 0, 1e7) && int(m.l, 0, 999) && int(m.b, 0, 999)
  && int(m.j, 0, 999) && num(m.jh, 0, 61) && (m.jl === 1 || m.jl === -1) && num(m.jx, -8, 8) && bit(m.ja) && int(m.jf, 0, 500) && int(m.ji, 0, 65535);
const c2 = (v) => Math.round(v * 100) / 100 + 0;

/** O relógio do outro em relação ao meu: vale a amostra que foi e voltou mais depressa entre as últimas 20. */
export function relogio() {
  let l = [];
  return { amostra({ mandei, dele, espera, agora }) { const vai = agora - mandei - espera; if (vai < 0) return; l.push({ vai, ajuste: dele + vai / 2 - agora }); if (l.length > 20) l.shift(); },
    get quantas() { return l.length; }, get ajuste() { return l.length ? l.reduce((a, b) => (b.vai < a.vai ? b : a)).ajuste : 0; }, get idaEVolta() { const o = l.map((a) => a.vai).sort((a, b) => a - b); return o.length ? o[o.length >> 1] : 0; } };
}
/** O movimento do outro. recebe(m): um "estou aqui"; em(T, dt): onde ele está na hora T da partida. O erro de cada recado novo some aos poucos, sem salto. */
export function seguidor() {
  let m = null, visto = null, ultimo = -1; const r = { dist: 0, x: 0, y: 0, vel: 0, vx: 0, vy: 0, t: 0, noAr: false, agachado: false, livreAte: 0, batidas: 0, jogouEm: -9, jogouLado: 1, levouEm: -9, levadas: 0, esbarroes: 0, pontos: 0 };
  return {
    recebe(n) { if (n.h < ultimo) return; ultimo = n.h; m = n; },
    em(T, dt) {
      if (!m) return null; const p = Math.max(0, Math.min(0.8, T - m.h)), lado = Math.min(p, 0.22), dist = m.z + m.v * p, x = Math.max(-7.5, Math.min(7.5, m.x + m.u * lado)), y = m.o ? Math.max(0, m.y + m.w * p - G * p * p / 2) : m.y;
      if (!visto) visto = { ed: 0, ex: 0, ey: 0, m, dist, x, y };
      if (visto.m !== m) { visto.ed = visto.dist + r.vel * dt - dist; visto.ex = visto.x - x; visto.ey = visto.y - y; visto.m = m; }
      const some = (e, tempo, teto) => { const q = e * (1 - Math.exp(-dt / tempo)); return e - Math.sign(q) * Math.min(Math.abs(q), teto * dt); };
      visto.ed = some(visto.ed, 0.22, 22); visto.ex = some(visto.ex, 0.12, 14); visto.ey = some(visto.ey, 0.08, 20);
      visto.dist = r.dist = dist + visto.ed; visto.x = r.x = x + visto.ex; visto.y = r.y = Math.max(0, y + visto.ey);
      r.vel = m.v; r.vx = m.u; r.vy = m.o ? m.w - G * p : 0; r.t = T; r.noAr = r.y > 0.05 && !!m.o; r.agachado = !!m.g; r.livreAte = m.c ? T + 0.5 : 0; r.batidas = m.c; r.pontos = m.p; r.esbarroes = m.b;
      if (m.l > r.levadas) { r.levadas = m.l; r.levouEm = T; } if (m.j) { r.jogouEm = Math.min(T, m.jh); r.jogouLado = m.jl; } return r;
    }
  };
}
/** Quem ganhou, pelos números que os dois mandaram: [metros, pontos]. Até 1 m, decidem os pontos. */
export function decide(meu, dele) { const m = meu[0] - dele[0], p = meu[1] - dele[1], v = Math.abs(m) > 1 ? m : p; return v > 0 ? 'ganhou' : v < 0 ? 'perdeu' : 'empate'; }

/** Uma sala de dois. Sem código: convida. aoSaber: 'achou', 'demora', 'nao', 'cheia', 'versao', 'largada', 'saiu', 'esquecida'. */
export function criarSala({ codigo, versao, cenario }, aoSaber) {
  const dono = !codigo, de = apelido(), agora = () => performance.now(), R = relogio(); codigo = codigo || codigoNovo();
  let fase = 'procura', dele = null, inicio = agora(), ultimo = 0, oi = 0, n = 0, nA = 0, mandouR = 0, mandouA = 0, contas = '', eco = null, ligouEm = 0, recebidos = 0, primeiro = -1, maior = 0;
  let meuK = 0, deleK = 0, q = 0, largada = 0, salto = 0, semente = 0, seg = null, lances = 0, novos = [], fim = null, fimDele = null, mexeu = agora(), bateu = agora(), demorou = false;
  const canal = abrirCanal('dupla-' + codigo, (m) => {
    if (typeof m.de !== 'string' || m.de.length > 16 || m.de === de) return;
    if (dono && m.t === 'oi') {
      if (dele !== null && dele !== m.de) { canal.mandar({ t: 'cheia', de, para: m.de }); return; }
      canal.mandar({ t: 'ola', de, para: m.de, v: versao, s: cenario }); if (dele === null && m.v === versao) ligar(m.de); return;
    }
    if (!dono && fase === 'procura' && m.para === de) { if (m.t === 'cheia') { fechar(); aoSaber('cheia'); } else if (m.t === 'ola') { if (m.v !== versao) { fechar(); aoSaber('versao'); return; } S.cenario = Object.prototype.hasOwnProperty.call(TEMAS, m.s) ? m.s : 'sitio'; ligar(m.de); } return; }
    if (m.de !== dele || fase !== 'ligado') return;
    if (m.t === 'tchau') { foi(); return; }
    if (m.t === 'r' && valeR(m)) {
      ultimo = agora(); recebidos++; if (primeiro < 0) primeiro = m.n; maior = Math.max(maior, m.n); eco = { h: m.h, em: ultimo }; if (m.e >= 0) R.amostra({ mandei: m.e, dele: m.h, espera: m.d, agora: ultimo });
      deleK = m.k; if (m.fd >= 0 && m.q === q) fimDele = [m.fd, m.fp];
      if (!dono && m.q > q && meuK === m.q) largar(m.q, m.em - R.ajuste, m.g); largarSeDer();
    }
    if (m.t === 'a' && valeA(m) && m.q === q && seg) { ultimo = agora(); seg.recebe(m); if (m.j > lances) { lances = m.j; novos.push({ alvo: m.ja, x: m.jx, t: m.jh, lado: m.jl, fila: m.jf, itens: m.ji }); } }
  });
  function ligar(quem) { dele = quem; fase = 'ligado'; ligouEm = ultimo = mexeu = agora(); aoSaber('achou'); }
  function largar(qual, em, g) { q = qual; largada = em; salto = 0; semente = g; seg = seguidor(); lances = 0; novos = []; fim = fimDele = null; contas = ''; mexeu = agora(); aoSaber('largada'); }
  function largarSeDer() { if (dono && meuK === q + 1 && deleK === meuK) largar(meuK, agora() + LARGADA, Math.floor(Math.random() * 1e9)); }
  function foi() { if (fase !== 'ligado') return; fechar(); aoSaber('saiu'); }
  function mandaR() { const t = agora(); mandouR = t; canal.mandar({ t: 'r', de, n: n++, h: Math.round(t), e: eco ? eco.h : -1, d: eco ? Math.round(t - eco.em) : 0, k: meuK, q, em: dono ? Math.round(largada) : 0, g: semente, fd: fim ? fim[0] : -1, fp: fim ? fim[1] : -1 }); }
  const bate = setInterval(() => {
    const t = agora();
    if (fase === 'procura') { if (dono) { if (t - inicio > ESPERA) { fechar(); aoSaber('esquecida'); } } else if (t - inicio > ACHA) { fechar(); aoSaber('nao'); return; } else { if (!demorou && t - inicio > DEMORA) { demorou = true; aoSaber('demora'); } } if (!dono && t - oi > 700 && canal.pronto) { oi = t; canal.mandar({ t: 'oi', de, v: versao }); } return; }
    if (t - bateu > 2000) ultimo = t; bateu = t;                          // este aparelho é que estava parado: dá tempo de os recados voltarem
    if (t - ultimo > (S.correndo ? SUMIU : SALA)) { foi(); return; } if (!S.correndo && t - mexeu > ESPERA) { fechar(true); aoSaber('esquecida'); return; }
    if (t - mandouR >= (S.correndo ? 990 : 240)) mandaR();
  }, 60);
  function fechar(avisa) { if (avisa && canal.pronto) canal.mandar({ t: 'tchau', de }); fase = 'fim'; clearInterval(bate); canal.fechar(); }
  const S = {
    codigo, dono, cenario, get ligada() { return fase === 'ligado'; }, get semente() { return semente; }, get ms() { return Math.round(R.idaEVolta); }, get correndo() { return largada > 0 && !fim; },
    /** 'testando' (3 s), 'boa' ou 'lenta'. */
    get rede() { const passou = agora() - ligouEm; if (passou < 3000 || (R.quantas < 6 && passou < 5000)) return 'testando'; return R.quantas < 6 || R.idaEVolta > LENTA || recebidos / (maior - primeiro + 1) < 0.75 ? 'lenta' : 'boa'; },
    /** Estou pronto para a próxima partida (com o cenário já aberto), ou desisti dela. */
    pronto(sim) { meuK = sim ? q + 1 : 0; mexeu = agora(); if (sim) { largada = 0; fim = null; } mandaR(); largarSeDer(); }, get outroPronto() { return deleK === q + 1; },
    /** Segundos até o "vai" (negativo: já foi). null: esperando o outro. */
    faltam() { return largada && meuK === q ? (largada - salto - agora()) / 1000 : null; },
    rival(T, dt) { return fase === 'ligado' && seg ? seg.em(T, dt) : null; }, lancesNovos() { const l = novos; novos = []; return l; },
    /** O meu "estou aqui": no ritmo, ou na hora quando aconteceu algo que o outro precisa saber. */
    eu(d) {
      const t = agora(), u = d.duelo, l = u.lance, c = [u.lances, u.levadas, u.esbarroes].join(); if (fase !== 'ligado' || (t - mandouA < RITMO && (c === contas || t - mandouA < 40))) return; mandouA = t; contas = c;
      canal.mandar({ t: 'a', de, n: nA++, q, h: Math.min(60, c2(d.t)), z: c2(d.dist), x: c2(d.x), y: c2(d.y), v: c2(d.vel), u: c2(d.vx), w: c2(d.vy), g: d.agachado ? 1 : 0, c: d.t < d.livreAte && d.batidas ? 1 : 0, o: d.noAr ? 1 : 0, p: d.pontos, l: u.levadas, b: u.esbarroes,
        j: u.lances, jh: l ? c2(l.t) : 0, jl: l ? l.lado : 1, jx: l ? c2(l.x) : 0, ja: l ? l.alvo : 0, jf: l ? l.fila : 0, ji: l ? l.itens : 0 });
    },
    acabei(dist, pontos) { fim = [Math.round(dist * 10) / 10, pontos]; meuK = 0; mexeu = agora(); mandaR(); return fim; }, get fimDele() { return fimDele; }, get meuFim() { return fim; },
    /** Para os testes: pula para mais perto do fim. */
    adianta(ms) { salto += ms; }, sair() { fechar(true); }
  };
  return S;
}
