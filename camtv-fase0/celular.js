/* Kit de testes CamTV, fase 0. Lado do celular (JavaScript moderno).
   1) entra na sala da TV; 2) mede a ida e volta pelo retransmissor e pelo canal direto (sem servidor de ajuda e com STUN);
   3) mede a câmera e a leitura do corpo em várias configurações; 4) teste longo de calor; 5) junta tudo num texto para copiar.
   Nada de imagem sai do aparelho. No relatório não entra endereço de rede, só o TIPO de caminho que funcionou. */
const C = window.CamTVCanal, $ = (id) => document.getElementById(id);
let bloqueios = 0; document.addEventListener('securitypolicyviolation', (e) => { bloqueios++; REL.metricasBarradas = { vezes: bloqueios, destino: String(e.blockedURI).slice(0, 60) }; });
const REL = { kit: C.VERSAO_KIT, quando: new Date().toISOString(), celular: {}, retransmissor: null, direto: [], camera: null, leitura: [], rosto: null, maos: null, longo: null, tv: null, erros: [] };
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
const linha = (onde, classe, texto) => { const d = document.createElement('div'); d.className = 'linha ' + classe; d.textContent = texto; $(onde).appendChild(d); return d; };
window.addEventListener('error', (e) => REL.erros.push(String(e.message).slice(0, 160)));
window.addEventListener('unhandledrejection', (e) => REL.erros.push('promessa: ' + String(e.reason && e.reason.message || e.reason).slice(0, 160)));

const nv = navigator;
REL.celular = { agente: nv.userAgent, janela: innerWidth + 'x' + innerHeight, densidade: devicePixelRatio, nucleos: nv.hardwareConcurrency || null, memoriaGB: nv.deviceMemory || null,
  webgpu: !!nv.gpu, telaAcesa: 'wakeLock' in nv, rede: nv.connection ? { tipo: nv.connection.effectiveType, rttMs: nv.connection.rtt } : null };

// ---------- 1. sala ----------
let canal = null, tvViu = false, ouvintes = [];
const ouvir = (f) => { ouvintes.push(f); return () => { ouvintes = ouvintes.filter((x) => x !== f); }; };
const esperarMsg = (teste, ms) => new Promise((ok) => { const tira = ouvir((m) => { if (teste(m)) { tira(); ok(m); } }); setTimeout(() => { tira(); ok(null); }, ms); });
if (/^#[A-Za-z]{4}$/.test(location.hash)) $('codigo').value = location.hash.slice(1).toUpperCase();
$('entrar').onclick = () => {
  const cod = $('codigo').value.trim().toUpperCase();
  if (!/^[A-Z]{4}$/.test(cod)) { $('sala').textContent = 'Digite as 4 letras que aparecem na TV.'; return; }
  $('entrar').disabled = true; $('sala').textContent = 'Ligando…';
  canal = C.abrir(cod, (m) => { if (m && m.t === 'tv' && !tvViu) { tvViu = true; REL.tvVista = { chromium: m.chromium, kit: m.kit }; $('sala').className = 'linha ok'; $('sala').textContent = '✓ TV encontrada (Chromium ' + m.chromium + ').'; $('rede').disabled = false; } ouvintes.slice().forEach((f) => f(m)); },
    (s, det) => { if (s === 'pronto') { REL.salaAbriuMs = det; if (!tvViu) $('sala').textContent = 'Sala aberta. Procurando a TV…'; } else if (s === 'erro' || s === 'caiu') { if (!tvViu) $('sala').textContent = 'Não consegui ligar (' + s + '). Confira a internet.'; } });
  const chama = setInterval(() => { if (tvViu) clearInterval(chama); else canal.mandar({ t: 'oi' }); }, 1500); canal.mandar({ t: 'oi' });
};
if ($('codigo').value) $('entrar').click();

// ---------- 2. conversa com a TV ----------
async function testeRetransmissor() {
  const idas = [], enviados = 100, mandou = {};
  const tira = ouvir((m) => { if (m.t === 'e' && mandou[m.n]) { idas.push(performance.now() - mandou[m.n]); delete mandou[m.n]; } });
  for (let n = 1; n <= enviados; n++) { mandou[n] = performance.now(); canal.mandar({ t: 'p', n, c: Date.now() }); await espera(100); }
  await espera(1500); tira();
  const r = C.resumo(idas) || { n: 0 }; r.enviados = enviados; r.perdidos = enviados - r.n;
  canal.mandar({ t: 'ida-fim', r }); return r;
}
let dcVivo = null;
async function testeDireto(modo) {
  const r = { modo, abriu: false, abriuEmMs: null, enviados: 0, recebidos: 0, ida: null, caminho: null, candidatos: [], erro: null, tv: null };
  canal.mandar({ t: 'rtc-ini', modo });
  const pode = await esperarMsg((m) => m.t === 'rtc-pode' || m.t === 'rtc-fim', 6000);
  if (!pode) { r.erro = 'a TV não respondeu'; return r; }
  if (pode.t === 'rtc-fim') { r.erro = pode.r && pode.r.erro; r.tv = pode.r; return r; }
  const pc = new RTCPeerConnection({ iceServers: modo === 'stun' ? [{ urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:stun.cloudflare.com:3478' }] : [] });
  const dc = pc.createDataChannel('pose', { ordered: false, maxRetransmits: 0 }); dc.binaryType = 'arraybuffer';
  const idas = [], mandou = new Map(), t0 = performance.now();
  pc.onicecandidate = (e) => { if (e.candidate) { const tp = / typ (\w+)/.exec(e.candidate.candidate); if (tp && !r.candidatos.includes(tp[1])) r.candidatos.push(tp[1]); if (/\.local /.test(e.candidate.candidate) && !r.candidatos.includes('mdns')) r.candidatos.push('mdns'); canal.mandar({ t: 'ic', de: 'cel', c: e.candidate.toJSON() }); } };
  const tira = ouvir((m) => { if (m.t === 'an') pc.setRemoteDescription({ type: 'answer', sdp: m.sdp }).catch((e) => { r.erro = 'resposta: ' + e.message; }); if (m.t === 'ic' && m.de === 'tv' && m.c) pc.addIceCandidate(m.c).catch(() => {}); });
  dc.onmessage = (ev) => { const v = new DataView(ev.data), n = v.getUint16(0); if (mandou.has(n)) { idas.push(performance.now() - mandou.get(n)); mandou.delete(n); } };
  try {
    await pc.setLocalDescription(await pc.createOffer());
    canal.mandar({ t: 'of', sdp: pc.localDescription.sdp });
    await new Promise((ok) => { dc.onopen = ok; setTimeout(ok, 12000); });
    if (dc.readyState === 'open') {
      r.abriu = true; r.abriuEmMs = Math.round(performance.now() - t0);
      for (let n = 1; n <= 300; n++) {
        const b = new ArrayBuffer(138), v = new DataView(b); v.setUint16(0, n); v.setUint32(2, Math.floor(performance.now()) >>> 0);
        for (let j = 0; j < 66; j++) v.setInt16(6 + j * 2, Math.round(Math.sin(n / 9 + j) * 3000 * (j % 2 ? 1 : 0.4)));
        mandou.set(n, performance.now()); try { dc.send(b); r.enviados++; } catch (e) { /* cheio */ } await espera(33);
      }
      await espera(800); r.recebidos = idas.length; r.ida = C.resumo(idas);
      const st = await pc.getStats(); let par = null;
      st.forEach((s) => { if (s.type === 'transport' && s.selectedCandidatePairId) par = st.get(s.selectedCandidatePairId); });
      if (!par) st.forEach((s) => { if (s.type === 'candidate-pair' && s.nominated && s.state === 'succeeded') par = s; });
      if (par) { const l = st.get(par.localCandidateId), re = st.get(par.remoteCandidateId); r.caminho = { meu: l && l.candidateType, daTv: re && re.candidateType, protocolo: l && l.protocol }; }
    } else r.erro = r.erro || 'não abriu em 12 s (estado ' + pc.iceConnectionState + ')';
  } catch (e) { r.erro = e.message; }
  canal.mandar({ t: 'rtc-fecha' });
  const fim = await esperarMsg((m) => m.t === 'rtc-fim', 4000); r.tv = fim && fim.r; tira();
  if (r.abriu && modo === 'stun') dcVivo = dc; else { try { pc.close(); } catch (e) { /* ok */ } }
  return r;
}
$('rede').onclick = async () => {
  $('rede').disabled = true; $('resRede').textContent = '';
  const a = linha('resRede', 'esp', 'Retransmissor: medindo…');
  const r = REL.retransmissor = await testeRetransmissor();
  a.className = 'linha ' + (r.n ? 'ok' : 'ruim'); a.textContent = r.n ? `✓ Retransmissor: ida e volta mediana ${r.mediana} ms, 95 % abaixo de ${r.p95} ms, ${r.perdidos} perdidos de ${r.enviados}` : '✗ Retransmissor: a TV não respondeu';
  for (const modo of ['local', 'stun']) {
    const nome = modo === 'local' ? 'Canal direto, só a rede de casa' : 'Canal direto, com ajuda para achar o caminho (STUN)';
    const b = linha('resRede', 'esp', nome + ': tentando…');
    const d = await testeDireto(modo); REL.direto.push(d);
    b.className = 'linha ' + (d.abriu ? 'ok' : 'ruim');
    b.textContent = d.abriu ? `✓ ${nome}: abriu em ${d.abriuEmMs} ms, ida e volta mediana ${d.ida ? d.ida.mediana : '?'} ms, 95 % abaixo de ${d.ida ? d.ida.p95 : '?'} ms, voltaram ${d.recebidos} de ${d.enviados}` : `✗ ${nome}: não abriu (${d.erro || 'sem motivo'})`;
    await espera(800);
  }
  $('rede').disabled = false; $('pisca').disabled = false;
};
// pisca o celular e a TV ao mesmo toque: filmando os dois em câmera lenta dá para contar o atraso
$('pisca').onclick = () => { const b = new ArrayBuffer(6); new DataView(b).setUint16(0, 65535); if (dcVivo && dcVivo.readyState === 'open') dcVivo.send(b); else canal.mandar({ t: 'pisca' }); document.body.style.background = '#fff'; setTimeout(() => { document.body.style.background = ''; }, 150); };

// ---------- 3. câmera e leitura do corpo ----------
const BIBLIOTECAS = { antiga: '../../kids/libs/mediapipe/', nova: 'libs/mediapipe-1.5.0/' };
const MODELOS = { leve: '../../kids/libs/mediapipe/pose_landmarker_lite.task', completo: 'libs/modelos/pose_landmarker_full.task' };
const CONFIGS = [['antiga', 'leve', 'GPU'], ['nova', 'leve', 'GPU'], ['nova', 'leve', 'CPU'], ['nova', 'completo', 'GPU']];
let fluxo = null, melhor = null, trava = null;
const ordem = (txt) => { const o = $('ordem'); o.style.display = txt ? 'block' : 'none'; o.textContent = txt || ''; };
const cheia = (sim) => $('vista').classList.toggle('cheia', sim);
$('sairCheia').onclick = () => cheia(false);
async function ligarCamera() {
  if (fluxo) return;
  fluxo = await nv.mediaDevices.getUserMedia({ audio: false, video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 30 } } });
  const v = $('video'); v.srcObject = fluxo; await v.play(); $('vista').style.display = 'block';
  const tr = fluxo.getVideoTracks()[0], cfg = tr.getSettings(), cap = tr.getCapabilities ? tr.getCapabilities() : {};
  const cams = (await nv.mediaDevices.enumerateDevices()).filter((d) => d.kind === 'videoinput');
  REL.camera = { largura: cfg.width, altura: cfg.height, quadros: cfg.frameRate, lado: cfg.facingMode || null, zoom: cap.zoom ? [cap.zoom.min, cap.zoom.max] : null, quantas: cams.length, nomes: cams.map((c) => c.label.replace(/[0-9a-f]{8,}/gi, '').slice(0, 40)) };
  try { if ('wakeLock' in nv) trava = await nv.wakeLock.request('screen'); } catch (e) { /* sem trava */ }
}
function desenhar(pts) {
  const c = $('pontos'), v = $('video'); if (c.width !== v.videoWidth) { c.width = v.videoWidth; c.height = v.videoHeight; }
  const x = c.getContext('2d'); x.clearRect(0, 0, c.width, c.height); if (!pts) return; x.fillStyle = '#ffd166';
  for (const p of pts) { x.beginPath(); x.arc(p.x * c.width, p.y * c.height, 5, 0, 6.2832); x.fill(); }
}
async function medirLeitura([bib, modelo, onde], segundos, aCada) {
  const r = { biblioteca: bib, modelo, onde, carregouMs: null, erro: null };
  let leitor = null;
  try {
    const t0 = performance.now();
    const M = await import(new URL(BIBLIOTECAS[bib] + 'vision_bundle.mjs', location.href).href);
    const arquivos = await M.FilesetResolver.forVisionTasks(new URL(BIBLIOTECAS[bib] + (bib === 'nova' ? 'wasm' : ''), location.href).href.replace(/\/$/, ''));
    leitor = await M.PoseLandmarker.createFromOptions(arquivos, { baseOptions: { modelAssetPath: new URL(MODELOS[modelo], location.href).href, delegate: onde }, runningMode: 'VIDEO', numPoses: 1 });
    r.carregouMs = Math.round(performance.now() - t0);
    const v = $('video'), custos = [], intervalos = []; let comCorpo = 0, quadros = 0, ant = 0, ultimoT = -1, fatia = [], inicio = performance.now(), proxFatia = inicio + (aCada || 1e12);
    await new Promise((fim) => {
      const passo = () => {
        const agora = performance.now();
        if (agora - inicio > segundos * 1000) { fim(); return; }
        if (v.currentTime !== ultimoT) {
          ultimoT = v.currentTime; const a = performance.now(); const res = leitor.detectForVideo(v, a); const custo = performance.now() - a;
          quadros++; if (quadros > 3) { custos.push(custo); fatia.push(custo); if (ant) intervalos.push(a - ant); } ant = a;
          const pts = res.landmarks && res.landmarks[0]; if (pts) { comCorpo++; if (dcVivo && dcVivo.readyState === 'open') { const b = new ArrayBuffer(138), d = new DataView(b); d.setUint16(0, 0); for (let j = 0; j < 33; j++) { d.setInt16(6 + j * 4, Math.round((pts[j].x - 0.5) * 10000)); d.setInt16(8 + j * 4, Math.round((pts[j].y - 0.5) * 10000)); } try { dcVivo.send(b); } catch (e) { /* cheio */ } } }
          desenhar(pts);
        }
        if (aCada && agora > proxFatia) { (r.fatias = r.fatias || []).push(C.resumo(fatia).mediana); fatia = []; proxFatia += aCada; }
        requestAnimationFrame(passo);
      };
      requestAnimationFrame(passo);
    });
    r.custoMs = C.resumo(custos); const iv = C.resumo(intervalos); r.leiturasPorSegundo = iv ? Math.round(10000 / iv.media) / 10 : 0; r.comCorpoPct = quadros ? Math.round(100 * comCorpo / quadros) : 0;
  } catch (e) { r.erro = String(e.message || e).slice(0, 200); }
  try { if (leitor) leitor.close(); } catch (e) { /* ok */ }
  return r;
}
$('cam').onclick = async () => {
  $('cam').disabled = true; $('resCam').textContent = '';
  try { await ligarCamera(); } catch (e) { linha('resCam', 'ruim', '✗ Câmera não abriu: ' + e.message); REL.camera = { erro: e.message }; $('cam').disabled = false; return; }
  linha('resCam', 'ok', `✓ Câmera: ${REL.camera.largura}×${REL.camera.altura} a ${Math.round(REL.camera.quadros)} quadros por segundo; ${REL.camera.quantas} câmera(s) no aparelho`);
  REL.leitura = []; cheia(true);
  for (const cfg of CONFIGS) {
    ordem(`CORPO INTEIRO NA TELA · ${REL.leitura.length + 1} de ${CONFIGS.length}`);
    const nome = `Biblioteca ${cfg[0]}, modelo ${cfg[1]}, ${cfg[2] === 'GPU' ? 'placa de vídeo' : 'processador'}`;
    const l = linha('resCam', 'esp', nome + ': medindo…');
    const r = await medirLeitura(cfg, 10); REL.leitura.push(r);
    l.className = 'linha ' + (r.erro ? 'ruim' : 'ok');
    l.textContent = r.erro ? `✗ ${nome}: ${r.erro}` : `✓ ${nome}: ${r.custoMs.mediana} ms por leitura (95 % abaixo de ${r.custoMs.p95}), ${r.leiturasPorSegundo} leituras por segundo, corpo visto em ${r.comCorpoPct} % · carregou em ${r.carregouMs} ms`;
    if (!r.erro && (!melhor || r.custoMs.mediana < melhor.r.custoMs.mediana)) melhor = { cfg, r };
  }
  ordem(''); cheia(false); desenhar(null); $('cam').disabled = false; $('longo').disabled = !melhor; $('rosto').disabled = false;
};
// ---------- 3b. rosto e mãos, com a página pedindo cada gesto ----------
async function ler(segundos, cadaQuadro) {
  const v = $('video'), custos = []; let ult = -1; const ini = performance.now();
  await new Promise((fim) => { const passo = () => { const ag = performance.now(); if (ag - ini > segundos * 1000) { fim(); return; } if (v.currentTime !== ult) { ult = v.currentTime; const c = cadaQuadro(v, ag); if (c !== null) custos.push(c); } requestAnimationFrame(passo); }; requestAnimationFrame(passo); });
  return C.resumo(custos);
}
const mediana = (l) => { if (!l.length) return null; const s = l.slice().sort((a, b) => a - b); return Math.round(s[Math.floor(s.length / 2)] * 100) / 100; };
async function testeRosto(M, arquivos) {
  const r = { passos: [], erro: null };
  const leitor = await M.FaceLandmarker.createFromOptions(arquivos, { baseOptions: { modelAssetPath: new URL('libs/modelos/face_landmarker.task', location.href).href, delegate: 'GPU' }, runningMode: 'VIDEO', numFaces: 1, outputFaceBlendshapes: true });
  const PASSOS = [['neutro', 'Rosto normal, olhando para o celular'], ['boca', 'ABRA BEM A BOCA'], ['sorriso', 'SORRIA'], ['piscar', 'FECHE OS OLHOS'], ['sobrancelha', 'LEVANTE AS SOBRANCELHAS'], ['bochecha', 'ENCHA AS BOCHECHAS'], ['cabeca', 'INCLINE A CABEÇA PARA O OMBRO'], ['longe', 'AGORA A 2 METROS, rosto normal']];
  const SINAIS = ['jawOpen', 'mouthSmileLeft', 'mouthSmileRight', 'eyeBlinkLeft', 'eyeBlinkRight', 'browInnerUp', 'cheekPuff', 'mouthPucker'];
  for (const [id, texto] of PASSOS) {
    ordem(texto); await espera(id === 'longe' ? 6000 : 1500);
    const col = {}; SINAIS.forEach((n) => { col[n] = []; }); const giro = []; let viu = 0, tot = 0;
    const custo = await ler(4, (v, ag) => { const a = performance.now(); const res = leitor.detectForVideo(v, ag); const c = performance.now() - a; tot++;
      const bs = res.faceBlendshapes && res.faceBlendshapes[0], pts = res.faceLandmarks && res.faceLandmarks[0];
      if (bs && pts) { viu++; for (const k of bs.categories) if (col[k.categoryName]) col[k.categoryName].push(k.score); giro.push(Math.atan2(pts[263].y - pts[33].y, pts[263].x - pts[33].x) * 57.3); desenhar(pts.filter((_, i) => i % 6 === 0)); } else desenhar(null);
      return c; });
    const sinais = {}; SINAIS.forEach((n) => { sinais[n] = mediana(col[n]); });
    r.passos.push({ id, vistoPct: tot ? Math.round(100 * viu / tot) : 0, custoMs: custo && custo.mediana, sinais, giroGraus: mediana(giro) });
  }
  leitor.close(); return r;
}
async function testeMaos(M, arquivos) {
  const r = { passos: [], erro: null };
  const leitor = await M.GestureRecognizer.createFromOptions(arquivos, { baseOptions: { modelAssetPath: new URL('libs/modelos/gesture_recognizer.task', location.href).href, delegate: 'GPU' }, runningMode: 'VIDEO', numHands: 2 });
  const GESTOS = [['Open_Palm', 'MÃO ABERTA'], ['Closed_Fist', 'PUNHO FECHADO'], ['Thumb_Up', 'JOINHA'], ['Victory', 'V DE VITÓRIA']];
  for (const dist of ['perto (meio metro)', 'longe (2 metros)']) {
    ordem('Mãos: fique ' + dist.toUpperCase()); await espera(dist[0] === 'l' ? 6000 : 2500);
    for (const [alvo, texto] of GESTOS) {
      ordem(texto + ' · ' + dist); await espera(1500);
      let comMao = 0, certo = 0, tot = 0; const vistos = {};
      const custo = await ler(4, (v, ag) => { const a = performance.now(); const res = leitor.recognizeForVideo(v, ag); const c = performance.now() - a; tot++;
        if (res.landmarks && res.landmarks.length) { comMao++; const g = res.gestures[0] && res.gestures[0][0] ? res.gestures[0][0].categoryName : 'None'; vistos[g] = (vistos[g] || 0) + 1; if (res.gestures.some((x) => x[0] && x[0].categoryName === alvo)) certo++; desenhar(res.landmarks[0]); } else desenhar(null);
        return c; });
      r.passos.push({ distancia: dist[0] === 'l' ? 'longe' : 'perto', alvo, maoVistaPct: tot ? Math.round(100 * comMao / tot) : 0, certoPct: tot ? Math.round(100 * certo / tot) : 0, vistos, custoMs: custo && custo.mediana });
    }
  }
  leitor.close(); return r;
}
$('rosto').onclick = async () => {
  $('rosto').disabled = true; $('resRosto').textContent = '';
  try {
    await ligarCamera(); cheia(true); ordem('Preparando… fique a 1 metro do celular');
    const M = await import(new URL(BIBLIOTECAS.nova + 'vision_bundle.mjs', location.href).href);
    const arquivos = await M.FilesetResolver.forVisionTasks(new URL(BIBLIOTECAS.nova + 'wasm', location.href).href);
    const l1 = linha('resRosto', 'esp', 'Rosto: siga os pedidos em amarelo…');
    try { REL.rosto = await testeRosto(M, arquivos); const p = REL.rosto.passos, n = p[0].sinais, f = (i, k) => p[i].sinais[k];
      l1.className = 'linha ok'; l1.textContent = `✓ Rosto visto em ${p[0].vistoPct} % · ${p[0].custoMs} ms por leitura · boca ${n.jawOpen}→${f(1, 'jawOpen')} · sorriso ${n.mouthSmileLeft}→${f(2, 'mouthSmileLeft')} · piscar ${n.eyeBlinkLeft}→${f(3, 'eyeBlinkLeft')} · sobrancelha ${n.browInnerUp}→${f(4, 'browInnerUp')} · bochecha ${n.cheekPuff}→${f(5, 'cheekPuff')} · cabeça ${p[0].giroGraus}°→${p[6].giroGraus}° · a 2 metros o rosto foi visto em ${p[7].vistoPct} %`;
    } catch (e) { REL.rosto = { erro: String(e.message || e).slice(0, 200) }; l1.className = 'linha ruim'; l1.textContent = '✗ Rosto: ' + REL.rosto.erro; }
    const l2 = linha('resRosto', 'esp', 'Mãos: siga os pedidos em amarelo…');
    try { REL.maos = await testeMaos(M, arquivos); const p = REL.maos.passos, md = (d) => Math.round(p.filter((x) => x.distancia === d).reduce((a, x) => a + x.certoPct, 0) / 4);
      l2.className = 'linha ok'; l2.textContent = `✓ Mãos: gesto certo em ${md('perto')} % do tempo de perto e ${md('longe')} % de longe · ${p[0].custoMs} ms por leitura`;
    } catch (e) { REL.maos = { erro: String(e.message || e).slice(0, 200) }; l2.className = 'linha ruim'; l2.textContent = '✗ Mãos: ' + REL.maos.erro; }
  } catch (e) { linha('resRosto', 'ruim', '✗ ' + e.message); }
  ordem(''); cheia(false); desenhar(null); $('rosto').disabled = false;
};

$('longo').onclick = async () => {
  $('longo').disabled = true; $('resLongo').textContent = '';
  const l = linha('resLongo', 'esp', 'Rodando 5 minutos na configuração mais rápida. Pode ficar parado ou se mexer; não saia desta tela.');
  let bat0 = null; try { const b = await nv.getBattery(); bat0 = b.level; } catch (e) { /* sem leitura de bateria */ }
  cheia(true); ordem('TESTE DE 5 MINUTOS · pode se mexer ou ficar parado');
  const r = await medirLeitura(melhor.cfg, 300, 30000); ordem(''); cheia(false);
  let bat1 = null; try { const b = await nv.getBattery(); bat1 = b.level; } catch (e) { /* idem */ }
  r.bateriaPct = bat0 !== null ? [Math.round(bat0 * 100), Math.round(bat1 * 100)] : null; REL.longo = r;
  const f = r.fatias || []; l.className = 'linha ' + (r.erro ? 'ruim' : 'ok');
  l.textContent = r.erro ? '✗ ' + r.erro : `✓ Custo por leitura a cada 30 s (ms): ${f.join(' · ')}. ${f.length > 1 && f[f.length - 1] > f[0] * 1.3 ? 'Ficou mais lento com o tempo (sinal de aquecimento).' : 'Ficou estável.'}` + (r.bateriaPct ? ` Bateria: ${r.bateriaPct[0]} % → ${r.bateriaPct[1]} %.` : '');
  desenhar(null); $('longo').disabled = false;
};

// ---------- 5. resultado ----------
$('gerar').onclick = async () => {
  if (canal && tvViu) { canal.mandar({ t: 'rel-pede' }); const m = await esperarMsg((x) => x.t === 'rel-tv', 5000); REL.tv = m ? m.r : 'a TV não respondeu ao pedido de relatório'; }
  $('saida').value = '=== RESULTADO CAMTV FASE 0 ===\n' + JSON.stringify(REL) + '\n=== FIM ===';
};
$('copiar').onclick = async () => { const t = $('saida'); try { await nv.clipboard.writeText(t.value); $('copiar').textContent = '✓ Copiado'; } catch (e) { t.select(); document.execCommand('copy'); $('copiar').textContent = '✓ Copiado'; } };
window.CamTVRel = REL;
