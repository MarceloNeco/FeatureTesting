/* CamTV · teste "vídeo ao vivo". Lado da TV: JavaScript antigo de propósito (Chromium 79).
   Outro aparelho (celular ou computador) manda um vídeo de teste, feito de desenho, por ligação direta (WebRTC).
   A TV mostra se a ligação abriu, quantos quadros recebeu e perdeu e qual decodificador usou.
   Nenhuma câmera é usada nesta página. Nenhum endereço de rede é guardado nem mostrado: só o tipo de cada caminho. */
(function () {
  'use strict';
  var C = window.CamTVCanal, $ = function (id) { return document.getElementById(id); };
  var AJUDA = [{ urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:stun.cloudflare.com:3478' }];
  var guardado = null; try { guardado = sessionStorage.getItem('camtv-tv-codigo'); } catch (e) { /* sem memória: sorteia */ }
  // o mesmo código enquanto a TV não fechar o navegador: quem já entrou pelo celular não fica em outra sala se a página abrir de novo
  var codigo = /^#[A-Z]{4}$/.test(location.hash) ? location.hash.slice(1) : /^[A-Z]{4}$/.test(guardado || '') ? guardado : C.codigoNovo(), base = location.href.replace(/[?#].*$/, '').replace(/[^/]*$/, '');
  try { sessionStorage.setItem('camtv-tv-codigo', codigo); } catch (e) { /* segue sem guardar */ }
  var R = { rodadas: [], acabou: false }, canal = null, pc = null, t = null, video = $('video'), tabela = $('tabela');
  window.CamTVVideo = R;
  $('codigo').textContent = codigo; $('end').textContent = (base + 'mandar.html').replace(/^https?:\/\//, '');
  try {
    var q = qrcode(0, 'M'); q.addData(base + 'mandar.html#' + codigo); q.make();
    var n = q.getModuleCount(), cx = $('qr').getContext('2d'), lado = Math.floor(330 / (n + 2)), ini = Math.floor((330 - lado * n) / 2), a, b;
    cx.fillStyle = '#fff'; cx.fillRect(0, 0, 330, 330); cx.fillStyle = '#000';
    for (a = 0; a < n; a++) for (b = 0; b < n; b++) if (q.isDark(a, b)) cx.fillRect(ini + b * lado, ini + a * lado, lado, lado);
  } catch (e) { /* sem o quadrado, o código digitado resolve */ }

  function estado(txt, classe) { $('estado').textContent = txt; $('estado').className = classe || 'esp'; }
  function linha(celulas, cabeca) { var tr = document.createElement('tr'), k, td; for (k = 0; k < celulas.length; k++) { td = document.createElement(cabeca ? 'th' : 'td'); td.textContent = celulas[k]; tr.appendChild(td); } tabela.appendChild(tr); }
  linha(['Formato', 'Imagem', 'Abriu?', 'Quadros', 'Perdidos', 'Por segundo', 'Decodificador', 'Caminhos: TV / outro'], true);
  function tipo(c) { var m = / typ (\w+)/.exec(c), nome = m ? m[1] : '?'; return nome === 'host' && /\.local /.test(c) ? 'host escondido' : nome; }
  function junta(lista, v) { if (lista.indexOf(v) < 0) lista.push(v); }
  function fechar() { if (pc) { try { pc.close(); } catch (e) { /* ok */ } pc = null; } try { video.srcObject = null; } catch (e) { /* ok */ } }

  function comecar(msg) {
    fechar(); R.acabou = false; $('fim').textContent = '';
    t = { n: msg.n, formato: msg.formato, largura: msg.largura, altura: msg.altura, abriu: false, quadros: 0, perdidos: 0, qps: 0, decodificador: '', estado: 'novo', candidatosTv: [], candidatosDe: [], erro: null, desde: 0 };
    estado('Rodada ' + msg.n + ' de ' + msg.de + ': ' + msg.formato + ', ' + msg.largura + ' x ' + msg.altura + '…');
    if (typeof RTCPeerConnection !== 'function') { t.erro = 'a TV não tem ligação direta (WebRTC)'; canal.mandar({ t: 'v-pode', n: msg.n, rtc: false }); return; }
    canal.mandar({ t: 'v-pode', n: msg.n, rtc: true });
  }
  function atender(sdp, jaTirou) {
    var meu = t;
    try {
      pc = new RTCPeerConnection({ iceServers: AJUDA });
      pc.onicecandidate = function (e) { if (e.candidate && e.candidate.candidate) { junta(meu.candidatosTv, tipo(e.candidate.candidate)); canal.mandar({ t: 'v-ic', de: 'tv', c: { candidate: e.candidate.candidate, sdpMid: e.candidate.sdpMid, sdpMLineIndex: e.candidate.sdpMLineIndex } }); } };
      pc.oniceconnectionstatechange = function () { if (!pc) return; meu.estado = pc.iceConnectionState; if ((meu.estado === 'connected' || meu.estado === 'completed') && !meu.abriu) { meu.abriu = true; meu.desde = Date.now(); } };
      pc.ontrack = function (e) { try { video.srcObject = e.streams && e.streams[0] ? e.streams[0] : new MediaStream([e.track]); var p = video.play(); if (p && p['catch']) p['catch'](function () { /* mudo, toca sozinho */ }); } catch (x) { meu.erro = 'tocar: ' + x.message; } };
      pc.setRemoteDescription({ type: 'offer', sdp: sdp }).then(function () { return pc.createAnswer(); }).then(function (r) { return pc.setLocalDescription(r); }).then(function () { canal.mandar({ t: 'v-an', sdp: pc.localDescription.sdp }); })['catch'](function (e) {
        meu.erro = (meu.erro ? meu.erro + ' | ' : '') + e.message;
        if (!jaTirou) { fechar(); atender(sdp.replace(/a=extmap-allow-mixed\r\n/g, ''), true); }
      });
    } catch (e) { meu.erro = 'criar: ' + e.message; }
  }
  function terminar(msg) {
    var meu = t; if (!meu) return;
    if (msg.candidatosDe) meu.candidatosDe = msg.candidatosDe;
    if (msg.erro) meu.erro = (meu.erro ? meu.erro + ' | ' : '') + msg.erro;
    function gravar() {
      if (meu.abriu && meu.desde) meu.qps = Math.round(meu.quadros * 10000 / Math.max(1, Date.now() - meu.desde)) / 10;
      if (meu.abriu && !meu.decodificador) meu.decodificador = 'não informado';
      delete meu.desde; R.rodadas.push(meu);
      linha([meu.formato, meu.largura + ' x ' + meu.altura, meu.abriu ? 'sim' : 'não', meu.quadros, meu.perdidos, meu.qps, meu.decodificador || (meu.erro ? meu.erro.slice(0, 40) : '-'), (meu.candidatosTv.join(', ') || '-') + ' / ' + (meu.candidatosDe.join(', ') || '-')]);
      canal.mandar({ t: 'v-fim', n: meu.n, r: meu }); fechar(); t = null;
    }
    if (!pc || !pc.getStats) { gravar(); return; }
    var pr; try { pr = pc.getStats(); } catch (e) { gravar(); return; }
    if (!pr || !pr.then) { gravar(); return; }
    pr.then(function (st) {
      st.forEach(function (s) {
        var deVideo = s.kind === 'video' || s.mediaType === 'video' || typeof s.framesDecoded === 'number';
        if (!deVideo || (s.type !== 'inbound-rtp' && s.type !== 'track')) return;
        if (s.framesDecoded > meu.quadros) meu.quadros = s.framesDecoded;
        if (s.framesDropped > meu.perdidos) meu.perdidos = s.framesDropped;
        if (s.decoderImplementation) meu.decodificador = String(s.decoderImplementation);
      });
      gravar();
    })['catch'](gravar);
  }
  function receber(msg) {
    if (!msg || typeof msg.t !== 'string') return;
    if (msg.t === 'v-oi') { estado('Aparelho conectado. Começando…'); canal.mandar({ t: 'v-tv' }); return; }
    if (msg.t === 'v-ini') { comecar(msg); return; }
    if (msg.t === 'v-of' && t) { atender(msg.sdp, false); return; }
    if (msg.t === 'v-ic' && msg.de === 'de' && pc && msg.c) { try { var p = pc.addIceCandidate(msg.c); if (p && p['catch']) p['catch'](function () { /* candidato recusado: segue */ }); } catch (e) { /* segue */ } return; }
    if (msg.t === 'v-fecha') { terminar(msg); return; }
    if (msg.t === 'v-acabou') {
      R.acabou = true;
      estado(msg.abriu ? 'Terminou: o vídeo ao vivo chegou na TV.' : 'Terminou: a ligação direta não abriu. Veja o aviso no outro aparelho.', msg.abriu ? 'ok' : 'ruim');
      $('fim').textContent = 'Tire uma foto desta tela e mande na conversa. Depois aperte Voltar no controle.';
    }
  }
  canal = C.abrir(codigo, receber, function (s, det) { if (s === 'erro' || s === 'caiu') estado('Sem ligação com o serviço de recados (' + s + (det ? ' ' + det : '') + '). Tentando de novo…', 'ruim'); });
})();
