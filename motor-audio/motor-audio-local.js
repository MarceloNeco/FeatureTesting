/* motor-audio-local.js — carrega um modelo de fala → texto que roda no próprio aparelho (fatia F2d).
 *
 * ARQUIVO MASTER: mora no repositório motor-audio; não editar a cópia. Ficha: docs/specs/f2d-no-aparelho.md.
 * Por que um arquivo separado: o motor-audio.js continua sem nenhuma dependência. Este arquivo busca, só quando a pessoa
 * escolhe, uma biblioteca aberta (licença MIT) e o arquivo do modelo; o navegador guarda os dois depois da 1ª vez.
 * Quais modelos e de onde: modelos-locais.json (dados, não código).
 * Nada passa por servidor nosso nem de terceiros depois do download: a voz não sai do aparelho.
 *
 * API:
 *   MotorAudioLocal.modelos(url?)            → Promise<{ f: {...}, g: {...} }> (o JSON)
 *   MotorAudioLocal.aparelho()               → Promise<{ placa: bool, meiaPrecisao: bool, memoriaGb }>
 *   MotorAudioLocal.carregar(letra, { aoProgresso, url }) → Promise<transcritor>
 *     aoProgresso({ baixadoMb, totalMb, fracao })
 *     transcritor = { letra, via: 'placa' | 'processador', msCarregar, download (só F: 'pedacos' | 'guardado' | 'inteiro: motivo'), transcrever(audio16kHz, { idioma }) → Promise<texto> }
 *   Erro: { codigo: 'modelo-nao-carregou', detalhe }
 */
(function (global) {
  'use strict';
  var cache = {}, list = null;

  function modelos(url) {
    if (list) return Promise.resolve(list);
    return fetch(url || 'modelos-locais.json', { cache: 'no-cache' }).then(function (r) { return r.json(); })
      .then(function (j) { list = j.modelos; return list; });
  }

  // a placa de vídeo pelo navegador (WebGPU); "meia precisão" deixa o modelo grande com metade do tamanho
  function aparelho() {
    var out = { placa: false, meiaPrecisao: false, memoriaGb: (global.navigator && navigator.deviceMemory) || null };
    if (!global.navigator || !navigator.gpu) return Promise.resolve(out);
    return navigator.gpu.requestAdapter().then(function (a) {
      if (a) { out.placa = true; out.meiaPrecisao = !!(a.features && a.features.has('shader-f16')); }
      return out;
    }, function () { return out; });
  }

  function Progress(cb) {
    var files = {}, stage = null;
    return function (file, loaded, total) {
      if (!cb || !file || !total) return;
      var st = String(file).split(':')[0];   // tentativa nova (F2d-12): a barra recomeça
      if (stage !== null && st !== stage && file.indexOf(':') > 0) files = {};
      stage = st;
      files[file] = { l: loaded, t: total };
      var l = 0, t = 0;
      for (var k in files) { l += files[k].l; t += files[k].t; }
      try { cb({ baixadoMb: Math.round(l / 1048576), totalMb: Math.round(t / 1048576), fracao: t ? l / t : 0 }); } catch (e) { /* idem */ }
    };
  }

  // ---------- F2d-14: baixar em vários pedaços ao mesmo tempo ----------
  // A biblioteca do modelo F baixa cada arquivo inteiro por uma conexão só, e o servidor público entrega cada conexão
  // devagar (dono, 08/Dez/2026: 0,3 MB/s numa internet de 550 Mbps). Aqui o arquivo vem em pedaços, vários de cada vez,
  // e é guardado no mesmo lugar onde a biblioteca procura antes de baixar: ela acha pronto e não baixa de novo.
  // Onde fica e como se chama está em modelos-locais.json ("pedacos"). Se o servidor não aceitar pedaços, ou algo
  // falhar no caminho, a biblioteca baixa do jeito dela: nunca fica pior do que era.
  var WORKERS = 6, PIECE_TRIES = 3;

  function idbOpen(g) {
    return new Promise(function (ok, fail) {
      var rq = indexedDB.open(g.banco, 1);
      rq.onupgradeneeded = function () { if (!rq.result.objectStoreNames.contains(g.gaveta)) rq.result.createObjectStore(g.gaveta); };
      rq.onsuccess = function () { ok(rq.result); };
      rq.onerror = function () { fail(new Error('guardar: ' + rq.error)); };
    });
  }
  function idbDo(db, g, mode, fn) {
    return new Promise(function (ok, fail) {
      var rq = fn(db.transaction([g.gaveta], mode).objectStore(g.gaveta));
      rq.onsuccess = function () { ok(rq.result); };
      rq.onerror = function () { fail(new Error('guardar: ' + rq.error)); };
    });
  }

  // um pedaço (bytes a..b); conta o que chega para a barra andar enquanto baixa
  function fetchPiece(url, a, b, onBytes) {
    // no-store: sem ele o navegador põe na fila os pedidos ao mesmo endereço (um de cada vez), e o ganho some
    return fetch(url, { cache: 'no-store', headers: { Range: 'bytes=' + a + '-' + b } }).then(function (r) {
      if (r.status !== 206) {
        if (r.body && r.body.cancel) r.body.cancel();
        // 200 = o servidor manda o arquivo inteiro (não aceita pedaços): desiste; outro erro: tenta o pedaço de novo
        throw { semPedacos: r.status === 200, detalhe: 'resposta ' + r.status };
      }
      var reader = r.body.getReader(), parts = [], n = 0;
      function read() {
        return reader.read().then(function (x) {
          if (x.done) {
            if (n !== b - a + 1) throw new Error('pedaço incompleto');
            return new Blob(parts);
          }
          parts.push(x.value); n += x.value.length; onBytes(n);
          return read();
        });
      }
      return read();
    });
  }

  function download(url, size, pieceBytes, onLoaded) {
    var count = Math.ceil(size / pieceBytes), next = 0, blobs = new Array(count), done = new Array(count);
    function sum() { var t = 0; for (var i = 0; i < count; i++) t += done[i] || 0; onLoaded(t); }
    function one(i, tries) {
      var a = i * pieceBytes, b = Math.min(size, a + pieceBytes) - 1;
      return fetchPiece(url, a, b, function (n) { done[i] = n; sum(); }).then(function (bl) { blobs[i] = bl; }, function (e) {
        done[i] = 0; sum();
        if (e && e.semPedacos) throw e;
        if (tries + 1 < PIECE_TRIES) return one(i, tries + 1);
        throw e;
      });
    }
    function worker() {
      if (next >= count) return Promise.resolve();
      var i = next++;
      return one(i, 0).then(worker);
    }
    var ws = [];
    for (var k = 0; k < Math.min(WORKERS, count); k++) ws.push(worker());
    return Promise.all(ws).then(function () { return new Blob(blobs); });
  }

  // devolve 'pedacos' (baixou em pedaços), 'guardado' (já estava no aparelho) ou 'inteiro: motivo' (a biblioteca baixa)
  function prefetch(m, via, progress) {
    var g = m.pedacos, names = g && g.arquivos && g.arquivos[via];
    if (!names || !global.indexedDB || !global.fetch) return Promise.resolve('inteiro: sem dados');
    var enc = function (n) { return n.split('/').map(encodeURIComponent).join('/'); };
    var base = g.origem + '/' + g.repositorio + '/resolve/main/';
    var key = function (n) { return g.chave.replace('{repositorio}', g.repositorio).replace('{arquivo}', n); };
    var pieceBytes = Math.round((g.pedacoMb || 16) * 1048576);
    var fetched = 0;
    return Promise.all([
      fetch(g.origem + '/api/models/' + g.repositorio + '/tree/main?recursive=1').then(function (r) {
        if (!r.ok) throw new Error('lista ' + r.status);
        return r.json();
      }),
      idbOpen(g)
    ]).then(function (r) {
      var sizes = {}, want = [], db = r[1];
      r[0].forEach(function (e) { if (e && e.type === 'file') sizes[e.path] = e.size; });
      names.forEach(function (n) { if (sizes[n]) want.push(n); if (sizes[n + '.data']) want.push(n + '.data'); });
      return Promise.all(want.map(function (n) { return idbDo(db, g, 'readonly', function (st) { return st.getKey(key(n)); }); })).then(function (has) {
        // a barra já nasce com o total de todos os arquivos
        want.forEach(function (n, i) { progress(via + ':' + n, has[i] !== undefined ? sizes[n] : 0, sizes[n]); });
        return want.reduce(function (p, n, i) {
          return p.then(function () {
            if (has[i] !== undefined) return;
            return download(base + enc(n), sizes[n], pieceBytes, function (l) { progress(via + ':' + n, l, sizes[n]); })
              .then(function (blob) { fetched++; return idbDo(db, g, 'readwrite', function (st) { return st.put(blob, key(n)); }); });
          });
        }, Promise.resolve());
      });
    }).then(function () { return fetched ? 'pedacos' : 'guardado'; }, function (e) {
      return 'inteiro: ' + String((e && (e.detalhe || e.message)) || e).slice(0, 80);
    });
  }

  // F2d-15: a placa que já recusou o modelo neste aparelho não é tentada de novo (cada tentativa custa tempo e memória)
  var GPU_FAILED = 'motor-audio-local:placa-recusou:';
  function gpuFailed(letra) { try { return global.localStorage.getItem(GPU_FAILED + letra) === '1'; } catch (e) { return false; } }
  function markGpuFailed(letra) { try { global.localStorage.setItem(GPU_FAILED + letra, '1'); } catch (e) { /* sem armazenamento */ } }

  // ---------- F2d-16: o modelo calcula fora da página ----------
  // No processador, cada cálculo do modelo ocupa a página por segundos; com ele na página, o ✓ OK, o X e o aviso
  // "transcrevendo…" ficavam parados até o cálculo acabar (3º teste do dono, 08/Dez/2026). Aqui o modelo mora num
  // processo separado do navegador (Worker): a página só manda o áudio e recebe o texto, e nunca trava.
  function workerMain() {
    var model = null, pipe = null, fam = null;
    var LANG = { pt: 'portuguese', en: 'english', es: 'spanish' };
    function importFirst(urls, i) {
      i = i || 0;
      return import(urls[i]).catch(function (e) { if (i + 1 < urls.length) return importFirst(urls, i + 1); throw e; });
    }
    self.onmessage = function (ev) {
      var q = ev.data;
      if (q.teste) self.__teste = q.teste;
      function reply(o) { o.id = q.id; self.postMessage(o); }
      function fail(e) { reply({ t: 'erro', msg: String(e && e.message || e).slice(0, 300) }); }
      if (q.t === 'carregar') {
        fam = q.familia;
        var prog = function (p) { if (p && (p.status === undefined || p.status === 'progress')) reply({ t: 'progresso', file: p.file, loaded: p.loaded, total: p.total }); };
        importFirst(q.bibliotecas).then(function (lib) {
          if (fam === 'tdt') return lib.fromHub(q.modelo, Object.assign({}, q.opcoes, { progress: prog })).then(function (m) { model = m; });
          if (lib.env) lib.env.allowLocalModels = false;
          return lib.pipeline('automatic-speech-recognition', q.modelo, Object.assign({}, q.opcoes, { progress_callback: prog })).then(function (p) { pipe = p; });
        }).then(function () { reply({ t: 'pronto', info: self.__lib || null }); }, fail);
      } else if (q.t === 'transcrever') {
        Promise.resolve().then(function () {
          if (fam === 'tdt') return model.transcribe(q.audio, 16000, { enableProfiling: false }).then(function (x) { return x && x.utterance_text; });
          return pipe(q.audio, { language: LANG[q.idioma] || 'portuguese', task: 'transcribe' }).then(function (r) { return r && r.text; });
        }).then(function (txt) { reply({ t: 'texto', texto: String(txt || '').trim(), info: self.__lib || null }); }, fail);
      }
    };
  }

  function Runner() {
    var src = '(' + workerMain.toString() + ')();';
    var w = new Worker(URL.createObjectURL(new Blob([src], { type: 'text/javascript' })), { type: 'module' });
    var n = 0, waiting = {};
    function failAll(msg) { for (var k in waiting) { var h = waiting[k]; delete waiting[k]; h.fail(new Error(msg)); } }
    w.onmessage = function (ev) {
      var r = ev.data, h = waiting[r.id];
      if (!h) return;
      if (r.t === 'progresso') { if (h.progress) h.progress(r); return; }
      delete waiting[r.id];
      if (r.t === 'erro') h.fail(new Error(r.msg)); else h.ok(r);
    };
    // erro fora de um pedido (ex.: o navegador matou o processo por falta de memória)
    w.onerror = function (e) { failAll((e && e.message) || 'o processo do modelo parou'); };
    return {
      ask: function (msg, progress, transfer) {
        return new Promise(function (ok, fail) { msg.id = ++n; waiting[msg.id] = { ok: ok, fail: fail, progress: progress }; w.postMessage(msg, transfer || []); });
      },
      end: function () { failAll('encerrado'); w.terminate(); }
    };
  }
  function absolute(urls) { return urls.map(function (u) { return new URL(u, global.location.href).href; }); }

  // carrega num processo novo; devolve o transcritor (cada texto pedido vai e volta do processo)
  function loadIn(m, opcoes, progress, via, teste) {
    var run = Runner();
    return run.ask({ t: 'carregar', familia: m.familia, bibliotecas: absolute(m.bibliotecas), modelo: m.modelo, opcoes: opcoes, teste: teste || null },
      function (p) { progress(via + ':' + p.file, p.loaded, p.total); }).then(function (r) {
      var tr = {
        via: via, info: r.info,
        transcrever: function (audio, o) {
          var copy = new Float32Array(audio);   // a cópia vai inteira para o processo (o motor continua com o original)
          return run.ask({ t: 'transcrever', audio: copy, idioma: (o && o.idioma) || 'pt' }, null, [copy.buffer]).then(function (x) {
            if (x.info) tr.info = x.info;
            return x.texto;
          });
        },
        encerrar: run.end
      };
      return tr;
    }, function (e) { run.end(); throw e; });
  }

  // F2d-12: tenta do jeito mais rápido para o mais leve. Na placa de vídeo o modelo F precisa de muita memória de uma vez
  // e alguns computadores recusam ("bad_alloc", 1º teste do dono, 08/Dez/2026); aí vai pelo processador, com o arquivo
  // menor (int8). Quem já baixou o arquivo grande baixa o menor uma vez só. Cada tentativa num processo novo: a memória
  // da tentativa que falhou é devolvida inteira.
  function loadTdt(m, gpu, progress, letra, teste) {
    var tries = [];
    if (gpu.placa && gpu.meiaPrecisao && !gpuFailed(letra)) tries.push({ backend: 'webgpu', encoderQuant: 'fp16', decoderQuant: 'int8', via: 'placa' });
    tries.push({ backend: 'wasm', encoderQuant: 'int8', decoderQuant: 'int8', via: 'processador' });
    var errors = [];
    function attempt(i) {
      var o = tries[i], how;
      return prefetch(m, o.via, progress).then(function (h) {
        how = h;
        return loadIn(m, { backend: o.backend, encoderQuant: o.encoderQuant, decoderQuant: o.decoderQuant }, progress, o.via, teste);
      }).then(function (tr) { tr.tentativas = errors; tr.download = how; return tr; }, function (e) {
        if (o.via === 'placa') markGpuFailed(letra);
        errors.push(o.via + ': ' + String(e && e.message || e).slice(0, 160));
        if (i + 1 < tries.length) return attempt(i + 1);
        throw new Error(errors.join(' | '));
      });
    }
    return attempt(0);
  }

  function loadWhisper(m, gpu, progress, letra, teste) {
    var useGpu = gpu.placa;
    return loadIn(m, {
      device: useGpu ? 'webgpu' : 'wasm',
      dtype: useGpu ? { encoder_model: gpu.meiaPrecisao ? 'fp16' : 'fp32', decoder_model_merged: 'q4' } : 'q8'
    }, progress, useGpu ? 'placa' : 'processador', teste).then(function (tr) { tr.tentativas = []; return tr; });
  }

  function carregar(letra, opts) {
    opts = opts || {};
    if (cache[letra]) return cache[letra];
    var t0 = Date.now();
    var p = Promise.all([modelos(opts.url), aparelho()]).then(function (r) {
      var m = r[0][letra];
      if (!m) throw { codigo: 'modelo-nao-carregou', detalhe: 'modelo desconhecido' };
      var progress = Progress(opts.aoProgresso);
      return (m.familia === 'tdt' ? loadTdt : loadWhisper)(m, r[1], progress, letra, opts.teste);
    }).then(function (tr) {
      tr.letra = letra; tr.msCarregar = Date.now() - t0;
      return tr;
    }).catch(function (e) {
      delete cache[letra];
      if (e && e.codigo) throw e;
      throw { codigo: 'modelo-nao-carregou', detalhe: String(e && e.message || e).slice(0, 200) };
    });
    cache[letra] = p;
    return p;
  }

  global.MotorAudioLocal = { versao: '0.1.3', modelos: modelos, aparelho: aparelho, carregar: carregar };
})(typeof window !== 'undefined' ? window : this);
