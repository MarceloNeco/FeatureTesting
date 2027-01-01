/* motor-audio.js — motor de áudio da plataforma SolverONE (fala → texto).
 *
 * ARQUIVO MASTER: mora no repositório motor-audio; não editar a cópia. Cada app recebe este arquivo idêntico.
 * Fichas: motor-audio/docs/specs/f1-gravar-e-juiz.md (F1), f2-frase-a-frase.md (F2), f2d-no-aparelho.md (F2d),
 * f2e-caminho-padrao.md (F2e) e f4-microfone-nos-apps.md (F4). JavaScript puro, sem build e sem
 * dependência.
 *
 * Como funciona, em uma frase: o motor grava o microfone, corta o áudio nas pausas curtas (frase a frase, no máximo 8 s),
 * manda um pedaço de cada vez ao porteiro da plataforma (solverone-ia, ação "transcrever") e entrega cada frase assim
 * que ela volta, na ordem certa.
 *
 * API (nomes da PROPOSTA 4.2):
 *   MotorAudio.configurar({ app, porteiro: { url, apikey, token }, idioma, vocabulario })
 *   MotorAudio.pode()                      → o que este aparelho consegue, sem pedir permissão
 *   MotorAudio.ditar({ idioma, aoEstado, aoVolume, aoTrecho, aoFinal, maxSegundos, frases }) → { parar(), cancelar(), tentarDeNovo(), gravacao(), estado }
 *   ditar({ provedor, fonte }) → comparar serviços (F2c): provedor pede um serviço ao porteiro (vazio = o do RootifyONE);
 *   fonte = uma gravação (Blob) tocada em tempo real no lugar do microfone, e o ditado para sozinho no fim dela;
 *   semReserva = no ao vivo, não cai para o frase a frase se o serviço falhar (para a comparação ser honesta).
 *   MotorAudio.transcrever(blob, opcoes)   → Promise com o texto de uma gravação pronta (usado pelo juiz)
 *   aoTrecho(textoAteAgora, { pendentes, provisorio }) → a cada frase que fecha ou volta; o texto só cresce (F2-3)
 *   ditar({ aoVivo: true }) → palavra por palavra (F2b): o áudio vai em fluxo contínuo pelo porteiro; "provisorio" são as
 *   palavras que ainda podem mudar (mostrar mais claras), o texto confirmado só cresce.
 *   ditar({ local: transcritor }) → no próprio aparelho (F2d): sem porteiro, sem conta, sem cota; o transcritor vem do
 *   motor-audio-local.js (ou de qualquer objeto com transcrever(áudio16kHz, { idioma }) → Promise<texto>). Palavra por
 *   palavra: a frase aberta é relida a cada pouco ("provisorio") e o texto firme só cresce.
 *   ditar({ automatico: true, reservaLocal: transcritor }) → o caminho padrão (F2e): ao vivo; se a cota acabar ou o
 *   serviço cair (antes ou no meio), segue pelo modelo do aparelho, se houver, senão frase a frase pelo porteiro.
 *   O resultado diz o caminho: caminho 'ao-vivo' | 'aparelho' | 'frases'.
 *   F4 (o 🎤 nos apps): MotorAudio.ligarCampos(raiz) põe o 🎤 padrão em cada <textarea data-ditado> (só se o
 *   interruptor do RootifyONE deixar: configurar({ recurso: function (id) { … } })); MotorAudio.botao(campo) põe o mesmo
 *   🎤 num campo escolhido. App sem o login da plataforma: configurar({ porteiro: { url, apikey, auth: endereçoDoBanco } })
 *   e o 🎤 pede uma vez "Entrar com Google" (MotorAudio.sessao.ativa / entrar / sair). Aos 80 % do grátis do dia o
 *   aoEstado recebe o aviso 'cota-80' (uma vez por dia).
 *   MotorAudio.diagnostico()               → versão, modo de captura e eventos (nunca texto nem áudio)
 *   MotorAudio.texto(codigo, idioma)       → { motivo, oQueFazer } de um código de erro
 * aoParcial (prévia do navegador) não existe: o dono não quer o reconhecimento do navegador (07/Dez/2026).
 */
(function (global) {
  'use strict';

  // carga dupla (o arquivo incluído duas vezes na mesma página): fica o primeiro, sem erro
  if (global.MotorAudio && global.MotorAudio.versao) return;

  var VERSION = '0.9.1';
  var RATE = 16000;            // o porteiro só aceita WAV 16 kHz, mono, 16 bits (F0-6)
  var FRAME = 480;             // 30 ms a 16 kHz: o tamanho da janela que mede o volume
  var FRAME_MS = 30;

  // Tempos e níveis da ficha (F1-5 a F1-12). "tempos" no configurar troca qualquer um (os testes usam isso para não
  // esperar minutos); os apps não precisam mexer.
  var DEFAULT_TIMINGS = {
    speechLevel: 0.01,         // volume (RMS) a partir do qual a janela conta como fala (≈ -40 dBFS)
    pauseMs: 700,              // pausa que permite cortar o pedaço (corte longo, frases: false)
    softMaxMs: 20000,          // a partir daqui, corta na primeira pausa (corte longo)
    phrasePauseMs: 450,        // frase a frase (F2-1): pausa curta, de respiração ou vírgula
    phraseMinMs: 3500,         // frase a frase: pedaço com pelo menos isso já pode fechar (≤ 17 pedaços por minuto)
    phraseFirstMinMs: 1500,    // frase a frase (F2-10): o 1º pedaço fecha na 1ª pausa depois disso, para a 1ª palavra chegar logo
    phraseMaxMs: 8000,         // frase a frase (F2-2): sem pausa, corta aqui no ponto mais silencioso
    hardMaxMs: 30000,          // teto do porteiro: corta na marra
    minPieceMs: 4000,          // pedaço menor que isso se junta ao seguinte (menos o último)
    minSpeechMs: 160,          // menos fala que isso: o pedaço nem vai ao porteiro
    tailMs: 400,               // depois do ✓ OK, grava mais um pouco para não cortar a última palavra
    tailMaxMs: 1500,           // F9-3: se a pessoa ainda fala depois do OK, segue até 450 ms sem fala, no máximo isto
    liveFirstRetryMs: 1000,    // F9-4: ao vivo recusado na abertura: tenta de novo uma vez depois disso
    noSignalMs: 2000,          // sem nenhum som do microfone nesse tempo: "sem-som"
    pieceTimeoutMs: 20000,     // espera máxima por pedaço no porteiro
    maxRetryWaitMs: 10000,     // espera máxima antes de tentar de novo um pedaço
    cancelConfirmMs: 10000,    // ditado mais longo que isso pede o segundo toque no ✕
    cancelArmMs: 4000,         // quanto tempo o segundo toque fica valendo
    maxSeconds: 300,           // teto por toque: 5 min (F2-6)
    liveMaxSeconds: 120,       // ao vivo (F2b-5): a conexão do porteiro vive no máximo 150 s; o toque para em 2 min
    liveEndMs: 7000,           // ao vivo: espera máxima pelas últimas palavras depois do OK
    liveBufferMs: 30000,       // ao vivo: áudio guardado na memória enquanto a conexão abre (nada se perde)
    liveStallMs: 8000,         // F2e-9: ao vivo calado esse tempo enquanto a pessoa fala = conexão morta (internet caiu sem avisar)
    liveStallLevel: 0.03,      // F2e-9: só conta como fala clara (≈ -30 dBFS), para ruído de fundo não parecer conversa
    liveReopenAfterMs: 3000,   // F2e-10: conexão que funcionou ao menos isso e morreu sem aviso = central reciclada: reabre
    liveReopenWaitMs: 8000,    // F2e-10: espera máxima pela conexão nova ficar pronta (a central nova sobe um servidor, lê o banco e abre o serviço)
    liveReopenReplayMs: 5000,  // F2e-10: reenvia no máximo os últimos 5 s antes da queda (cada segundo reenviado conta na cota)
    liveReopenMax: 6,          // F2e-10: no máximo tantas reaberturas por toque
    contextChars: 200,         // fim do texto pronto que vai como contexto do próximo pedaço
    maxInFlight: 3,            // F2-10: até 3 pedaços a caminho ao mesmo tempo (um lento não segura os outros)
    localMinSamples: 8000,     // F2d-3: no aparelho, só relê a frase aberta com pelo menos 0,5 s de áudio
    localEverySamples: 6400,   // F2d-3: e só depois de 0,4 s de áudio novo
    localMinSpeed: 3,          // F2d-17: aparelho que lê menos de 3 s de fala por segundo de cálculo para de reler a frase
    hedgeMs: 5000,             // F2-10: pedaço sem resposta em 5 s vai de novo; vale a cópia que voltar primeiro
    tidyMs: 3000,              // F3-6: a arrumação por IA tem 3 s; depois disso fica o texto como foi falado
    tidyPartWords: 60,         // F9-8: texto maior que isso vai à arrumação em partes (cada uma no prazo de sempre)
    tidyMaxParts: 6,           // F9-8: no máximo tantas partes ao mesmo tempo (texto maior: partes maiores)
    tidyMinWords: 6,           // F3-7: menos palavras que isso não vai para a arrumação (nada a arrumar; economiza cota)
    undoMs: 30000              // F3-8: o "↩ Como eu falei" fica 30 s (ou até a pessoa digitar)
  };

  var config = { app: null, servico: 'ditado', porteiro: null, idioma: null, vocabulario: '', tempos: copy(DEFAULT_TIMINGS) };
  var captureMode = null;      // 'worklet' ou 'script' (o modo antigo), dito no diagnostico()
  var deviceRate = null;
  var events = [];             // registro sem conteúdo: só estados, números e códigos (F1-17)

  // ---------- textos (PT, EN, ES): motivo e o que fazer (F1-14) ----------
  var MESSAGES = {
    'microfone-bloqueado': {
      pt: ['O microfone está bloqueado para este site.', 'Toque no cadeado ao lado do endereço, permita o microfone e tente de novo.'],
      en: ['The microphone is blocked for this site.', 'Tap the padlock next to the address, allow the microphone and try again.'],
      es: ['El micrófono está bloqueado para este sitio.', 'Toca el candado junto a la dirección, permite el micrófono y vuelve a intentarlo.'] },
    'sem-microfone': {
      pt: ['Não encontrei um microfone neste aparelho.', 'Ligue ou conecte um microfone e tente de novo.'],
      en: ['No microphone was found on this device.', 'Turn on or plug in a microphone and try again.'],
      es: ['No encontré un micrófono en este dispositivo.', 'Enciende o conecta un micrófono y vuelve a intentarlo.'] },
    'sem-som': {
      pt: ['O microfone está ligado, mas não chega nenhum som.', 'Confira se ele não está mudo ou sendo usado por outro app, e tente de novo.'],
      en: ['The microphone is on, but no sound is coming in.', 'Check that it is not muted or in use by another app, and try again.'],
      es: ['El micrófono está encendido, pero no llega ningún sonido.', 'Comprueba que no esté silenciado ni en uso por otra app, y vuelve a intentarlo.'] },
    'entrar': {
      pt: ['Sua sessão expirou.', 'Entre de novo com a sua conta e tente outra vez.'],
      en: ['Your session has expired.', 'Sign in again and try once more.'],
      es: ['Tu sesión ha caducado.', 'Vuelve a iniciar sesión e inténtalo otra vez.'] },
    'equipe': {
      pt: ['Por enquanto o ditado é só para a equipe.', 'Entre com uma conta da equipe da plataforma.'],
      en: ['For now, dictation is for the team only.', 'Sign in with a platform team account.'],
      es: ['Por ahora el dictado es solo para el equipo.', 'Inicia sesión con una cuenta del equipo de la plataforma.'] },
    'plano': {
      pt: ['O ditado não faz parte do seu plano ou está desligado.', 'Fale com o suporte para ligar o ditado.'],
      en: ['Dictation is not part of your plan or is turned off.', 'Contact support to turn dictation on.'],
      es: ['El dictado no forma parte de tu plan o está desactivado.', 'Habla con soporte para activar el dictado.'] },
    'sem-plano': {
      pt: ['Sua conta ainda não tem um plano ativo.', 'Peça a quem administra a plataforma para ativar um plano na sua conta.'],
      en: ['Your account does not have an active plan yet.', 'Ask the platform administrator to activate a plan on your account.'],
      es: ['Tu cuenta todavía no tiene un plan activo.', 'Pide a quien administra la plataforma que active un plan en tu cuenta.'] },
    'limite': {
      pt: ['Você usou todo o tempo de ditado deste mês.', 'O tempo volta no começo do próximo mês. Enquanto isso, digite o texto.'],
      en: ['You have used all your dictation time for this month.', 'It resets at the start of next month. Meanwhile, please type the text.'],
      es: ['Has usado todo el tiempo de dictado de este mes.', 'Se renueva a principios del próximo mes. Mientras tanto, escribe el texto.'] },
    'ritmo': {
      pt: ['Muito áudio em pouco tempo.', 'Espere alguns segundos e tente de novo.'],
      en: ['Too much audio in a short time.', 'Wait a few seconds and try again.'],
      es: ['Demasiado audio en poco tiempo.', 'Espera unos segundos y vuelve a intentarlo.'] },
    'ocupado': {
      pt: ['O serviço de transcrição está ocupado agora.', 'Tente de novo em instantes.'],
      en: ['The transcription service is busy right now.', 'Try again in a moment.'],
      es: ['El servicio de transcripción está ocupado ahora.', 'Vuelve a intentarlo en un momento.'] },
    'sem-internet': {
      pt: ['Sem internet agora.', 'Confira a conexão e toque em Tentar de novo.'],
      en: ['No internet connection right now.', 'Check your connection and tap Try again.'],
      es: ['Sin conexión a internet ahora.', 'Revisa la conexión y toca Reintentar.'] },
    'tempo-esgotado': {
      pt: ['A transcrição demorou demais para responder.', 'Toque em Tentar de novo. Se continuar, a rede pode estar lenta.'],
      en: ['The transcription took too long to answer.', 'Tap Try again. If it keeps happening, the network may be slow.'],
      es: ['La transcripción tardó demasiado en responder.', 'Toca Reintentar. Si sigue pasando, la red puede estar lenta.'] },
    'muito-longo': {
      pt: ['O ditado chegou ao tempo máximo de um toque.', 'O que você falou foi escrito. Toque no microfone de novo para continuar.'],
      en: ['The dictation reached the maximum time for one tap.', 'What you said was written. Tap the microphone again to continue.'],
      es: ['El dictado llegó al tiempo máximo de un toque.', 'Lo que dijiste se escribió. Toca el micrófono otra vez para seguir.'] },
    'formato': {
      pt: ['O áudio saiu num formato que o serviço não aceitou.', 'Tente de novo. Se continuar, copie o registro em "Aparelho" e mande ao suporte.'],
      en: ['The audio came out in a format the service did not accept.', 'Try again. If it keeps happening, copy the log under "Device" and send it to support.'],
      es: ['El audio salió en un formato que el servicio no aceptó.', 'Vuelve a intentarlo. Si sigue pasando, copia el registro en "Dispositivo" y envíalo a soporte.'] },
    'navegador': {
      pt: ['Este navegador não consegue gravar áudio aqui.', 'Use o Chrome, o Edge ou o Safari atualizados.'],
      en: ['This browser cannot record audio here.', 'Use an up-to-date Chrome, Edge or Safari.'],
      es: ['Este navegador no puede grabar audio aquí.', 'Usa Chrome, Edge o Safari actualizados.'] },
    'trecho-falhou': {
      pt: ['Um trecho não foi transcrito.', 'Toque em Tentar de novo para mandar só esse trecho.'],
      en: ['One part was not transcribed.', 'Tap Try again to send just that part.'],
      es: ['Un fragmento no se transcribió.', 'Toca Reintentar para enviar solo ese fragmento.'] },
    'configurar': {
      pt: ['O motor de áudio não foi configurado nesta página.', 'Avise o suporte: falta o endereço do serviço ou a sessão.'],
      en: ['The audio engine was not set up on this page.', 'Tell support: the service address or the session is missing.'],
      es: ['El motor de audio no se configuró en esta página.', 'Avisa a soporte: falta la dirección del servicio o la sesión.'] },
    'ao-vivo-indisponivel': {
      pt: ['O ditado palavra por palavra não está disponível agora.', 'Use o modo frase a frase, ou tente mais tarde (o ao vivo grátis tem um limite por dia).'],
      en: ['Word-by-word dictation is not available right now.', 'Use the sentence-by-sentence mode, or try later (free live dictation has a daily limit).'],
      es: ['El dictado palabra por palabra no está disponible ahora.', 'Usa el modo frase a frase, o inténtalo más tarde (el dictado en vivo gratis tiene un límite diario).'] },
    'aparelho-falhou': {
      pt: ['O modelo que roda no aparelho parou de responder.', 'O que já apareceu ficou. Tente o modelo mais leve ou o serviço normal.'],
      en: ['The on-device model stopped responding.', 'What already appeared was kept. Try the lighter model or the normal service.'],
      es: ['El modelo que funciona en el dispositivo dejó de responder.', 'Lo que ya apareció se quedó. Prueba el modelo más ligero o el servicio normal.'] },
    'ao-vivo-reserva': {
      pt: ['O ditado palavra por palavra não está disponível agora.', 'Segui no frase a frase: o texto aparece a cada frase.'],
      en: ['Word-by-word dictation is not available right now.', 'Switched to sentence by sentence: text appears after each sentence.'],
      es: ['El dictado palabra por palabra no está disponible ahora.', 'Seguí en frase a frase: el texto aparece tras cada frase.'] },
    'ao-vivo-cota': {
      pt: ['A cota grátis de hoje do ditado palavra por palavra acabou.', 'Segui no frase a frase: o texto aparece a cada frase.'],
      en: ['Today\'s free word-by-word dictation quota has run out.', 'Switched to sentence by sentence: text appears after each sentence.'],
      es: ['La cuota gratis de hoy del dictado palabra por palabra se acabó.', 'Seguí en frase a frase: el texto aparece tras cada frase.'] },
    'reserva-aparelho': {
      pt: ['A cota de hoje do ao vivo acabou ou ele caiu.', 'Seguindo pelo seu computador: o texto aparece a cada frase.'],
      en: ['Today\'s live quota ran out or it dropped.', 'Continuing on your computer: text appears after each sentence.'],
      es: ['La cuota de hoy del en vivo se acabó o se cayó.', 'Sigo en tu ordenador: el texto aparece tras cada frase.'] },
    'entrar-app': {
      pt: ['Sua sessão no app terminou.', 'Entre de novo no app para ditar.'],
      en: ['Your session in the app has ended.', 'Sign in to the app again to dictate.'],
      es: ['Tu sesión en la app terminó.', 'Vuelve a entrar en la app para dictar.'] },
    'cota-80': {
      pt: ['A cota grátis de hoje do ditado ao vivo está em 80 %.', 'Depois dela, o texto continua vindo, mas por frase.'],
      en: ['Today\'s free live dictation quota is at 80 %.', 'After it, text keeps coming, but sentence by sentence.'],
      es: ['La cuota gratis de hoy del dictado en vivo está al 80 %.', 'Después, el texto sigue llegando, pero frase a frase.'] },
    'ao-vivo-caiu': {
      pt: ['A conexão do ditado ao vivo caiu.', 'O que já apareceu ficou. Toque no microfone para continuar.'],
      en: ['The live dictation connection dropped.', 'What already appeared was kept. Tap the microphone to continue.'],
      es: ['La conexión del dictado en vivo se cayó.', 'Lo que ya apareció se quedó. Toca el micrófono para seguir.'] },
    'sem-chave': {
      pt: ['Este serviço de transcrição ainda não tem conta ligada.', 'Crie a conta e ponha a chave no Supabase (passo a passo da comparação de serviços).'],
      en: ['This transcription service has no account connected yet.', 'Create the account and add its key in Supabase (step by step in the service comparison).'],
      es: ['Este servicio de transcripción aún no tiene cuenta conectada.', 'Crea la cuenta y pon la clave en Supabase (paso a paso de la comparación de servicios).'] },
    'confirmar-cancelar': {
      pt: ['Toque de novo para descartar.', 'O que você falou será apagado.'],
      en: ['Tap again to discard.', 'What you said will be deleted.'],
      es: ['Toca otra vez para descartar.', 'Lo que dijiste se borrará.'] }
  };

  function lang(l) {
    l = String(l || config.idioma || (global.document && document.documentElement.lang) || (global.navigator && navigator.language) || 'pt').slice(0, 2).toLowerCase();
    return l === 'en' || l === 'es' ? l : 'pt';
  }
  function text(code, l) {
    var m = MESSAGES[code] || MESSAGES.ocupado;
    var t = m[lang(l)];
    return { motivo: t[0], oQueFazer: t[1] };
  }
  function makeError(code, l) {
    var t = text(code, l);
    return { codigo: code, motivo: t.motivo, oQueFazer: t.oQueFazer };
  }

  // ---------- utilidades ----------
  function copy(o) { var r = {}; for (var k in o) r[k] = o[k]; return r; }
  function now() { return Date.now(); }
  function log(ev, data) {
    var e = { t: new Date().toISOString(), ev: ev };
    if (data) for (var k in data) e[k] = data[k];
    events.push(e);
    if (events.length > 300) events.shift();
  }
  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function newId() { return 'd' + now().toString(36) + Math.random().toString(36).slice(2, 8); }
  function rms(a, from, to) {
    var s = 0;
    for (var i = from; i < to; i++) s += a[i] * a[i];
    return Math.sqrt(s / Math.max(1, to - from));
  }
  function levelOf(r) {
    // volume 0..1 para o medidor: -60 dBFS = 0, 0 dBFS = 1
    if (r <= 0) return 0;
    var db = 20 * Math.log(r) / Math.LN10;
    return Math.max(0, Math.min(1, (db + 60) / 60));
  }

  // WAV PCM 16 bits mono 16 kHz: o formato que o porteiro confere pelo cabeçalho
  function encodeWav(samples) {
    var n = samples.length, buf = new ArrayBuffer(44 + n * 2), v = new DataView(buf);
    function str(o, s) { for (var i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); }
    str(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); str(8, 'WAVE');
    str(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
    v.setUint32(24, RATE, true); v.setUint32(28, RATE * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true);
    str(36, 'data'); v.setUint32(40, n * 2, true);
    for (var i = 0, o = 44; i < n; i++, o += 2) {
      var x = Math.max(-1, Math.min(1, samples[i]));
      v.setInt16(o, x < 0 ? x * 0x8000 : x * 0x7fff, true);
    }
    return new Blob([buf], { type: 'audio/wav' });
  }

  function concat(chunks, total) {
    var out = new Float32Array(total), o = 0;
    for (var i = 0; i < chunks.length; i++) { out.set(chunks[i], o); o += chunks[i].length; }
    return out;
  }

  // Converte a taxa do aparelho (quase sempre 48 kHz) para 16 kHz pela média de cada janela: simples e sem chiado
  // audível na fala. Funciona em fluxo (pedaços chegando aos poucos).
  function Resampler(inRate) {
    this.r = inRate / RATE; this.acc = 0; this.n = 0; this.pos = 0;
  }
  Resampler.prototype.push = function (input) {
    if (this.r === 1) return new Float32Array(input);
    var out = [], r = this.r;
    for (var i = 0; i < input.length; i++) {
      this.acc += input[i]; this.n++; this.pos += 1;
      if (this.pos >= r) {
        var v = this.acc / this.n;
        while (this.pos >= r) { out.push(v); this.pos -= r; }   // taxa de entrada menor que 16 kHz: repete
        this.acc = 0; this.n = 0;
      }
    }
    return new Float32Array(out);
  };

  // ---------- o cortador: pedaços nas pausas (F1-7, F1-8; frase a frase F2-1, F2-2) ----------
  // Recebe áudio 16 kHz, mede cada janela de 30 ms e entrega pedaços fechados em onPiece({ samples, speechMs, durMs }).
  // phrases = true: pedaços curtos, uma frase de cada vez; false: o corte longo da F1 (20 a 30 s).
  function Cutter(t, onPiece, onFrame, phrases) {
    this.t = t; this.onPiece = onPiece; this.onFrame = onFrame; this.phrases = !!phrases;
    this.partial = new Float32Array(FRAME); this.partialLen = 0;
    this.frames = []; this.levels = []; this.speechMs = 0; this.silenceMs = 0;
    this.count = 0;   // pedaços já fechados: o primeiro pode ser mais curto (F2-10)
  }
  // Mínimo do pedaço atual no frase a frase: o primeiro é curto porque a pessoa está esperando ver alguma coisa na tela
  Cutter.prototype.minMs = function () {
    return this.count === 0 && this.t.phraseFirstMinMs ? Math.min(this.t.phraseFirstMinMs, this.t.phraseMinMs) : this.t.phraseMinMs;
  };
  Cutter.prototype.push = function (samples) {
    var i = 0;
    while (i < samples.length) {
      var take = Math.min(FRAME - this.partialLen, samples.length - i);
      this.partial.set(samples.subarray(i, i + take), this.partialLen);
      this.partialLen += take; i += take;
      if (this.partialLen === FRAME) {
        var full = this.partial;
        this.partial = new Float32Array(FRAME); this.partialLen = 0;   // antes de medir: um corte aqui não repete a janela
        this.frame(full);
      }
    }
  };
  Cutter.prototype.frame = function (f) {
    var t = this.t, r = rms(f, 0, f.length), speech = r >= t.speechLevel;
    this.frames.push(f); this.levels.push(r);
    if (speech) { this.speechMs += FRAME_MS; this.silenceMs = 0; } else this.silenceMs += FRAME_MS;
    if (this.onFrame) this.onFrame(r);
    var dur = this.frames.length * FRAME_MS;
    if (dur >= t.hardMaxMs) this.close('teto');
    else if (this.phrases) {
      if (dur >= this.minMs() && this.silenceMs >= t.phrasePauseMs) this.close('pausa');
      else if (dur >= t.phraseMaxMs) this.cutQuietest();
    }
    else if (dur >= t.softMaxMs && dur >= t.minPieceMs && this.silenceMs >= t.pauseMs) this.close('pausa');
  };
  // Sem pausa até o máximo: corta depois da janela mais silenciosa entre o mínimo e agora (no empate, a mais tarde, para
  // pedaços maiores) e começa o pedaço seguinte com o que sobrou, sem perder nada.
  Cutter.prototype.cutQuietest = function () {
    var t = this.t, n = this.frames.length, k = Math.max(0, Math.round(this.minMs() / FRAME_MS) - 1), i;
    for (i = k + 1; i < n; i++) if (this.levels[i] <= this.levels[k]) k = i;
    var restFrames = this.frames.splice(k + 1), restLevels = this.levels.splice(k + 1), restSpeech = 0, restSilence = 0;
    for (i = 0; i < restLevels.length; i++) {
      if (restLevels[i] >= t.speechLevel) { restSpeech += FRAME_MS; restSilence = 0; } else restSilence += FRAME_MS;
    }
    this.speechMs -= restSpeech;
    this.close('quieto');
    this.frames = restFrames; this.levels = restLevels; this.speechMs = restSpeech; this.silenceMs = restSilence;
  };
  // F2d-3: o áudio ainda aberto (sem cortar), para o modelo no aparelho reler e mostrar o texto provisório
  Cutter.prototype.peek = function () {
    var total = this.partialLen, i;
    for (i = 0; i < this.frames.length; i++) total += this.frames[i].length;
    var out = new Float32Array(total), o = 0;
    for (i = 0; i < this.frames.length; i++) { out.set(this.frames[i], o); o += this.frames[i].length; }
    out.set(this.partial.subarray(0, this.partialLen), o);
    return { samples: out, speechMs: this.speechMs };
  };
  Cutter.prototype.close = function (why) {
    if (this.partialLen) {   // o fim que não completou uma janela também vai
      var rest = this.partial.subarray(0, this.partialLen);
      if (rms(rest, 0, rest.length) >= this.t.speechLevel) this.speechMs += this.partialLen / 16;
      this.frames.push(new Float32Array(rest)); this.levels.push(0); this.partial = new Float32Array(FRAME); this.partialLen = 0;
    }
    if (!this.frames.length) return;
    var total = 0;
    for (var i = 0; i < this.frames.length; i++) total += this.frames[i].length;
    var piece = { samples: concat(this.frames, total), speechMs: this.speechMs, durMs: Math.round(total / 16), motivo: why };
    this.frames = []; this.levels = []; this.speechMs = 0; this.silenceMs = 0;
    this.count++;
    this.onPiece(piece);
  };

  // ---------- F9-3: o fim da fala depois do OK ----------
  // Quem toca no OK ainda terminando a palavra perdia o fim (U34, EaglePlanONE 20/Dez/2026). Depois do OK o motor segue
  // gravando até haver uma pausa curta (phrasePauseMs) sem fala, no mínimo tailMs e no máximo tailMaxMs.
  function Tail(t) { this.t = t; this.lastSpeech = 0; this.minAt = 0; this.maxAt = 0; }
  Tail.prototype.hear = function (s) { if (s.length && rms(s, 0, s.length) >= this.t.speechLevel) this.lastSpeech = now(); };
  // devolve quantos ms esperar no máximo; 'pausa' (tela escondida, fim do arquivo) fecha na hora
  Tail.prototype.start = function (why) {
    var n = now();
    if (why === 'pausa') { this.minAt = this.maxAt = n; return 0; }
    this.minAt = n + this.t.tailMs; this.maxAt = n + Math.max(this.t.tailMs, this.t.tailMaxMs || 0);
    return this.maxAt - n;
  };
  Tail.prototype.over = function () {
    var n = now();
    return !!this.minAt && n >= this.minAt && (n >= this.maxAt || n - this.lastSpeech >= this.t.phrasePauseMs);
  };

  // ---------- o porteiro ----------
  function gatewayReady() {
    var p = config.porteiro;
    return !!(config.app && p && p.url && p.apikey && hasSession());
  }
  // F4-24: conferir se HÁ sessão sem pedi-la; a função do app só é chamada ao falar com a central (tokenNow)
  function hasSession() {
    var t = config.porteiro && config.porteiro.token;
    if (typeof t === 'function') return true;
    if (t != null) return !!t;
    return !!session.get();
  }
  function token() {
    var p = config.porteiro, t = p && p.token;
    if (t != null) {
      try {
        var v = typeof t === 'function' ? t() : t;
        // F4-16: a sessão do app pode chegar depois (promessa); marcada como tratada para uma recusa não virar alarme solto
        if (v && typeof v.then === 'function') v.then(null, function () {});
        return v;
      } catch (e) { return null; }
    }
    return session.get();   // F4-10: sem sessão do app, a sessão própria do 🎤 ("Entrar com Google" da plataforma)
  }
  // F4-16: o token na hora de falar com a central, já resolvido; vazio ou recusado = null (nada vai à central)
  function tokenNow() {
    return Promise.resolve().then(token).then(function (v) { return v ? String(v) : null; }, function () { return null; });
  }

  // F4-20: números que vêm da central (Serviço do ditado): tempo máximo por toque e ponto do aviso da cota.
  // Sem eles, valem os de sempre (5 min e 80 %).
  function centralMaxMs(m) { var s = Number(m && m.toqueMaxS); return s > 0 ? s * 1000 : 0; }

  // F4-7: aviso de 80 % da cota grátis do dia, uma vez por dia neste aparelho
  function quotaNotice(m, idioma, show) {
    var used = Number(m.usadoDia), cap = Number(m.tetoDia), pct = Number(m.avisoPct);
    if (!(pct > 0 && pct <= 100)) pct = 80;
    if (!(cap > 0) || !(used >= pct / 100 * cap)) return;
    var key = 'motor-audio:aviso-80', day = new Date().toISOString().slice(0, 10);
    try { if (localStorage.getItem(key) === day) return; localStorage.setItem(key, day); } catch (e) { /* sem armazenamento: avisa */ }
    log('cota-80', { usado: used, teto: cap, ponto: pct });
    var n = makeError('cota-80', idioma);
    n.motivo = n.motivo.replace('80 %', Math.round(pct) + ' %');
    show(n);
  }

  // F4-10 (D-F4-1, dono 09/Dez/2026): app que não usa o login da plataforma (o EaglePlanONE) pede ao 🎤 um
  // "Entrar com Google" da plataforma, só para o ditado. A sessão fica só nesta aba (sessionStorage) e se renova sozinha.
  var session = (function () {
    var KEY = 'motor-audio:sessao', cur = null, refreshing = null;
    function read() { if (cur) return cur; try { cur = JSON.parse(sessionStorage.getItem(KEY) || 'null'); } catch (e) { cur = null; } return cur; }
    function save(s) { cur = s; try { if (s) sessionStorage.setItem(KEY, JSON.stringify(s)); else sessionStorage.removeItem(KEY); } catch (e) { /* só na memória */ } }
    function base() { return config.porteiro && config.porteiro.auth; }
    function refresh() {
      var s = read();
      if (!s || !s.refresh || !base() || refreshing) return refreshing;
      refreshing = fetch(base() + '/auth/v1/token?grant_type=refresh_token', {
        method: 'POST', headers: { apikey: config.porteiro.apikey, 'Content-Type': 'application/json' },
        body: JSON.stringify({ refresh_token: s.refresh })
      }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
        refreshing = null;
        if (j && j.access_token) save({ token: j.access_token, refresh: j.refresh_token, ate: now() + (j.expires_in || 3600) * 1000 });
        else save(null);
      }, function () { refreshing = null; });
      return refreshing;
    }
    return {
      get: function () {
        var s = read();
        if (!s) return null;
        if (s.ate - now() < 5 * 60000) refresh();   // perto de vencer: renova em segundo plano
        return s.ate > now() ? s.token : null;
      },
      // volta do Google: o endereço traz #access_token=…; guarda e limpa o endereço
      fromUrl: function () {
        if (!global.location || !/access_token=/.test(location.hash)) return false;
        var h = new URLSearchParams(location.hash.slice(1));
        save({ token: h.get('access_token'), refresh: h.get('refresh_token'), ate: now() + (Number(h.get('expires_in')) || 3600) * 1000 });
        try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { /* fica no endereço */ }
        return true;
      },
      entrar: function () {
        if (!base()) return false;
        var back = location.origin + location.pathname + location.search;
        location.href = base() + '/auth/v1/authorize?provider=google&redirect_to=' + encodeURIComponent(back);
        return true;
      },
      sair: function () { save(null); },
      ativa: function () { return !!this.get(); }
    };
  })();

  // Resposta do porteiro → código do motor (F0-14, STATUS_MOTIVO do porteiro)
  function codeFromResponse(status, body) {
    var e = body && body.erro;
    if (status === 401) return 'entrar';
    if (status === 403) return e === 'equipe' ? 'equipe' : e === 'aguardando' ? 'sem-plano' : 'plano';
    if (status === 404) return 'plano';
    if (status === 402) return 'limite';
    if (status === 429) return 'ritmo';
    if (status === 400 && e === 'sem-chave') return 'sem-chave';
    if (status === 415 || status === 413 || (status === 400 && (e === 'curto' || e === 'formato'))) return 'formato';
    return 'ocupado';
  }
  var FATAL = { 'entrar-app': 1, entrar: 1, equipe: 1, plano: 1, 'sem-plano': 1, limite: 1, formato: 1, 'sem-chave': 1 };

  // Manda um pedaço. Resolve sempre: { ok, texto, codigo, ms, bytes, silencio }.
  function sendOnce(piece, ctx, signal) {
    var t = config.tempos, wav = encodeWav(piece.samples);
    var fd = new FormData();
    fd.append('acao', 'transcrever');
    fd.append('servico', config.servico);
    fd.append('app', config.app);
    fd.append('idioma', ctx.idioma);
    if (config.vocabulario) fd.append('vocabulario', String(config.vocabulario).slice(0, 300));
    if (ctx.contexto) fd.append('contexto', ctx.contexto);
    fd.append('ditado', ctx.ditado);
    fd.append('trecho', String(piece.trecho));
    if (ctx.provedor) fd.append('provedor', ctx.provedor);
    fd.append('audio', wav, 'trecho-' + piece.trecho + '.wav');
    var ctrl = new AbortController(), timedOut = false;
    var timer = setTimeout(function () { timedOut = true; ctrl.abort(); }, t.pieceTimeoutMs);
    if (signal) signal.addEventListener('abort', function () { ctrl.abort(); });
    var t0 = now();
    return tokenNow().then(function (tk) {
      if (!tk) {   // F4-16: sem sessão do app, nada vai à central (nem reserva de cota)
        clearTimeout(timer);
        log('resposta', { trecho: piece.trecho, ms: 0, codigo: 'entrar-app' });
        return { ok: false, codigo: 'entrar-app', ms: 0, bytes: wav.size, esperar: 0 };
      }
      log('envio', { trecho: piece.trecho, segundos: +(piece.samples.length / RATE).toFixed(2), bytes: wav.size });
      return post(tk);
    });
    function post(tk) { return fetch(config.porteiro.url, {
      method: 'POST', body: fd, signal: ctrl.signal,
      headers: { apikey: config.porteiro.apikey, Authorization: 'Bearer ' + tk }
    }).then(function (res) {
      return res.json().catch(function () { return {}; }).then(function (body) {
        clearTimeout(timer);
        var ms = now() - t0;
        if (res.ok) {
          log('resposta', { trecho: piece.trecho, status: res.status, ms: ms, silencio: !!body.silencio });
          return { ok: true, texto: String(body.texto || '').trim(), ms: ms, bytes: wav.size, silencio: !!body.silencio, toqueMaxMs: centralMaxMs(body) };
        }
        var code = codeFromResponse(res.status, body), wait = Number(res.headers.get('Retry-After'));
        log('resposta', { trecho: piece.trecho, status: res.status, ms: ms, codigo: code });
        return { ok: false, codigo: code, ms: ms, bytes: wav.size, esperar: isFinite(wait) && wait > 0 ? wait * 1000 : 2000 };
      });
    }, function () {
      clearTimeout(timer);
      var ms = now() - t0;
      var code = timedOut ? 'tempo-esgotado' : (signal && signal.aborted ? 'cancelado' : 'sem-internet');
      log('resposta', { trecho: piece.trecho, ms: ms, codigo: code });
      return { ok: false, codigo: code, ms: ms, bytes: wav.size, esperar: 2000 };
    }); }
  }

  // Envio com uma nova tentativa para "ocupado" e "sem internet" (F1-14)
  function send(piece, ctx, signal) {
    return sendOnce(piece, ctx, signal).then(function (r) {
      if (r.ok || (r.codigo !== 'ocupado' && r.codigo !== 'sem-internet') || (signal && signal.aborted)) return r;
      return sleep(Math.min(r.esperar, config.tempos.maxRetryWaitMs)).then(function () {
        if (signal && signal.aborted) return r;
        return sendOnce(piece, ctx, signal);
      });
    });
  }

  // F2-10: o serviço às vezes demora 10 a 15 s num pedaço que costuma levar 3 s. Se o pedaço não volta em hedgeMs,
  // uma segunda cópia sai; vale a que responder primeiro e a outra é abandonada. Custa segundos da cota só quando atrasa.
  function sendHedged(piece, ctx, signal) {
    var t = config.tempos, t0 = now();
    if (!t.hedgeMs) return send(piece, ctx, signal);
    return new Promise(function (resolve) {
      var done = false, running = 0, ctrls = [], timer = null;
      function finish(r) {
        if (done) return;
        done = true; clearTimeout(timer);
        ctrls.forEach(function (c) { try { c.abort(); } catch (e) { /* já terminou */ } });
        r.ms = now() - t0;
        resolve(r);
      }
      function start() {
        var c = new AbortController(); ctrls.push(c); running++;
        if (signal) { if (signal.aborted) c.abort(); else signal.addEventListener('abort', function () { c.abort(); }); }
        send(piece, ctx, c.signal).then(function (r) {
          running--;
          if (done) return;
          if (r.ok || FATAL[r.codigo] || (signal && signal.aborted)) return finish(r);
          if (running === 0) return finish(r);   // falhou e não há outra cópia a caminho: segue a regra de erro de sempre (F1-14)
        });
      }
      start();
      timer = setTimeout(function () {
        timer = null;
        if (done) return;
        log('pedaco-lento', { trecho: piece.trecho, ms: now() - t0 });
        start();
      }, t.hedgeMs);
    });
  }

  // A fila de um ditado ou de uma gravação: no frase a frase, até maxInFlight pedaços a caminho ao mesmo tempo (F2-10); com o fim do texto
  // pronto como contexto (F1-9). O texto final é a junção na ordem do número do trecho, mesmo quando um trecho volta depois.
  // fast = frase a frase (a pessoa está olhando a tela): paralelo e reenvio do lento. Pedaços longos e arquivos seguem
  // um de cada vez, porque ali o contexto do pedaço anterior vale mais que a pressa.
  function Queue(idioma, fast) {
    this.idioma = idioma; this.ditado = newId(); this.fast = !!fast;
    this.pieces = [];          // todos os pedaços enviados, pelo número do trecho
    this.pending = [];
    this.inFlight = 0;
    this.waiters = [];
    this.fatal = null;
    this.ctrl = new AbortController();
    this.lastMs = 0;
    this.onChange = null;      // aoTrecho do app (F2-4)
    this.provedor = '';        // F2c-1: vazio = o serviço que o RootifyONE escolheu para o serviço
  }
  // Avisa o app: o texto pronto até agora (só cresce) e quantos pedaços ainda estão a caminho
  Queue.prototype.notify = function () {
    if (!this.onChange) return;
    try { this.onChange(this.textSoFar(), { pendentes: this.pending.length + this.inFlight }); } catch (e) { /* erro do app não derruba o motor */ }
  };
  Queue.prototype.add = function (piece) {
    var t = config.tempos;
    if (piece.speechMs < t.minSpeechMs) { log('pedaco-mudo', { segundos: +(piece.durMs / 1000).toFixed(2) }); return; }
    // o porteiro pede no mínimo 1 s: o último pedaço curto ganha silêncio no fim
    if (piece.samples.length < RATE * 1.05) {
      var padded = new Float32Array(Math.ceil(RATE * 1.05)); padded.set(piece.samples); piece.samples = padded;
    }
    piece.trecho = this.pieces.length;
    piece.texto = null; piece.codigo = null;
    this.pieces.push(piece);
    log('pedaco', { trecho: piece.trecho, segundos: +(piece.samples.length / RATE).toFixed(2), fala_ms: piece.speechMs, motivo: piece.motivo });
    this.pending.push(piece);
    this.pump();
    this.notify();
  };
  Queue.prototype.textSoFar = function () {
    var parts = [];
    for (var i = 0; i < this.pieces.length; i++) if (this.pieces[i].texto) parts.push(this.pieces[i].texto);
    return parts.join(' ').replace(/\s+/g, ' ').trim();
  };
  Queue.prototype.pump = function () {
    var self = this;
    while (this.inFlight < (this.fast ? Math.max(1, config.tempos.maxInFlight || 1) : 1) && this.pending.length) {
      var piece = this.pending.shift();
      if (this.fatal) { piece.codigo = this.fatal.codigo; continue; }
      this.launch(piece);
    }
    if (!this.inFlight && !this.pending.length) {
      var w = this.waiters; this.waiters = [];
      w.forEach(function (f) { f(); });
    }
  };
  Queue.prototype.launch = function (piece) {
    var self = this;
    var ctx = { idioma: this.idioma, ditado: this.ditado, contexto: this.textSoFar().slice(-config.tempos.contextChars), provedor: this.provedor };
    this.inFlight++;
    (this.fast ? sendHedged : send)(piece, ctx, this.ctrl.signal).then(function (r) {
      piece.ms = r.ms; piece.bytes = r.bytes; self.lastMs = r.ms;
      if (r.ok) { piece.texto = r.texto; piece.codigo = null; piece.silencio = r.silencio; if (r.toqueMaxMs && self.onLimits) self.onLimits(r.toqueMaxMs); }
      else { piece.codigo = r.codigo; if (FATAL[r.codigo]) self.fatal = makeError(r.codigo, self.idioma); }
      self.inFlight--;
      self.pump();
      self.notify();
    });
  };
  Queue.prototype.done = function () {
    var self = this;
    if (!this.inFlight && !this.pending.length) return Promise.resolve();
    return new Promise(function (f) { self.waiters.push(f); });
  };
  Queue.prototype.retryFailed = function () {
    var self = this;
    this.fatal = null;
    this.pieces.forEach(function (p) { if (p.codigo && p.codigo !== 'cancelado') { p.codigo = null; self.pending.push(p); } });
    var d = this.done();
    this.pump();
    return d;
  };
  // O resultado entregue ao app: texto, trechos que falharam e o erro a mostrar (nunca o áudio)
  Queue.prototype.result = function () {
    var failed = [], err = null;
    for (var i = 0; i < this.pieces.length; i++) if (this.pieces[i].codigo) failed.push(this.pieces[i].trecho);
    var texto = this.textSoFar();
    if (this.fatal) err = this.fatal;
    else if (failed.length) {
      var first = this.pieces[failed[0]].codigo;
      err = makeError(texto ? 'trecho-falhou' : first, this.idioma);
    }
    return {
      texto: texto, falhas: failed, erro: err,
      pedacos: this.pieces.map(function (p) {
        return { trecho: p.trecho, segundos: +(p.samples.length / RATE).toFixed(2), bytes: p.bytes || 0, ms: p.ms || 0,
                 texto: p.texto, codigo: p.codigo, silencio: !!p.silencio };
      })
    };
  };

  // ---------- reserva no aparelho (F2e-2): a mesma fila de frases, mas quem escreve é o modelo do aparelho ----------
  // Uma frase por vez, na ordem; o texto só cresce. Usada quando o ao vivo não está disponível ou cai no meio.
  function LocalQueue(idioma, model, prefix) {
    this.idioma = idioma; this.model = model; this.prefix = prefix || '';
    this.texts = []; this.pending = []; this.busy = false; this.waiters = []; this.fatal = null; this.onChange = null; this.n = 0;
  }
  LocalQueue.prototype.textSoFar = function () {
    var out = this.prefix;
    for (var i = 0; i < this.texts.length; i++) out = joinText(out, this.texts[i]);
    return out;
  };
  LocalQueue.prototype.notify = function () {
    if (!this.onChange) return;
    try { this.onChange(this.textSoFar(), { pendentes: this.pending.length + (this.busy ? 1 : 0) }); } catch (e) { /* idem */ }
  };
  LocalQueue.prototype.add = function (piece) {
    if (piece.speechMs < config.tempos.minSpeechMs || this.fatal) return;   // só silêncio: o modelo inventaria texto
    this.pending.push(piece); this.notify(); this.pump();
  };
  LocalQueue.prototype.pump = function () {
    var self = this;
    if (this.busy || this.fatal) return;
    if (!this.pending.length) { var w = this.waiters; this.waiters = []; w.forEach(function (f) { f(); }); return; }
    var p = this.pending.shift(), i = this.n++;
    this.busy = true;
    Promise.resolve().then(function () { return self.model.transcrever(p.samples, { idioma: self.idioma }); }).then(function (txt) {
      self.busy = false; self.texts[i] = String(txt || '').trim(); self.notify(); self.pump();
    }, function (e) {
      self.busy = false; self.pending = [];
      log('aparelho-falhou', { erro: String(e && e.message || e).slice(0, 120) });
      self.fatal = makeError('aparelho-falhou', self.idioma); self.notify(); self.pump();
    });
  };
  LocalQueue.prototype.done = function () {
    var self = this;
    if (!this.busy && !this.pending.length) return Promise.resolve();
    return new Promise(function (f) { self.waiters.push(f); });
  };
  LocalQueue.prototype.result = function () {
    return { texto: this.textSoFar(), falhas: [], erro: this.fatal, pedacos: [] };
  };

  // ---------- captura do microfone (F1-3, F1-4) ----------
  // O processamento roda num AudioWorklet criado a partir deste mesmo arquivo (sem segundo arquivo). Se a política de
  // segurança da página barrar, cai para o ScriptProcessor, que funciona em todo navegador.
  var WORKLET_SOURCE =
    'class P extends AudioWorkletProcessor{constructor(){super();this.b=new Float32Array(2048);this.n=0;}' +
    'process(i){var c=i[0]&&i[0][0];if(c){for(var k=0;k<c.length;k++){this.b[this.n++]=c[k];' +
    'if(this.n===this.b.length){this.port.postMessage(this.b);this.b=new Float32Array(2048);this.n=0;}}}return true;}}' +
    'registerProcessor("motor-audio-captura",P);';

  function AudioCtx() { return global.AudioContext || global.webkitAudioContext; }

  function openCapture(onChunk) {
    var md = global.navigator && navigator.mediaDevices;
    if (!md || !md.getUserMedia || !AudioCtx()) return Promise.reject(makeError('navegador'));
    return md.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true } })
      .catch(function (e) {
        var n = e && e.name;
        if (n === 'NotAllowedError' || n === 'SecurityError' || n === 'PermissionDeniedError') throw makeError('microfone-bloqueado');
        if (n === 'NotFoundError' || n === 'OverconstrainedError' || n === 'DevicesNotFoundError') throw makeError('sem-microfone');
        throw makeError('navegador');
      })
      .then(function (stream) {
        var C = AudioCtx(), ctx = new C(), src = ctx.createMediaStreamSource(stream), mute = ctx.createGain();
        mute.gain.value = 0; mute.connect(ctx.destination);
        deviceRate = ctx.sampleRate;
        var node = null;
        function close() {
          try { stream.getTracks().forEach(function (tr) { tr.stop(); }); } catch (e) { /* já parado */ }
          try { if (node) node.disconnect(); src.disconnect(); } catch (e) { /* já desligado */ }
          try { ctx.close(); } catch (e) { /* já fechado */ }
        }
        function viaScript() {
          node = ctx.createScriptProcessor(2048, 1, 1);
          node.onaudioprocess = function (ev) { onChunk(new Float32Array(ev.inputBuffer.getChannelData(0))); };
          src.connect(node); node.connect(mute);
          captureMode = 'script';
        }
        var ready = (ctx.resume ? ctx.resume() : Promise.resolve()).catch(function () {});
        return ready.then(function () {
          if (!ctx.audioWorklet || typeof global.AudioWorkletNode !== 'function') { viaScript(); return; }
          // F4-13: primeiro o arquivo do próprio site (se o app configurou), depois o criado deste arquivo, por fim o antigo
          var blobUrl = null;
          function viaWorklet(url) {
            return ctx.audioWorklet.addModule(url).then(function () {
              node = new global.AudioWorkletNode(ctx, 'motor-audio-captura');
              node.port.onmessage = function (ev) { onChunk(ev.data); };
              src.connect(node); node.connect(mute);
              captureMode = 'worklet';
            });
          }
          function viaBlob() {
            blobUrl = URL.createObjectURL(new Blob([WORKLET_SOURCE], { type: 'application/javascript' }));
            return viaWorklet(blobUrl);
          }
          // o arquivo vem pela rede: se não chegar em 3 s, segue pelos outros jeitos (o botão não fica preso em "abrindo")
          function fromFile() {
            return new Promise(function (ok, fail) {
              var t = setTimeout(function () { fail(new Error('worklet-demorou')); }, 3000);
              viaWorklet(config.worklet).then(function () { clearTimeout(t); ok(); }, function (e) { clearTimeout(t); fail(e); });
            });
          }
          var first = config.worklet ? fromFile().catch(viaBlob) : viaBlob();
          return first.catch(function () { viaScript(); }).then(function () { if (blobUrl) URL.revokeObjectURL(blobUrl); });
        }).then(function () {
          log('captura', { modo: captureMode, taxa: ctx.sampleRate });
          return { rate: ctx.sampleRate, close: close };
        });
      });
  }

  // ---------- uma gravação no lugar do microfone (F2c-3) ----------
  // Para comparar serviços com a mesma voz: a gravação é tocada em tempo real, de 100 em 100 ms, como se fosse o
  // microfone, e no fim o ditado para sozinho. Nada vai para o alto-falante e nada é guardado.
  function openSource(blob, onChunk, onEnd) {
    return decode(blob).then(function (samples) {
      var pos = 0, timer = null, step = RATE / 10, t0 = now();
      function tick() {
        // pelo relógio: se a aba atrasar, manda o que faltou de uma vez e não fica para trás
        var due = Math.min(samples.length, Math.round((now() - t0) / 1000 * RATE) + step);
        if (due > pos) { onChunk(samples.subarray(pos, due)); pos = due; }
        if (pos >= samples.length) { timer = null; setTimeout(onEnd, 0); return; }
        timer = setTimeout(tick, 100);
      }
      timer = setTimeout(tick, 0);
      captureMode = 'gravacao';
      return { rate: RATE, close: function () { clearTimeout(timer); timer = null; } };
    }, function () { throw makeError('formato'); });
  }
  function openInput(opts, onChunk, onEnd) {
    return opts.fonte ? openSource(opts.fonte, onChunk, onEnd) : openCapture(onChunk);
  }
  // nome do serviço pedido ao porteiro (F2c-1): só letras minúsculas, números e hífen
  function providerOf(opts) {
    var p = opts && opts.provedor;
    return typeof p === 'string' && /^[a-z0-9-]{1,20}$/.test(p) ? p : '';
  }

  // ---------- F3: arrumar o texto depois do OK (ficha f3-arrumar-o-texto.md) ----------
  // Envolve qualquer caminho do ditado: segura o estado final ("pronto"/"pausado"), mostra "arrumando", pede à central
  // a ação "arrumar" com prazo de 3 s e só então entrega. Falhou, demorou ou a central recusou: fica o texto falado.
  // O motor nunca fala com a IA direto (D-A17); a central decide o modelo e confere a resposta (F3-2, F3-5).
  var TIDY_RESULTS = { ok: 1, fiscal: 1, prazo: 1, falhou: 1, desligado: 1 };
  function countWords(s) { return String(s || '').trim().split(/\s+/).filter(Boolean).length; }
  function tidyRequest(texto, idioma) {
    var t = config.tempos, ctrl = typeof AbortController === 'function' ? new AbortController() : null, timer = null;
    var deadline = new Promise(function (ok) { timer = setTimeout(function () { if (ctrl) ctrl.abort(); ok({ resultado: 'prazo' }); }, t.tidyMs); });
    var call = tokenNow().then(function (tk) {
      if (!tk) return { resultado: 'falhou' };
      return fetch(config.porteiro.url, {
        method: 'POST', signal: ctrl ? ctrl.signal : undefined,
        headers: { 'Content-Type': 'application/json', apikey: config.porteiro.apikey, Authorization: 'Bearer ' + tk },
        body: JSON.stringify({ acao: 'arrumar', servico: config.servico, app: config.app, texto: texto, idioma: idioma })
      }).then(function (res) { return res.ok ? res.json() : { resultado: 'falhou' }; });
    }).then(function (j) { return j || { resultado: 'falhou' }; }, function () { return { resultado: 'falhou' }; });
    return Promise.race([call, deadline]).then(function (j) { clearTimeout(timer); return j; });
  }
  // F9-8: texto longo passa do prazo de 3 s da central (158 palavras, 18 e 20/Dez/2026). Ele vai em partes de até
  // tidyPartWords palavras, todas ao mesmo tempo (no máximo tidyMaxParts; texto maior: partes maiores), cortadas no fim de
  // frase mais perto do tamanho ideal sem passar do limite; frase maior que o limite é cortada num espaço.
  function splitForTidy(texto) {
    var t = config.tempos, words = String(texto || '').trim().split(/\s+/).filter(Boolean), W = words.length, i;
    if (W <= t.tidyPartWords) return [words.join(' ')];
    var ends = [];
    for (i = 0; i < W - 1; i++) if (/[.!?…;:]["'”’)\]]*$/.test(words[i])) ends.push(i + 1);   // corte depois desta palavra
    function cutsFor(cap) {
      var cuts = [], prev = 0;
      while (W - prev > cap) {
        var left = W - prev, ideal = prev + left / Math.ceil(left / cap), best = -1, dist = Infinity;
        for (i = 0; i < ends.length; i++) {
          if (ends[i] <= prev || ends[i] > prev + cap) continue;
          if (Math.abs(ends[i] - ideal) < dist) { best = ends[i]; dist = Math.abs(ends[i] - ideal); }
        }
        if (best < 0) best = prev + cap;   // frase maior que o limite: corta num espaço
        cuts.push(best); prev = best;
      }
      return cuts;
    }
    var cap = Math.max(t.tidyPartWords, Math.ceil(W / t.tidyMaxParts)), cuts = cutsFor(cap);
    while (cuts.length + 1 > t.tidyMaxParts) { cap = Math.ceil(cap * 1.1); cuts = cutsFor(cap); }
    var parts = [], from = 0;
    cuts.concat([W]).forEach(function (c) { parts.push(words.slice(from, c).join(' ')); from = c; });
    return parts;
  }
  function dictateTidy(opts) {
    var idioma = lang(opts.idioma), started = 0;
    var onState = opts.aoEstado || function () {}, onFinal = opts.aoFinal || function () {};
    var held = null, last = null, cancelled = false, tidying = false;
    function emit(s, extra) { handle.estado = s; try { onState(s, extra || null); } catch (e) { /* erro do app não derruba o motor */ } }
    function release(r) {
      if (cancelled) return null;
      tidying = false;
      var h0 = held; held = null;
      if (h0) emit(h0.s, h0.extra);
      try { onFinal(r.texto, r); } catch (e) { /* idem */ }
      return r;
    }
    function tidy(texto, r) {
      r.textoFalado = texto;
      if (r.erro) { r.arrumacao = 'falhou'; return Promise.resolve(release(r)); }
      if (countWords(texto) < config.tempos.tidyMinWords) { r.arrumacao = 'curto'; return Promise.resolve(release(r)); }
      tidying = true; started = Date.now();
      emit('arrumando');
      var parts = splitForTidy(texto);
      return Promise.all(parts.map(function (p) { return tidyRequest(p, idioma); })).then(function (js) {
        var outs = [], results = [], oks = 0;
        js.forEach(function (j, i) {
          var res = j && TIDY_RESULTS[j.resultado] ? j.resultado : 'falhou';
          if (res === 'ok' && !(typeof j.texto === 'string' && j.texto.trim())) res = 'falhou';
          results.push(res);
          if (res === 'ok') { oks++; outs.push(j.texto.trim()); } else outs.push(parts[i]);
        });
        // todas arrumadas: ok; algumas: parcial (a que falhou fica como foi falada); nenhuma: o motivo da primeira
        var res = oks === parts.length ? 'ok' : oks ? 'parcial' : results[0];
        r.arrumacao = res;
        if (oks) r.texto = parts.length === 1 ? outs[0] : outs.join(' ');
        log('arrumar', { resultado: res, partes: parts.length, ms: Date.now() - started });
        return release(r);
      });
    }
    var inner = ditar(Object.assign({}, opts, {
      arrumar: false,
      aoEstado: function (s, extra) {
        if (cancelled) return;
        if ((s === 'pronto' || s === 'pausado') && !held) { held = { s: s, extra: extra }; return; }
        emit(s, extra);
      },
      aoFinal: function (texto, r) { if (!cancelled) last = tidy(texto, r || { texto: texto }); }
    }));
    function after(p) { return Promise.resolve(p).then(function (r) { return r && last ? last : r; }); }
    var handle = {
      estado: inner.estado,
      parar: function () { return after(inner.parar()); },
      cancelar: function () {
        if (tidying) { cancelled = true; emit('cancelado'); return true; }
        return inner.cancelar();
      },
      tentarDeNovo: function () { last = null; return after(inner.tentarDeNovo()); },
      gravacao: function () { return inner.gravacao(); }
    };
    return handle;
  }

  // ---------- ditar ----------
  function ditar(opts) {
    opts = opts || {};
    // F3-10: no modo no aparelho a arrumação não roda: o texto não sai do aparelho
    if (opts.arrumar && !opts.local && switchOn()) return dictateTidy(opts);
    // F4-18: quem usa só a API (como o AssistONE) também obedece ao interruptor, mesmo sem perguntar pode() antes
    if (!switchOn()) {
      var off = { estado: 'erro', parar: function () { return Promise.resolve(null); }, cancelar: function () { return true; },
                  tentarDeNovo: function () { return Promise.resolve(null); }, gravacao: function () { return null; } };
      setTimeout(function () { try { (opts.aoEstado || function () {})('erro', makeError('plano', lang(opts.idioma))); } catch (e) { /* idem */ } }, 0);
      return off;
    }
    if (opts.local) return dictateLocal(opts);
    // F2e-1: automático = ao vivo (palavra por palavra); se ele não puder, o modelo do aparelho (reservaLocal), se
    // houver, senão o frase a frase do porteiro. A pessoa não escolhe serviço.
    if (opts.automatico) opts = Object.assign({}, opts, { aoVivo: true, provedor: undefined });
    if (opts.aoVivo) return dictateLive(opts);
    var t = config.tempos, tail = new Tail(config.tempos);   // F9-3
    var idioma = lang(opts.idioma);
    var maxMs = (opts.maxSegundos || t.maxSeconds) * 1000;
    var onState = opts.aoEstado || function () {};
    var onVolume = opts.aoVolume || function () {};
    var onFinal = opts.aoFinal || function () {};
    var onPiece = opts.aoTrecho || null;
    var phrases = opts.frases !== false;
    var queue = new Queue(idioma, phrases);
    queue.provedor = providerOf(opts);
    // F4-20: a central pode pedir um tempo máximo por toque menor (Serviço do ditado); nunca aumenta o do app
    queue.onLimits = function (ms) {
      if (!(ms > 0) || ms >= maxMs) return;
      maxMs = ms;
      if (startedAt && !stopping && !finished) { clearTimeout(maxTimer); maxTimer = setTimeout(function () { flags.muitoLongo = true; finish('teto'); }, Math.max(0, startedAt + maxMs - now())); }
    };
    var capture = null, resampler = null, cutter = null;
    var recorded = [], recordedLen = 0;
    var gotSignal = false, startedAt = 0, stopping = false, finished = false, cancelled = false;
    var noSignalTimer = null, maxTimer = null, cancelArmed = false, cancelTimer = null, wakeLock = null;
    var flags = { pausado: false, muitoLongo: false };
    var stopAt = 0, frameCount = 0;

    var handle = {
      estado: 'preparando',
      parar: function () { return finish('ok'); },
      cancelar: cancel,
      tentarDeNovo: function () {
        if (!finished || cancelled) return Promise.resolve(null);
        if (handle.estado !== 'transcrevendo') setState('transcrevendo');
        return queue.retryFailed().then(deliver);
      },
      // o último ditado, para ouvir de volta (F1-16): só na memória, enquanto a página está aberta
      gravacao: function () { return recordedLen ? encodeWav(concat(recorded, recordedLen)) : null; }
    };

    function setState(s, extra) {
      handle.estado = s;
      log('estado', { estado: s });
      try { onState(s, extra || null); } catch (e) { /* erro do app não derruba o motor */ }
    }

    if (!gatewayReady()) {
      setTimeout(function () { finished = true; setState('erro', makeError('configurar', idioma)); }, 0);
      return handle;
    }

    setState('preparando');
    openInput(opts, onChunk, function () { finish('pausa'); }).then(function (c) {
      if (cancelled || finished) { c.close(); return; }
      capture = c;
      resampler = new Resampler(c.rate);
      cutter = new Cutter(t, function (p) { queue.add(p); }, function (r) {
        if (++frameCount % 2 === 0) { try { onVolume(levelOf(r)); } catch (e) { /* idem */ } }
      }, phrases);
      if (onPiece) queue.onChange = function (txt, info) { if (!cancelled) onPiece(txt, info); };
      noSignalTimer = setTimeout(function () {
        if (!gotSignal && !finished) {
          finished = true; stopCapture();
          setState('erro', makeError('sem-som', idioma));
        }
      }, t.noSignalMs);
      requestWakeLock();
      document.addEventListener('visibilitychange', onVisibility);
    }, function (err) {
      finished = true;
      setState('erro', makeError(err && err.codigo || 'navegador', idioma));
    });

    function onChunk(chunk) {
      if (finished) return;
      if (!gotSignal) {
        for (var i = 0; i < chunk.length; i++) if (Math.abs(chunk[i]) > 1e-4) { gotSignal = true; break; }
        if (gotSignal) {
          // "ouvindo" só agora: o som chegou de verdade (P1); o relógio do teto começa aqui
          startedAt = now(); clearTimeout(noSignalTimer);
          maxTimer = setTimeout(function () { flags.muitoLongo = true; finish('teto'); }, maxMs);
          setState('ouvindo');
        }
      }
      var s = resampler.push(chunk);
      recorded.push(s); recordedLen += s.length;   // nada que já chegou é descartado (P2)
      cutter.push(s); tail.hear(s);
      if (stopping && tail.over()) endCapture();
    }

    function finish(why) {
      if (finished || stopping) return Promise.resolve(null);
      clearTimeout(maxTimer); clearTimeout(noSignalTimer);
      if (!capture || !gotSignal) {
        // tocou em OK antes de o som chegar: não há o que transcrever
        finished = true; stopCapture(); setState('pronto');
        return Promise.resolve(deliverEmpty());
      }
      stopping = true;
      // grava mais um pouco (P2, F9-3) e fecha no máximo em tailMaxMs + 300 ms, mesmo se o áudio parar de chegar
      var wait = tail.start(why);
      setState('transcrevendo');   // F9-3/F9-5: o OK responde na hora, mesmo gravando o fim da fala
      return new Promise(function (resolve) {
        handle._resolve = resolve;
        setTimeout(endCapture, wait + 300);
      });
    }

    function endCapture() {
      if (finished) return;
      finished = true;
      stopCapture();
      cutter.close('fim');
      if (handle.estado !== 'transcrevendo') setState('transcrevendo');
      queue.done().then(deliver).then(function (r) { if (handle._resolve) handle._resolve(r); });
    }

    function deliver() {
      if (cancelled) return null;
      var r = queue.result();
      r.pausado = flags.pausado; r.muitoLongo = flags.muitoLongo;
      r.segundosGravados = +(recordedLen / RATE).toFixed(2);
      if (r.erro) setState('erro', r.erro);
      else if (flags.muitoLongo) setState('pronto', makeError('muito-longo', idioma));
      else setState(flags.pausado ? 'pausado' : 'pronto');
      log('final', { pedacos: r.pedacos.length, falhas: r.falhas.length, codigo: r.erro ? r.erro.codigo : null });
      try { onFinal(r.texto, r); } catch (e) { /* idem */ }
      return r;
    }
    function deliverEmpty() {
      var r = { texto: '', falhas: [], erro: null, pedacos: [], pausado: false, muitoLongo: false, segundosGravados: 0 };
      try { onFinal('', r); } catch (e) { /* idem */ }
      return r;
    }

    function stopCapture() {
      document.removeEventListener('visibilitychange', onVisibility);
      if (capture) { capture.close(); capture = null; }
      if (wakeLock) { try { wakeLock.release(); } catch (e) { /* já solto */ } wakeLock = null; }
    }

    // Interrupção no celular (ligação, troca de app, tela apagando): fecha o pedaço, manda o que tem e não perde nada
    // que já voltou (F1-13). A gravação não continua em segundo plano.
    function onVisibility() {
      if (document.visibilityState === 'hidden' && !finished && !stopping) {
        flags.pausado = true; finish('pausa');
      }
    }

    function requestWakeLock() {
      try {
        if (navigator.wakeLock && navigator.wakeLock.request) {
          navigator.wakeLock.request('screen').then(function (w) { if (finished) w.release(); else wakeLock = w; }, function () {});
        }
      } catch (e) { /* sem Wake Lock neste navegador */ }
    }

    // ✕: descarta tudo; ditado com mais de 10 s pede o segundo toque (P4)
    function cancel() {
      if (cancelled) return true;
      var elapsed = startedAt ? now() - startedAt : 0;
      if (!finished && elapsed > t.cancelConfirmMs && !cancelArmed) {
        cancelArmed = true;
        cancelTimer = setTimeout(function () { cancelArmed = false; }, t.cancelArmMs);
        try { onState('confirmar-cancelar', makeError('confirmar-cancelar', idioma)); } catch (e) { /* idem */ }
        return false;
      }
      clearTimeout(cancelTimer); clearTimeout(maxTimer); clearTimeout(noSignalTimer);
      cancelled = true; finished = true;
      queue.ctrl.abort();
      stopCapture();
      recorded = []; recordedLen = 0;
      setState('cancelado');
      if (handle._resolve) handle._resolve(null);
      return true;
    }

    return handle;
  }


  // ---------- ditar ao vivo, palavra por palavra (F2b) ----------
  // O áudio vai em fluxo (PCM 16 bits, 16 kHz, de 100 em 100 ms) por um WebSocket do porteiro, que fala com o serviço
  // de transcrição contínua com a chave da plataforma. As palavras voltam enquanto a pessoa fala: "provisorio" ainda
  // pode mudar; o que vira "final" entra no texto confirmado, que só cresce.
  var LIVE_CODES = { entrar: 'entrar', equipe: 'equipe', aguardando: 'sem-plano', plano: 'plano', desligado: 'plano', tipo: 'plano',
    limite: 'limite', ritmo: 'ritmo', banco: 'ocupado', pedido: 'formato', 'sem-chave': 'sem-chave' };
  // F10: por que a central recusou o ao vivo. true = vale tentar de novo; cota do dia e chave não melhoram em 1 s
  var REFUSALS = { cota: false, chave: false, ocupado: true, limite: true, servico: true, rede: true, demora: true };
  function liveUrl() {
    var u = String(config.porteiro.url).replace(/^http/, 'ws');
    return u + (u.indexOf('?') >= 0 ? '&' : '?') + 'acao=ao-vivo';
  }
  function joinText(a, b) { return a && b ? (a + ' ' + b).replace(/\s+/g, ' ').trim() : (a || b || ''); }

  function dictateLive(opts) {
    var t = config.tempos, tail = new Tail(config.tempos);   // F9-3
    var idioma = lang(opts.idioma);
    var maxMs = Math.min(opts.maxSegundos || t.liveMaxSeconds, t.liveMaxSeconds) * 1000;
    var onState = opts.aoEstado || function () {};
    var onVolume = opts.aoVolume || function () {};
    var onFinal = opts.aoFinal || function () {};
    var onPiece = opts.aoTrecho || null;
    var capture = null, resampler = null, ws = null, ready = false, wsClosed = false;
    var queued = [], queuedMs = 0, pcm = new Int16Array(1600), pcmLen = 0;
    var confirmed = '', provisional = '', fatal = null, endReason = null;
    var recorded = [], recordedLen = 0, sentBytes = 0;
    var gotSignal = false, startedAt = 0, stopping = false, finished = false, cancelled = false, delivered = false;
    var noSignalTimer = null, maxTimer = null, endTimer = null, cancelArmed = false, cancelTimer = null, wakeLock = null;
    var flags = { pausado: false, muitoLongo: false }, stopAt = 0, frameCount = 0, resolveStop = null;
    var phrases = null;   // reserva (95-custo-e-dependencia, item 4): sem ao vivo, segue frase a frase com o mesmo áudio
    // F2e-2: com um modelo do aparelho pronto (reservaLocal), a reserva é ele, e vale também se o ao vivo cair no meio
    var reserve = opts.reservaLocal && typeof opts.reservaLocal.transcrever === 'function' ? opts.reservaLocal : null;
    var heardUpTo = 0;    // quanto áudio (em amostras) o serviço já tinha devolvido como texto na última mensagem
    // F2e-9: quando a internet cai, o navegador pode levar minutos para fechar a conexão; o motor percebe antes
    var lastMsgAt = 0, lastVoiceAt = 0, stalled = false;
    var quietFallback = false;   // F4-5: o porteiro disse que este app é frase a frase
    // F2e-10: o servidor da central vive no máximo 150 s e é dividido entre conexões; se ele some no meio, reabre
    var readyAt = 0, dropAt = 0, reopens = 0, reopening = false, reopenTimer = null, closeAfterReplay = false;
    // F9-4: em 18 e 20/Dez/2026 a central recusou metade das aberturas, ao acaso; uma segunda tentativa costuma abrir
    var firstRetries = 0, retrying = false, retryTimer = null;
    var refusal = null;   // F10: motivo da última recusa (só os conhecidos)

    var handle = {
      estado: 'preparando', aoVivo: true,
      parar: function () { return finish('ok'); },
      cancelar: cancel,
      tentarDeNovo: function () { return Promise.resolve(null); },   // ao vivo não guarda pedaços para reenviar
      gravacao: function () { return recordedLen ? encodeWav(concat(recorded, recordedLen)) : null; }
    };
    function setState(s, extra) {
      handle.estado = s;
      log('estado', { estado: s, modo: 'ao-vivo' });
      try { onState(s, extra || null); } catch (e) { /* erro do app não derruba o motor */ }
    }
    function notify() {
      if (!onPiece || cancelled || delivered) return;
      try { onPiece(confirmed, { pendentes: provisional ? 1 : 0, provisorio: provisional }); } catch (e) { /* idem */ }
    }

    if (!gatewayReady() || typeof global.WebSocket !== 'function') {
      setTimeout(function () { finished = true; setState('erro', makeError(gatewayReady() ? 'navegador' : 'configurar', idioma)); }, 0);
      return handle;
    }

    setState('preparando');
    // a conexão abre junto com o microfone: o áudio que chega antes fica guardado e vai assim que ela fica pronta
    ws = connect();
    if (!ws) { setTimeout(function () { finished = true; setState('erro', makeError('ao-vivo-indisponivel', idioma)); }, 0); return handle; }
    var t0 = now();
    function connect() {
      var sock;
      try { sock = new global.WebSocket(liveUrl()); } catch (e) { return null; }
      sock.binaryType = 'arraybuffer';
      sock.onopen = function () {
        // F4-16: a sessão do app pode chegar depois; sem ela, a mensagem de início nem sai (nada é reservado)
        tokenNow().then(function (tk) {
          if (cancelled || sock !== ws || wsClosed) return;
          if (!tk) { fatal = makeError('entrar-app', idioma); log('ao-vivo-erro', { codigo: 'entrar-app' }); closeSocket(); return; }
          var ini = { tipo: 'inicio', token: tk, apikey: config.porteiro.apikey, app: config.app, servico: config.servico, idioma: idioma };
          if (providerOf(opts)) ini.provedor = providerOf(opts);   // F2c-1: o serviço escolhido para comparar
          if (config.vocabulario) ini.vocabulario = String(config.vocabulario).slice(0, 300);   // F2c-6: pistas também no ao vivo
          try { sock.send(JSON.stringify(ini)); } catch (e) { /* fechou no meio */ }
        });
      };
      sock.onmessage = function (ev) { if (sock === ws) onMessage(ev); };
      sock.onerror = function () { if (sock === ws && !ready && !fatal) fatal = makeError('ao-vivo-indisponivel', idioma); };
      sock.onclose = function () { if (sock === ws) onClose(); };
      return sock;
    }
    function onMessage(ev) {
      if (phrases) return;
      var m; try { m = JSON.parse(ev.data); } catch (e) { return; }
      lastMsgAt = now();
      if (m.tipo === 'parcial' || m.tipo === 'final') heardUpTo = recordedLen;
      if (m.tipo === 'pronto') {
        ready = true; readyAt = lastMsgAt = now(); log('ao-vivo-pronto', { ms: now() - t0, reaberta: reopening });
        if (reopening) { replay(); return; }
        // F4-20: tempo máximo por toque vindo da central (só diminui o do ao vivo)
        var cm = centralMaxMs(m);
        if (cm && cm < maxMs) {
          maxMs = cm;
          if (startedAt && !stopping && !finished) { clearTimeout(maxTimer); maxTimer = setTimeout(function () { flags.muitoLongo = true; finish('teto'); }, Math.max(0, startedAt + maxMs - now())); }
        }
        quotaNotice(m, idioma, function (n) { try { onState(handle.estado, n); } catch (e) { /* idem */ } });
        for (var i = 0; i < queued.length; i++) sendAudio(queued[i]);
        queued = []; queuedMs = 0;
        if (retrying) { retrying = false; clearTimeout(retryTimer); retryTimer = null; if (closeAfterReplay) { closeAfterReplay = false; askClose(); } }
      } else if (m.tipo === 'parcial') { provisional = String(m.texto || ''); notify(); }
      else if (m.tipo === 'final') {
        confirmed = joinText(confirmed, String(m.texto || '').trim()); provisional = ''; notify();
      } else if (m.tipo === 'erro') {
        // F4-5: este app usa frase a frase (decidido no porteiro): troca sem aviso nenhum
        if (m.erro === 'so-frases') quietFallback = true;
        fatal = makeError(m.erro === 'ao-vivo-indisponivel' || m.erro === 'chave-plataforma' ? 'ao-vivo-indisponivel' : (LIVE_CODES[m.erro] || 'ao-vivo-indisponivel'), idioma);
        refusal = fatal.codigo === 'ao-vivo-indisponivel' && Object.prototype.hasOwnProperty.call(REFUSALS, m.motivo) ? m.motivo : null;
        log('ao-vivo-erro', refusal ? { codigo: fatal.codigo, motivo: refusal } : { codigo: fatal.codigo });
      } else if (m.tipo === 'fim') {
        endReason = m.motivo || 'ok';
        if (endReason === 'tempo') flags.muitoLongo = true;
      }
    }
    function onClose() {
      if (wsClosed) return;
      wsClosed = true;
      if (phrases || cancelled) return;
      // ao vivo indisponível antes de começar (cota grátis do dia, fora do ar): segue frase a frase, sem perder o começo
      // comparando serviços (semReserva), não troca de modo: o resultado tem de ser do serviço pedido (F2c-4)
      // F2e-2: com modelo no aparelho, qualquer falha do serviço (cota, login, queda) segue por ele, sem perder nada
      if (reopening) { reopenFailed(); return; }
      // F9-4: recusado na abertura (sem erro dito pela central): mais uma tentativa depois de 1 s, com o áudio guardado
      if (!ready && !retrying && t.liveFirstRetryMs > 0 && firstRetries < 1 && !cancelled && (!finished || stopping) && !quietFallback &&
          (!fatal || fatal.codigo === 'ao-vivo-indisponivel') && !(refusal && !REFUSALS[refusal])) {
        firstRetries++; retrying = true; fatal = null; endReason = null; refusal = null;   // a recusa dita pela central não pode valer para a conexão nova
        // F10-6: já parou (a recusa veio depois do OK): o prazo era da conexão recusada; a nova recebe o áudio e aí fecha
        if (finished) { clearTimeout(endTimer); closeAfterReplay = true; }
        log('ao-vivo-tentar-de-novo', { ms: now() - t0 });
        retryTimer = setTimeout(function () {
          retryTimer = null;
          if (cancelled || phrases || delivered) return;
          var sock = connect();
          if (!sock) { onRetryFailed(); return; }
          ws = sock; wsClosed = false;
          // abriu e não ficou pronta: espera no máximo o mesmo que a reabertura, depois frase a frase
          retryTimer = setTimeout(function () {
            retryTimer = null;
            if (!retrying || sock !== ws) return;
            try { sock.onclose = null; sock.close(); } catch (e) { /* já fechado */ }
            onRetryFailed();
          }, t.liveReopenWaitMs);
        }, t.liveFirstRetryMs);
        return;
      }
      if (retrying) { onRetryFailed(); return; }
      if (!ready && (!finished || (stopping && !delivered)) && !opts.semReserva && (reserve || !fatal || fatal.codigo === 'ao-vivo-indisponivel')) { fallBack(); return; }
      if (ready && canReopen()) { reopen(); return; }
      if (ready && reserveMidway()) { fallBack(true); return; }
      if (!endReason && !fatal && !cancelled) fatal = makeError(ready ? 'ao-vivo-caiu' : 'ao-vivo-indisponivel', idioma);
      if (!finished) { finished = true; stopCapture(); }
      deliver();
    }
    // F9-4: a segunda abertura também falhou: o caminho de antes (frase a frase com o aviso, ou o erro)
    function onRetryFailed() {
      retrying = false; wsClosed = true;
      if (!opts.semReserva && (reserve || !fatal || fatal.codigo === 'ao-vivo-indisponivel')) {
        closeAfterReplay = false;
        fallBack();   // já parou (OK durante a espera): fallBack fecha e entrega
        return;
      }
      if (!fatal && !cancelled) fatal = makeError('ao-vivo-indisponivel', idioma);
      if (!finished) { finished = true; stopCapture(); }
      deliver();
    }
    // F2e-10: morreu sem aviso (sem "fim" nem erro) depois de funcionar um pouco, com internet e a pessoa ainda falando:
    // é a central reciclada, não a cota. Uma conexão nova continua de onde o serviço parou de ouvir.
    function canReopen() {
      if (endReason || fatal || cancelled || phrases || stalled || stopping || finished) return false;
      if (global.navigator && global.navigator.onLine === false) return false;
      return reopens < t.liveReopenMax && now() - readyAt >= t.liveReopenAfterMs;
    }
    function reopen() {
      reopens++; reopening = true; ready = false; dropAt = recordedLen;
      confirmed = joinText(confirmed, provisional); provisional = '';   // o que já apareceu fica
      log('ao-vivo-reabrindo', { vez: reopens, segundos: +(recordedLen / RATE).toFixed(1) });
      var sock = connect();
      if (!sock) { reopenFailed(); return; }
      ws = sock; wsClosed = false;
      reopenTimer = setTimeout(function () {
        if (!reopening || sock !== ws) return;
        try { sock.onclose = null; sock.close(); } catch (e) { /* já fechado */ }
        reopenFailed();
      }, t.liveReopenWaitMs);
    }
    // a conexão nova ficou pronta: manda o áudio desde o último ponto ouvido (menos 0,5 s), depois segue ao vivo
    function replay() {
      clearTimeout(reopenTimer); reopening = false;
      queued = []; queuedMs = 0; pcmLen = 0;
      var all = concat(recorded, recordedLen), from = Math.max(0, heardUpTo - RATE / 2, dropAt - t.liveReopenReplayMs * RATE / 1000);
      for (var i = from; i < all.length; i += 1600) {
        var part = all.subarray(i, Math.min(all.length, i + 1600)), out = new Int16Array(part.length);
        for (var k = 0; k < part.length; k++) { var x = Math.max(-1, Math.min(1, part[k])); out[k] = x < 0 ? x * 0x8000 : x * 0x7fff; }
        sendAudio(out.buffer);
      }
      if (closeAfterReplay) { closeAfterReplay = false; askClose(); }
    }
    function reopenFailed() {
      clearTimeout(reopenTimer);
      // erro dito pela central nova ou pelo app (cota do dia, sessão vencida) vale; "não abriu" vira "caiu"
      var said = fatal && fatal.codigo !== 'ao-vivo-indisponivel' ? fatal : null;
      reopening = false; ready = true; wsClosed = true; fatal = null;
      log('ao-vivo-reabrir-falhou', { vez: reopens, codigo: said ? said.codigo : null });
      if (reserveMidway()) { fallBack(true); return; }
      if (!cancelled) fatal = said || makeError('ao-vivo-caiu', idioma);
      if (!finished) { finished = true; stopCapture(); }
      deliver();
    }
    // F2e-9: sem internet, ou o serviço calado há 8 s com a pessoa falando claro: trata como queda (reserva, ou aviso de erro)
    function checkStall() {
      if (!ready || wsClosed || phrases || cancelled || finished || stalled) return;
      var offline = global.navigator && global.navigator.onLine === false;
      var t1 = now(), silentService = lastVoiceAt - lastMsgAt > 3000 && t1 - lastMsgAt > t.liveStallMs;
      if (!offline && !silentService) return;
      stalled = true;
      log('ao-vivo-parado', { semInternet: !!offline, msSemResposta: t1 - lastMsgAt });
      try { ws.onmessage = ws.onclose = ws.onerror = null; ws.close(); } catch (e) { /* já fechado */ }
      onClose();
    }

    openInput(opts, onChunk, function () { finish('pausa'); }).then(function (c) {
      if (cancelled || finished) { c.close(); return; }
      capture = c;
      resampler = new Resampler(c.rate);
      noSignalTimer = setTimeout(function () {
        if (!gotSignal && !finished) {
          finished = true; delivered = true; stopCapture(); closeSocket();
          setState('erro', makeError('sem-som', idioma));
        }
      }, t.noSignalMs);
      requestWakeLock();
      document.addEventListener('visibilitychange', onVisibility);
    }, function (err) {
      finished = true; delivered = true; closeSocket();
      setState('erro', makeError(err && err.codigo || 'navegador', idioma));
    });

    function sendAudio(buf) {
      if (ws && ws.readyState === 1) { ws.send(buf); sentBytes += buf.byteLength; }
    }
    // PCM de 100 em 100 ms: pedaços pequenos para a palavra voltar logo
    function pushPcm(samples, flush) {
      for (var i = 0; i < samples.length; i++) {
        var x = Math.max(-1, Math.min(1, samples[i]));
        pcm[pcmLen++] = x < 0 ? x * 0x8000 : x * 0x7fff;
        if (pcmLen === pcm.length) emit();
      }
      if (flush && pcmLen) emit();
    }
    function emit() {
      var buf = pcm.slice(0, pcmLen).buffer; pcmLen = 0;
      if (ready) sendAudio(buf);
      else if (queuedMs < t.liveBufferMs) { queued.push(buf); queuedMs += buf.byteLength / 32; }
    }

    function onChunk(chunk) {
      if (finished) return;
      if (!gotSignal) {
        for (var i = 0; i < chunk.length; i++) if (Math.abs(chunk[i]) > 1e-4) { gotSignal = true; break; }
        if (gotSignal) {
          startedAt = now(); clearTimeout(noSignalTimer);
          maxTimer = setTimeout(function () { flags.muitoLongo = true; finish('teto'); }, maxMs);
          setState('ouvindo');
        }
      }
      var s = resampler.push(chunk);
      recorded.push(s); recordedLen += s.length; tail.hear(s);
      if (phrases) { phrases.cutter.push(s); if (stopping && tail.over()) endCapture(); return; }
      var level = rms(s, 0, s.length);
      if (level >= t.liveStallLevel) lastVoiceAt = now();
      if (++frameCount % 2 === 0) { try { onVolume(levelOf(level)); } catch (e) { /* idem */ } }
      if (gotSignal) pushPcm(s, false);
      checkStall();
      if (finished || phrases) return;
      // erro de verdade (login, plano…) para a gravação; "indisponível" antes de começar vira frase a frase (fallBack)
      if (fatal && !stopping && !reserve && (ready || opts.semReserva || fatal.codigo !== 'ao-vivo-indisponivel')) { finished = true; stopCapture(); closeSocket(); }
      if (stopping && tail.over()) endCapture();
    }

    function finish(why) {
      if (finished || stopping) return Promise.resolve(null);
      clearTimeout(maxTimer); clearTimeout(noSignalTimer);
      if (!capture || !gotSignal) {
        finished = true; delivered = true; stopCapture(); closeSocket(); setState('pronto');
        var r0 = { texto: '', falhas: [], erro: null, pedacos: [], pausado: false, muitoLongo: false, segundosGravados: 0, aoVivo: true };
        try { onFinal('', r0); } catch (e) { /* idem */ }
        return Promise.resolve(r0);
      }
      stopping = true;
      var wait = tail.start(why);
      setState('transcrevendo');   // F9-3/F9-5: o OK responde na hora, mesmo gravando o fim da fala
      return new Promise(function (resolve) {
        resolveStop = resolve;
        setTimeout(endCapture, wait + 300);
      });
    }
    // F10-5: o código do aviso não muda (os apps já o conhecem); a causa vai junto e a cota tem texto próprio
    function fallBackNotice() {
      if (reserve) return makeError('reserva-aparelho', idioma);
      var n = makeError(refusal === 'cota' ? 'ao-vivo-cota' : 'ao-vivo-reserva', idioma);
      n.codigo = 'ao-vivo-reserva';
      if (refusal) n.causa = refusal;
      return n;
    }
    function fallBack(midway) {
      log('ao-vivo-reserva', { aparelho: !!reserve, meio: !!midway });
      fatal = null;
      clearTimeout(endTimer);   // F10-6: o prazo do ao vivo não pode entregar vazio enquanto as frases estão a caminho
      var prefix = midway ? joinText(confirmed, provisional) : '';
      var queue = reserve ? new LocalQueue(idioma, reserve, prefix) : new Queue(idioma, true), cutter = new Cutter(t, function (p) { queue.add(p); }, function (r) {
        if (++frameCount % 2 === 0) { try { onVolume(levelOf(r)); } catch (e) { /* idem */ } }
      }, true);
      if (onPiece) queue.onChange = function (txt, info) { if (!cancelled) onPiece(txt, { pendentes: info.pendentes, provisorio: '' }); };
      phrases = { queue: queue, cutter: cutter };
      handle.aoVivo = false;
      // o que já foi gravado não se perde; se caiu no meio, só o trecho que o serviço ainda não tinha devolvido
      var all = recordedLen ? concat(recorded, recordedLen) : null;
      if (all) cutter.push(midway ? all.subarray(Math.max(0, heardUpTo - RATE / 2)) : all);
      if (prefix) notifyPrefix(queue);
      if (!quietFallback) { try { onState(handle.estado, fallBackNotice()); } catch (e) { /* idem */ } }
      if (finished) endCapture(true);
    }
    // caiu no meio (cota acabou durante a fala, serviço caiu): o que já veio fica, o resto vai pelo aparelho.
    // Fim normal (pedimos para fechar, ou o teto de tempo) não conta.
    function reserveMidway() {
      if (!reserve || opts.semReserva || cancelled || phrases) return false;
      if (endReason === 'ok' || endReason === 'tempo') return false;
      return !finished || stopping;
    }
    function notifyPrefix(queue) {
      if (onPiece && !cancelled) { try { onPiece(queue.textSoFar(), { pendentes: 0, provisorio: '' }); } catch (e) { /* idem */ } }
    }
    function endCapture(force) {
      if (finished && !force) return;
      finished = true;
      stopCapture();
      if (phrases) {
        phrases.cutter.close('fim');
        if (handle.estado !== 'transcrevendo') setState('transcrevendo');
        phrases.queue.done().then(function () {
          if (delivered || cancelled) return;
          delivered = true;
          var r = phrases.queue.result();
          r.pausado = flags.pausado; r.muitoLongo = flags.muitoLongo; r.segundosGravados = +(recordedLen / RATE).toFixed(2);
          r.aoVivo = false; r.reserva = true; r.caminho = reserve ? 'aparelho' : 'frases';
          if (r.erro) setState('erro', r.erro);
          else setState(flags.pausado ? 'pausado' : 'pronto', quietFallback ? null : fallBackNotice());
          log('final', { modo: 'reserva', pedacos: r.pedacos.length, codigo: r.erro ? r.erro.codigo : null });
          try { onFinal(r.texto, r); } catch (e) { /* idem */ }
          if (resolveStop) resolveStop(r);
        });
        return;
      }
      pushPcm(new Float32Array(0), true);
      if (handle.estado !== 'transcrevendo') setState('transcrevendo');
      if (reopening || retrying) { closeAfterReplay = true; return; }   // F2e-10, F9-4: fecha depois que a conexão nova receber o áudio
      askClose();
    }
    function askClose() {
      if (ws && ws.readyState === 1 && !fatal) {
        try { ws.send(JSON.stringify({ tipo: 'fechar' })); } catch (e) { /* fechou */ }
        endTimer = setTimeout(function () { closeSocket(); deliver(); }, t.liveEndMs);
      } else deliver();
    }
    function closeSocket() {
      try { if (ws && ws.readyState <= 1) ws.close(); } catch (e) { /* já fechado */ }
    }
    function deliver() {
      if (delivered || cancelled) return;
      if (!finished) return;   // a conexão caiu no meio: onclose já parou a captura
      delivered = true;
      clearTimeout(endTimer); clearTimeout(maxTimer);
      var texto = joinText(confirmed, provisional);   // palavra que não chegou a ser confirmada também fica
      var r = { texto: texto, falhas: [], erro: fatal, pedacos: [], pausado: flags.pausado, muitoLongo: flags.muitoLongo,
        segundosGravados: +(recordedLen / RATE).toFixed(2), segundosEnviados: +(sentBytes / 32000).toFixed(2), aoVivo: true, caminho: 'ao-vivo' };
      if (fatal) setState('erro', fatal);
      else if (flags.muitoLongo) setState('pronto', makeError('muito-longo', idioma));
      else setState(flags.pausado ? 'pausado' : 'pronto');
      log('final', { modo: 'ao-vivo', segundos: r.segundosEnviados, codigo: fatal ? fatal.codigo : null });
      try { onFinal(texto, r); } catch (e) { /* idem */ }
      closeSocket();
      if (resolveStop) resolveStop(r);
    }
    function stopCapture() {
      document.removeEventListener('visibilitychange', onVisibility);
      if (capture) { capture.close(); capture = null; }
      if (wakeLock) { try { wakeLock.release(); } catch (e) { /* já solto */ } wakeLock = null; }
    }
    function onVisibility() {
      if (document.visibilityState === 'hidden' && !finished && !stopping) { flags.pausado = true; finish('pausa'); }
    }
    function requestWakeLock() {
      try {
        if (navigator.wakeLock && navigator.wakeLock.request) {
          navigator.wakeLock.request('screen').then(function (w) { if (finished) w.release(); else wakeLock = w; }, function () {});
        }
      } catch (e) { /* sem Wake Lock neste navegador */ }
    }
    function cancel() {
      if (cancelled) return true;
      var elapsed = startedAt ? now() - startedAt : 0;
      if (!finished && elapsed > t.cancelConfirmMs && !cancelArmed) {
        cancelArmed = true;
        cancelTimer = setTimeout(function () { cancelArmed = false; }, t.cancelArmMs);
        try { onState('confirmar-cancelar', makeError('confirmar-cancelar', idioma)); } catch (e) { /* idem */ }
        return false;
      }
      clearTimeout(cancelTimer); clearTimeout(maxTimer); clearTimeout(noSignalTimer); clearTimeout(endTimer); clearTimeout(reopenTimer); clearTimeout(retryTimer);
      cancelled = true; finished = true;
      stopCapture(); closeSocket();
      recorded = []; recordedLen = 0; confirmed = ''; provisional = '';
      setState('cancelado');
      if (resolveStop) resolveStop(null);
      return true;
    }
    return handle;
  }

  // ---------- no aparelho (F2d): o modelo roda no próprio navegador, sem porteiro, sem conta, sem cota ----------
  // O app entrega o "transcritor" já carregado (motor-audio-local.js carrega o modelo). O motor continua sem dependência:
  // só pede transcritor.transcrever(áudio 16 kHz Float32Array, { idioma }) → Promise<texto>.
  // Como fica palavra por palavra (F2d-3): o mesmo corte do frase a frase fecha as frases (texto firme); enquanto a frase
  // está aberta, o modelo relê o áudio dela a cada pouco e o texto provisório vai crescendo. Um cálculo por vez: aparelho
  // lento só relê menos vezes, nunca acumula fila.
  function dictateLocal(opts) {
    var t = config.tempos, tail = new Tail(config.tempos);   // F9-3
    var idioma = lang(opts.idioma);
    var maxMs = (opts.maxSegundos || t.maxSeconds) * 1000;
    var model = opts.local;
    var onState = opts.aoEstado || function () {};
    var onVolume = opts.aoVolume || function () {};
    var onFinal = opts.aoFinal || function () {};
    var onPiece = opts.aoTrecho || null;
    var capture = null, resampler = null, cutter = null;
    var confirmed = '', provisional = '', fatal = null, finals = [], busy = false, seen = 0, generation = 0;
    var recorded = [], recordedLen = 0, gotSignal = false, startedAt = 0, firstWordMs = null;
    var stopping = false, finished = false, cancelled = false, delivered = false, resolveStop = null;
    var noSignalTimer = null, maxTimer = null, cancelArmed = false, cancelTimer = null, wakeLock = null, frameCount = 0;
    var flags = { pausado: false, muitoLongo: false }, stats = { n: 0, ms: 0, audioMs: 0 };

    var handle = {
      estado: 'preparando', local: true,
      parar: function () { return finish('ok'); },
      cancelar: cancel,
      tentarDeNovo: function () { return Promise.resolve(null); },
      gravacao: function () { return recordedLen ? encodeWav(concat(recorded, recordedLen)) : null; }
    };
    function setState(s, extra) {
      handle.estado = s;
      log('estado', { estado: s, modo: 'aparelho' });
      try { onState(s, extra || null); } catch (e) { /* erro do app não derruba o motor */ }
    }
    function notify() {
      if (!onPiece || cancelled || delivered) return;
      if (firstWordMs === null && (confirmed || provisional)) firstWordMs = now() - startedAt;
      try { onPiece(confirmed, { pendentes: finals.length + (provisional ? 1 : 0), provisorio: provisional }); } catch (e) { /* idem */ }
    }
    if (!model || typeof model.transcrever !== 'function') {
      setTimeout(function () { finished = true; setState('erro', makeError('configurar', idioma)); }, 0);
      return handle;
    }

    setState('preparando');
    openInput(opts, onChunk, function () { finish('pausa'); }).then(function (c) {
      if (cancelled || finished) { c.close(); return; }
      capture = c;
      resampler = new Resampler(c.rate);
      cutter = new Cutter(t, function (p) {
        if (p.speechMs < t.minSpeechMs) return;   // só silêncio: o modelo inventaria texto
        finals.push(p); generation++; notify(); pump();
      }, function (r) {
        if (++frameCount % 2 === 0) { try { onVolume(levelOf(r)); } catch (e) { /* idem */ } }
      }, true);
      noSignalTimer = setTimeout(function () {
        if (!gotSignal && !finished) {
          finished = true; delivered = true; stopCapture();
          setState('erro', makeError('sem-som', idioma));
        }
      }, t.noSignalMs);
      requestWakeLock();
      document.addEventListener('visibilitychange', onVisibility);
    }, function (err) {
      finished = true; delivered = true;
      setState('erro', makeError(err && err.codigo || 'navegador', idioma));
    });

    function onChunk(chunk) {
      if (finished) return;
      if (!gotSignal) {
        for (var i = 0; i < chunk.length; i++) if (Math.abs(chunk[i]) > 1e-4) { gotSignal = true; break; }
        if (gotSignal) {
          startedAt = now(); clearTimeout(noSignalTimer);
          maxTimer = setTimeout(function () { flags.muitoLongo = true; finish('teto'); }, maxMs);
          setState('ouvindo');
        }
      }
      var s = resampler.push(chunk);
      recorded.push(s); recordedLen += s.length; seen += s.length;
      cutter.push(s); tail.hear(s);
      pump();
      if (stopping && tail.over()) endCapture();
    }

    // um cálculo por vez: primeiro as frases fechadas (texto firme), depois a releitura da frase aberta
    function pump() {
      if (busy || cancelled || fatal) return;
      if (finals.length) {
        var p = finals[0];
        run(p.samples, function (txt) {
          finals.shift();
          confirmed = joinText(confirmed, txt.trim());
          if (!finals.length) provisional = '';
          notify();
        });
        return;
      }
      if (stopping || !cutter || isSlow()) return;
      var open = cutter.peek();
      if (open.samples.length < t.localMinSamples || open.speechMs < t.minSpeechMs || seen < t.localEverySamples) return;
      seen = 0;
      var gen = generation;
      run(open.samples, function (txt) {
        if (gen !== generation && !finals.length) return;   // a frase já fechou e o texto firme chegou: este ficou velho
        provisional = txt.trim(); notify();
      });
    }
    // F2d-17: reler a frase aberta custa caro; se o aparelho calcula devagar (3º teste do dono, 08/Dez/2026: o texto
    // chegou 1 minuto depois do fim da fala), cada releitura atrasa as frases fechadas. Aí ele só escreve as frases
    // fechadas, sem texto provisório: o texto chega a cada pausa, sem acumular atraso.
    function isSlow() {
      if (stats.n < 2 || stats.audioMs >= stats.ms * t.localMinSpeed) return false;
      if (!flags.lento) { flags.lento = true; log('aparelho-lento', { rapidez: +(stats.audioMs / stats.ms).toFixed(2) }); }
      return true;
    }
    function run(samples, done) {
      busy = true;
      var t0 = now();
      Promise.resolve().then(function () { return model.transcrever(samples, { idioma: idioma }); }).then(function (txt) {
        busy = false;
        stats.n++; stats.ms += now() - t0; stats.audioMs += samples.length / 16;
        log('aparelho-calculo', { ms: now() - t0, audioMs: Math.round(samples.length / 16) });
        if (!cancelled) done(String(txt || ''));
        after();
      }, function (e) {
        busy = false;
        log('aparelho-falhou', { erro: String(e && e.message || e).slice(0, 120) });
        fatal = makeError('aparelho-falhou', idioma);
        finals = [];
        if (!finished) { finished = true; stopCapture(); }
        after();
      });
    }
    function after() {
      if (cancelled) return;
      if (!fatal) pump();
      if (finished && !busy && (fatal || !finals.length)) deliver();
    }

    function finish(why) {
      if (finished || stopping) return Promise.resolve(null);
      clearTimeout(maxTimer); clearTimeout(noSignalTimer);
      if (!capture || !gotSignal) {
        finished = true; delivered = true; stopCapture(); setState('pronto');
        var r0 = { texto: '', falhas: [], erro: null, pedacos: [], pausado: false, muitoLongo: false, segundosGravados: 0, local: true };
        try { onFinal('', r0); } catch (e) { /* idem */ }
        return Promise.resolve(r0);
      }
      stopping = true;
      var wait = tail.start(why);
      setState('transcrevendo');   // F9-3/F9-5: o OK responde na hora, mesmo gravando o fim da fala
      return new Promise(function (resolve) {
        resolveStop = resolve;
        setTimeout(endCapture, wait + 300);
      });
    }
    function endCapture() {
      if (finished) return;
      finished = true;
      stopCapture();
      cutter.close('fim');
      if (handle.estado !== 'transcrevendo') setState('transcrevendo');
      after();
    }
    function deliver() {
      if (delivered || cancelled) return;
      delivered = true;
      clearTimeout(maxTimer);
      var texto = fatal ? joinText(confirmed, provisional) : confirmed;
      var r = { texto: texto, falhas: [], erro: fatal, pedacos: [], pausado: flags.pausado, muitoLongo: flags.muitoLongo,
        segundosGravados: +(recordedLen / RATE).toFixed(2), local: true, primeiraPalavraMs: firstWordMs, lento: !!flags.lento,
        calculos: stats.n, msPorCalculo: stats.n ? Math.round(stats.ms / stats.n) : null,
        rapidez: stats.ms ? +(stats.audioMs / stats.ms).toFixed(2) : null };   // segundos de fala lidos por segundo de cálculo
      if (fatal) setState('erro', fatal);
      else if (flags.muitoLongo) setState('pronto', makeError('muito-longo', idioma));
      else setState(flags.pausado ? 'pausado' : 'pronto');
      log('final', { modo: 'aparelho', calculos: r.calculos, codigo: fatal ? fatal.codigo : null });
      try { onFinal(texto, r); } catch (e) { /* idem */ }
      if (resolveStop) resolveStop(r);
    }
    function stopCapture() {
      document.removeEventListener('visibilitychange', onVisibility);
      if (capture) { capture.close(); capture = null; }
      if (wakeLock) { try { wakeLock.release(); } catch (e) { /* já solto */ } wakeLock = null; }
    }
    function onVisibility() {
      if (document.visibilityState === 'hidden' && !finished && !stopping) { flags.pausado = true; finish('pausa'); }
    }
    function requestWakeLock() {
      try {
        if (navigator.wakeLock && navigator.wakeLock.request) {
          navigator.wakeLock.request('screen').then(function (w) { if (finished) w.release(); else wakeLock = w; }, function () {});
        }
      } catch (e) { /* sem Wake Lock neste navegador */ }
    }
    function cancel() {
      if (cancelled) return true;
      var elapsed = startedAt ? now() - startedAt : 0;
      if (!finished && elapsed > t.cancelConfirmMs && !cancelArmed) {
        cancelArmed = true;
        cancelTimer = setTimeout(function () { cancelArmed = false; }, t.cancelArmMs);
        try { onState('confirmar-cancelar', makeError('confirmar-cancelar', idioma)); } catch (e) { /* idem */ }
        return false;
      }
      clearTimeout(cancelTimer); clearTimeout(maxTimer); clearTimeout(noSignalTimer);
      cancelled = true; finished = true;
      stopCapture();
      recorded = []; recordedLen = 0; confirmed = ''; provisional = ''; finals = [];
      setState('cancelado');
      if (resolveStop) resolveStop(null);
      return true;
    }
    return handle;
  }

  // ---------- transcrever uma gravação pronta (o juiz usa) ----------
  // Abre qualquer formato que o navegador entenda, converte para 16 kHz mono, corta pelas mesmas regras do ditado e
  // manda pelo mesmo caminho.
  function transcrever(blob, opts) {
    opts = opts || {};
    var idioma = lang(opts.idioma);
    if (!gatewayReady()) return Promise.resolve({ texto: '', falhas: [], erro: makeError('configurar', idioma), pedacos: [] });
    return decode(blob).then(function (samples) {
      var queue = new Queue(idioma, opts.frases !== false), t0;
      var cutter = new Cutter(config.tempos, function (p) { queue.add(p); }, null, opts.frases !== false);
      if (opts.aoTrecho) queue.onChange = opts.aoTrecho;
      // a fila começa a mandar enquanto o resto ainda é cortado, como no ditado
      t0 = now();
      cutter.push(samples);
      cutter.close('fim');
      function wrap() {
        var r = queue.result();
        r.segundosAudio = +(samples.length / RATE).toFixed(2);
        r.msTotal = now() - t0;
        r.msUltimo = queue.lastMs;
        r.tentarDeNovo = function () { t0 = now(); return queue.retryFailed().then(wrap); };
        return r;
      }
      return queue.done().then(wrap);
    }, function () {
      return { texto: '', falhas: [], erro: makeError('formato', idioma), pedacos: [] };
    });
  }

  function decode(blob) {
    var Off = global.OfflineAudioContext || global.webkitOfflineAudioContext;
    return blob.arrayBuffer().then(function (buf) {
      var ctx = new Off(1, 1, RATE);   // o próprio navegador já entrega em 16 kHz
      return new Promise(function (ok, fail) {
        var p = ctx.decodeAudioData(buf, ok, fail);
        if (p && p.then) p.then(ok, fail);
      });
    }).then(function (ab) {
      var n = ab.length, out = new Float32Array(n), ch = ab.numberOfChannels;
      for (var c = 0; c < ch; c++) { var d = ab.getChannelData(c); for (var i = 0; i < n; i++) out[i] += d[i] / ch; }
      if (ab.sampleRate === RATE) return out;
      return new Resampler(ab.sampleRate).push(out);
    });
  }

  // ---------- pode() e diagnostico() ----------
  function environment() {
    var ua = (global.navigator && navigator.userAgent) || '';
    var sys = /iPhone|iPad|iPod/.test(ua) ? 'ios' : /Android/.test(ua) ? 'android' : /Windows/.test(ua) ? 'windows'
      : /Mac OS X/.test(ua) ? 'mac' : /Linux/.test(ua) ? 'linux' : 'outro';
    var br = /Edg\//.test(ua) ? 'edge' : /SamsungBrowser/.test(ua) ? 'samsung' : /Firefox\//.test(ua) ? 'firefox'
      : /Chrome\/|CriOS/.test(ua) ? 'chrome' : /Safari\//.test(ua) ? 'safari' : 'outro';
    var installed = !!((global.matchMedia && matchMedia('(display-mode: standalone)').matches) || (global.navigator && navigator.standalone));
    var conn = global.navigator && navigator.connection;
    return { sistema: sys, navegador: br, instalado: installed, rede: (conn && conn.type) || null };   // wifi ou cellular, quando o navegador informa
  }

  // F4-18: o interruptor do RootifyONE (recurso "ditado") que o app passou em configurar({ recurso })
  function switchOn() {
    if (typeof config.recurso !== 'function') return true;
    try { return !!config.recurso('ditado'); } catch (e) { return false; }
  }

  function pode() {
    var md = global.navigator && navigator.mediaDevices;
    var gravar = !!(md && md.getUserMedia && AudioCtx() && global.isSecureContext !== false);
    var ia = gatewayReady();
    // F4-18: o interruptor do RootifyONE vale também para quem usa só a API (como o AssistONE dentro de um app)
    var ligado = switchOn();
    var motivo = !gravar ? 'navegador' : !ligado ? 'desligado' : !ia ? 'configurar' : null;
    return { ditado: gravar && ia && ligado, transcricaoIA: ia, aoVivo: gravar && ia && ligado && typeof global.WebSocket === 'function', gravar: gravar,
             ambiente: environment(), motivo: motivo };
  }

  function diagnostico() {
    return {
      versao: VERSION, modoCaptura: captureMode, taxaAparelho: deviceRate, app: config.app,
      porteiro: config.porteiro && config.porteiro.url ? String(config.porteiro.url).replace(/^(https?:\/\/[^/]+).*/, '$1') : null,
      ambiente: environment(), eventos: events.slice()
    };
  }

  function configurar(o) {
    o = o || {};
    if (o.app) config.app = String(o.app);
    if (o.servico) config.servico = String(o.servico);
    if (o.porteiro) config.porteiro = { url: o.porteiro.url, apikey: o.porteiro.apikey, token: o.porteiro.token, auth: o.porteiro.auth || null };
    if (o.recurso) config.recurso = o.recurso;   // F4-9: function(id) → o interruptor do RootifyONE deixa?
    // F4-13 (0.7.1): apps com política de segurança rígida. estilo:false = o app traz motor-audio.css;
    // worklet = endereço do motor-audio-worklet.js no próprio site (aceito por script-src 'self').
    if (o.estilo === false) config.estilo = false;
    if (o.worklet) config.worklet = String(o.worklet);
    // F4-12: o app pode trocar o desenho do microfone. Entra como HTML: só um texto fixo do app, nunca dado de pessoa.
    if (o.icone) config.icone = String(o.icone);
    if (config.porteiro && config.porteiro.auth) session.fromUrl();
    if (o.idioma) config.idioma = lang(o.idioma);
    if (o.vocabulario != null) config.vocabulario = String(o.vocabulario).slice(0, 300);
    if (o.tempos) for (var k in o.tempos) if (k in DEFAULT_TIMINGS) config.tempos[k] = o.tempos[k];
    return MotorAudio;
  }

  // ---------- F4: o 🎤 padrão e os campos com data-ditado (ficha f4-microfone-nos-apps.md) ----------
  // O mesmo 🎤 da página de teste, já aprovado pelo dono: um toque abre; as palavras entram onde está o cursor, sem
  // apagar nada; pontinhos enquanto ainda chega texto; "Finalizando a transcrição" depois do ✓; o ✕ descarta.
  // O botão e a linha de estado têm tamanho fixo: nada pisca nem muda de lugar (lição do GuiaXpert).
  var UI = {
    pt: { ditar: 'Ditar por voz', ok: 'Terminar o ditado', cancelar: 'Descartar o ditado', abrindo: 'Abrindo o microfone…',
          ouvindo: 'Ouvindo', finalizando: 'Finalizando a transcrição', descartado: 'Descartado.',
          entrarTitulo: 'Para ditar, entre com a conta da plataforma.', entrar: 'Entrar com Google',
          aviso: 'O áudio pode ser processado fora do Brasil e não fica guardado.', entendi: 'Entendi',
          arrumando: 'Arrumando o texto…', comoFalei: '↩ Como eu falei', semArrumacao: 'Texto sem arrumação',
          sem_prazo: 'Texto sem arrumação: a IA demorou.', sem_falhou: 'Texto sem arrumação: a IA não respondeu.',
          sem_fiscal: 'Texto sem arrumação: a arrumação mudaria o sentido.' },
    en: { ditar: 'Dictate by voice', ok: 'Finish dictation', cancelar: 'Discard dictation', abrindo: 'Opening the microphone…',
          ouvindo: 'Listening', finalizando: 'Finishing the transcription', descartado: 'Discarded.',
          entrarTitulo: 'To dictate, sign in with the platform account.', entrar: 'Sign in with Google',
          aviso: 'Audio may be processed outside Brazil and is not stored.', entendi: 'Got it',
          arrumando: 'Tidying up the text…', comoFalei: '↩ As I said it', semArrumacao: 'Text not tidied up',
          sem_prazo: 'Text not tidied up: the AI took too long.', sem_falhou: 'Text not tidied up: the AI did not answer.',
          sem_fiscal: 'Text not tidied up: tidying would change the meaning.' },
    es: { ditar: 'Dictar por voz', ok: 'Terminar el dictado', cancelar: 'Descartar el dictado', abrindo: 'Abriendo el micrófono…',
          ouvindo: 'Escuchando', finalizando: 'Terminando la transcripción', descartado: 'Descartado.',
          entrarTitulo: 'Para dictar, entra con la cuenta de la plataforma.', entrar: 'Entrar con Google',
          aviso: 'El audio puede procesarse fuera de Brasil y no se guarda.', entendi: 'Entendido',
          arrumando: 'Ordenando el texto…', comoFalei: '↩ Como lo dije', semArrumacao: 'Texto sin ordenar',
          sem_prazo: 'Texto sin ordenar: la IA tardó.', sem_falhou: 'Texto sin ordenar: la IA no respondió.',
          sem_fiscal: 'Texto sin ordenar: ordenarlo cambiaría el sentido.' }
  };
  var PRIVACY_KEY = 'motor-audio:aviso-uso';
  var activeButton = null;   // um ditado por vez na página: tocar outro 🎤 termina o primeiro

  function uiLang() { return lang(typeof config.idioma === 'function' ? config.idioma() : config.idioma); }
  function ui(k) { return UI[uiLang()][k]; }

  // O estilo do botão padrão. motor-audio.css é a cópia deste texto, para apps cuja política de segurança barra
  // <style> criado pelo script (configurar({ estilo: false })); o teste confere que os dois são iguais.
  var STYLE_CSS =
    '.ma-barra{display:flex;flex-wrap:wrap;row-gap:0;align-items:center;gap:8px;margin:4px 0;min-height:40px;font:14px/1.3 system-ui,sans-serif}' +
    '.ma-b{width:40px;height:40px;flex:0 0 40px;border-radius:50%;border:1px solid #9aa7b8;background:transparent;color:inherit;cursor:pointer;line-height:1;padding:0;display:inline-flex;align-items:center;justify-content:center}' +
    '.ma-b svg{width:var(--ma-icone,20px);height:var(--ma-icone,20px);display:block}' +
    '.ma-b.ma-ativo{background:#2563eb;color:#fff;border-color:#2563eb}' +
    '.ma-x{visibility:hidden}.ma-barra.ma-ligado .ma-x{visibility:visible}' +
    '@media (pointer:coarse){.ma-barra{min-height:44px}.ma-b{width:44px;height:44px;flex-basis:44px}}' +
    '.ma-linha{flex:1;min-width:0;color:#334155}.ma-linha button{margin-left:6px;font:inherit;padding:4px 10px;border-radius:8px;border:1px solid #2563eb;background:#fff;color:#2563eb;cursor:pointer}' +
    '.ma-pontos i{display:inline-block;width:5px;height:5px;margin-left:3px;border-radius:50%;background:currentColor;animation:ma-ponto 1s infinite}' +
    '.ma-pontos i:nth-child(2){animation-delay:.2s}.ma-pontos i:nth-child(3){animation-delay:.4s}' +
    '@keyframes ma-ponto{0%,100%{opacity:.2}50%{opacity:1}}' +
    '@media (prefers-reduced-motion:reduce){.ma-pontos i{animation:none;opacity:.6}}' +
    '.ma-cinza{color:#64748b}' +
    '.ma-b:disabled{cursor:default;opacity:.7}.ma-b .ma-pontos i{margin:0 1px}' +
    '.ma-aviso{flex:1 1 100%;order:3;font-size:12px;font-weight:400;color:#b42318}.ma-aviso:empty{display:none}.ma-aviso.ma-leve{color:#64748b}' +
    '.ma-ondas{display:inline-flex;align-items:center;gap:2px;height:18px;margin-right:6px;vertical-align:middle}' +
    '.ma-ondas i{display:block;width:3px;height:3px;border-radius:2px;background:currentColor}';

  // F4-12 (dono, 09/Dez/2026): microfone em cápsula, de traço fino, na cor do texto; ditando, um quadrado cheio de
  // parar (muda a forma, não só a cor). Desenhados aqui, sem biblioteca. aria-hidden: o nome do botão vem do aria-label.
  var SVG_OPEN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">';
  var ICONS = {
    mic: SVG_OPEN + '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0"/><path d="M12 17.5V21"/></svg>',
    stop: SVG_OPEN + '<rect x="7" y="7" width="10" height="10" rx="2" fill="currentColor" stroke="none"/></svg>',
    close: SVG_OPEN + '<path d="M7 7l10 10M17 7L7 17"/></svg>'
  };

  function injectStyle() {
    if (config.estilo === false || !global.document || document.getElementById('motor-audio-estilo')) return;
    var st = document.createElement('style');
    st.id = 'motor-audio-estilo';
    st.textContent = STYLE_CSS;
    (document.head || document.documentElement).appendChild(st);
  }

  // F4-13: o valor entra pelo caminho nativo do navegador. Bibliotecas de tela (como as de campos "controlados")
  // vigiam o value do próprio campo; escrevendo por ele, elas acham que nada mudou e ignoram o evento input.
  function setFieldValue(field, v) {
    var C = global.HTMLTextAreaElement && field instanceof global.HTMLTextAreaElement ? global.HTMLTextAreaElement
      : global.HTMLInputElement && field instanceof global.HTMLInputElement ? global.HTMLInputElement : null;
    var d = C && Object.getOwnPropertyDescriptor(C.prototype, 'value');
    if (d && d.set) d.set.call(field, v); else field.value = v;
  }

  function botao(field, opts) {
    opts = opts || {};
    if (!field || field.getAttribute('data-ditado-ligado')) return null;
    injectStyle();
    field.setAttribute('data-ditado-ligado', '1');
    var bar = document.createElement('div'); bar.className = 'ma-barra';
    var mic = document.createElement('button'); mic.type = 'button'; mic.className = 'ma-b';
    var x = document.createElement('button'); x.type = 'button'; x.className = 'ma-b ma-x'; x.innerHTML = ICONS.close;
    var line = document.createElement('span'); line.className = 'ma-linha'; line.setAttribute('aria-live', 'polite');
    // F9-2: o aviso do motor numa linha própria, abaixo dos botões (o CSS a põe na largura toda)
    var aviso = document.createElement('span'); aviso.className = 'ma-aviso'; aviso.setAttribute('aria-live', 'polite');
    var avisoLeve = document.createElement('span'); avisoLeve.className = 'ma-aviso ma-leve'; avisoLeve.setAttribute('aria-live', 'polite');
    bar.appendChild(mic); bar.appendChild(x); bar.appendChild(line); bar.appendChild(aviso); bar.appendChild(avisoLeve);
    var anchor = opts.depois || field;
    anchor.parentNode.insertBefore(bar, anchor.nextSibling);

    var h = null, state = 'parado', notice = null, pending = false, restore = null, discarded = false;
    // F3-10: o campo pede a arrumação pelo atributo data-ditado-arrumar (ou o app passa { arrumar: true })
    var tidyOn = opts.arrumar != null ? !!opts.arrumar : field.hasAttribute('data-ditado-arrumar');
    var undo = null, undoTimer = null, tidyNote = false;   // F3-8: "↩ Como eu falei"; F3-6/F9-7: "Texto sem arrumação" e o motivo
    function dropUndo() { undo = null; clearTimeout(undoTimer); }
    // onde estava o cursor no campo: tocar no 🎤 tira o foco do campo, então guardamos antes
    var lastSel = null;
    function keepSel() { if (typeof field.selectionStart === 'number') lastSel = [field.selectionStart, field.selectionEnd]; }
    ['keyup', 'mouseup', 'select', 'blur', 'input'].forEach(function (ev) { field.addEventListener(ev, keepSel); });
    // F3-8: a pessoa digitou (evento do teclado de verdade, não o que o motor escreve): o "↩" some, nada é desfeito
    function onType(e) { if (e.isTrusted && (undo || tidyNote)) { dropUndo(); tidyNote = false; if (!h) render(); } }
    field.addEventListener('input', onType);
    mic.addEventListener('mousedown', function (e) { if (document.activeElement === field) e.preventDefault(); });
    // F9-1: ondas que seguem o volume da voz; com "reduzir movimento" ficam paradas
    var waves = null, lastWave = 0, BAR_SHAPE = [0.55, 0.8, 1, 0.8, 0.55];
    var reduced = false; try { reduced = !!(global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { reduced = false; }
    function wavesEl() {
      if (!waves) {
        waves = document.createElement('span'); waves.className = 'ma-ondas'; waves.setAttribute('aria-hidden', 'true');
        for (var i = 0; i < 5; i++) { var b = document.createElement('i'); b.style.height = reduced ? '8px' : '3px'; waves.appendChild(b); }
      }
      return waves;
    }
    function onVol(v) {
      if (opts.aoVolume) { try { opts.aoVolume(v); } catch (e) { /* erro do app não derruba o motor */ } }
      if (reduced || !waves || state !== 'ouvindo') return;
      var t1 = Date.now(); if (t1 - lastWave < 50) return; lastWave = t1;
      for (var i = 0; i < waves.children.length; i++) waves.children[i].style.height = (3 + 15 * Math.max(0, Math.min(1, v)) * BAR_SHAPE[i]).toFixed(1) + 'px';
    }
    // F9-5: do OK até o texto final, o botão mostra que está terminando e não aceita outro toque
    function busy() {
      mic.disabled = true; mic.setAttribute('data-estado', 'parando');
      mic.innerHTML = '<span class="ma-pontos" aria-hidden="true"><i></i><i></i><i></i></span>';
      mic.title = ui('finalizando'); mic.setAttribute('aria-label', ui('finalizando'));
    }
    function idle() {
      mic.disabled = false;
      mic.innerHTML = config.icone || ICONS.mic; mic.setAttribute('data-estado', 'parado'); mic.title = ui('ditar'); mic.setAttribute('aria-label', ui('ditar'));
      x.title = ui('cancelar'); x.setAttribute('aria-label', ui('cancelar'));
      mic.classList.remove('ma-ativo'); bar.classList.remove('ma-ligado');
    }
    function showLine(txt, dots, action) {
      line.textContent = txt || '';
      if (dots) { var d = document.createElement('span'); d.className = 'ma-pontos'; d.innerHTML = '<i></i><i></i><i></i>'; line.appendChild(d); }
      if (action) { var b = document.createElement('button'); b.type = 'button'; b.textContent = action.rotulo; b.onclick = action.fazer; line.appendChild(b); }
    }
    function setAviso(txt) { aviso.textContent = txt || ''; }
    function render() {
      var n = notice ? notice.motivo + ' ' + notice.oQueFazer : '';
      setAviso(n);
      if (state === 'preparando') showLine(ui('abrindo'));
      else if (state === 'ouvindo') { showLine(ui('ouvindo'), pending); line.insertBefore(wavesEl(), line.firstChild); }
      else if (state === 'transcrevendo') showLine(ui('finalizando'), true);
      else if (state === 'arrumando') showLine(ui('arrumando'), true);
      else if (state === 'cancelado') showLine(ui('descartado'));
      else if (undo) showLine('', false, { rotulo: ui('comoFalei'), fazer: undo });   // F9-2: o aviso tem linha própria
      else showLine('');
      // F9-7: o motivo da falta de arrumação tem linha própria, também quando há aviso vermelho (frase a frase, muito longo)
      avisoLeve.textContent = tidyNote && !undo && !/^(preparando|ouvindo|transcrevendo|arrumando|cancelado)$/.test(state) ? (ui('sem_' + tidyNote) || ui('semArrumacao')) : '';
    }

    function start() {
      if (activeButton && activeButton !== api) activeButton.parar();
      var can = pode();
      if (!can.gravar) { state = 'erro'; notice = makeError('navegador', uiLang()); render(); return; }
      if (!can.ditado) {
        // sem sessão: o 🎤 pede o "Entrar com Google" da plataforma (D-F4-1), se o app configurou isso
        if (config.porteiro && config.porteiro.auth) { showLine(ui('entrarTitulo'), false, { rotulo: ui('entrar'), fazer: function () { session.entrar(); } }); return; }
        state = 'erro'; notice = makeError(can.motivo === 'desligado' ? 'plano' : 'configurar', uiLang()); render(); return;
      }
      var ok = false; try { ok = localStorage.getItem(PRIVACY_KEY) === '1'; } catch (e) { ok = true; }
      if (!ok) {
        showLine(ui('aviso'), false, { rotulo: ui('entendi'), fazer: function () { try { localStorage.setItem(PRIVACY_KEY, '1'); } catch (e) { /* idem */ } start(); } });
        return;
      }
      var v = field.value || '', s0 = v.length, s1 = v.length;
      if (document.activeElement === field) keepSel();
      if (lastSel && lastSel[1] <= v.length) { s0 = lastSel[0]; s1 = lastSel[1]; }
      var before = v.slice(0, s0), after = v.slice(s1);
      function put(txt) {
        txt = String(txt || '').trim();
        var a = txt && before && !/\s$/.test(before) ? ' ' : '', b = txt && after && !/^\s/.test(after) ? ' ' : '';
        setFieldValue(field, before + a + txt + b + after);
        var pos = (before + a + txt).length;
        try { field.setSelectionRange(pos, pos); } catch (e) { /* campo sem cursor */ }
        try { field.dispatchEvent(new Event('input', { bubbles: true })); } catch (e) { /* idem */ }
      }
      restore = function () { put(''); };
      dropUndo(); tidyNote = false;
      notice = null; pending = false; discarded = false; state = 'preparando';
      mic.innerHTML = ICONS.stop; mic.setAttribute('data-estado', 'ativo'); mic.title = ui('ok'); mic.setAttribute('aria-label', ui('ok'));
      mic.classList.add('ma-ativo'); bar.classList.add('ma-ligado');
      activeButton = api;
      render();
      h = ditar({
        automatico: true,
        arrumar: tidyOn,
        aoEstado: function (s, extra) {
          if (discarded) return;
          // F4-23: ditado longo pede o segundo toque no ✕; o aviso aparece e some sozinho, o ditado continua
          if (s === 'confirmar-cancelar') {
            notice = extra; render();
            setTimeout(function () { if (notice === extra) { notice = null; render(); } }, config.tempos.cancelArmMs);
            return;
          }
          if (opts.aoEstado) { try { opts.aoEstado(s, extra); } catch (e) { /* erro do app não derruba o motor */ } }
          if (s !== state) { state = s; if (s !== 'ouvindo') notice = null; }
          if (extra) notice = extra;
          if (s === 'transcrevendo' || s === 'arrumando') busy();
          if (s === 'erro' && extra && extra.codigo === 'entrar') session.sair();
          render();
        },
        aoVolume: function (v) { if (!discarded) onVol(v); },
        aoTrecho: function (txt, info) {
          if (discarded) return;
          var prov = info && info.provisorio ? info.provisorio : '';
          pending = !!(prov || (info && info.pendentes));
          put(prov ? joinText(txt, prov) : txt);
          if (state === 'ouvindo') render();
        },
        aoFinal: function (txt, r) {
          if (discarded) return;
          put(txt);
          h = null; if (activeButton === api) activeButton = null;
          idle();
          if (r && r.erro) { state = 'erro'; notice = r.erro; }
          else if (r && (r.arrumacao === 'ok' || r.arrumacao === 'parcial') && r.textoFalado) {
            var spoken = r.textoFalado;
            undo = function () { dropUndo(); put(spoken); render(); };
            undoTimer = setTimeout(function () { undo = null; if (!h) render(); }, config.tempos.undoMs);
          } else if (r && (r.arrumacao === 'prazo' || r.arrumacao === 'falhou' || r.arrumacao === 'fiscal')) tidyNote = r.arrumacao;
          render();
          if (opts.aoFinal) { try { opts.aoFinal(txt, r); } catch (e) { /* erro do app não derruba o motor */ } }
        }
      });
    }
    mic.onclick = function () { if (h) h.parar(); else start(); };
    x.onclick = function () {
      if (!h) return;
      // F4-23: o motor pode pedir o segundo toque (ditado longo); só descarta quando ele de fato cancelou,
      // senão o microfone ficaria aberto com o botão parado
      if (!h.cancelar()) return;
      h = null; if (activeButton === api) activeButton = null;
      discarded = true; if (restore) restore();
      idle(); state = 'cancelado'; notice = null; render();
    };
    // F4-17: o campo saiu da página (bibliotecas de tela fazem isso o tempo todo): cancela o ditado aberto, fecha o
    // microfone e tira a barra. Sem o segundo toque: não há mais campo onde o texto entraria.
    function desligar() {
      if (h) { var hh = h; h = null; discarded = true; if (!hh.cancelar()) hh.cancelar(); }
      if (activeButton === api) activeButton = null;
      if (bar.parentNode) bar.parentNode.removeChild(bar);
      ['keyup', 'mouseup', 'select', 'blur', 'input'].forEach(function (ev) { field.removeEventListener(ev, keepSel); });
      field.removeEventListener('input', onType); dropUndo();
      field.removeAttribute('data-ditado-ligado');
    }
    var api = {
      elemento: bar,
      parar: function () { if (h) h.parar(); },
      desligar: desligar
    };
    idle();
    bound.push({ field: field, desligar: desligar });
    watch();
    return api;
  }

  // F4-17: um só vigia para a página. Campo ligado que saiu da página perde o 🎤; com ligarCampos({ vigiar: true }),
  // campo novo com data-ditado ganha o 🎤 sozinho. Só olha a lista dos ligados e procura campos marcados: barato.
  var bound = [], watchRoots = [], watchPasses = [], watcher = null;
  function watch() {
    if (watcher || typeof global.MutationObserver !== 'function' || !global.document) return;
    watcher = new global.MutationObserver(function (list) {
      var removed = false;
      for (var i = 0; i < list.length && !removed; i++) removed = !!(list[i].removedNodes && list[i].removedNodes.length);
      if (removed) {
        for (var j = bound.length - 1; j >= 0; j--) if (!bound[j].field.isConnected) bound.splice(j, 1)[0].desligar();
        for (var w = watchRoots.length - 1; w >= 0; w--) if (watchRoots[w] !== document && !watchRoots[w].isConnected) { watchRoots.splice(w, 1); watchPasses.splice(w, 1); }
      }
      if (!watchRoots.length) return;
      // só olha o que entrou (nunca a página toda): o próprio elemento ou o que ele traz dentro
      for (var k = 0; k < list.length; k++) {
        var nodes = list[k].addedNodes || [];
        for (var n = 0; n < nodes.length; n++) {
          var el = nodes[n];
          if (!el || el.nodeType !== 1 || !insideWatched(el)) continue;
          if (el.matches && el.matches(FIELD_SELECTOR)) botao(el, passFor(el));
          else if (el.querySelector && el.querySelector(FIELD_SELECTOR)) bindAll(el, passFor(el));
        }
      }
    });
    watcher.observe(document.documentElement, { childList: true, subtree: true });
  }

  var FIELD_SELECTOR = 'textarea[data-ditado],input[data-ditado]';
  function insideWatched(el) {
    for (var i = 0; i < watchRoots.length; i++) if (watchRoots[i] === document || watchRoots[i].contains(el)) return true;
    return false;
  }
  // as funções da área vigiada mais de dentro que contém o elemento (cada área tem as suas)
  function passFor(el) {
    var best = -1;
    for (var i = 0; i < watchRoots.length; i++) {
      var r = watchRoots[i];
      if (r !== document && !r.contains(el)) continue;
      if (best < 0 || watchRoots[best] === document || (r !== document && watchRoots[best].contains(r))) best = i;
    }
    return best < 0 ? null : watchPasses[best];
  }
  function bindAll(root, pass) {
    var list = root.querySelectorAll(FIELD_SELECTOR), n = 0;
    for (var i = 0; i < list.length; i++) if (botao(list[i], pass)) n++;
    return n;
  }
  // F9-6: o app passa aoFinal, aoEstado e aoVolume pelo ligarCampos; valem também para os campos que o vigia ligar
  function passOf(opts) {
    var p = {}, any = false;
    ['aoFinal', 'aoEstado', 'aoVolume'].forEach(function (k) { if (typeof opts[k] === 'function') { p[k] = opts[k]; any = true; } });
    return any ? p : null;
  }
  // ligarCampos(), ligarCampos(raiz), ligarCampos({ vigiar: true }) ou ligarCampos(raiz, { vigiar: true })
  function ligarCampos(root, opts) {
    if (!global.document) return 0;
    if (root && typeof root.querySelectorAll !== 'function') { opts = root; root = null; }
    opts = opts || {};
    if (typeof config.recurso === 'function') { var on = false; try { on = !!config.recurso('ditado'); } catch (e) { on = false; } if (!on) return 0; }
    root = root || document;
    var pass = passOf(opts);
    if (opts.vigiar) {
      var at = watchRoots.indexOf(root);
      if (at < 0) { watchRoots.push(root); watchPasses.push(pass); watch(); } else if (pass) watchPasses[at] = pass;
    }
    return bindAll(root, pass);
  }

  var MotorAudio = {
    versao: VERSION,
    configurar: configurar,
    pode: pode,
    ditar: ditar,
    transcrever: transcrever,
    diagnostico: diagnostico,
    texto: text,
    botao: botao,
    ligarCampos: ligarCampos,
    sessao: { ativa: function () { return session.ativa(); }, entrar: function () { return session.entrar(); }, sair: function () { session.sair(); } }
  };
  global.MotorAudio = MotorAudio;
})(typeof window !== 'undefined' ? window : this);
