/* Descida 3D: a porta única dos comandos (FICHA-CAMADA-4.md, RN-40). O jogo só conhece comandos(); não olha a câmera.
   Uma fonte devolve { dir (-1 a 1), pulando, agachado, arremessos (quantos até agora), lado, vendo, motivo, ultimoVisto (ms) }.
   Hoje a fonte é o corpo lido neste aparelho; amanhã podem ser esses mesmos números vindos de outro (usarFonte). Sem tela e sem câmera aqui. */
const ALTO = 0.35, ANTECIPA = 0.1, SALTO = 6, JANELA = 0.09, MEXE = 3.5;   // troncos acima do ombro; segundos à frente; graus que a antecipação pode somar; quanto muda em quantos segundos para valer como movimento
const VAZIA = { dir: 0, pulando: false, agachado: false, arremessos: 0, braco: false, lado: 1, vendo: false, motivo: '', ultimoVisto: 0 };

/** Agachar e pular, vistos pelos ombros e pelo quadril. Abaixar de qualquer jeito vale, dobrando o joelho ou o tronco. A altura de quem está em pé acompanha a pessoa
    o tempo todo (depressa para cima, devagar para baixo): dar um passo não estraga a régua, como estragava na da leitura.js. Devolve { agachado, pulando }. */
const DESCE = 0.2, DESCE_OMBRO = 0.24, ENCOLHE = 0.1, SOBE = 0.13, IMPULSO = 0.7;     // em troncos: quanto o quadril ou os ombros descem; quanto o corpo encolhe com os pés à vista; quanto sobe no pulo, e a que velocidade (por segundo)
const SOBE_REGUA = 0.35, DESCE_REGUA = 2.5, SEGURADO = 40, IMOVEL = 1.6, ESPERA = 6, SUMIU_BAIXO = 0.7, NO_AR = 0.9;   // segundos: a régua acompanhando para cima, para baixo e com a pessoa agachada; imóvel assim é a altura nova (ou ESPERA, se abaixou depressa); quem saiu da câmera descendo; pulo mais longo
function reguaDoCorpo(LIM) {
  const r = { agachado: false, pulando: false }; let em = null, tAnt = 0, T = 0, historia = [], some = -9, largura = 0, corpo0 = 0, mexeu = 0, oMexeu = 0, emPe = 0, depressa = false, larguraEmPe = 0, subiu = -9;
  return (corpo) => {
    const l = corpo.pontos, t = corpo.t, ve = (i) => l[i].visibility === undefined || l[i].visibility >= LIM.visivel;
    if (!l || !ve(11) || !ve(12)) {                                         // sumiu: se vinha descendo depressa, agachou para fora da câmera
      const h = historia[historia.length - 1]; r.pulando = false;
      if (r.agachado && t - tAnt > SUMIU_BAIXO) r.agachado = false; else if (h && h.d > 0.3 && h.vel > 1.5 && t - tAnt < 0.3 && some !== tAnt) { some = tAnt; r.agachado = true; }
      return r;
    }
    const dt = Math.min(0.25, t - tAnt), o = (l[11].y + l[12].y) / 2, temQuadril = ve(23) && ve(24), q = (l[23].y + l[24].y) / 2, tronco = q - o, ombros = Math.abs(l[11].x - l[12].x); if (t - tAnt > 1) em = null; tAnt = t;                                  // ficou fora mais de um segundo: a régua recomeça
    if (!em) { if (!temQuadril || tronco < 0.07) return r; em = { o, q }; T = tronco; largura = larguraEmPe = ombros; mexeu = emPe = t; }
    const segue = (de, para, s) => de + (para - de) * (1 - Math.exp(-dt / s));
    // com os pés à vista: do ombro ao pé, medido em larguras de ombro. Andar não muda; agachar encolhe
    largura = segue(largura, ombros, 0.4); const pes = temQuadril && ve(27) && ve(28) && Math.max(l[27].y, l[28].y) < 0.99 && largura > 0.03, inteiro = pes ? ((l[27].y + l[28].y) / 2 - o) / largura : 0;
    const chegou = largura > larguraEmPe * 1.1;                             // ombros maiores que os de pé: veio para perto, não se abaixou
    const encolheu = !chegou && pes && corpo0 > 0 && (corpo0 - inteiro) * largura / T >= ENCOLHE;
    if (pes) corpo0 = corpo0 ? segue(corpo0, inteiro, inteiro > corpo0 ? 0.6 : encolheu ? SEGURADO : chegou ? 0.6 : 4) : inteiro;
    // inclinar para o lado também abaixa os ombros: esse tanto não conta
    const torto = 1 - Math.cos((corpo.valido ? corpo.ang : 0) * Math.PI / 180), dq = temQuadril ? (q - em.q) / T : 0, dom = (o - em.o) / T - torto, d = Math.max(dq / DESCE, dom / DESCE_OMBRO), alto = -Math.max(dq, dom);
    historia = historia.filter((h) => t - h.t < 0.3); const antes = historia.filter((h) => t - h.t >= 0.08).pop(), vel = antes ? (d - antes.d) / (t - antes.t) : 0, sobe = antes ? (alto - antes.alto) / (t - antes.t) : 0; historia.push({ t, d, vel, alto });
    // pulo: o corpo inteiro acima da altura em pé, subindo depressa
    if (!r.pulando && temQuadril && alto > SOBE && sobe > IMPULSO && t - subiu > 0.4) { r.pulando = true; subiu = t; } else if (r.pulando && (alto < SOBE * 0.4 || t - subiu > NO_AR)) r.pulando = false;
    // agachado
    if (d < 0.35) { emPe = t; larguraEmPe = largura; }
    if (Math.abs(o - oMexeu) > 0.08 * T) { oMexeu = o; mexeu = t; }          // pela posição, e não pela régua, que também anda
    const andou = pes && !encolheu, parou = !encolheu && t - mexeu > (r.agachado && depressa && !chegou ? ESPERA : IMOVEL);
    if (parou && r.agachado && temQuadril) { em = { o, q }; T = tronco; r.agachado = false; }          // esta é a altura nova, de uma vez
    else if (andou || parou || r.pulando) r.agachado = false;
    else if (d > 1 || (d > 0.6 && d + Math.min(4, vel) * ANTECIPA > 1)) { if (!r.agachado) depressa = t - emPe < 0.7; r.agachado = true; } else if (d < 0.45) r.agachado = false;
    if (!r.pulando) {
      const anda = (de, para) => segue(de, para, para < de || andou || parou ? SOBE_REGUA : r.agachado && (encolheu || (depressa && !chegou)) ? SEGURADO : DESCE_REGUA);
      em.o = anda(em.o, o); if (temQuadril) em.q = anda(em.q, q); if (!r.agachado && temQuadril && tronco > 0.07) T = segue(T, tronco, 1);
    }
    return r;
  };
}

/** Um braço no alto, para começar (RN-102): basta a mão passar do ombro ou o cotovelo chegar nele, de qualquer lado, mesmo com a mão fora da imagem ou mal vista. */
const VE_BRACO = 0.25;
function bracoNoAlto(l) {
  if (!l || l[11].visibility < 0.5 || l[12].visibility < 0.5) return false;
  const T = Math.max(Math.abs((l[23].y + l[24].y - l[11].y - l[12].y) / 2), 0.05), certo = (i) => l[i].visibility >= VE_BRACO || l[i].y < 0.02;
  return [[11, 13, 15], [12, 14, 16]].some(([o, c, p]) => (certo(p) && l[o].y - l[p].y > 0.2 * T) || (certo(c) && l[o].y - l[c].y > 0.05 * T));
}

/** Do corpo lido (leitura.js) para a fonte. forma() = largura da imagem da câmera dividida pela altura.
    Passo para o lado (FICHA-CAMADA-12.md, RN-130 a 133): o meio do quadril, medido em troncos a partir do meio da imagem (dividir pelo tronco tira o efeito de chegar perto ou ir
    para longe), comparado com o lugar onde a pessoa vinha ficando. Esse lugar a acompanha devagar: quem deu um passo e ficou lá passa a ter o centro ali. */
const PARADO = 0.2, PASSO = 0.7, CASA = 4, VOLTOU = 1;                      // troncos que ainda são balanço de quem está parado; troncos para a direção total; segundos para o lugar novo virar o centro; fora da câmera mais que isto, o centro recomeça
export function leitorDeCorpo(corpo, LIM, forma) {
  const r = { ...VAZIA, passo: 0 }; let tAnt = null, historia = [], solto = false, casa = null, Tp = 0, tPasso = 0; const regua = reguaDoCorpo(LIM); let lida = null;
  return () => {
    if (corpo.t !== lida) { lida = corpo.t; const c = regua(corpo); r.agachado = c.agachado; r.pulando = c.pulando; } r.vendo = corpo.valido; r.motivo = corpo.motivo; r.ultimoVisto = corpo.ultimoVisto * 1000;
    r.braco = bracoNoAlto(corpo.pontos);
    if (!corpo.valido || !corpo.pontos) { if (!(corpo.t - tPasso < LIM.segura)) r.passo = 0; r.dir = Math.max(-1, Math.min(1, corpo.dir + r.passo)); tAnt = null; historia = []; return r; }   // leitura perdida: o passo segura o mesmo tempo que a inclinação
    if (corpo.t === tAnt) return r;                                       // a mesma leitura de antes
    tAnt = corpo.t;
    // direção: quando o tronco está se mexendo de verdade (e não só tremendo), vale a leitura crua, mais um pouco do caminho que ele já está fazendo
    const antes = historia.filter((h) => corpo.t - h.t >= JANELA - 0.005).pop() || historia[0], mudou = antes ? corpo.angCru - antes.a : 0, vel = antes ? mudou / Math.max(0.02, corpo.t - antes.t) : 0;
    historia.push({ t: corpo.t, a: corpo.angCru }); historia = historia.filter((h) => corpo.t - h.t < 0.3);
    const cru = corpo.angCru - corpo.ang0; let a = corpo.ang - corpo.ang0;
    if (Math.abs(mudou) > MEXE) { a = cru + Math.max(-SALTO, Math.min(SALTO, vel * ANTECIPA)); if (a * cru <= 0) a = 0; }   // antecipar nunca troca de lado
    const m = Math.abs(a); r.dir = m <= LIM.folga ? 0 : Math.sign(a) * Math.min(1, (m - LIM.folga) / (LIM.cheio - LIM.folga));
    // passo para o lado: soma com a inclinação, sem passar do total
    const P = corpo.pontos, tronco = (P[23].y + P[24].y - P[11].y - P[12].y) / 2, dtp = Math.min(VOLTOU, corpo.t - tPasso), novo = casa === null || corpo.t - tPasso > VOLTOU; tPasso = corpo.t;   // o tempo de verdade entre as leituras: em aparelho lento o centro acompanha igual
    if (tronco > 0.03) {
      Tp = novo ? tronco : Tp + (tronco - Tp) * (1 - Math.exp(-dtp / 0.3)); const onde = (0.5 - (P[23].x + P[24].x) / 2) * (forma ? forma() : 0.75) / Tp;
      casa = novo ? onde : casa + (onde - casa) * (1 - Math.exp(-dtp / CASA)); const u = onde - casa, mu = Math.abs(u);
      r.passo = mu <= PARADO ? 0 : Math.sign(u) * Math.min(1, (mu - PARADO) / (PASSO - PARADO)); r.dir = Math.max(-1, Math.min(1, r.dir + r.passo));
    } else r.passo = 0;
    // arremesso: um braço sobe bem acima da linha dos ombros com o outro embaixo; para valer de novo, os dois têm que descer.
    // A linha dos ombros inclina com a pessoa: de braços abertos feito avião, os dois continuam em cima dela. Punho mal visto: vale o cotovelo; sem nenhum, não se sabe.
    const l = corpo.pontos, E = l[11], D = l[12], T = Math.max(0.01, (l[23].y + l[24].y - E.y - D.y) / 2), larg = E.x - D.x, caida = Math.abs(larg) > 0.02 ? (E.y - D.y) / larg : 0;
    const acima = (i, o) => Math.min(o.y + caida * (l[i].x - o.x), (E.y + D.y) / 2) - l[i].y, ve = (i) => l[i].visibility >= VE_BRACO + 0.05, alto = (punho, cotovelo, o) => (ve(punho) ? acima(punho, o) / T : ve(cotovelo) ? 2 * acima(cotovelo, o) / T : null), e = alto(15, 13, E), d = alto(16, 14, D);
    const embaixo = (v) => v !== null && v < 0.1;
    if (embaixo(e) && embaixo(d)) solto = true;
    else if (solto && (e > ALTO || d > ALTO)) { solto = false; if ((embaixo(e) || embaixo(d)) && !r.pulando) { r.arremessos++; r.lado = d > e ? 1 : -1; } }
    return r;
  };
}

let fonte = () => VAZIA;
export const usarFonte = (f) => { fonte = f || (() => VAZIA); };
let pulava = false, jogados = null;
export const zerarComandos = () => { pulava = false; jogados = null; };
/** Junta a fonte com o dedo e o teclado (guardados em J) num comando só para este quadro. */
export function comandos(J, ms) {
  const f = J.modo === 'dedo' ? VAZIA : fonte(ms), tecla = (J.teclas.ArrowRight ? 1 : 0) - (J.teclas.ArrowLeft ? 1 : 0);
  if (f.pulando && !pulava) J.puloAte = ms + 150; pulava = f.pulando;       // um pulo por pulo
  const veio = jogados != null && f.arremessos > jogados, joga = J.joga || veio; jogados = f.arremessos; J.joga = false;
  return { dir: tecla || (J.modo === 'dedo' ? J.dedo : f.dir), pulo: ms < J.puloAte, agacha: J.teclas.ArrowDown || ms < J.agachaAte || f.agachado, joga, lado: veio ? f.lado : 1, agil: J.modo !== 'dedo',
    vendo: J.modo === 'dedo' || f.vendo, motivo: f.motivo, sumiu: J.modo === 'dedo' || f.ultimoVisto === undefined ? 0 : (ms - f.ultimoVisto) / 1000 };
}
