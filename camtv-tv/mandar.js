/* CamTV · teste "vídeo ao vivo". Lado de quem manda (celular ou computador): pode usar JavaScript moderno.
   Desenha um vídeo de teste num quadro (nada de câmera) e manda para a TV por ligação direta (WebRTC), em três rodadas.
   Nenhum endereço de rede é guardado nem mostrado: só o tipo de cada caminho. */
(() => {
  'use strict';
  const C = window.CamTVCanal, $ = (id) => document.getElementById(id);
  const RAPIDO = /[?&]rapido=1/.test(location.search), DURA = RAPIDO ? 2500 : 12000;
  const AJUDA = [{ urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:stun.cloudflare.com:3478' }];
  const RODADAS = [{ formato: 'H264', largura: 1280, altura: 720 }, { formato: 'VP8', largura: 1280, altura: 720 }, { formato: 'H264', largura: 1920, altura: 1080 }];
  const quadro = $('desenho'), cx = quadro.getContext('2d'), espera = (ms) => new Promise((ok) => setTimeout(ok, ms));
  let canal = null, ouvintes = [], n = 0;
  const estado = (txt) => { $('estado').textContent = txt; };

  // o vídeo de teste: barras que andam, um relógio em milésimos e o número do quadro
  setInterval(() => {
    const W = quadro.width, H = quadro.height, t = performance.now();
    cx.fillStyle = '#10163a'; cx.fillRect(0, 0, W, H);
    ['#ffd166', '#7be495', '#9db4ff', '#ff8b8b'].forEach((cor, i) => { cx.fillStyle = cor; cx.fillRect(((t / (3 + i)) + i * W / 4) % W, H * (0.1 + i * 0.12), W * 0.08, H * 0.1); });
    cx.fillStyle = '#fff'; cx.font = 'bold ' + Math.round(H * 0.22) + 'px Arial'; cx.textAlign = 'center'; cx.fillText((Math.floor(t) % 100000).toString().padStart(5, '0'), W / 2, H * 0.82);
    cx.font = Math.round(H * 0.06) + 'px Arial'; cx.fillText(W + ' x ' + H + ' · quadro ' + (++n), W / 2, H * 0.94);
  }, 33);

  const ouvir = (tipo, ms) => new Promise((ok) => { const o = { tipo, ok }; ouvintes.push(o); setTimeout(() => { ouvintes = ouvintes.filter((x) => x !== o); ok(null); }, ms); });
  const tipoDe = (c) => { const m = / typ (\w+)/.exec(c), nome = m ? m[1] : '?'; return nome === 'host' && /\.local /.test(c) ? 'host escondido' : nome; };

  async function rodada(cfg, num) {
    estado('Rodada ' + num + ' de ' + RODADAS.length + ': ' + cfg.formato + ', ' + cfg.largura + ' x ' + cfg.altura + '…');
    quadro.width = cfg.largura; quadro.height = cfg.altura;
    canal.mandar({ t: 'v-ini', n: num, de: RODADAS.length, ...cfg });
    const pode = await ouvir('v-pode', 5000), candidatosDe = [];
    if (!pode) return { abriu: false };
    const fim = async (erro) => { canal.mandar({ t: 'v-fecha', n: num, candidatosDe, erro }); const r = await ouvir('v-fim', 4000); return (r && r.r) || { abriu: false }; };
    if (!pode.rtc) return fim();
    const todos = (RTCRtpSender.getCapabilities && RTCRtpSender.getCapabilities('video') || { codecs: [] }).codecs;
    const escolhidos = todos.filter((c) => c.mimeType.toLowerCase() === 'video/' + cfg.formato.toLowerCase());
    if (!escolhidos.length) return fim('quem manda não tem o formato ' + cfg.formato);
    const pc = new RTCPeerConnection({ iceServers: AJUDA }), imagem = quadro.captureStream(30);
    try {
      const via = pc.addTransceiver(imagem.getVideoTracks()[0], { direction: 'sendonly', streams: [imagem] });
      if (via.setCodecPreferences) via.setCodecPreferences([...escolhidos, ...todos.filter((c) => /rtx|red|ulpfec/i.test(c.mimeType))]);
      pc.onicecandidate = (e) => { if (e.candidate && e.candidate.candidate) { const tp = tipoDe(e.candidate.candidate); if (!candidatosDe.includes(tp)) candidatosDe.push(tp); canal.mandar({ t: 'v-ic', de: 'de', c: e.candidate.toJSON() }); } };
      const gelo = (m) => { if (m.de === 'tv' && m.c) pc.addIceCandidate(m.c).catch(() => {}); }; ouvintes.push({ tipo: 'v-ic', ok: gelo, fica: true });
      await pc.setLocalDescription(await pc.createOffer()); canal.mandar({ t: 'v-of', sdp: pc.localDescription.sdp });
      const resposta = await ouvir('v-an', 6000);
      if (resposta) await pc.setRemoteDescription({ type: 'answer', sdp: resposta.sdp });
      await espera(DURA);
      return await fim(resposta ? undefined : 'a TV não respondeu ao pedido de vídeo');
    } catch (e) { return fim('quem manda: ' + e.message); }
    finally { ouvintes = ouvintes.filter((x) => !x.fica); imagem.getTracks().forEach((x) => x.stop()); pc.close(); }
  }
  async function tudo() {
    $('btPermissao').hidden = true; $('ajuda').hidden = true;
    let abriu = false;
    for (let i = 0; i < RODADAS.length; i++) { const r = await rodada(RODADAS[i], i + 1); if (r.abriu) abriu = true; }
    canal.mandar({ t: 'v-acabou', abriu });
    if (abriu) estado('Pronto. Olhe a TV e tire uma foto da tela dela.');
    else { estado('A ligação direta não abriu. A TV mostra os detalhes: tire uma foto da tela dela.'); $('ajuda').hidden = false; $('btPermissao').hidden = false; }
  }
  async function entrar(codigo) {
    $('entrada').hidden = true; estado('Ligando com a TV ' + codigo + '…');
    canal = C.abrir(codigo, (m) => { if (!m || typeof m.t !== 'string') return; ouvintes.filter((o) => o.tipo === m.t).forEach((o) => { if (!o.fica) ouvintes = ouvintes.filter((x) => x !== o); o.ok(m); }); });
    for (;;) { canal.mandar({ t: 'v-oi' }); if (await ouvir('v-tv', 1000)) break; }
    tudo();
  }
  $('btPermissao').onclick = async () => {
    try { const s = await navigator.mediaDevices.getUserMedia({ video: true }); s.getTracks().forEach((x) => x.stop()); } catch (e) { estado('Sem a permissão da câmera. Dá para repetir mesmo assim.'); }
    tudo();
  };
  $('btEntrar').onclick = () => { const c = $('codigoDigitado').value.trim().toUpperCase(); if (/^[A-Z]{4}$/.test(c)) entrar(c); else estado('O código tem 4 letras. Olhe na TV.'); };
  if (/^#[A-Za-z]{4}$/.test(location.hash)) entrar(location.hash.slice(1).toUpperCase()); else { $('entrada').hidden = false; estado('Esperando o código.'); }
})();
