/* Kit de testes CamTV, fase 0. Canal de recados entre a TV e o celular.
   Escrito em JavaScript antigo de propósito: roda no navegador da TV de 2021 (Chromium 79).
   Fala direto com o serviço de salas que os jogos do Bolinho de Chuva já usam (Supabase Realtime, "broadcast"),
   pelo protocolo de WebSocket dele, SEM a biblioteca supabase-js (que não carrega no Chromium 79).
   O endereço e a chave são os mesmos de /kids/sala-rede.js: chave publicável, pública por definição, não abre tabela.
   Só passam números de teste por aqui. Nenhuma imagem, nenhum nome. */
(function (raiz) {
  'use strict';
  var SERVIDOR = 'wss://qvdvkqydhnadhewcidia.supabase.co/realtime/v1/websocket';
  var CHAVE = 'sb_publishable_oRJmeUwlBbOP_HoOXf0xLw_4O8v43EA';
  var LETRAS = 'ABCDEFGHJKLMNPRSTUVWXYZ';

  function codigoNovo() { var c = ''; for (var i = 0; i < 4; i++) c += LETRAS.charAt(Math.floor(Math.random() * LETRAS.length)); return c; }

  // abrir(codigo, aoReceber, aoMudar) → { mandar(obj), fechar(), estado() }
  function abrir(codigo, aoReceber, aoMudar) {
    var topico = 'realtime:camtv-fase0-' + codigo, ref = 0, ws = null, pronto = false, fechado = false, bate = null, inicio = Date.now(), abriuEm = null, fila = [];
    function cru(t, e, p) { try { ws.send(JSON.stringify({ topic: t, event: e, payload: p, ref: String(++ref) })); } catch (x) { /* fechado */ } }
    function mudar(s, det) { if (aoMudar) { try { aoMudar(s, det); } catch (x) { /* ok */ } } }
    function ligar() {
      if (fechado) return;
      mudar('ligando');
      try { ws = new WebSocket(SERVIDOR + '?apikey=' + CHAVE + '&vsn=1.0.0'); } catch (x) { mudar('erro', String(x)); return; }
      ws.onopen = function () {
        cru(topico, 'phx_join', { config: { broadcast: { self: false, ack: false }, presence: { key: '' }, postgres_changes: [] } });
        bate = setInterval(function () { cru('phoenix', 'heartbeat', {}); }, 25000);
      };
      ws.onmessage = function (ev) {
        var m; try { m = JSON.parse(ev.data); } catch (x) { return; }
        if (m.event === 'phx_reply' && m.topic === topico && !pronto) {
          if (m.payload && m.payload.status === 'ok') { pronto = true; abriuEm = Date.now() - inicio; mudar('pronto', abriuEm); while (fila.length) mandar(fila.shift()); }
          else mudar('erro', JSON.stringify(m.payload).slice(0, 120));
        }
        if (m.event === 'broadcast' && m.payload && m.payload.payload) { try { aoReceber(m.payload.payload); } catch (x) { if (raiz.console) console.warn(x); } }
      };
      ws.onerror = function () { mudar('erro', 'falha no WebSocket'); };
      ws.onclose = function (e) { clearInterval(bate); pronto = false; mudar('caiu', e && e.code); if (!fechado) setTimeout(ligar, 2000); };
    }
    function mandar(obj) { if (!pronto) { if (fila.length < 50) fila.push(obj); return; } cru(topico, 'broadcast', { type: 'broadcast', event: 'm', payload: obj }); }
    ligar();
    return { mandar: mandar, fechar: function () { fechado = true; try { ws.close(); } catch (x) { /* ok */ } }, estado: function () { return { pronto: pronto, abriuEmMs: abriuEm }; } };
  }

  // estatística simples de uma lista de números
  function resumo(lista) {
    if (!lista || !lista.length) return null;
    var s = lista.slice().sort(function (a, b) { return a - b; }), n = s.length, soma = 0, i;
    for (i = 0; i < n; i++) soma += s[i];
    function r(x) { return Math.round(x * 10) / 10; }
    return { n: n, media: r(soma / n), mediana: r(s[Math.floor(n / 2)]), p95: r(s[Math.min(n - 1, Math.floor(n * 0.95))]), min: r(s[0]), max: r(s[n - 1]) };
  }

  raiz.CamTVCanal = { abrir: abrir, codigoNovo: codigoNovo, resumo: resumo, VERSAO_KIT: '0.1.0' };
})(this);
