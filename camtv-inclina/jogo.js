/* Inclina! — protótipo do motor de câmera (um aparelho só: lê o corpo e desenha).
   Página de teste. Limites de gesto tirados das medições do motor-camtv (rodadas 4 e 5).
   A imagem da câmera não é gravada nem enviada; os relatórios têm só números. */

import { criarBraco } from './braco.js';

const VERSAO = '0.2.2';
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
// Na TV o quadro tem no máximo 1280 x 720 pixels: medido na TV LG em 02/01/2027, ela faz 40 quadros por segundo em 1920 x 1080 e 60 em 1280 x 720.
// No celular nada muda (tela vezes a proporção de pixel, até 2).
const NA_TV = /Web0S|webOS|SmartTV|Tizen/i.test(nv.userAgent);
const proporcao = () => { const d = Math.min(2, devicePixelRatio || 1); return NA_TV ? Math.min(d, Math.sqrt(1280 * 720 / (innerWidth * innerHeight))) : d; };
// Braço para cima: conta aqui, e não em ler(), porque o trecho de cima é copiado letra por letra pelo Slide (um teste de lá compara).
let braco = null, bracos = 0, bracoNoAlto = false;
function zerarBraco() { braco = criarBraco(LIM); bracos = 0; bracoNoAlto = false; }
function lerBraco() { const a = braco(corpo.valido ? corpo.pontos : null); if (a && !bracoNoAlto) bracos++; bracoNoAlto = a; }
const J = { modo: 'corpo', rodando: false, t0: 0, dura: 45, pontos: 0, x: 0, itens: [], prox: 0, proxBarra: 0, pisca: 0, aviso: '', avisoAte: 0, dedo: { x: 0, pulo: 0, agacho: 0 }, pegou: 0, bateu: 0, barrasOk: 0, barrasErro: 0, pausado: false, semValido: 0, quadros: 0 };
function comandos(t) {
  if (J.modo === 'corpo') return { x: corpo.dir, pulo: corpo.pulando, agacho: corpo.agachado, barras: corpo.pes };
  return { x: J.dedo.x, pulo: t < J.dedo.pulo, agacho: t < J.dedo.agacho, barras: true };
}
function comecarJogo(modo) {
  Object.assign(J, { modo, rodando: true, t0: performance.now() / 1000, pontos: 0, x: 0, itens: [], prox: 0.8, proxBarra: 7, pisca: 0, aviso: modo === 'corpo' ? 'Incline! Braço pra cima quebra pedra' : 'Incline para os lados!', avisoAte: 3.5, pegou: 0, bateu: 0, quebrou: 0, bracoAnt: false, barrasOk: 0, barrasErro: 0, pausado: false, semValido: 0, quadros: 0, tAnt: 0 });
  eventos.pulo = 0; eventos.agacho = 0; zerarBraco(); aoLer = modo === 'corpo' ? lerBraco : null;
  mostrar(''); palco.classList.add('on'); $('sair').classList.add('on'); $('botoesToque').classList.toggle('on', modo === 'dedo');
  apito(523, 0.12); setTimeout(() => apito(784, 0.2), 140);
  requestAnimationFrame(quadro);
}
function quadro() {
  if (!J.rodando) return;
  const agora = performance.now() / 1000;
  const dt = Math.min(0.05, J.tAnt ? agora - J.tAnt : 0.016); J.tAnt = agora;
  // sem ninguém na frente da câmera: o relógio para
  J.pausado = J.modo === 'corpo' && agora - corpo.ultimoVisto > LIM.semCorpo;
  if (J.pausado) J.t0 += dt;
  const t = agora - J.t0, c = comandos(agora);
  if (!J.pausado) {
    J.quadros++; if (J.modo === 'corpo' && !corpo.valido) J.semValido++;
    J.x += (c.x - J.x) * (1 - Math.exp(-dt / 0.06));
    const vel = 0.42 + 0.3 * (t / J.dura);                 // telas por segundo
    if (t > J.prox) {
      const ruim = Math.random() < 0.38 + 0.2 * (t / J.dura);
      J.itens.push({ tipo: ruim ? 'pedra' : 'estrela', x: Math.random() * 2 - 1, y: -0.06 });
      J.prox = t + 0.75 - 0.3 * (t / J.dura) + Math.random() * 0.3;
    }
    if (c.barras && t > J.proxBarra && t < J.dura - 4) {
      const tipo = Math.random() < 0.5 ? 'pule' : 'abaixe';
      J.itens.push({ tipo, x: 0, y: -0.06 }); J.aviso = tipo === 'pule' ? '⬆ PULE!' : '⬇ ABAIXE!'; J.avisoAte = t + 1.6; apito(tipo === 'pule' ? 880 : 330, 0.2, 'square', 0.08);
      J.proxBarra = t + 7 + Math.random() * 3;
    }
    if (J.modo === 'corpo' && bracoNoAlto && !J.bracoAnt) {
      const alvo = J.itens.filter((it) => it.tipo === 'pedra' && !it.feito && it.y < 0.84 && it.y > 0.1 && Math.abs(it.x - J.x) < 0.45).sort((a, b) => b.y - a.y)[0];
      if (alvo) { alvo.feito = true; J.pontos += 5; J.quebrou++; apito(300, 0.15, 'square', 0.1); } else apito(200, 0.08, 'square', 0.05);
    }
    J.bracoAnt = bracoNoAlto;
    for (const it of J.itens) {
      const antes = it.y; it.y += vel * dt;
      if (antes < 0.84 && it.y >= 0.84 && !it.feito) {
        if (it.tipo === 'estrela' || it.tipo === 'pedra') {
          if (Math.abs(it.x - J.x) < 0.24) {
            it.feito = true;
            if (it.tipo === 'estrela') { J.pontos += 10; J.pegou++; apito(1175, 0.12); } else { J.pontos = Math.max(0, J.pontos - 15); J.bateu++; J.pisca = 0.35; apito(140, 0.3, 'sawtooth'); }
          }
        } else {
          it.feito = true;
          const passou = it.tipo === 'pule' ? c.pulo : c.agacho;
          if (passou) { J.pontos += 30; J.barrasOk++; apito(1568, 0.18); } else { J.pontos = Math.max(0, J.pontos - 15); J.barrasErro++; J.pisca = 0.35; apito(140, 0.3, 'sawtooth'); }
        }
      }
    }
    J.itens = J.itens.filter((it) => it.y < 1.1 && !(it.feito && (it.tipo === 'estrela' || it.tipo === 'pedra')));
    J.pisca = Math.max(0, J.pisca - dt);
  }
  desenhar(t, c);
  if (t >= J.dura) { fimDoJogo(); return; }
  requestAnimationFrame(quadro);
}
function desenhar(t, c) {
  const cv = palco, x = cv.getContext('2d'), dpr = proporcao();
  if (cv.width !== Math.round(innerWidth * dpr)) { cv.width = Math.round(innerWidth * dpr); cv.height = Math.round(innerHeight * dpr); }
  const W = cv.width, H = cv.height, u = Math.min(W, H) / 100;
  const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#162a6b'); g.addColorStop(1, '#0b1026'); x.fillStyle = g; x.fillRect(0, 0, W, H);
  if (J.pisca > 0) { x.fillStyle = 'rgba(255,60,60,' + (J.pisca * 1.4) + ')'; x.fillRect(0, 0, W, H); }
  const margem = W * 0.12, px = (v) => margem + (v + 1) / 2 * (W - 2 * margem);
  // faixas de fundo, para dar sensação de descida
  x.strokeStyle = 'rgba(255,255,255,.07)'; x.lineWidth = u * 0.6;
  for (let i = 0; i < 8; i++) { const yy = ((i / 8 + t * 0.5) % 1) * H; x.beginPath(); x.moveTo(0, yy); x.lineTo(W, yy); x.stroke(); }
  x.textAlign = 'center'; x.textBaseline = 'middle';
  for (const it of J.itens) {
    const yy = it.y * H;
    if (it.tipo === 'estrela' || it.tipo === 'pedra') { x.font = (u * 13) + 'px system-ui'; x.fillText(it.tipo === 'estrela' ? '⭐' : '🪨', px(it.x), yy); }
    else { x.fillStyle = it.tipo === 'pule' ? '#8d5a2b' : '#2e9e4f'; x.fillRect(0, yy - u * 3, W, u * 6); x.fillStyle = '#fff'; x.font = 'bold ' + (u * 5) + 'px system-ui'; x.fillText(it.tipo === 'pule' ? '⬆ PULE ⬆' : '⬇ ABAIXE ⬇', W / 2, yy); }
  }
  // o jogador
  const jy = H * 0.84 - (c.pulo ? u * 9 : 0), jx = px(J.x);
  x.save(); x.translate(jx, jy); x.rotate(J.x * 0.35); x.scale(1, c.agacho ? 0.6 : 1);
  x.font = (u * 16) + 'px system-ui'; x.fillText('🏂', 0, 0); x.restore();
  // placar
  x.fillStyle = '#fff'; x.font = 'bold ' + (u * 9) + 'px system-ui'; x.textAlign = 'left'; x.fillText(String(J.pontos), u * 4, u * 8);
  x.textAlign = 'right'; x.fillText(String(Math.max(0, Math.ceil(J.dura - t))), W - u * 4, u * 8);
  x.textAlign = 'center';
  if (t < J.avisoAte) { x.fillStyle = '#ffb300'; x.font = 'bold ' + (u * 10) + 'px system-ui'; x.fillText(J.aviso, W / 2, H * 0.3); }
  if (J.pausado) { x.fillStyle = 'rgba(0,0,0,.7)'; x.fillRect(0, 0, W, H); x.fillStyle = '#fff'; x.font = 'bold ' + (u * 7) + 'px system-ui'; x.fillText('Volte para a frente', W / 2, H * 0.45); x.fillText('da câmera', W / 2, H * 0.45 + u * 9); }
  else if (J.modo === 'corpo' && !corpo.valido) { x.fillStyle = '#ff9d9d'; x.font = (u * 4) + 'px system-ui'; x.fillText('não estou te vendo bem: ' + corpo.motivo, W / 2, H * 0.95); }
  // medidor de inclinação (ajuda a entender o que a câmera lê)
  if (J.modo === 'corpo') {
    const bw = W * 0.5, bx = W / 2 - bw / 2, by = H - u * 3;
    x.fillStyle = 'rgba(255,255,255,.15)'; x.fillRect(bx, by, bw, u * 1.2);
    x.fillStyle = '#7dffb0'; x.fillRect(W / 2 + corpo.dir * bw / 2 - u, by - u, u * 2, u * 3.2);
  }
}
function fimDoJogo() {
  J.rodando = false; palco.classList.remove('on'); $('sair').classList.remove('on'); $('botoesToque').classList.remove('on');
  apito(784, 0.15); setTimeout(() => apito(1047, 0.3), 160);
  const hoje = new Date(), chave = 'inclina-recorde-' + hoje.getFullYear() + '-' + (hoje.getMonth() + 1) + '-' + hoje.getDate();
  let rec = 0; try { rec = +localStorage.getItem(chave) || 0; } catch (e) { /* sem armazenamento */ }
  const novo = J.pontos > rec; if (novo) { try { localStorage.setItem(chave, String(J.pontos)); } catch (e) { /* ok */ } }
  $('fimPontos').textContent = J.pontos;
  $('fimRecorde').textContent = novo ? '🏆 Novo recorde de hoje neste aparelho!' : 'Recorde de hoje neste aparelho: ' + rec;
  const linhas = [['Estrelas pegas', J.pegou], ['Pedras batidas', J.bateu], ['Barreiras passadas', J.barrasOk + ' de ' + (J.barrasOk + J.barrasErro)]];
  if (J.modo === 'corpo') linhas.push(['Pedras quebradas com o braço', J.quebrou], ['Leituras por segundo', porSegundo().toFixed(0)], ['Tempo sem te ver bem', Math.round(100 * J.semValido / Math.max(1, J.quadros)) + ' %'], ['Leitor', INFO.modelo + ' · ' + INFO.onde]);
  $('fimTabela').innerHTML = ''; for (const [a, b] of linhas) { const tr = $('fimTabela').insertRow(); tr.insertCell().textContent = a; tr.insertCell().textContent = b; }
  mostrar('fim');
}
function sairDoJogo() { J.rodando = false; medindo = false; aoLer = null; palco.classList.remove('on'); $('sair').classList.remove('on'); $('botoesToque').classList.remove('on'); desligarCamera(); mostrar('inicio'); }

// ---------- a medição guiada ----------
let medindo = false;
const REL = {};
const p95 = (v) => { if (!v.length) return null; const o = [...v].sort((a, b) => a - b); return o[Math.min(o.length - 1, Math.floor(o.length * 0.95))]; };
const med = (v) => { if (!v.length) return null; const o = [...v].sort((a, b) => a - b); return o[Math.floor(o.length / 2)]; };
const r1 = (n) => (n == null ? null : Math.round(n * 10) / 10);
async function medir() {
  medindo = true; gravando = []; eventos.pulo = 0; eventos.agacho = 0; zerarBraco();
  mostrar(''); palco.classList.add('on'); $('sair').classList.add('on');
  let titulo = '', sub = '', alvo = null, fim = 0, semBolinha = false;
  const amostras = [];
  let lidas = 0;
  aoLer = (t) => { lidas++; lerBraco(); if (corpo.valido) amostras.push({ t, a: corpo.angCru - corpo.ang0, s: corpo.ang - corpo.ang0, d: corpo.dir, h: corpo.subida }); };
  const desenha = () => {
    if (!medindo) return;
    const cv = palco, x = cv.getContext('2d'), dpr = proporcao();
    if (cv.width !== Math.round(innerWidth * dpr)) { cv.width = Math.round(innerWidth * dpr); cv.height = Math.round(innerHeight * dpr); }
    const W = cv.width, H = cv.height, u = Math.min(W, H) / 100, resta = Math.max(0, fim - performance.now() / 1000);
    x.fillStyle = '#0b1026'; x.fillRect(0, 0, W, H); x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillStyle = '#ffb300'; x.font = 'bold ' + (u * 9) + 'px system-ui'; x.fillText(titulo, W / 2, H * 0.2);
    x.fillStyle = '#cfd6ff'; x.font = (u * 5) + 'px system-ui'; x.fillText(sub, W / 2, H * 0.2 + u * 10);
    x.fillStyle = '#fff'; x.font = 'bold ' + (u * 14) + 'px system-ui'; x.fillText(Math.ceil(resta), W / 2, H * 0.42);
    const m = W * 0.12, px = (v) => m + (v + 1) / 2 * (W - 2 * m), y = H * 0.68;
    x.fillStyle = 'rgba(255,255,255,.15)'; x.fillRect(m, y - u, W - 2 * m, u * 2);
    if (alvo != null) { x.fillStyle = '#ffb300'; x.beginPath(); x.arc(px(alvo), y, u * 6, 0, 7); x.fill(); }
    if (!semBolinha) { x.fillStyle = corpo.valido ? '#7dffb0' : '#ff9d9d'; x.beginPath(); x.arc(px(corpo.dir), y, u * 3.5, 0, 7); x.fill(); }
    x.fillStyle = '#9aa5dc'; x.font = (u * 4) + 'px system-ui';
    x.fillText(corpo.valido ? 'tronco ' + (corpo.ang - corpo.ang0).toFixed(0) + '° · ' + porSegundo().toFixed(0) + ' leituras/s' : 'não estou te vendo bem: ' + corpo.motivo, W / 2, H * 0.9);
    requestAnimationFrame(desenha);
  };
  desenha();
  const etapa = async (tit, s, seg, a, pronto) => {
    titulo = tit; sub = s; alvo = a == null ? null : a; apito(660, 0.12);
    const ini = performance.now() / 1000; fim = ini + seg; amostras.length = 0; lidas = 0;
    await new Promise((ok) => { const e = () => { if (pronto && pronto() && fim - performance.now() / 1000 > 1) fim = performance.now() / 1000 + 1; if (!medindo || performance.now() / 1000 >= fim) ok(); else setTimeout(e, 50); }; e(); });
    if (!medindo) throw new Error('cancelado');
    return { ini, fim, dados: amostras.slice(), validoPct: Math.round(100 * amostras.length / Math.max(1, lidas)) };
  };
  // 1. parado: quanto a leitura balança sozinha
  let e = await etapa('Fique parado', 'em pé, braços soltos', 6);
  const cru = e.dados.map((d) => d.a), tremor = cru.slice(1).map((v, i) => Math.abs(v - cru[i]));
  REL.parado = { balancoP95: r1(p95(cru.map(Math.abs))), tremorP95: r1(p95(tremor)), desvio: r1(med(cru)), foraDaFolga: Math.round(100 * e.dados.filter((d) => d.d !== 0).length / Math.max(1, e.dados.length)), leituras: e.dados.length };
  // 2 e 3. até onde a pessoa inclina com conforto
  semBolinha = true;   // sem a bolinha, a pessoa inclina até onde é confortável, e não até a bolinha bater na ponta
  e = await etapa('Incline para a ESQUERDA', 'até onde for confortável, e segure', 4); REL.esquerda = { mediana: r1(med(e.dados.slice(Math.floor(e.dados.length / 2)).map((d) => d.s))), maximo: r1(Math.min(...e.dados.map((d) => d.s), 0)) };
  e = await etapa('Incline para a DIREITA', 'até onde for confortável, e segure', 4); REL.direita = { mediana: r1(med(e.dados.slice(Math.floor(e.dados.length / 2)).map((d) => d.s))), maximo: r1(Math.max(...e.dados.map((d) => d.s), 0)) };
  // 4. seguir a bolinha: tempo de resposta e erro parado no alvo
  const alvos = [0.6, -0.6, 0, 1, -1, 0.3], tempos = [], erros = [], saidas = [];
  for (const a of alvos) {
    semBolinha = false;
    e = await etapa(a === 0 ? 'CENTRO' : a < 0 ? '⬅ ESQUERDA' : 'DIREITA ➡', Math.abs(a) === 1 ? 'tudo' : a === 0 ? 'em pé' : 'um pouco', 5, a);
    const chegou = e.dados.find((d) => Math.abs(d.d - a) < 0.2);
    if (chegou) tempos.push(chegou.t - e.ini);
    const d0 = e.dados.length ? e.dados[0].d : 0, saiu = e.dados.find((d) => Math.abs(d.d - d0) > 0.15);   // quando a pessoa começou a se mexer
    if (saiu) saidas.push(saiu.t - e.ini);
    const finais = e.dados.filter((d) => d.t > e.fim - 1.5).map((d) => Math.abs(d.d - a)); if (finais.length) erros.push(med(finais));
  }
  REL.alvo = { chegouEm: tempos.length + ' de ' + alvos.length, tempoMediano: tempos.length ? Math.round(med(tempos) * 100) / 100 : null, comecouAMexer: saidas.length ? Math.round(med(saidas) * 100) / 100 : null, erroMediano: erros.length ? Math.round(med(erros) * 100) / 100 : null };
  // 5 e 6. pulo e agachamento: quantos o leitor contou
  const r2 = (n) => Math.round(n * 100) / 100;
  eventos.pulo = 0; e = await etapa('Pule 5 vezes', corpo.pes ? 'no seu ritmo' : 'não vejo seus pés: pode falhar', 12, null, () => eventos.pulo >= 5); REL.pulo = { pedidos: 5, contados: eventos.pulo, viaOsPes: corpo.pes, subidaMaxima: r2(Math.max(0, ...e.dados.map((d) => d.h))), vistoPct: e.validoPct };
  eventos.agacho = 0; e = await etapa('Agache 3 vezes', 'bem fundo, devagar', 12, null, () => eventos.agacho >= 3); REL.agacho = { pedidos: 3, contados: eventos.agacho, descidaMaxima: r2(Math.max(0, ...e.dados.map((d) => -d.h))), vistoPct: e.validoPct };
  bracos = 0; e = await etapa('Levante um braço 5 vezes', 'bem acima da cabeça, e abaixe', 12, null, () => bracos >= 5); REL.braco = { pedidos: 5, contados: bracos, vistoPct: e.validoPct };
  medindo = false; aoLer = null; palco.classList.remove('on'); $('sair').classList.remove('on');
  apito(1047, 0.3);
  mostrarRelatorio();
}
function mostrarRelatorio() {
  const rel = { ...INFO, quando: new Date().toISOString(), leiturasPorSegundo: r1(porSegundo()), limites: LIM, calibrado: r1(corpo.ang0), ...REL };
  const bom = (ok) => (ok ? 'ok' : 'ruim');
  const linhas = [
    ['Leituras por segundo', rel.leiturasPorSegundo, rel.leiturasPorSegundo >= 15],
    ['Balanço parado (meta: até 3°)', REL.parado.balancoP95 + '°', REL.parado.balancoP95 <= LIM.folga],
    ['Inclinação confortável', REL.esquerda.mediana + '° / ' + REL.direita.mediana + '°', Math.min(-REL.esquerda.mediana, REL.direita.mediana) >= LIM.cheio],
    ['Chegou no alvo', REL.alvo.chegouEm, REL.alvo.chegouEm[0] >= '5'],
    ['Tempo até o alvo', REL.alvo.tempoMediano == null ? '—' : REL.alvo.tempoMediano + ' s', REL.alvo.tempoMediano != null && REL.alvo.tempoMediano < 1.2],
    ['Pulos contados', REL.pulo.contados + ' de 5', Math.abs(REL.pulo.contados - 5) <= 1],
    ['Agachamentos contados', REL.agacho.contados + ' de 3', REL.agacho.contados === 3],
    ['Braços para cima contados', REL.braco.contados + ' de 5', REL.braco.contados === 5]
  ];
  $('relTabela').innerHTML = ''; for (const [a, b, ok] of linhas) { const tr = $('relTabela').insertRow(); tr.insertCell().textContent = a; const c = tr.insertCell(); c.textContent = b; c.className = bom(ok); }
  $('relTexto').value = JSON.stringify(rel);
  window.InclinaRel = rel;
  desligarCamera(); mostrar('relatorio');
}

// ---------- botões ----------
function falhou(e) {
  desligarCamera(); palco.classList.remove('on'); $('sair').classList.remove('on'); mostrar('inicio');
  if (e && e.message === 'cancelado') return;
  const nome = e && e.name;
  $('erroInicio').textContent = nome === 'NotAllowedError' ? 'A câmera foi negada. Dá para jogar com o dedo, ou liberar a câmera nas configurações do navegador.'
    : nome === 'NotFoundError' ? 'Não achei câmera neste aparelho. Dá para jogar com o dedo.'
    : 'Não consegui ligar a câmera ou o leitor de corpo (' + String(e && e.message || e).slice(0, 80) + '). Dá para jogar com o dedo.';
}
async function jogarComCorpo() { $('erroInicio').textContent = ''; try { await prepararCorpo(); comecarJogo('corpo'); } catch (e) { falhou(e); } }
async function irMedir() { $('erroInicio').textContent = ''; try { await prepararCorpo(); await medir(); } catch (e) { falhou(e); } }
$('versao').textContent = VERSAO;
$('btCorpo').onclick = jogarComCorpo; $('btMedir').onclick = irMedir; $('btFimMedir').onclick = irMedir;
$('btDedo').onclick = () => { $('erroInicio').textContent = ''; comecarJogo('dedo'); };
$('btDeNovo').onclick = () => { if (J.modo === 'corpo') jogarComCorpo(); else comecarJogo('dedo'); };   // com o corpo, calibra de novo: a pessoa veio até o aparelho tocar no botão
$('btFimInicio').onclick = $('btRelInicio').onclick = () => { desligarCamera(); mostrar('inicio'); };
$('btCancelar').onclick = () => { cancelado = true; };
$('sair').onclick = sairDoJogo;
$('btCopiar').onclick = async () => { const t = $('relTexto'); try { await nv.clipboard.writeText(t.value); } catch (e) { t.select(); document.execCommand('copy'); } $('btCopiar').textContent = '✅ Copiado'; };
$('btPontos').onclick = () => {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify({ formato: 'ms, depois x,y (milésimos da imagem) e confiança (0 a 100) dos pontos 0,11,12,13,14,15,16,23,24,25,26,27,28', camera: INFO.camera, quadros: gravando || [] })], { type: 'application/json' }));
  a.download = 'inclina-pontos.json'; a.click();
};
// dedo e teclado
const dedoEm = (ev) => { if (!J.rodando || J.modo !== 'dedo') return; const m = innerWidth * 0.12; J.dedo.x = Math.max(-1, Math.min(1, ((ev.clientX - m) / (innerWidth - 2 * m)) * 2 - 1)); };
palco.addEventListener('pointerdown', dedoEm); palco.addEventListener('pointermove', dedoEm);
$('btPular').onpointerdown = () => { J.dedo.pulo = performance.now() / 1000 + 0.7; };
$('btAgachar').onpointerdown = () => { J.dedo.agacho = performance.now() / 1000 + 0.9; };
addEventListener('keydown', (ev) => {
  if (!J.rodando || J.modo !== 'dedo') return; const t = performance.now() / 1000;
  if (ev.key === 'ArrowLeft') J.dedo.x = Math.max(-1, J.dedo.x - 0.25); else if (ev.key === 'ArrowRight') J.dedo.x = Math.min(1, J.dedo.x + 0.25);
  else if (ev.key === 'ArrowUp' || ev.key === ' ') J.dedo.pulo = t + 0.7; else if (ev.key === 'ArrowDown') J.dedo.agacho = t + 0.9;
});
document.addEventListener('visibilitychange', async () => { if (!document.hidden && fluxo && 'wakeLock' in nv) { try { trava = await nv.wakeLock.request('screen'); } catch (e) { /* ok */ } } });
window.Inclina = { corpo, J, INFO, LIM, eventos };
