/* Descida 3D: os jeitos de ler o corpo (ficha, RN-6). A regra que transforma pontos em inclinação é sempre a de leitura.js.
   junto    = no mesmo fio do desenho, todo quadro da câmera
   junto15  = no mesmo fio, até 15 vezes por segundo
   separada = noutra fila (worker): o desenho não espera a leitura
   separadaCPU = noutra fila e no processador: não disputa a placa de vídeo com o desenho
   desenho  = sem leitura, só para comparar */
import * as L from './leitura.js';
import { criarSeguidor, fotoDoVideo } from './rastro.js';
import { criarDono, afastar } from './dono.js';
const PULA = new Error('quadro pulado');
const BIB = new URL('../camtv-fase0/libs/mediapipe-1.5.0/', location.href).href;
const MODELO = new URL('../../kids/libs/mediapipe/pose_landmarker_lite.task', location.href).href;
// Quem joga (dono.js) e o movimento dele entre duas leituras (rastro.js).
const seguidor = criarSeguidor(fotoDoVideo(L.video)), dono = criarDono(), tela = document.createElement('canvas'), pincel = tela.getContext('2d', { willReadFrequently: true });
const forma = () => L.video.videoWidth / Math.max(1, L.video.videoHeight);
let pedida = 0, seguiu = 0;
/** O que o leitor vê: só a parte em volta de quem joga, e menor quando o aparelho é lento. */
function olhos(v, t) {
  const c = dono.caixa(t), k = seguidor.lento() ? Math.min(1, 320 / Math.max(v.videoWidth, v.videoHeight)) : 1; if (!c && k === 1) return v;
  const W = Math.round(v.videoWidth * k), H = Math.round(v.videoHeight * k), a = c ? c.x0 : 0, l = c ? c.x1 - c.x0 : 1; if (tela.width !== W || tela.height !== H) { tela.width = W; tela.height = H; }
  pincel.fillStyle = '#000'; pincel.fillRect(0, 0, W, H); pincel.drawImage(v, a * v.videoWidth, 0, l * v.videoWidth, v.videoHeight, a * W, 0, l * W, H); return tela;
}
const primeiro = (r) => (r && r.landmarks && r.landmarks[0]) || null;
function leituraDaFila(r) {
  const agora = performance.now(), l = primeiro(r), meu = dono.confere(l, pedida, forma());
  if (l && !meu) { seguidor.recusou(agora); if (agora - seguiu > 250) entregar(null); return; }     // outra pessoa passou: segue quem já estava
  const p = seguidor.chegou(meu, agora); entregar(p);
}
/** Entrega a leitura à regra de sempre; quem desenha e quem conta os gestos usa os pontos no lugar certo. */
function entregar(l) { L.ler({ landmarks: l ? [afastar(l)] : [] }); L.corpo.pontos = l; }
const filas = {};
const abrindo = {};                              // o que ainda está carregando: dois pedidos esperam o mesmo
let real = null, atual = null, contando = true, ocupada = 0, modo = null, tempos = [], contadas = 0;

// Nasce de um texto (blob) de propósito: assim herda a regra da página que barra conexão para fora.
const CODIGO = `let L;
onmessage = async (e) => {
  const d = e.data;
  if (d.bib) {
    let erro;
    try {
      const M = await import(d.bib + 'vision_bundle.mjs'), f = await M.FilesetResolver.forVisionTasks(d.bib + 'wasm');
      for (const onde of d.onde) {
        try { L = await M.PoseLandmarker.createFromOptions(f, { baseOptions: { modelAssetPath: d.modelo, delegate: onde }, runningMode: 'VIDEO', numPoses: 1, canvas: new OffscreenCanvas(1, 1) }); postMessage({ pronta: onde }); return; } catch (x) { erro = x; }
      }
    } catch (x) { erro = x; }
    postMessage({ falhou: String(erro) }); return;
  }
  let r = null; const a = performance.now();
  try { const v = L.detectForVideo(d.imagem, d.t); r = { landmarks: v.landmarks }; } catch (x) { /* um quadro ruim não derruba o jogo */ }
  d.imagem.close(); postMessage({ r, ms: performance.now() - a });
};`;

/** Na pausa a câmera continua, mas a leitura não entra na conta. */
export const contar = (sim) => { contando = sim; };
function anotar(ms) { if (!contando) return; contadas++; tempos.push(ms); if (tempos.length > 600) tempos.shift(); }
const umaVez = (k, f) => abrindo[k] || (abrindo[k] = f().finally(() => { delete abrindo[k]; }));
async function carregarReal() {
  L.trocarLeitor(null); const chega = L.ligarLeitor(); L.trocarLeitor(atual);   // ligarLeitor só carrega se não houver leitor
  try { await chega; real = L.leitorAtual(); } finally { L.trocarLeitor(atual); }
}
function carregarFila(m) {
  return new Promise((ok, falha) => {
    if (typeof OffscreenCanvas === 'undefined' || typeof createImageBitmap === 'undefined') { falha(new Error('sem fila separada')); return; }
    const end = URL.createObjectURL(new Blob([CODIGO], { type: 'text/javascript' })), w = new Worker(end);
    const desistir = (m) => { clearTimeout(prazo); w.terminate(); URL.revokeObjectURL(end); falha(new Error(m)); };
    const prazo = setTimeout(() => desistir('a fila separada demorou demais'), 40000);
    w.onerror = (e) => desistir(e.message || 'fila separada');
    w.onmessage = ({ data }) => {
      if (data.falhou) { desistir(data.falhou); return; }
      if (data.pronta) { L.INFO.filas = { ...L.INFO.filas, [m]: data.pronta }; clearTimeout(prazo); URL.revokeObjectURL(end); w.onerror = () => { ocupada = 0; }; filas[m] = w; ok(); return; }
      ocupada = 0;
      if (modo === m && data.r && L.cameraLigada()) { anotar(data.ms); leituraDaFila(data.r); }
    };
    w.postMessage({ bib: BIB, modelo: MODELO, onde: m === 'separadaCPU' ? ['CPU'] : ['GPU', 'CPU'] });
  });
}
const junto = (cada) => { let ant = -1e9; return { detectForVideo(v, t) { if (t - ant < cada) throw PULA; ant = t; const a = performance.now(), r = real.detectForVideo(olhos(v, t), t); anotar(performance.now() - a); entregar(dono.confere(primeiro(r), t, forma())); throw PULA; } }; };
const LEITORES = {
  desenho: () => ({ detectForVideo() { throw PULA; } }),
  junto: () => junto(0),
  junto15: () => junto(60),
  separada: () => separada('separada'),
  separadaCPU: () => separada('separadaCPU')
};
const separada = (m) => ({ detectForVideo(v, t) {
    const seguido = seguidor.quadro(t);
    if (!ocupada || t - ocupada > 3000) { ocupada = pedida = t; seguidor.pediu(t); createImageBitmap(olhos(v, t)).then((imagem) => filas[m].postMessage({ imagem, t }, [imagem])).catch(() => { ocupada = 0; }); }
    if (seguido) { seguiu = performance.now(); entregar(seguido); }
    throw PULA;                                  // a resposta chega depois, pela fila
  }
});
/** Liga um jeito de ler. Se a fila separada não abrir, fica o junto15. Devolve o que ficou valendo.
    vale() lança erro se a sessão que pediu já foi cancelada: aí nada muda. */
export async function usarModo(m, vale) {
  if (m === 'separada' || m === 'separadaCPU') { try { if (!filas[m]) await umaVez(m, () => carregarFila(m)); } catch (e) { L.INFO.semFila = String(e.message || e).slice(0, 120); m = 'junto15'; } }
  if ((m === 'junto' || m === 'junto15') && !real) await umaVez('junto', carregarReal);
  vale();
  modo = m; contando = true; ocupada = 0; tempos = []; contadas = 0; dono.esquecer(); seguidor.esquecer(); L.zerarContagem(); atual = LEITORES[m](); L.trocarLeitor(atual);
  return m;
}
/** Depois da medição, solta da memória os leitores que não vão ser usados. */
export function ficarSoCom(m) {
  for (const k in filas) if (k !== m) { filas[k].terminate(); delete filas[k]; }
  if (real && m !== 'junto' && m !== 'junto15') { try { real.close(); } catch (e) { /* ok */ } real = null; }
}
export const leitoresAbertos = () => [...Object.keys(filas), ...(real ? ['junto'] : [])];
export const contagem = () => contadas;
export const leituraLenta = () => seguidor.lento();
export const modoAtual = () => modo;
export function zerarLeituras() { tempos = []; contadas = 0; }
export function resumoLeitura(seg) { const o = [...tempos].sort((a, b) => a - b); return { leituras: Math.round(10 * contadas / Math.max(0.001, seg)) / 10, msLeitura: o.length ? Math.round(o[Math.floor(o.length / 2)]) : 0 }; }
