/* Descida 3D: jogar na TV (FICHA-CAMADA-6.md). A TV desenha; o celular é só a câmera e manda números. Nenhuma imagem passa por aqui. Roda no Chromium 79. */
import { abrirCanal, codigoNovo, apelido } from './canal.js';
const SUMIU = 1200, SOLTA = 5000, RITMO = 50, VIVO = 400, ACHA = 5000, SEGURA = 1500;   // ms: pausa sem recado; sala livre para outro; intervalo mínimo; sinal de vida; desiste de achar a TV; espera no fim antes de valer o braço
const num = (v, a, b) => typeof v === 'number' && v >= a && v <= b, bit = (v) => v === 0 || v === 1;
/** Guardado só enquanto a aba vive: quem recarrega a página continua sendo o mesmo. */
function lembrado(onde, novo) { let v = null; try { v = sessionStorage.getItem(onde); if (!v) { v = novo(); sessionStorage.setItem(onde, v); } } catch (e) { v = v || novo(); } return v; }
/** O recado do celular só vale inteiro: qualquer campo estranho e ele é ignorado. */
const vale = (m, cenarios) => bit(m.k) && Number.isInteger(m.n) && num(m.n, 0, 1e9) && num(m.h, 0, 1e13) && num(m.x, -1, 1) && bit(m.p) && bit(m.a) && Number.isInteger(m.j) && num(m.j, 0, 1e6) && (m.l === 1 || m.l === -1) && bit(m.v) && cenarios.includes(m.s) && num(m.r, 0, 60000);

/** O lado da TV. casa = { cenarios, estado() ('sala', 'jogo' ou 'fim'), cenario(qual), comecar(), sala(), texto(t) }. */
export function ladoTV(casa) {
  const codigo = lembrado('descida3d-letras-tv', codigoNovo);   // recarregou a página: as mesmas letras
  let dono = null, ultimo = 0, n = -1, c = null, visto = 0, jogou = null, fimEm = 0, rede = false;
  const agora = () => performance.now(), r = { dir: 0, pulando: false, agachado: false, arremessos: 0, lado: 1, vendo: false, motivo: '', ultimoVisto: 0 };
  const ligado = () => dono !== null && agora() - ultimo < SUMIU;
  const canal = abrirCanal(codigo, (m) => {
    if (typeof m.de !== 'string' || m.de.length > 16) return;
    if (m.t === 'oi') { if (dono !== null && dono !== m.de && agora() - ultimo < SOLTA) { canal.mandar({ t: 'cheia', para: m.de }); return; } dono = m.de; n = -1; c = null; jogou = null; ultimo = agora(); canal.mandar({ t: 'ola', para: dono }); return; }
    if (m.de !== dono) return;
    if (m.t === 'tchau') { dono = null; c = null; casa.sala(); return; }
    if (m.t !== 'c' || !vale(m, casa.cenarios) || m.n <= n) return;
    n = m.n; c = m; ultimo = agora(); if (m.v) visto = ultimo;
    r.dir = m.x; r.pulando = !!m.p; r.agachado = !!m.a; r.arremessos = m.j; r.lado = m.l; r.vendo = !!m.v; r.motivo = m.v ? '' : 'saiu da câmera'; r.ultimoVisto = visto;
    const e = casa.estado(), levantou = jogou !== null && m.j > jogou; jogou = m.j;
    if (e !== 'jogo') { casa.cenario(m.s); if (levantou && m.k && (e === 'sala' || agora() - fimEm > SEGURA)) casa.comecar(); }
  }, (s) => { rede = s === 'pronto'; });
  setInterval(() => {
    if (ligado() && c) canal.mandar({ t: 'eco', para: dono, h: c.h, e: Math.round(agora() - ultimo) });
    if (casa.estado() === 'fim' && agora() - ultimo > SOLTA) casa.sala();         // foi embora: as letras voltam para quem chegar
    if (casa.estado() === 'sala') casa.texto(!rede ? 'Ligando à internet…' : !ligado() ? 'No celular, abra o jogo, toque em 📺 Jogar na TV e digite as letras' : !c || !c.k ? 'Celular ligado! Fique em pé na frente dele, de corpo inteiro' : 'Levante um braço (ou aperte OK) para começar', ligado());
  }, 1000);
  return { codigo, fonte: () => r, ligado, sumiu: () => !ligado() || !c || !c.k, get atraso() { return c ? c.r : 0; }, noFim() { fimEm = agora(); } };
}

/** O lado do celular. aoSaber('achou' | 'nao' | 'cheia' | 'perdeu' | 'mudo' | 'voltou'). fonte e cenario entram depois, quando a câmera estiver pronta. */
export function ladoCelular(codigo, aoSaber) {
  const de = lembrado('descida3d-apelido', apelido), inicio = performance.now(); let fase = 'procura', n = 0, antes = '', quando = 0, atraso = 0, fonte = null, cenario = 'sitio', eco = 0, mudo = false;
  const canal = abrirCanal(codigo, (m) => {
    if (m.para !== de) return; eco = performance.now();
    if (fase === 'procura') { if (m.t === 'ola') { fase = 'ligado'; aoSaber('achou'); } else if (m.t === 'cheia') { fechar(); aoSaber('cheia'); } }
    else if (m.t === 'cheia') { fechar(); aoSaber('perdeu'); return; }
    if (m.t === 'eco' && num(m.h, 0, 1e13) && num(m.e, 0, 60000)) atraso = Math.max(1, Math.min(60000, Math.round((performance.now() - m.h - m.e) / 2)));
  });
  let oi = 0; const relogio = setInterval(() => {
    const t = performance.now();
    if (fase === 'procura') { if (t - inicio > ACHA) { fechar(); aoSaber('nao'); } else if (t - oi > 700 && canal.pronto) { oi = t; canal.mandar({ t: 'oi', de }); } return; }
    if (mudo !== t - eco > 4000) { mudo = !mudo; aoSaber(mudo ? 'mudo' : 'voltou'); if (mudo) oi = 0; }
    if (mudo && t - oi > 2000) { oi = t; canal.mandar({ t: 'oi', de }); }      // a TV recarregou ou a rede voltou: apresenta-se de novo
    const f = fonte ? fonte() : null, m = { k: f ? 1 : 0, x: f ? Math.round(f.dir * 50) / 50 + 0 : 0, p: f && f.pulando ? 1 : 0, a: f && f.agachado ? 1 : 0, j: f ? f.arremessos : 0, l: f && f.lado < 0 ? -1 : 1, v: f && f.vendo ? 1 : 0, s: cenario }, texto = JSON.stringify(m);
    if (t - quando < RITMO - 2 || (texto === antes && t - quando < VIVO)) return;
    antes = texto; quando = t; canal.mandar(Object.assign({ t: 'c', de, n: n++, h: Math.round(t), r: atraso }, m));
  }, RITMO / 2);
  function fechar() { fase = 'fim'; clearInterval(relogio); canal.fechar(); }
  return { usar(f) { fonte = f; }, cenario(q) { cenario = q; }, sair() { if (fase === 'ligado') canal.mandar({ t: 'tchau', de }); fechar(); } };
}
