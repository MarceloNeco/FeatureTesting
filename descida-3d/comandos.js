/* Descida 3D: a porta única dos comandos (FICHA-CAMADA-4.md, RN-40). O jogo só conhece comandos(); não olha a câmera.
   Uma fonte devolve { dir (-1 a 1), pulando, agachado, arremessos (quantos até agora), lado, vendo, motivo, ultimoVisto (ms) }.
   Hoje a fonte é o corpo lido neste aparelho; amanhã podem ser esses mesmos números vindos de outro (usarFonte). Sem tela e sem câmera aqui. */
const ALTO = 0.35, ANTECIPA = 0.1, SALTO = 6;                              // troncos acima do ombro; segundos à frente; graus que a antecipação pode somar
const VAZIA = { dir: 0, pulando: false, agachado: false, arremessos: 0, lado: 1, vendo: false, motivo: '', ultimoVisto: 0 };

/** Do corpo lido (leitura.js) para a fonte. */
export function leitorDeCorpo(corpo, LIM) {
  const r = { ...VAZIA }; let tAnt = null, cruAnt = 0, solto = true;
  return () => {
    r.pulando = corpo.pulando; r.agachado = corpo.agachado; r.vendo = corpo.valido; r.motivo = corpo.motivo; r.ultimoVisto = corpo.ultimoVisto * 1000;
    if (!corpo.valido || !corpo.pontos) { r.dir = corpo.dir; tAnt = null; return r; }
    if (corpo.t === tAnt) return r;                                       // a mesma leitura de antes
    // direção: quando o tronco está se mexendo de verdade, vale a leitura crua, mais um pouco do caminho que ele já está fazendo
    const vel = tAnt == null ? 0 : (corpo.angCru - cruAnt) / Math.max(0.02, corpo.t - tAnt), mexe = Math.abs(vel) > 25;
    const a = (mexe ? corpo.angCru + Math.max(-SALTO, Math.min(SALTO, vel * ANTECIPA)) : corpo.ang) - corpo.ang0, m = Math.abs(a);
    r.dir = m <= LIM.folga ? 0 : Math.sign(a) * Math.min(1, (m - LIM.folga) / (LIM.cheio - LIM.folga)); tAnt = corpo.t; cruAnt = corpo.angCru;
    // arremesso: um punho sobe bem acima do ombro com o outro embaixo; para valer de novo, os dois têm que descer
    const l = corpo.pontos, ombro = (l[11].y + l[12].y) / 2, T = Math.max(0.01, (l[23].y + l[24].y) / 2 - ombro), alto = (i) => (l[i].visibility >= LIM.visivel ? (ombro - l[i].y) / T : -1), e = alto(15), d = alto(16);
    if (e < 0.1 && d < 0.1) solto = true;
    else if (solto && (e > ALTO || d > ALTO)) { solto = false; if (Math.min(e, d) < 0.1 && !corpo.pulando) { r.arremessos++; r.lado = d > e ? 1 : -1; } }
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
