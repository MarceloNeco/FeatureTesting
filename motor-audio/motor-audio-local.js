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
 *     transcritor = { letra, via: 'placa' | 'processador', msCarregar, transcrever(audio16kHz, { idioma }) → Promise<texto> }
 *   Erro: { codigo: 'modelo-nao-carregou', detalhe }
 */
(function (global) {
  'use strict';
  var cache = {}, list = null;
  var LANG_NAMES = { pt: 'portuguese', en: 'english', es: 'spanish' };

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

  // a 1ª biblioteca que abrir (endereços alternativos: se um site cair, tenta o outro)
  function importFirst(urls, i) {
    i = i || 0;
    return import(urls[i]).catch(function (e) {
      if (i + 1 < urls.length) return importFirst(urls, i + 1);
      throw e;
    });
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

  // F2d-12: tenta do jeito mais rápido para o mais leve. Na placa de vídeo o modelo F precisa de muita memória de uma vez
  // e alguns computadores recusam ("bad_alloc", 1º teste do dono, 08/Dez/2026); aí vai pelo processador, com o arquivo
  // menor (int8). Quem já baixou o arquivo grande baixa o menor uma vez só.
  function loadTdt(m, gpu, progress) {
    var tries = [];
    if (gpu.placa && gpu.meiaPrecisao) tries.push({ backend: 'webgpu', encoderQuant: 'fp16', decoderQuant: 'int8', via: 'placa' });
    tries.push({ backend: 'wasm', encoderQuant: 'int8', decoderQuant: 'int8', via: 'processador' });
    return importFirst(m.bibliotecas).then(function (lib) {
      var errors = [];
      function attempt(i) {
        var o = tries[i];
        return lib.fromHub(m.modelo, {
          backend: o.backend, encoderQuant: o.encoderQuant, decoderQuant: o.decoderQuant,
          progress: function (p) { progress(o.via + ':' + p.file, p.loaded, p.total); }
        }).then(function (model) { return { model: model, via: o.via, tentativas: errors }; }, function (e) {
          errors.push(o.via + ': ' + String(e && e.message || e).slice(0, 160));
          if (i + 1 < tries.length) return attempt(i + 1);
          throw new Error(errors.join(' | '));
        });
      }
      return attempt(0);
    }).then(function (r) {
      return {
        via: r.via, tentativas: r.tentativas,
        transcrever: function (audio) {
          return r.model.transcribe(audio, 16000, { enableProfiling: false }).then(function (x) { return String(x.utterance_text || '').trim(); });
        }
      };
    });
  }

  function loadWhisper(m, gpu, progress) {
    var useGpu = gpu.placa;
    return importFirst(m.bibliotecas).then(function (lib) {
      if (lib.env) lib.env.allowLocalModels = false;
      return lib.pipeline('automatic-speech-recognition', m.modelo, {
        device: useGpu ? 'webgpu' : 'wasm',
        dtype: useGpu ? { encoder_model: gpu.meiaPrecisao ? 'fp16' : 'fp32', decoder_model_merged: 'q4' } : 'q8',
        progress_callback: function (p) { if (p && p.status === 'progress') progress(p.file, p.loaded, p.total); }
      });
    }).then(function (pipe) {
      return {
        via: useGpu ? 'placa' : 'processador',
        transcrever: function (audio, o) {
          var language = LANG_NAMES[(o && o.idioma) || 'pt'] || 'portuguese';
          return pipe(audio, { language: language, task: 'transcribe' }).then(function (r) { return String((r && r.text) || '').trim(); });
        }
      };
    });
  }

  function carregar(letra, opts) {
    opts = opts || {};
    if (cache[letra]) return cache[letra];
    var t0 = Date.now();
    var p = Promise.all([modelos(opts.url), aparelho()]).then(function (r) {
      var m = r[0][letra];
      if (!m) throw { codigo: 'modelo-nao-carregou', detalhe: 'modelo desconhecido' };
      var progress = Progress(opts.aoProgresso);
      return (m.familia === 'tdt' ? loadTdt : loadWhisper)(m, r[1], progress);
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

  global.MotorAudioLocal = { versao: '0.1.1', modelos: modelos, aparelho: aparelho, carregar: carregar };
})(typeof window !== 'undefined' ? window : this);
