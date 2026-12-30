/* Descida 3D: a leitura do corpo. Tudo entre as marcas "limites" e "o jogo" é cópia, letra por letra, de
   ../camtv-inclina/jogo.js (referência do motor de câmera). Não mexa aqui: um teste compara os dois. */
const VERSAO = '0.11.5';
const $ = (id) => document.getElementById(id);
const nv = navigator;

// ---------- limites (o que a medição serve para afinar) ----------
const LIM = {
  folga: 3,          // graus de tronco que ainda contam como "em pé" (no celular real o balanço parado foi 0,8°)
  cheio: 10,         // graus para direção total (inclinação confortável medida: 13°/18° e depois 10°/10°)
  suave: 0.08,       // s, suavização do ângulo
  pulo: 0.12,        // troncos que o quadril sobe
  puloPe: 0.08,      // troncos que os tornozelos sobem (quando aparecem)
  agacho: 0.28,      // troncos que o quadril desce (no celular real as descidas ficaram entre 0,39 e 0,55)
  braco: 0.3,        // troncos que o punho passa acima do ombro para contar "braço para cima"
  segura: 0.4,       // s em que o último comando vale quando a leitura falha
  visivel: 0.5,      // confiança mínima de um ponto
  semCorpo: 5        // s sem ver a pessoa até pausar
};
const BIB = '../camtv-fase0/libs/mediapipe-1.5.0/';
const MODELOS = [['leve', '../../kids/libs/mediapipe/pose_landmarker_lite.task'], ['completo', '../camtv-fase0/libs/modelos/pose_landmarker_full.task']];

// ---------- estado ----------
const video = $('video'), guia = $('guia'), palco = $('palco');
let fluxo = null, leitor = null, trava = null, lendo = false;
const INFO = { versao: VERSAO, modelo: null, onde: null, camera: null, aparelho: nv.userAgent, tela: [screen.width, screen.height, devicePixelRatio] };
const corpo = { visto: false, valido: false, pes: false, ang: 0, ang0: 0, dir: 0, pulando: false, agachado: false, braco: false, subida: 0, t: 0, ultimoVisto: 0, pontos: null, motivo: 'sem corpo' };
let quadril0 = null, pe0 = null, Tref = null, angSuave = null, tAnt = 0;
const troncos = [];
const leituras = [];        // tempos das leituras (para leituras por segundo)
const eventos = { pulo: 0, agacho: 0, braco: 0 };
let aoLer = null;           // quem quer saber de cada leitura (medição)
let gravando = null;        // lista de pontos (só números) durante a medição

function mostrar(id) { for (const t of document.querySelectorAll('.tela')) t.classList.toggle('on', t.id === id); }

// ---------- câmera e leitor de corpo ----------
async function ligarCamera() {
  if (fluxo) return;
  fluxo = await nv.mediaDevices.getUserMedia({ audio: false, video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 30 } } });
  video.srcObject = fluxo; await video.play();
  const cfg = fluxo.getVideoTracks()[0].getSettings();
  INFO.camera = { largura: video.videoWidth, altura: video.videoHeight, quadros: cfg.frameRate || null };
  try { if ('wakeLock' in nv) trava = await nv.wakeLock.request('screen'); } catch (e) { /* sem trava de tela */ }
}
function desligarCamera() {
  lendo = false;
  if (fluxo) { for (const t of fluxo.getTracks()) t.stop(); fluxo = null; video.srcObject = null; }
  if (trava) { try { trava.release(); } catch (e) { /* ok */ } trava = null; }
  video.classList.remove('ver'); guia.classList.remove('ver');
}
async function ligarLeitor() {
  if (leitor) return;
  const M = await import(new URL(BIB + 'vision_bundle.mjs', location.href).href);
  const arquivos = await M.FilesetResolver.forVisionTasks(new URL(BIB + 'wasm', location.href).href);
  let erro = null;
  for (const [nome, caminho] of MODELOS) for (const onde of ['GPU', 'CPU']) {
    try {
      leitor = await M.PoseLandmarker.createFromOptions(arquivos, { baseOptions: { modelAssetPath: new URL(caminho, location.href).href, delegate: onde }, runningMode: 'VIDEO', numPoses: 1 });
      INFO.modelo = nome; INFO.onde = onde; return;
    } catch (e) { erro = e; }
  }
  throw erro || new Error('leitor de corpo não abriu');
}
function comecarLeitura() {
  if (lendo) return; lendo = true;
  const passo = () => {
    if (!lendo) return;
    if (video.readyState >= 2) { try { ler(leitor.detectForVideo(video, performance.now())); } catch (e) { /* um quadro ruim não derruba o jogo */ } }
    if (video.requestVideoFrameCallback) video.requestVideoFrameCallback(passo); else requestAnimationFrame(passo);
  };
  passo();
}

// ---------- do esqueleto para os gestos ----------
function ler(res) {
  const t = performance.now() / 1000, dt = Math.min(0.25, tAnt ? t - tAnt : 1 / 30); tAnt = t;
  leituras.push(t); while (leituras.length && t - leituras[0] > 2) leituras.shift();
  const l = res && res.landmarks && res.landmarks[0];
  corpo.t = t; corpo.pontos = l || null; corpo.visto = !!l; corpo.valido = false;
  if (l) {
    const W = video.videoWidth, H = video.videoHeight;
    const P = (i) => ({ x: (1 - l[i].x) * W, y: l[i].y * H, v: l[i].visibility == null ? 1 : l[i].visibility });   // espelhado, como a pessoa se vê
    const oe = P(11), od = P(12), qe = P(23), qd = P(24), te = P(27), td = P(28);
    const om = { x: (oe.x + od.x) / 2, y: (oe.y + od.y) / 2 }, q = { x: (qe.x + qd.x) / 2, y: (qe.y + qd.y) / 2 };
    const T = Math.hypot(om.x - q.x, om.y - q.y), ang = Math.atan2(om.x - q.x, q.y - om.y) * 180 / Math.PI;
    const tronco = Math.min(oe.v, od.v, qe.v, qd.v) >= LIM.visivel && q.y <= H * 1.02;
    // trava de leitura inválida: a pessoa tem que estar em pé e de tamanho razoável
    if (!tronco) corpo.motivo = 'não vejo ombros e quadril';
    else if (T < H * 0.07) corpo.motivo = 'muito longe';
    else if (om.y >= q.y || Math.abs(ang) > 60) corpo.motivo = 'leitura estranha';
    else {
      corpo.valido = true; corpo.motivo = ''; corpo.ultimoVisto = t;
      troncos.push([t, T]); while (t - troncos[0][0] > 3) troncos.shift();
      Tref = Math.max(...troncos.map((v) => v[1]));                       // régua: o maior tronco dos últimos 3 s
      const k = 1 - Math.exp(-dt / LIM.suave);
      angSuave = angSuave == null ? ang : angSuave + (ang - angSuave) * k;
      corpo.ang = angSuave; corpo.angCru = ang;
      const a = angSuave - corpo.ang0, m = Math.abs(a);
      corpo.dir = m <= LIM.folga ? 0 : Math.sign(a) * Math.min(1, (m - LIM.folga) / (LIM.cheio - LIM.folga));
      const qy = q.y, py = Math.max(te.y, td.y);   // em pixels; a régua divide só a diferença (antes, a régua mudando criava subida ou descida falsa)
      corpo.pes = Math.min(te.v, td.v) >= LIM.visivel && Math.max(te.y, td.y) < H * 0.99;
      if (quadril0 == null) { quadril0 = qy; pe0 = corpo.pes ? py : null; }
      const sub = (quadril0 - qy) / Tref; corpo.subida = sub;
      const subPe = corpo.pes && pe0 != null ? (pe0 - py) / Tref : null;
      const me = P(15), md = P(16), alto = (m, o) => m.v >= LIM.visivel && m.y < o.y - LIM.braco * Tref;
      if (!corpo.braco && (alto(me, oe) || alto(md, od))) { corpo.braco = true; eventos.braco++; }
      else if (corpo.braco && me.y > oe.y && md.y > od.y) corpo.braco = false;
      // a altura "em pé" acompanha devagar quem dá um passo para a frente ou para trás
      if (Math.abs(sub) < 0.08) { quadril0 += (qy - quadril0) * (1 - Math.exp(-dt / 4)); if (corpo.pes) pe0 = pe0 == null ? py : pe0 + (py - pe0) * (1 - Math.exp(-dt / 4)); }
      const eraPulo = corpo.pulando, eraAgacho = corpo.agachado;
      if (!corpo.pulando && sub > LIM.pulo && (subPe == null || subPe > LIM.puloPe)) corpo.pulando = true;
      else if (corpo.pulando && sub < LIM.pulo * 0.4) corpo.pulando = false;
      if (!corpo.agachado && -sub > LIM.agacho) corpo.agachado = true;
      else if (corpo.agachado && -sub < LIM.agacho * 0.45) corpo.agachado = false;
      if (corpo.pulando && !eraPulo) eventos.pulo++;
      if (corpo.agachado && !eraAgacho) eventos.agacho++;
    }
  } else corpo.motivo = 'sem corpo';
  // leitura perdida por um instante: segura o último comando, para o personagem não dar tranco
  if (!corpo.valido && t - corpo.ultimoVisto > LIM.segura) { corpo.dir = 0; corpo.pulando = false; corpo.agachado = false; }
  if (gravando && l) gravando.push([Math.round(t * 1000), ...[0, 11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28].flatMap((i) => [Math.round(l[i].x * 1000), Math.round(l[i].y * 1000), Math.round((l[i].visibility || 0) * 100)])]);
  if (aoLer) aoLer(t);
}
const porSegundo = () => (leituras.length > 1 ? (leituras.length - 1) / (leituras[leituras.length - 1] - leituras[0]) : 0);
function zerarGestos() { quadril0 = null; pe0 = null; Tref = null; troncos.length = 0; corpo.pulando = false; corpo.agachado = false; corpo.braco = false; }   // a régua recomeça: antes a pessoa estava perto, tocando no botão

// ---------- som (sem arquivo: apitos) ----------
let audio = null;
function apito(freq, dur, tipo, vol) {
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    const o = audio.createOscillator(), g = audio.createGain();
    o.type = tipo || 'sine'; o.frequency.value = freq; g.gain.value = vol || 0.12;
    g.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + dur);
    o.connect(g); g.connect(audio.destination); o.start(); o.stop(audio.currentTime + dur);
  } catch (e) { /* sem som */ }
}

// ---------- tela de posição e calibração ----------
let cancelado = false;
function desenharGuia(texto, cor) {
  const c = guia, x = c.getContext('2d');
  if (c.width !== innerWidth || c.height !== innerHeight) { c.width = innerWidth; c.height = innerHeight; }
  x.clearRect(0, 0, c.width, c.height);
  const W = video.videoWidth || 1, H = video.videoHeight || 1, e = Math.min(c.width / W, c.height / H), ox = (c.width - W * e) / 2, oy = (c.height - H * e) / 2;
  x.strokeStyle = cor; x.lineWidth = 5; x.setLineDash([14, 10]); x.strokeRect(ox + W * e * 0.18, oy + H * e * 0.06, W * e * 0.64, H * e * 0.9); x.setLineDash([]);
  const l = corpo.pontos;
  if (l) {
    const p = (i) => [ox + (1 - l[i].x) * W * e, oy + l[i].y * H * e];
    x.strokeStyle = corpo.valido ? '#7dffb0' : '#ff9d9d'; x.lineWidth = 6; x.lineCap = 'round';
    for (const [a, b] of [[11, 12], [11, 23], [12, 24], [23, 24], [11, 13], [13, 15], [12, 14], [14, 16], [23, 25], [25, 27], [24, 26], [26, 28]]) { x.beginPath(); x.moveTo(...p(a)); x.lineTo(...p(b)); x.stroke(); }
  }
  $('posTexto').textContent = texto;
}
async function prepararCorpo() {
  cancelado = false; mostrar('posicao'); $('posTitulo').textContent = 'Ligando a câmera…'; $('posTexto').textContent = 'Permita o uso da câmera quando o navegador perguntar.';
  await ligarCamera();
  video.classList.add('ver'); guia.classList.add('ver');
  $('posTitulo').textContent = 'Carregando o leitor de corpo…'; $('posTexto').textContent = 'Na primeira vez demora alguns segundos.';
  await ligarLeitor(); comecarLeitura();
  // espera a pessoa aparecer inteira e parada; depois mede o "em pé" por 2 s
  let bomDesde = 0, soma = 0, n = 0, fase = 'achar';
  return new Promise((ok, falha) => {
    const passo = () => {
      if (cancelado) { falha(new Error('cancelado')); return; }
      const t = performance.now() / 1000;
      if (fase === 'achar') {
        $('posTitulo').textContent = corpo.valido ? 'Isso! Fique em pé, parado' : 'Afaste-se até aparecer da cabeça aos joelhos';
        desenharGuia(corpo.valido ? (corpo.pes ? 'Estou vendo seus pés: pular e agachar ligados.' : 'Não vejo seus pés: dá para jogar só inclinando. Afaste mais para pular.') : 'Motivo: ' + corpo.motivo, corpo.valido ? '#7dffb0' : '#ffb300');
        if (corpo.valido && Math.abs(corpo.angCru) < 12) { if (!bomDesde) bomDesde = t; if (t - bomDesde > 1.2) { fase = 'medir'; bomDesde = t; soma = 0; n = 0; apito(660, 0.15); } } else bomDesde = 0;
      } else {
        $('posTitulo').textContent = 'Parado… ' + Math.max(0, 2 - (t - bomDesde)).toFixed(0);
        desenharGuia('Medindo a sua posição em pé.', '#7dffb0');
        if (!corpo.valido) { fase = 'achar'; bomDesde = 0; }
        else { soma += corpo.angCru; n++; if (t - bomDesde >= 2 && n > 10) { corpo.ang0 = soma / n; zerarGestos(); apito(990, 0.25); video.classList.remove('ver'); guia.classList.remove('ver'); ok(); return; } }
      }
      requestAnimationFrame(passo);
    };
    passo();
  });
}

// ---------- o jogo ----------
// (fim da cópia) O jogo usa daqui para baixo.
export { desenharGuia, VERSAO, LIM, INFO, corpo, video, guia, ligarLeitor, comecarLeitura, prepararCorpo, ler, porSegundo, apito };
// Celular virado no meio do jogo: a imagem muda de forma e a régua do corpo recomeça (senão vira um agachamento falso).
video.addEventListener('resize', () => { zerarGestos(); angSuave = null; });
export const cancelar = () => { cancelado = true; };
export const cameraLigada = () => !!fluxo && fluxo.getVideoTracks()[0].readyState === 'live';
// O pedido de quadro sobrevive à câmera desligada e voltaria a rodar na sessão seguinte: guarda o número para cancelar.
let pedido = 0;
if (video.requestVideoFrameCallback) { const pedir = video.requestVideoFrameCallback.bind(video); video.requestVideoFrameCallback = (f) => (pedido = pedir(f)); }
export function soltarCamera() { desligarCamera(); if (video.cancelVideoFrameCallback) video.cancelVideoFrameCallback(pedido); }
// Uma abertura de cada vez. Quem foi cancelado enquanto esperava a permissão solta a câmera assim que ela chega.
let abrindo = Promise.resolve();
export function abrirCamera(vale) {
  const vez = abrindo.then(async () => {
    vale();
    try { await ligarCamera(); vale(); } catch (e) { soltarCamera(); vale(); throw e; }
  });
  abrindo = vez.catch(() => {});
  return vez;
}
// Ao sair da página o navegador solta a trava de tela; ao voltar, pede de novo.
document.addEventListener('visibilitychange', async () => {
  if (document.hidden || !fluxo || !('wakeLock' in nv)) return;
  try { const nova = await nv.wakeLock.request('screen'); if (fluxo) trava = nova; else nova.release(); } catch (e) { /* sem trava de tela */ }
});
/** Troca quem lê o corpo sem mexer na regra. Quem lê tem detectForVideo(video, ms); se lançar erro, aquele quadro é pulado. */
export const trocarLeitor = (novo) => { leitor = novo; };
export const leitorAtual = () => leitor;
export const zerarContagem = () => { leituras.length = 0; };
