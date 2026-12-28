/* Descida 3D: a porta única dos comandos (FICHA-CAMADA-4.md, RN-40). O jogo só conhece comandos(); não olha a câmera.
   Uma fonte devolve { dir (-1 a 1), pulando, agachado, arremessos (quantos até agora), lado, vendo, motivo, ultimoVisto (ms) }.
   Hoje a fonte é o corpo lido neste aparelho; amanhã podem ser esses mesmos números vindos de outro (usarFonte). Sem tela e sem câmera aqui. */
const ALTO = 0.35, ANTECIPA = 0.1, SALTO = 6, JANELA = 0.09, MEXE = 3.5;   // troncos acima do ombro; segundos à frente; graus que a antecipação pode somar; quanto muda em quantos segundos para valer como movimento
const VAZIA = { dir: 0, pulando: false, agachado: false, arremessos: 0, lado: 1, vendo: false, motivo: '', ultimoVisto: 0 };

/** Agachar, visto pelos ombros e pelo quadril: abaixar de qualquer jeito vale, dobrando o joelho ou o tronco. A altura de quem está em pé acompanha a pessoa
    o tempo todo (depressa para cima, devagar para baixo): dar um passo não estraga a régua, como estragava. Devolve se está agachado. */
const DESCE = 0.2, DESCE_OMBRO = 0.24, SOBE_REGUA = 0.35, DESCE_REGUA = 2.5, SUMIU_BAIXO = 0.7, IMOVEL = 1.6, ENCOLHE = 0.1;
// troncos que o quadril ou os ombros descem; segundos para a régua acompanhar; quanto vale quem saiu da câmera descendo; imóvel esse tempo é a altura nova; troncos que o corpo encolhe, com os pés à vista
function reguaDeAgachar(LIM) {
  let em = null, tAnt = 0, T = 0, agachado = false, historia = [], some = -9, largura = 0, corpo0 = 0, mexeu = 0, dMexeu = 0;
  return (corpo) => {
    const l = corpo.pontos, t = corpo.t, ve = (i) => l[i].visibility === undefined || l[i].visibility >= LIM.visivel;
    if (!l || !ve(11) || !ve(12)) { const h = historia[historia.length - 1]; if (agachado && t - tAnt > SUMIU_BAIXO) agachado = false; else if (h && h.d > 0.1 && t - tAnt < 0.3 && some !== tAnt) { some = tAnt; agachado = true; } return agachado; }
    const dt = Math.min(0.25, t - tAnt), o = (l[11].y + l[12].y) / 2, temQuadril = ve(23) && ve(24), q = (l[23].y + l[24].y) / 2, tronco = q - o; tAnt = t;
    if (!em) { if (!temQuadril || tronco < 0.07) return false; em = { o, q }; T = tronco; largura = Math.hypot(l[11].x - l[12].x, 0); mexeu = t; }
    const segue = (de, para, s) => de + (para - de) * (1 - Math.exp(-dt / s)), anda = (de, para) => segue(de, para, para < de || andou || parou ? SOBE_REGUA : DESCE_REGUA);
    // com os pés à vista: do ombro ao pé, medido em larguras de ombro. Andar não muda; agachar encolhe
    largura = segue(largura, Math.abs(l[11].x - l[12].x), 0.4); const pes = temQuadril && ve(27) && ve(28) && Math.max(l[27].y, l[28].y) < 0.99 && largura > 0.03, inteiro = pes ? ((l[27].y + l[28].y) / 2 - o) / largura : 0;
    if (pes) corpo0 = corpo0 ? segue(corpo0, inteiro, inteiro > corpo0 ? 0.6 : 4) : inteiro;
    const andou = pes && (corpo0 - inteiro) * largura / T < ENCOLHE;
    // inclinar para o lado também abaixa os ombros: esse tanto não conta
    const torto = 1 - Math.cos((corpo.valido ? corpo.ang : 0) * Math.PI / 180), dq = temQuadril ? (q - em.q) / T : 0, dom = (o - em.o) / T - torto, d = Math.max(dq / DESCE, dom / DESCE_OMBRO);
    historia = historia.filter((h) => t - h.t < 0.3); const antes = historia.filter((h) => t - h.t >= 0.08).pop(), vel = antes ? (d - antes.d) / (t - antes.t) : 0; historia.push({ t, d });
    if (Math.abs(d - dMexeu) > 0.35) { dMexeu = d; mexeu = t; } const parou = t - mexeu > IMOVEL;
    if (andou || parou) agachado = false; else if (d > 1 || (d > 0.6 && d + Math.min(4, vel) * ANTECIPA > 1)) agachado = true; else if (d < 0.45) agachado = false;
    if (!corpo.pulando) { em.o = anda(em.o, o); if (temQuadril) em.q = anda(em.q, q); if (!agachado && temQuadril && tronco > 0.07) T = segue(T, tronco, 1); }
    return agachado;
  };
}

/** Do corpo lido (leitura.js) para a fonte. */
export function leitorDeCorpo(corpo, LIM) {
  const r = { ...VAZIA }; let tAnt = null, historia = [], solto = false; const baixou = reguaDeAgachar(LIM); let lida = null;
  return () => {
    r.pulando = corpo.pulando; if (corpo.t !== lida) { lida = corpo.t; r.agachado = baixou(corpo); } r.vendo = corpo.valido; r.motivo = corpo.motivo; r.ultimoVisto = corpo.ultimoVisto * 1000;
    if (!corpo.valido || !corpo.pontos) { r.dir = corpo.dir; tAnt = null; historia = []; return r; }
    if (corpo.t === tAnt) return r;                                       // a mesma leitura de antes
    tAnt = corpo.t;
    // direção: quando o tronco está se mexendo de verdade (e não só tremendo), vale a leitura crua, mais um pouco do caminho que ele já está fazendo
    const antes = historia.filter((h) => corpo.t - h.t >= JANELA - 0.005).pop() || historia[0], mudou = antes ? corpo.angCru - antes.a : 0, vel = antes ? mudou / Math.max(0.02, corpo.t - antes.t) : 0;
    historia.push({ t: corpo.t, a: corpo.angCru }); historia = historia.filter((h) => corpo.t - h.t < 0.3);
    const cru = corpo.angCru - corpo.ang0; let a = corpo.ang - corpo.ang0;
    if (Math.abs(mudou) > MEXE) { a = cru + Math.max(-SALTO, Math.min(SALTO, vel * ANTECIPA)); if (a * cru <= 0) a = 0; }   // antecipar nunca troca de lado
    const m = Math.abs(a); r.dir = m <= LIM.folga ? 0 : Math.sign(a) * Math.min(1, (m - LIM.folga) / (LIM.cheio - LIM.folga));
    // arremesso: um braço sobe bem acima da linha dos ombros com o outro embaixo; para valer de novo, os dois têm que descer.
    // A linha dos ombros inclina com a pessoa: de braços abertos feito avião, os dois continuam em cima dela. Punho mal visto: vale o cotovelo; sem nenhum, não se sabe.
    const l = corpo.pontos, E = l[11], D = l[12], T = Math.max(0.01, (l[23].y + l[24].y - E.y - D.y) / 2), larg = E.x - D.x, caida = Math.abs(larg) > 0.02 ? (E.y - D.y) / larg : 0;
    const acima = (i, o) => Math.min(o.y + caida * (l[i].x - o.x), (E.y + D.y) / 2) - l[i].y, ve = (i) => l[i].visibility >= LIM.visivel, alto = (punho, cotovelo, o) => (ve(punho) ? acima(punho, o) / T : ve(cotovelo) ? 2 * acima(cotovelo, o) / T : null), e = alto(15, 13, E), d = alto(16, 14, D);
    const embaixo = (v) => v !== null && v < 0.1;
    if (embaixo(e) && embaixo(d)) solto = true;
    else if (solto && (e > ALTO || d > ALTO)) { solto = false; if ((embaixo(e) || embaixo(d)) && !corpo.pulando) { r.arremessos++; r.lado = d > e ? 1 : -1; } }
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
