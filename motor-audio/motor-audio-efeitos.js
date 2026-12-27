/* motor-audio-efeitos.js — SonarONE: toca efeitos sonoros curtos nos jogos.
 *
 * ARQUIVO MASTER: mora no repositório motor-audio; não editar a cópia. Cada jogo recebe este arquivo idêntico.
 * Ficha: motor-audio/docs/specs/f6-efeitos-curtos.md. JavaScript antigo (ES5) de propósito: iPad de 2014 e tablet Fire.
 * Não depende do motor-audio.js (o ditado): um jogo sem login carrega só este arquivo.
 *
 *   var sons = MotorAudioEfeitos.criar({ app: 'peluqueria', base: 'sons/' });   // lê sons/sons.json
 *   sons.carregar();                 // cedo, enquanto a tela abre → Promise<{ prontos: [ids], falhas: [arquivos] }>
 *   sons.tocar('scissors');          // um toque, dentro do pointerdown → true se saiu (ou vai sair já)
 *   sons.ligar('clipper');           // dedo desceu: laço
 *   sons.desligar('clipper');        // dedo levantou (pointerup E pointercancel)
 *   sons.mudo(true); sons.mudo();    // cala tudo na hora e fica lembrado neste aparelho; sem argumento, responde
 *   sons.botaoMudo(elemento);        // botão pronto, para quem não tem o seu
 *   sons.pararTudo(); sons.descartar(); sons.diagnostico();
 *
 * Opções de criar(): app (nome do jogo, guarda o mudo separado), base (pasta), sons (objeto { id: { arquivos, laco,
 * volume } } ou nome do JSON na pasta; padrão 'sons.json'), volume (0 a 1; padrão 0,7: deixa folga para somar sons sem
 * distorcer), aoMudo(valor).
 * Sem internet: os arquivos vêm do service worker do próprio jogo; ponha-os na lista dele.
 */
(function (global) {
  'use strict';
  if (global.MotorAudioEfeitos && global.MotorAudioEfeitos.versao) return;

  var VERSION = '1.0.0';
  var FADE_S = 0.015;          // subida e descida do volume: menos que isso estala, mais que isso parece atraso
  var LEAD_S = 0.01;           // subidas e descidas são marcadas um pouco à frente: marcadas para "já", chegam atrasadas e estalam
  var REPEAT_MS = 40;          // o mesmo som não sai duas vezes em menos que isso (dedo arrastando pede dezenas por segundo)
  var MAX_TOGETHER = 8;        // sons de um toque ao mesmo tempo
  var UNLOCK_WAIT_MS = 300;    // som pedido com o áudio travado espera no máximo isto; depois sairia atrasado
  var LOAD_TIMEOUT_MS = 20000; // arquivo que não chega nem falha (rede pendurada) conta como falha
  var MUTE_KEY = 'sonarone-efeitos-mudo:';

  var Ctx = global.AudioContext || global.webkitAudioContext;
  var doc = global.document;
  var ctx = null;              // um só para a página: aparelho antigo aceita poucos
  var players = [];            // tocadores vivos
  var waiting = [];            // sons pedidos com o áudio travado: { until, run }

  function nowMs() { return Date.now(); }
  function hidden() { return !!doc && doc.visibilityState === 'hidden'; }
  function running() { return !!ctx && ctx.state === 'running'; }

  // ---------- o contexto de áudio e o destravamento (F6-7) ----------
  function openContext() {
    if (ctx || !Ctx) return ctx;
    try { ctx = new Ctx(); } catch (e) { return null; }
    ctx.onstatechange = flush;
    ['pointerdown', 'touchstart', 'touchend', 'pointerup', 'mousedown', 'click', 'keydown'].forEach(function (n) {
      doc.addEventListener(n, unlock, true);   // fica sempre: ligação ou outro app travam o áudio de novo
    });
    doc.addEventListener('visibilitychange', onVisibility);
    global.addEventListener('pagehide', silence);
    return ctx;
  }
  function resume() {
    try { var p = ctx.resume(); if (p && p.then) p.then(flush, function () {}); } catch (e) { /* tenta no próximo toque */ }
  }
  function unlock() {
    if (!ctx || running() || hidden()) return;
    resume();
    try {   // o Safari antigo só destrava se algo tocar dentro do toque: uma amostra de silêncio
      var s = ctx.createBufferSource(); s.buffer = ctx.createBuffer(1, 1, 22050); s.connect(ctx.destination); s.start(0);
    } catch (e) { /* sem prejuízo: o resume acima é o caminho normal */ }
  }
  function flush() {
    if (!running()) return;
    var list = waiting; waiting = [];
    list.forEach(function (w) { if (nowMs() <= w.until) w.run(); });
    players.forEach(function (p) { p._syncLoops(); });
  }
  function whenRunning(run) {
    var t = nowMs();
    waiting = waiting.filter(function (w) { return w.until >= t; });
    if (waiting.length < MAX_TOGETHER) waiting.push({ until: t + UNLOCK_WAIT_MS, run: run });
    resume();
  }
  function silence() {
    waiting = [];
    players.forEach(function (p) { p._cut(); });
    if (ctx && ctx.suspend) try { ctx.suspend(); } catch (e) { /* já parado */ }
  }
  function onVisibility() { if (hidden()) silence(); else if (ctx) resume(); }

  // ---------- buscar e abrir um arquivo ----------
  function fetchFile(url) {
    return fetch(url).then(function (r) { if (!r.ok) throw new Error('http ' + r.status); return r; });
  }
  function decode(data) {      // o Safari antigo só avisa por função; os novos, por Promise também
    return new Promise(function (ok, no) {
      var p = ctx.decodeAudioData(data, ok, function (e) { no(e || new Error('som')); });
      if (p && p.then) p.then(ok, no);
    });
  }
  function withTimeout(promise) {
    return new Promise(function (ok, no) {
      var t = setTimeout(function () { no(new Error('demorou')); }, LOAD_TIMEOUT_MS);
      promise.then(function (v) { clearTimeout(t); ok(v); }, function (e) { clearTimeout(t); no(e); });
    });
  }

  function readMute(key) { try { return global.localStorage.getItem(key) === '1'; } catch (e) { return false; } }
  function writeMute(key, on) { try { if (on) global.localStorage.setItem(key, '1'); else global.localStorage.removeItem(key); } catch (e) { /* navegação privada: vale até fechar */ } }

  // ---------- um tocador por jogo ----------
  function criar(opts) {
    opts = opts || {};
    var base = opts.base || '', volume = typeof opts.volume === 'number' ? opts.volume : 0.7;
    var key = MUTE_KEY + (opts.app || 'app'), muted = readMute(key), dead = false;
    var defs = typeof opts.sons === 'object' && opts.sons ? opts.sons : null;
    var buffers = {};          // arquivo → som aberto
    var pending = {};          // arquivo → Promise em andamento (carregar duas vezes não busca duas vezes)
    var last = {}, lastAt = {};
    var shots = [];            // sons de um toque no ar, do mais velho ao mais novo
    var wanted = {};           // laços que o jogo quer ligados: id → volume (o dedo está na tela)
    var loops = {};            // laços no ar: id → voz
    var buttons = [];

    function def(id) { return defs && Object.prototype.hasOwnProperty.call(defs, id) ? defs[id] : null; }
    function valid(d) { return !!d && Array.isArray(d.arquivos) && d.arquivos.length > 0; }
    function readyFiles(id) { var d = def(id); return valid(d) ? d.arquivos.filter(function (a) { return !!buffers[a]; }) : []; }
    function gainOf(id, o) { var d = def(id), v = o && typeof o.volume === 'number' ? o.volume : 1; return volume * v * (typeof d.volume === 'number' ? d.volume : 1); }

    // uma "voz" = um som no ar com o seu volume
    function start(buffer, level, loop) {
      var src = ctx.createBufferSource(), g = ctx.createGain(), t = ctx.currentTime;
      src.buffer = buffer; src.loop = loop;
      g.gain.value = loop ? 0 : level;
      if (loop) { t = soon(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(level, t + FADE_S); }
      src.connect(g); g.connect(ctx.destination);
      src.start(0);
      return { src: src, gain: g, level: level, full: loop ? t + FADE_S : 0 };
    }
    function soon() { return ctx.currentTime + Math.max(LEAD_S, Math.min(0.03, ctx.baseLatency || 0)); }
    function stop(v) {
      var t = Math.max(soon(), v.full);   // dedo levantou no meio da subida: termina a subida (15 ms) e desce
      try { v.gain.gain.setValueAtTime(v.level, t); v.gain.gain.linearRampToValueAtTime(0, t + FADE_S); v.src.stop(t + FADE_S + 0.01); }
      catch (e) { cut(v); }
    }
    // corta sem descida: a página saiu, o áudio vai ser suspenso, e a descida guardada tocaria na volta
    function cut(v) { try { v.gain.disconnect(); v.src.stop(0); } catch (e) { /* já solto */ } }
    function release(v) { v.src.onended = function () { try { v.src.disconnect(); v.gain.disconnect(); } catch (e) { /* já solto */ } }; }

    function startLoop(id) {
      if (loops[id] || !running()) return;
      var f = readyFiles(id); if (!f.length) return;
      loops[id] = start(buffers[f[0]], wanted[id], true); release(loops[id]);
    }
    function stopLoop(id) { if (loops[id]) { stop(loops[id]); delete loops[id]; } }
    function syncLoops() { if (!muted && !dead) Object.keys(wanted).forEach(startLoop); }

    function shoot(id, level) {
      if (muted || dead) return;
      var f = readyFiles(id); if (!f.length) return;
      if (f.length > 1) f = f.filter(function (a) { return a !== last[id]; });
      last[id] = f[Math.floor(Math.random() * f.length)];
      while (shots.length >= MAX_TOGETHER) stop(shots.shift());
      var v = start(buffers[last[id]], level, false); shots.push(v);
      v.src.onended = function () { var i = shots.indexOf(v); if (i >= 0) shots.splice(i, 1); try { v.src.disconnect(); v.gain.disconnect(); } catch (e) { /* já solto */ } };
    }

    function tocar(id, o) {
      if (muted || dead || !ctx || hidden() || !readyFiles(id).length) return false;
      var t = nowMs(); if (lastAt[id] && Math.abs(t - lastAt[id]) < REPEAT_MS) return false;
      lastAt[id] = t;
      var level = gainOf(id, o);
      if (running()) shoot(id, level); else whenRunning(function () { shoot(id, level); });
      return true;
    }
    function ligar(id, o) {
      if (dead || !ctx || hidden() || !readyFiles(id).length || !def(id).laco) return false;
      if (Object.prototype.hasOwnProperty.call(wanted, id)) return !muted;
      wanted[id] = gainOf(id, o);
      if (muted) return false;
      if (running()) startLoop(id); else resume();   // travado: flush() liga quando destravar, se o dedo ainda estiver lá
      return true;
    }
    function desligar(id) { delete wanted[id]; stopLoop(id); }
    function hush() { shots.splice(0).forEach(stop); Object.keys(loops).forEach(stopLoop); }
    function cutAll() { wanted = {}; shots.splice(0).forEach(cut); Object.keys(loops).forEach(function (id) { cut(loops[id]); }); loops = {}; }
    function pararTudo() { wanted = {}; hush(); }

    function mudo(on) {
      if (on === undefined) return muted;
      on = !!on; if (on === muted) return muted;
      muted = on; writeMute(key, on);
      if (on) hush(); else if (running()) syncLoops();
      buttons.forEach(function (paint) { paint(); });
      if (typeof opts.aoMudo === 'function') opts.aoMudo(muted);
      return muted;
    }

    function loadFile(a) {
      if (buffers[a]) return Promise.resolve(true);
      if (!pending[a]) {
        pending[a] = withTimeout(fetchFile(base + a).then(function (r) { return r.arrayBuffer(); }).then(decode))
          .then(function (b) { if (!dead) buffers[a] = b; delete pending[a]; return !dead; }, function () { delete pending[a]; return false; });
      }
      return pending[a];
    }
    function carregar() {
      if (dead || !openContext() || typeof fetch !== 'function') return Promise.resolve({ prontos: [], falhas: [] });
      var listFile = typeof opts.sons === 'string' ? opts.sons : 'sons.json';
      var list = defs ? Promise.resolve() : withTimeout(fetchFile(base + listFile).then(function (r) { return r.json(); }))
        .then(function (j) { defs = j.sons || j; });
      return list.then(function () {
        var files = [], failed = [];
        Object.keys(defs).forEach(function (id) { if (!valid(defs[id])) { failed.push(id); return; } defs[id].arquivos.forEach(function (a) { if (files.indexOf(a) < 0) files.push(a); }); });
        return Promise.all(files.map(function (a) { return loadFile(a).then(function (ok) { if (!ok) failed.push(a); }); })).then(function () {
          return { prontos: Object.keys(defs).filter(function (id) { return readyFiles(id).length > 0; }), falhas: failed };
        });
      }, function () { return { prontos: [], falhas: [listFile] }; });
    }

    // ---------- botão de mudo pronto (F6-6) ----------
    var NAMES = { pt: ['Desligar o som', 'Ligar o som'], en: ['Turn sound off', 'Turn sound on'], es: ['Apagar el sonido', 'Encender el sonido'] };
    function svg(tag, attrs, parent) { var e = doc.createElementNS('http://www.w3.org/2000/svg', tag); Object.keys(attrs).forEach(function (k) { e.setAttribute(k, attrs[k]); }); if (parent) parent.appendChild(e); return e; }
    function botaoMudo(place, o) {
      var lang = String((o && o.idioma) || doc.documentElement.lang || 'pt').slice(0, 2).toLowerCase(), names = NAMES[lang] || NAMES.pt;
      var b = doc.createElement('button'); b.type = 'button';
      b.style.cssText = 'width:48px;height:48px;padding:10px;border:0;border-radius:50%;background:rgba(255,255,255,.85);color:#333;cursor:pointer;touch-action:manipulation';
      var s = svg('svg', { viewBox: '0 0 24 24', width: '28', height: '28', fill: 'none', stroke: 'currentColor', 'stroke-width': '2', 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true' }, b);
      svg('path', { d: 'M4 9v6h4l5 4V5L8 9z' }, s);
      var waves = svg('path', { d: 'M16.5 9a4 4 0 0 1 0 6M19 6.5a8 8 0 0 1 0 11' }, s), cross = svg('path', { d: 'M17 9.5l5 5M22 9.5l-5 5' }, s);
      function paint() {
        var n = names[muted ? 1 : 0]; b.setAttribute('aria-label', n); b.title = n;
        waves.style.display = muted ? 'none' : ''; cross.style.display = muted ? '' : 'none';
      }
      b.addEventListener('click', function () { mudo(!muted); });
      buttons.push(paint); paint(); place.appendChild(b);
      return b;
    }

    function descartar() {
      if (dead) return;
      pararTudo(); dead = true; buffers = {}; buttons = [];
      var i = players.indexOf(api); if (i >= 0) players.splice(i, 1);
    }
    function diagnostico() {
      var bytes = 0; Object.keys(buffers).forEach(function (a) { bytes += buffers[a].length * buffers[a].numberOfChannels * 4; });
      return { versao: VERSION, estado: ctx ? ctx.state : 'sem-audio', abertos: Object.keys(buffers).length, memoriaMB: Math.round(bytes / 10485.76) / 100, tocando: shots.length, lacos: Object.keys(loops), mudo: muted };
    }

    var api = { carregar: carregar, tocar: tocar, ligar: ligar, desligar: desligar, mudo: mudo, botaoMudo: botaoMudo, pararTudo: pararTudo, descartar: descartar, diagnostico: diagnostico, _syncLoops: syncLoops, _cut: cutAll };
    players.push(api);
    return api;
  }

  global.MotorAudioEfeitos = { versao: VERSION, criar: criar, pode: function () { return !!Ctx; } };
})(typeof window !== 'undefined' ? window : this);
