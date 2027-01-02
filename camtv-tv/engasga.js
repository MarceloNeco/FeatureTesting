/* CamTV · teste "onde o jogo engasga". Lado da TV: JavaScript antigo de propósito (Chromium 79).
   Roda a mesma cena 2D em três tamanhos de imagem (1080, 720 e 540 linhas), cada um com 300 e com 150 figuras.
   Se os quadros por segundo sobem quando a imagem diminui, o limite é a quantidade de pixels.
   Se sobem quando as figuras caem pela metade, o limite é o trabalho por figura (lógica e ordens de desenho).
   Nada sai da TV: os números ficam na tela para a pessoa fotografar. */
(function () {
  'use strict';
  var RAPIDO = /[?&]rapido=1/.test(location.search), AQUECE = RAPIDO ? 150 : 1000, DURA = RAPIDO ? 400 : 6000, TRAVADA = 50;
  var TAMANHOS = [[1920, 1080], [1280, 720], [960, 540]], QUANTOS = [300, 150];
  var cena = document.getElementById('cena'), cx = cena.getContext('2d'), agora = document.getElementById('agora'), tabela = document.getElementById('tabela');
  var rodadas = [], fila = [], i, j;
  for (i = 0; i < TAMANHOS.length; i++) for (j = 0; j < QUANTOS.length; j++) fila.push({ largura: TAMANHOS[i][0], altura: TAMANHOS[i][1], objetos: QUANTOS[j] });

  // uma figura pronta, com transparência, como os personagens de um jogo
  function figura(lado, cor) {
    var c = document.createElement('canvas'), x = c.getContext('2d'), g; c.width = c.height = lado;
    g = x.createRadialGradient(lado / 2, lado / 2, lado * 0.1, lado / 2, lado / 2, lado / 2); g.addColorStop(0, cor); g.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = g; x.beginPath(); x.arc(lado / 2, lado / 2, lado / 2, 0, 6.2832); x.fill(); return c;
  }
  function r1(v) { return Math.round(v * 10) / 10; }
  function linha(celulas, cabeca) { var tr = document.createElement('tr'), k, td; for (k = 0; k < celulas.length; k++) { td = document.createElement(cabeca ? 'th' : 'td'); td.textContent = celulas[k]; tr.appendChild(td); } tabela.appendChild(tr); }
  linha(['Imagem', 'Figuras', 'Quadros por segundo', 'Pior quadro', 'Travadas', 'Conta por quadro'], true);

  function rodar(cfg, fim) {
    var W = cfg.largura, H = cfg.altura, esc = H / 1080, lado = Math.round(120 * esc), figs = [figura(lado, '#ffd166'), figura(lado, '#7be495'), figura(lado, '#9db4ff'), figura(lado, '#ff8b8b')];
    var obj = [], k, ini = 0, ant = 0, quadros = 0, pior = 0, travadas = 0, logica = 0, medindo = false;
    cena.width = W; cena.height = H;
    for (k = 0; k < cfg.objetos; k++) obj.push({ x: (k * 97) % W, y: (k * 61) % H, vx: ((k % 7) - 3) * 40 * esc, vy: ((k % 5) - 2) * 40 * esc, f: figs[k % 4] });
    agora.textContent = 'Rodada ' + (rodadas.length + 1) + ' de ' + fila.length + ': imagem ' + W + ' x ' + H + ', ' + cfg.objetos + ' figuras…';
    function quadro(t) {
      var dt = ant ? t - ant : 16, t0 = performance.now(), o, n, fundo;
      if (!ini) ini = t;
      for (n = 0; n < obj.length; n++) { o = obj[n]; o.x += o.vx * dt / 1000; o.y += o.vy * dt / 1000; if (o.x < -lado) o.x = W; else if (o.x > W) o.x = -lado; if (o.y < -lado) o.y = H; else if (o.y > H) o.y = -lado; }
      obj.sort(function (a, b) { return a.y - b.y; });
      fundo = cx.createLinearGradient(0, 0, 0, H); fundo.addColorStop(0, '#1b2a6b'); fundo.addColorStop(1, '#0d1020'); cx.fillStyle = fundo; cx.fillRect(0, 0, W, H);
      for (n = 0; n < obj.length; n++) cx.drawImage(obj[n].f, obj[n].x, obj[n].y);
      if (medindo) { quadros++; logica += performance.now() - t0; if (dt > pior) pior = dt; if (dt > TRAVADA) travadas++; }
      else if (t - ini >= AQUECE) { medindo = true; ini = t; }
      ant = t;
      if (medindo && t - ini >= DURA) { fim({ largura: W, altura: H, objetos: cfg.objetos, qps: r1(quadros * 1000 / (t - ini)), pior: Math.round(pior), travadas: travadas, logicaMs: r1(logica / Math.max(1, quadros)) }); return; }
      requestAnimationFrame(quadro);
    }
    requestAnimationFrame(quadro);
  }
  function qps(altura, objetos) { for (var k = 0; k < rodadas.length; k++) if (rodadas[k].altura === altura && rodadas[k].objetos === objetos) return rodadas[k].qps; return 0; }
  function acabar() {
    var cheio = qps(1080, 300), pixels = qps(540, 300) >= cheio * 1.2, logica = qps(1080, 150) >= cheio * 1.2, leitura = pixels && logica ? 'os dois' : pixels ? 'pixels' : logica ? 'logica' : 'nenhum';
    var textos = {
      'pixels': 'Leitura: os quadros sobem quando a imagem diminui. O limite desta TV é a quantidade de pixels: vale desenhar o jogo em imagem menor.',
      'logica': 'Leitura: os quadros sobem com menos figuras, e não com imagem menor. O limite é o trabalho por figura: vale ter menos coisas se mexendo.',
      'os dois': 'Leitura: os quadros sobem com imagem menor e também com menos figuras. Os dois limites pesam: vale imagem menor e menos coisas se mexendo.',
      'nenhum': 'Leitura: nem imagem menor nem menos figuras mudam os quadros. Esta cena já bate no teto da TV' + (cheio >= 55 ? ' (perto de 60, que é o máximo).' : ': o limite está em outro lugar e pede um teste mais fino.')
    };
    document.getElementById('leitura').textContent = textos[leitura];
    document.getElementById('leitura').className = 'esp';
    var mem = window.performance && performance.memory ? ' · memória da página: ' + Math.round(performance.memory.usedJSHeapSize / 1048576) + ' MB' : '';
    var m = /Chrom(?:e|ium)\/(\d+)/.exec(navigator.userAgent);
    document.getElementById('fim').textContent = 'Pronto. Tire uma foto desta tela e mande na conversa. Depois aperte Voltar no controle. · ' + (m ? 'Chromium ' + m[1] : 'navegador desconhecido') + ' · tela ' + screen.width + ' x ' + screen.height + ' · proporção de pixel ' + (window.devicePixelRatio || 1) + mem;
    agora.textContent = 'Terminou.'; document.getElementById('painel').className = 'fim';
    window.CamTVEngasga = { rodadas: rodadas, leitura: leitura };
  }
  function proxima() {
    if (!fila[rodadas.length]) { acabar(); return; }
    rodar(fila[rodadas.length], function (r) {
      rodadas.push(r);
      linha([r.largura + ' x ' + r.altura, r.objetos, r.qps, r.pior + ' ms', r.travadas, r.logicaMs + ' ms']);
      setTimeout(proxima, RAPIDO ? 0 : 300);
    });
  }
  proxima();
})();
