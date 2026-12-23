/* Kit de testes CamTV, fase 0. Lado da TV.
   JavaScript antigo de propósito (Chromium 76/79): sem ?. sem ?? sem gap em flex.
   A página faz sozinha: o que o navegador entende, velocidade de desenho (canvas e WebGL), teclas do controle,
   pareamento com o celular, e responde aos testes de ida e volta que o celular dispara (retransmissor e canal direto).
   No fim manda o relatório para o celular, que é onde o dono copia o resultado. */
(function () {
  'use strict';
  var C = window.CamTVCanal, $ = function (id) { return document.getElementById(id); };
  var REL = { kit: C.VERSAO_KIT, quando: new Date().toISOString(), tv: {}, funcoes: {}, desenho: {}, teclas: [], canal: {}, direto: [], erros: [] };
  var passos = {}, ordem = ['nav', 'canvas', 'webgl', 'canal', 'cel', 'ida', 'direto', 'fim'];
  var nomes = { nav: 'Navegador da TV', canvas: 'Desenho simples (canvas)', webgl: 'Desenho 3D (WebGL)', canal: 'Ligação com a internet (retransmissor)', cel: 'Celular entrou na sala', ida: 'Ida e volta pelo retransmissor', direto: 'Canal direto TV ↔ celular (WebRTC)', fim: 'Relatório enviado ao celular' };
  var i;
  for (i = 0; i < ordem.length; i++) { var d = document.createElement('div'); d.className = 'passo'; d.innerHTML = '<b class="esp">…</b> ' + nomes[ordem[i]] + ' <span></span>'; $('passos').appendChild(d); passos[ordem[i]] = d; }
  function marca(k, estado, texto) { var d = passos[k]; if (!d) return; var b = d.getElementsByTagName('b')[0], s = d.getElementsByTagName('span')[0]; b.className = estado; b.textContent = estado === 'ok' ? '✓' : estado === 'ruim' ? '✗' : '…'; s.textContent = texto ? '· ' + texto : ''; }
  window.onerror = function (msg, arq, lin) { REL.erros.push(String(msg).slice(0, 160) + ' @' + String(arq).split('/').pop() + ':' + lin); };

  // ---------- 1. o navegador ----------
  function tem(f) { try { return !!f(); } catch (e) { return false; } }
  function sint(cod) { try { new Function(cod); return true; } catch (e) { return false; } }
  var nv = navigator;
  REL.tv = { agente: nv.userAgent, janela: window.innerWidth + 'x' + window.innerHeight, tela: screen.width + 'x' + screen.height, densidade: window.devicePixelRatio || 1,
    nucleos: nv.hardwareConcurrency || null, memoriaGB: nv.deviceMemory || null, idioma: nv.language, seguro: location.protocol === 'https:', endereco: location.host + location.pathname };
  var m = /Chrom(?:e|ium)\/(\d+)/.exec(nv.userAgent); REL.tv.chromium = m ? +m[1] : null;
  REL.tv.webos = /Web0S|webOS/i.test(nv.userAgent); REL.tv.tizen = /Tizen/i.test(nv.userAgent);
  REL.funcoes = {
    encadeamento: sint('var a={};return a?.b'), nulo: sint('var a=null;return a??1'), assincrono: sint('async function f(){await 1}'),
    modulo: tem(function () { return 'noModule' in HTMLScriptElement.prototype; }),
    flexGap: (function () { try { var p = document.createElement('div'); p.style.cssText = 'display:flex;flex-direction:column;gap:10px;position:absolute;visibility:hidden'; p.innerHTML = '<div style="height:10px"></div><div style="height:10px"></div>'; document.body.appendChild(p); var h = p.offsetHeight; document.body.removeChild(p); return h === 30; } catch (e) { return false; } })(),
    aspectRatio: tem(function () { return CSS.supports('aspect-ratio', '1/1'); }), has: tem(function () { document.querySelector(':has(a)'); return true; }),
    websocket: typeof WebSocket === 'function', webrtc: typeof RTCPeerConnection === 'function',
    canalDeDados: tem(function () { return RTCPeerConnection.prototype.createDataChannel; }),
    webgl: tem(function () { return document.createElement('canvas').getContext('webgl'); }), webgl2: tem(function () { return document.createElement('canvas').getContext('webgl2'); }),
    webgpu: tem(function () { return navigator.gpu; }), wasm: typeof WebAssembly === 'object',
    wasmSimd: tem(function () { return WebAssembly.validate(new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0, 1, 5, 1, 96, 0, 1, 123, 3, 2, 1, 0, 10, 10, 1, 8, 0, 65, 0, 253, 15, 253, 98, 11])); }),
    servico: 'serviceWorker' in navigator, cache: 'caches' in window, guardar: tem(function () { localStorage.setItem('camtv', '1'); return localStorage.getItem('camtv') === '1'; }),
    indexeddb: tem(function () { return window.indexedDB; }), audio: tem(function () { return window.AudioContext || window.webkitAudioContext; }),
    telaAcesa: 'wakeLock' in navigator, controleJogo: tem(function () { return navigator.getGamepads; }), camera: tem(function () { return navigator.mediaDevices.getUserMedia; }),
    h264: tem(function () { return document.createElement('video').canPlayType('video/mp4; codecs="avc1.42E01E"'); }), vp9: tem(function () { return document.createElement('video').canPlayType('video/webm; codecs="vp9"'); })
  };
  try { var gl0 = document.createElement('canvas').getContext('webgl'); if (gl0) { var ext = gl0.getExtension('WEBGL_debug_renderer_info'); REL.tv.placa = ext ? String(gl0.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : String(gl0.getParameter(gl0.RENDERER)); REL.tv.texturaMax = gl0.getParameter(gl0.MAX_TEXTURE_SIZE); } } catch (e) { /* sem WebGL */ }
  marca('nav', 'ok', (REL.tv.chromium ? 'Chromium ' + REL.tv.chromium : 'motor desconhecido') + ' · ' + REL.tv.janela + (REL.funcoes.webrtc ? ' · WebRTC existe' : ' · SEM WebRTC'));
  $('rodape').textContent = 'Kit ' + C.VERSAO_KIT + ' · ' + nv.userAgent;

  function piscar() { document.body.style.background = '#ffffff'; setTimeout(function () { document.body.style.background = ''; }, 150); }
  // a TV escondeu a página (descanso de tela, outro aplicativo)? fica anotado com a hora
  REL.sumicos = []; document.addEventListener('visibilitychange', function () { if (REL.sumicos.length < 20) REL.sumicos.push((document.hidden ? 'sumiu ' : 'voltou ') + Math.round(performance.now() / 1000) + 's'); });
  // ---------- teclas do controle ----------
  document.addEventListener('keydown', function (e) {
    var k = e.keyCode + (e.key ? ' (' + e.key + ')' : '');
    if (REL.teclas.indexOf(k) < 0 && REL.teclas.length < 40) REL.teclas.push(k);
    $('teclas').textContent = REL.teclas.join(', '); piscar();
  });

  // ---------- 2 e 3. velocidade de desenho ----------
  var quadro = $('quadro'), pose = null;
  function medir(desenhar, segundos, fim) {
    var t0 = performance.now(), ant = t0, intervalos = [], n = 0;
    function passo(t) {
      intervalos.push(t - ant); ant = t; n++;
      try { desenhar(t - t0, n); } catch (e) { REL.erros.push('desenho: ' + e.message); fim(null); return; }
      if (t - t0 < segundos * 1000) requestAnimationFrame(passo); else { intervalos.shift(); var r = C.resumo(intervalos); r.quadrosPorSegundo = Math.round(10000 / r.media) / 10; r.travadas = intervalos.filter(function (x) { return x > 34; }).length; fim(r); }
    }
    requestAnimationFrame(passo);
  }
  function boneco(ctx, cx, cy, esc, fase) {
    var p = [], j;
    for (j = 0; j < 33; j++) p.push([cx + Math.cos(j * 0.9 + fase) * esc * (0.2 + (j % 5) * 0.08), cy + (j / 33 - 0.5) * esc * 2 + Math.sin(fase * 2 + j) * esc * 0.05]);
    ctx.lineWidth = 6; ctx.strokeStyle = '#7bd5ff'; ctx.beginPath();
    for (j = 0; j < 32; j++) { ctx.moveTo(p[j][0], p[j][1]); ctx.lineTo(p[j + 1][0], p[j + 1][1]); }
    ctx.stroke(); ctx.fillStyle = '#ffffff';
    for (j = 0; j < 33; j++) { ctx.beginPath(); ctx.arc(p[j][0], p[j][1], 9, 0, 6.2832); ctx.fill(); }
  }
  function testeCanvas(fim) {
    var ctx = quadro.getContext('2d');
    medir(function (t) { ctx.fillStyle = '#0d1020'; ctx.fillRect(0, 0, 1920, 1080); var f = t / 500; boneco(ctx, 1100, 760, 150, f); boneco(ctx, 1400, 760, 150, f + 1); boneco(ctx, 1700, 760, 150, f + 2); }, 5, function (r) { ctx.clearRect(0, 0, 1920, 1080); fim(r); });
  }
  function testeWebGL(fim) {
    var c = document.createElement('canvas'); c.width = 1920; c.height = 1080; c.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%;opacity:0.35';
    var gl = c.getContext('webgl'); if (!gl) { fim(null); return; }
    document.getElementById('tela').insertBefore(c, $('painel'));
    function sh(tipo, src) { var s = gl.createShader(tipo); gl.shaderSource(s, src); gl.compileShader(s); return s; }
    var pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec3 p;uniform float t;varying vec3 c;void main(){float a=t+p.z*6.28;gl_Position=vec4(p.x*cos(a)-p.y*sin(a),p.x*sin(a)+p.y*cos(a),0.,1.);c=vec3(.5+.5*sin(p.z*20.),.5+.5*cos(p.z*13.),.8);}'));
    gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, 'precision mediump float;varying vec3 c;void main(){gl_FragColor=vec4(c,1.);}'));
    gl.linkProgram(pr); gl.useProgram(pr);
    var N = 3000, v = new Float32Array(N * 9), k;
    for (k = 0; k < N; k++) { var x = Math.random() * 1.6 - 0.8, y = Math.random() * 1.6 - 0.8, z = k / N; v.set([x, y, z, x + 0.06, y, z, x, y + 0.06, z], k * 9); }
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, v, gl.STATIC_DRAW);
    var loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 3, gl.FLOAT, false, 0, 0);
    var ut = gl.getUniformLocation(pr, 't');
    medir(function (t) { gl.clearColor(0.05, 0.06, 0.12, 1); gl.clear(gl.COLOR_BUFFER_BIT); gl.uniform1f(ut, t / 1500); gl.drawArrays(gl.TRIANGLES, 0, N * 3); }, 5, function (r) { c.parentNode.removeChild(c); fim(r); });
  }
  // depois dos testes, a TV fica desenhando os pontos que o celular mandar (prova visual de que a conversa funciona)
  function desenharPose() {
    var ctx = quadro.getContext('2d'); ctx.clearRect(0, 0, 1920, 1080);
    if (pose) { ctx.fillStyle = '#ffd166'; for (var j = 0; j < 33; j++) { ctx.beginPath(); ctx.arc(1050 + pose[j * 2] * 800, 560 + pose[j * 2 + 1] * 480, 10, 0, 6.2832); ctx.fill(); } }
    requestAnimationFrame(desenharPose);
  }

  // ---------- 4. sala e celular ----------
  var codigo = /^#[A-Z]{4}$/.test(location.hash) ? location.hash.slice(1) : C.codigoNovo(), canal = null, pc = null, dc = null, celularViu = false, tentativa = null;
  var base = location.href.replace(/[?#].*$/, '').replace(/[^/]*$/, '');
  var endCel = base + 'celular.html#' + codigo;
  $('codigo').textContent = codigo; $('end').textContent = (base + 'celular.html').replace(/^https?:\/\//, '');
  try { var q = qrcode(0, 'M'); q.addData(endCel); q.make(); var n = q.getModuleCount(), cq = $('qr'), cx = cq.getContext('2d'), lado = Math.floor(330 / (n + 2)), ini = Math.floor((330 - lado * n) / 2), a, b; cx.fillStyle = '#fff'; cx.fillRect(0, 0, 330, 330); cx.fillStyle = '#000'; for (a = 0; a < n; a++) for (b = 0; b < n; b++) if (q.isDark(a, b)) cx.fillRect(ini + b * lado, ini + a * lado, lado, lado); } catch (e) { REL.erros.push('qr: ' + e.message); }

  function relatorio() { REL.canal = canal ? canal.estado() : {}; return REL; }
  function responderDireto(msg) {
    // o celular pede um canal direto: modo 'local' (sem servidor de ajuda) ou 'stun'
    if (msg.t === 'rtc-ini') {
      tentativa = { modo: msg.modo, existe: typeof RTCPeerConnection === 'function', estado: 'novo', abriu: false, recebidos: 0, erro: null, tirouLinha: false, candidatos: [] };
      REL.direto.push(tentativa);
      if (pc) { try { pc.close(); } catch (e) { /* ok */ } pc = null; }
      if (!tentativa.existe) { tentativa.erro = 'RTCPeerConnection não existe'; canal.mandar({ t: 'rtc-fim', r: tentativa }); marca('direto', 'ruim', 'a TV não tem WebRTC'); }
      else canal.mandar({ t: 'rtc-pode', modo: msg.modo });
      return;
    }
    if (msg.t === 'of' && tentativa) { atender(msg.sdp, false); return; }
    if (msg.t === 'ic' && msg.de === 'cel' && pc && msg.c) { try { var pr = pc.addIceCandidate(msg.c); if (pr && pr['catch']) pr['catch'](function (e) { tentativa.erro = 'candidato: ' + e.message; }); } catch (e) { tentativa.erro = 'candidato: ' + e.message; } return; }
    if (msg.t === 'rtc-fecha' && tentativa) { tentativa.estado = pc ? pc.iceConnectionState : 'sem'; canal.mandar({ t: 'rtc-fim', r: tentativa }); marca('direto', tentativa.abriu ? 'ok' : 'ruim', tentativa.modo + ': ' + (tentativa.abriu ? 'abriu, ' + tentativa.recebidos + ' pacotes' : 'não abriu' + (tentativa.erro ? ' (' + tentativa.erro + ')' : ''))); }
  }
  function atender(sdp, jaTirou) {
    var t = tentativa;
    try {
      pc = new RTCPeerConnection({ iceServers: t.modo === 'stun' ? [{ urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:stun.cloudflare.com:3478' }] : [] });
      pc.onicecandidate = function (e) { if (e.candidate) { var tipo = / typ (\w+)/.exec(e.candidate.candidate); if (tipo && t.candidatos.indexOf(tipo[1]) < 0) t.candidatos.push(tipo[1]); if (/\.local /.test(e.candidate.candidate) && t.candidatos.indexOf('mdns') < 0) t.candidatos.push('mdns'); canal.mandar({ t: 'ic', de: 'tv', c: { candidate: e.candidate.candidate, sdpMid: e.candidate.sdpMid, sdpMLineIndex: e.candidate.sdpMLineIndex } }); } };
      pc.oniceconnectionstatechange = function () { t.estado = pc.iceConnectionState; };
      pc.ondatachannel = function (e) {
        dc = e.channel; dc.binaryType = 'arraybuffer';
        dc.onopen = function () { t.abriu = true; };
        dc.onmessage = function (ev) { try { var v = new DataView(ev.data); if (v.getUint16(0) === 65535) { piscar(); return; } t.recebidos++; var volta = new ArrayBuffer(6); new DataView(volta).setUint16(0, v.getUint16(0)); new DataView(volta).setUint32(2, v.getUint32(2)); dc.send(volta); if (ev.data.byteLength >= 138) { pose = []; for (var j = 0; j < 66; j++) pose.push(v.getInt16(6 + j * 2) / 10000); } } catch (x) { /* pacote estranho */ } };
      };
      pc.setRemoteDescription({ type: 'offer', sdp: sdp }).then(function () { return pc.createAnswer(); }).then(function (r) { return pc.setLocalDescription(r); }).then(function () { canal.mandar({ t: 'an', sdp: pc.localDescription.sdp }); })['catch'](function (e) {
        t.erro = (t.erro ? t.erro + ' | ' : '') + e.message;
        if (!jaTirou) { t.tirouLinha = true; atender(sdp.replace(/a=extmap-allow-mixed\r\n/g, ''), true); }
      });
    } catch (e) { t.erro = 'criar: ' + e.message; }
  }
  function aoReceber(msg) {
    if (!msg || typeof msg.t !== 'string') return;
    if (msg.t === 'oi') { if (!celularViu) { celularViu = true; marca('cel', 'ok', 'celular conectado'); } canal.mandar({ t: 'tv', kit: C.VERSAO_KIT, chromium: REL.tv.chromium }); return; }
    if (msg.t === 'p') { canal.mandar({ t: 'e', n: msg.n, c: msg.c, s: Date.now() }); return; }
    if (msg.t === 'ida-fim') { REL.ida = msg.r; marca('ida', 'ok', msg.r ? 'mediana ' + msg.r.mediana + ' ms · 95 % abaixo de ' + msg.r.p95 + ' ms' : 'sem resposta'); return; }
    if (msg.t === 'pisca') { piscar(); return; }
    if (msg.t === 'pose' && msg.p && msg.p.length === 66) { pose = msg.p; return; }
    if (msg.t === 'rel-pede') { canal.mandar({ t: 'rel-tv', r: relatorio() }); marca('fim', 'ok', 'copie o resultado no celular'); return; }
    responderDireto(msg);
  }

  // ---------- ordem dos testes ----------
  testeCanvas(function (r) {
    REL.desenho.canvas = r; marca('canvas', r ? (r.quadrosPorSegundo >= 50 ? 'ok' : 'ruim') : 'ruim', r ? r.quadrosPorSegundo + ' quadros por segundo · ' + r.travadas + ' travadas' : 'falhou');
    testeWebGL(function (r2) {
      REL.desenho.webgl = r2; marca('webgl', r2 ? (r2.quadrosPorSegundo >= 50 ? 'ok' : 'ruim') : 'ruim', r2 ? r2.quadrosPorSegundo + ' quadros por segundo · ' + r2.travadas + ' travadas' : 'não tem WebGL');
      desenharPose();
      canal = C.abrir(codigo, aoReceber, function (s, det) {
        if (s === 'pronto') marca('canal', 'ok', 'abriu em ' + det + ' ms');
        else if (s === 'erro' || s === 'caiu') marca('canal', 'ruim', s + (det ? ' ' + det : ''));
      });
    });
  });
  window.CamTVRelatorio = relatorio;
})();
