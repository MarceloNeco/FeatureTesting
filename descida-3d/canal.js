/* Descida 3D: o cano de recados entre o celular e a TV (FICHA-CAMADA-6.md). Adaptado do kit camtv-fase0, protocolo do Supabase Realtime por WebSocket, sem biblioteca.
   A chave é a pública das salas do Bolinho de Chuva (kids/sala-rede.js): pública por definição, não abre tabela. Por aqui só passam números. Roda no Chromium 79. */
const SERVIDOR = 'wss://qvdvkqydhnadhewcidia.supabase.co/realtime/v1/websocket', CHAVE = 'sb_publishable_oRJmeUwlBbOP_HoOXf0xLw_4O8v43EA', LETRAS = 'ABCDEFGHJKLMNPRSTUVWXYZ';
const sorteia = (n, de) => Array.from({ length: n }, () => de[Math.floor(Math.random() * de.length)]).join('');
export const codigoNovo = () => sorteia(4, LETRAS), apelido = () => sorteia(10, 'abcdefghijkmnpqrstuvwxyz23456789');

/** Entra na sala do código. aoReceber(recado), aoMudar('pronto' ou 'caiu'). Caiu a rede: tenta de novo a cada 2 s até fechar. */
export function abrirCanal(codigo, aoReceber, aoMudar = () => {}) {
  const topico = 'realtime:descida-3d-' + codigo; let ws = null, ref = 0, pronto = false, fechado = false, bate = 0, volta = 0;
  const cru = (topic, event, payload) => { try { ws.send(JSON.stringify({ topic, event, payload, ref: String(++ref) })); } catch (e) { /* fechando */ } };
  function ligar() {
    if (fechado) return;
    try { ws = new WebSocket(SERVIDOR + '?apikey=' + CHAVE + '&vsn=1.0.0'); } catch (e) { aoMudar('caiu'); volta = setTimeout(ligar, 2000); return; }
    ws.onopen = () => { cru(topico, 'phx_join', { config: { broadcast: { self: false, ack: false }, presence: { key: '' }, postgres_changes: [] } }); bate = setInterval(() => cru('phoenix', 'heartbeat', {}), 25000); };
    ws.onmessage = (ev) => {
      let m; try { m = JSON.parse(ev.data); } catch (e) { return; }
      if (!m || m.topic !== topico) return;
      if (m.event === 'phx_close' || m.event === 'phx_error' || (m.event === 'phx_reply' && !pronto && m.payload && m.payload.status === 'error')) { ws.close(); return; }   // só a sala caiu: começa de novo
      if (m.event === 'phx_reply' && !pronto && m.payload && m.payload.status === 'ok') { pronto = true; aoMudar('pronto'); }
      if (m.event === 'broadcast' && m.payload && m.payload.payload && typeof m.payload.payload === 'object') aoReceber(m.payload.payload);
    };
    ws.onclose = () => { clearInterval(bate); pronto = false; if (!fechado) { aoMudar('caiu'); volta = setTimeout(ligar, 2000); } };
  }
  ligar();
  return { get pronto() { return pronto; }, mandar(payload) { if (pronto) cru(topico, 'broadcast', { type: 'broadcast', event: 'm', payload }); }, fechar() { fechado = true; clearTimeout(volta); clearInterval(bate); try { ws.close(); } catch (e) { /* já fechou */ } } };
}
