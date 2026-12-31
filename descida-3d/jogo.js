/* Descida 3D: o jogo. Regra em regras.js, cenário em cena.js. Um aparelho só: lê o corpo e desenha. Fichas: FICHA.md, FICHA-CAMADA-2.md e FICHA-CAMADA-3.md.
   A imagem da câmera não é gravada nem enviada; o relatório tem só números. */
import * as L from './leitura.js';
import { PADRAO, FAIXAS, PARTIDA, TIROS, criarDescida, passo, fileira, primeiraDesde, proximoGesto, multiplicador, valeRecorde, medidor, escolherModo } from './regras.js';
import { comandos, usarFonte, leitorDeCorpo, zerarComandos } from './comandos.js';
import { ladoTV, ladoCelular } from './tv.js';
import { criarSala, decide } from './dupla.js';
import { entrarEmDupla, duelar, receberLance } from './duelo.js';
import { leituraLenta, usarModo, modoAtual, contagem, contar, ficarSoCom, leitoresAbertos, resumoLeitura, zerarLeituras } from './modos.js';
import { criarMundo, preparar, abertos, curvaEm } from './cena.js';
import { tresD } from './motor.js';
import { TEMAS, oferecidos } from './temas.js';
import { MUSICAS } from './musicas.js';
import { musica, efeitos, estado as som, escuta } from './som.js';

const $ = (id) => document.getElementById(id);
const GUARDA_NITIDEZ = 'descida3d-nitidez', GUARDA = 'descida3d-ajustes', GUARDA_MODO = 'descida3d-leitura', GUARDA_CENARIO = 'descida3d-cenario';
const ler = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
const guardar = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* sem armazenamento */ } };
/** A nitidez que este aparelho aguentou vale por 3 dias (RN-112): depois ele tenta de novo a melhor. */
function nitidezGuardada() { const g = ler(GUARDA_NITIDEZ), n = g && typeof g === 'object' ? (Date.now() - g.em < 3 * 864e5 ? g.n : 0) : g; return n >= 1 && n <= 4 ? Math.round(n) : 0; }

// ---------- ajustes ----------
const aj = { ...PADRAO }; let ajuste = aj; const salvos = ler(GUARDA) || {};
for (const k in FAIXAS) if (typeof salvos[k] === 'number' && salvos[k] >= FAIXAS[k][0] && salvos[k] <= FAIXAS[k][1]) aj[k] = salvos[k];
const NOMES = { vel: ['Velocidade', (v) => Math.round(v * 3.6) + ' km/h'], largura: ['Largura da pista', (v) => v + ' m'], espaco: ['Espaço entre obstáculos', (v) => v + ' m'], camera: ['Distância da câmera', (v) => v + ' m'], lateral: ['Força da inclinação', (v) => v] };
for (const k in NOMES) {
  const l = document.createElement('label'); l.innerHTML = '<span></span><b></b><input type="range" step="1">';
  l.children[0].textContent = NOMES[k][0]; const i = l.children[2]; i.id = 'aj-' + k; i.min = FAIXAS[k][0]; i.max = FAIXAS[k][1];
  i.oninput = () => { aj[k] = +i.value; mudouAjuste(k); }; $('sliders').append(l);
}
function mostrarAjustes() {
  for (const k in NOMES) { $('aj-' + k).value = aj[k]; $('aj-' + k).previousSibling.textContent = NOMES[k][1](aj[k]); }
}
function mudouAjuste(k) {
  guardar(GUARDA, aj); mostrarAjustes();
  if (J.d && ['vel', 'largura', 'espaco', 'lateral'].includes(k)) recomecar();   // pista nova: a antiga podia ficar sem passagem
  if (mundo && J.d) mundo.atualizar(J.d, aj, 0, 0);
}
$('btPadrao').onclick = () => { const igual = valeRecorde(aj); Object.assign(aj, PADRAO); mudouAjuste(igual ? 'camera' : 'vel'); };
$('btAjustes').onclick = () => { J.ajustando = true; mostrarAjustes(); $('ajustes').classList.add('on'); };
$('btFecharAjustes').onclick = () => { J.ajustando = false; $('ajustes').classList.remove('on'); };

// ---------- o cenário ----------
if (oferecidos().includes('bicicleta')) for (const id of ['cenarios', 'cenariosTV']) { const b = document.createElement('button'); b.type = 'button'; b.className = 'sec'; b.dataset.cenario = 'bicicleta'; b.textContent = '🚲 Bicicleta na trilha'; if (id === 'cenarios') b.setAttribute('aria-pressed', 'false'); $(id).appendChild(b); }   // só com ?bicicleta no endereço, até o cenário ficar pronto (temas.js)
let cenario = 'sitio', tema = TEMAS.sitio;
function escolher(qual) {
  if (!Object.keys(TEMAS).includes(qual)) qual = 'sitio'; cenario = qual; tema = TEMAS[qual]; document.body.dataset.cenario = qual; $('coisa').textContent = (/^bola/.test(tema.coisas) ? 'uma ' : 'um ') + tema.coisas;
  for (const b of document.querySelectorAll('#cenarios button')) b.setAttribute('aria-pressed', b.dataset.cenario === qual);
  mostrarRecordes(); preparar(qual).catch(() => { /* a partida tenta de novo e avisa */ });
}

// ---------- a descida ----------
const J = { rodando: false, modo: 'dedo', d: null, dir: 0, dedo: 0, teclas: { ArrowLeft: false, ArrowRight: false, ArrowDown: false }, ponteiro: null, puloAte: 0, agachaAte: 0, joga: false, ajustando: false, medindo: false, contagem: 0, tempo: 0, semValido: 0, quadrosJogo: 0, colar: 0, ultimaEstrela: -9, canto: 3, semente: 1, ant: 0, olhou: 0, vez: 0 };
const M = medidor(), CONTAGEM = 3, TECNICO = new URLSearchParams(location.search).has('medir');   // números na tela só com ?medir no endereço
// esta página é a TV? (RN-115) Pelo nome do navegador; ou por escolha da pessoa (?tv=sim). O ?tv da estante é só um palpite: não vale em computador, celular nem tablet.
const TV_MESMO = /Web0S|webOS|SMART-?TV|SmartTV|Tizen.*TV|Android ?TV|Google ?TV|BRAVIA|NetCast|HbbTV|VIDAA|Viera|Roku|CrKey|AppleTV|\bAFT[A-Z0-9]+/i.test(navigator.userAgent);
const PEDIU_TV = new URLSearchParams(location.search).get('tv'), CONHECIDO = navigator.maxTouchPoints > 0 || /Windows NT|Macintosh|X11|CrOS|Mobile|iPhone|iPad/i.test(navigator.userAgent);
const NA_TV = TV_MESMO || PEDIU_TV === 'sim' || (PEDIU_TV !== null && !CONHECIDO);
// no computador o jogo fala do teclado, não do dedo (RN-114)
const TECLADO = !NA_TV && matchMedia('(hover: hover) and (pointer: fine)').matches, COM_A_MAO = TECLADO ? 'com o teclado' : 'com o dedo';
let nivelBom = Math.min(4, +new URLSearchParams(location.search).get('nivel') || nitidezGuardada() || (NA_TV ? 3 : 1));                                                         // o que este aparelho aguentou na última partida
let mundo = null, saiDoLaco = null, API = null, TV = null, cel = null, sala = null, naDupla = false;   // sala: a ligação com o outro jogador; naDupla: esta descida é a de dois
const FORMA = () => (L.video.videoWidth || 3) / (L.video.videoHeight || 4);   // a forma da imagem da câmera, para medir o passo para o lado (RN-130)
function mostrar(id) { for (const t of document.querySelectorAll('.tela')) t.classList.toggle('on', t.id === id); }

/** Começa uma sessão: a anterior deixa de valer. Devolve a conferência que lança erro quando esta já foi cancelada. */
function sessao() { const vez = ++J.vez; return () => { if (vez !== J.vez) throw new Error('cancelado'); }; }
function recomecar() { J.d = criarDescida(aj, J.semente, true); J.contagem = CONTAGEM; }
/** Abrir o cenário tem prazo: rede ruim não deixa a tela em "Carregando" para sempre. Se chegar depois, desfaz. */
function prazo(p, tarde) { let venceu = false; if (tarde) p.then((x) => { if (venceu) tarde(x); }, () => {}); return Promise.race([p, new Promise((_, falha) => setTimeout(() => { venceu = true; falha(new Error('o cenário demorou demais para abrir')); }, 30000))]); }
async function abrirMundo(modo, vale, partida) {
  if (partida) { $('posTitulo').textContent = `Carregando ${tema.nome}…`; $('posTexto').textContent = 'Só na primeira vez demora um pouco.'; mostrar('posicao'); }
  const qual = cenario; await prazo(preparar(qual)); vale();
  const velha = $('mundo'), nova = velha.cloneNode(); velha.replaceWith(nova); nova.classList.add('on'); mostrar('');
  const m = await prazo(criarMundo(nova, qual), (x) => x.destruir());
  try { vale(); } catch (e) { m.destruir(); throw e; }
  mundo = m; perdas = consertos = 0; vigiar(nova, m); if (modo === 'corpo' && !TV && leituraLenta()) nivelBom = Math.max(nivelBom, 2); m.nitidez(nivelBom); J.semente = Math.floor(Math.random() * 1e9);
  Object.assign(J, { rodando: true, modo, d: criarDescida(aj, J.semente, partida), contagem: partida ? CONTAGEM : 0, dir: 0, dedo: 0, ponteiro: null, puloAte: 0, agachaAte: 0, joga: false, ajustando: false, medindo: false, tempo: 0, semValido: 0, quadrosJogo: 0, colar: 0, ultimaEstrela: -9, canto: 3, ant: 0, olhou: 0 });
  naDupla = !!sala && partida; ajuste = naDupla ? { ...PADRAO, camera: aj.camera } : aj; $('placarOutro').classList.toggle('on', naDupla); if (naDupla) novaDescida(0);
  if (modo === 'corpo') usarFonte(TV ? TV.fonte : leitorDeCorpo(L.corpo, L.LIM, FORMA)); zerarComandos(); $('btJoga').classList.toggle('on', partida);
  M.zerar(); zerarLeituras(); $('barra').classList.add('on'); document.body.classList.toggle('descendo', modo === 'dedo' && !naDupla); $('placa').classList.add('on'); $('btAjustes').hidden = naDupla; $('hud').classList.toggle('on', partida);
  saiDoLaco = mundo.aCadaQuadro(quadro);
}
/** O navegador pode tirar o desenho em 3D do jogo (pouca memória de vídeo, volta de segundo plano). O jogo percebe, reabre o cenário e continua a mesma descida (RN-144 a 146). */
let perdas = 0, consertos = 0, arrumando = false;
function vigiar(tela, m) { tela.addEventListener('webglcontextlost', () => { if (m === mundo && J.rodando && !arrumando) arrumar(); }); }
async function arrumar() {
  const fora = document.hidden, vez = J.vez, NAO = 'não está aguentando o desenho do jogo';
  if (!fora && ++perdas > 2) { if (TV) { porqueTV = 'a TV ' + NAO; falhaTV = 'A TV ' + NAO + '. Levante um braço (ou aperte OK) para tentar de novo'; pararTudo(); escrever('salaTexto', falhaTV); } else pararTudo('Este aparelho ' + NAO + '. Toque para jogar de novo.'); return; }
  arrumando = true; M.parar(); aviso('Arrumando o desenho…'); if (saiDoLaco) { saiDoLaco(); saiDoLaco = null; } mundo.destruir(); mundo = null;
  try {
    await new Promise((r) => setTimeout(r, 300)); if (vez !== J.vez) return;   // o aviso aparece na tela antes de o cenário reabrir; saíram do jogo nesse meio tempo: nada a reabrir
    const velha = $('mundo'), nova = velha.cloneNode(); velha.replaceWith(nova);
    const m = await prazo(criarMundo(nova, cenario), (x) => x.destruir());
    if (vez !== J.vez) { m.destruir(); return; }                              // saíram do jogo enquanto arrumava
    if (!fora) { nivelBom = Math.min(4, nivelBom + 1); guardar(GUARDA_NITIDEZ, { n: nivelBom, em: Date.now() }); }
    mundo = m; vigiar(nova, m); m.nitidez(nivelBom); J.ant = 0; M.marcar(); consertos++; saiDoLaco = m.aCadaQuadro(quadro);
  } catch (e) { if (vez === J.vez) falhou(e, () => {}); } finally { arrumando = false; }
}
function fecharMundo() {
  J.vez++; J.rodando = false; J.medindo = false; L.cancelar(); efeitos.chao(null);
  if (saiDoLaco) { saiDoLaco(); saiDoLaco = null; } if (mundo) { mundo.destruir(); mundo = null; }
  for (const id of ['mundo', 'btJoga', 'barra', 'placa', 'aviso', 'ajustes', 'hud', 'contagem', 'dica']) $(id).classList.remove('on');
  naDupla = false; $('placarOutro').classList.remove('on'); document.body.classList.remove('bateu', 'descendo');
}
/** Para tudo e volta ao início, com ou sem recado. */
function pararTudo(recado) { fecharMundo(); L.soltarCamera(); musica.parar(); largarTV(); largarSala(); $('erroInicio').textContent = recado || ''; mostrar(TV ? 'sala' : 'inicio'); }
const NAO_ABRIU = 'Não consegui abrir o cenário. Veja a internet da TV e levante um braço (ou aperte OK) para tentar de novo';
let falhaTV = '', porqueTV = '';
/** Um erro num quadro não pode congelar a tela (RN-111): volta para o começo e conta o motivo. */
function quadro() {
  try { quadroDoJogo(); } catch (e) {
    if (!J.rodando) return; const m = String(e && e.message || e).slice(0, 80);
    if (TV) { porqueTV = 'o jogo travou (' + m + ')'; falhaTV = 'O jogo travou na TV. Levante um braço (ou aperte OK) para tentar de novo (' + m + ')'; pararTudo(); escrever('salaTexto', falhaTV); } else pararTudo('O jogo travou (' + m + '). Toque para jogar de novo.');
  }
}
function quadroDoJogo() {
  if (!J.rodando) return;
  const ms = performance.now(), passou = J.ant ? (ms - J.ant) / 1000 : 0, dt = J.ant ? Math.min(0.25, passou) : 0.016; J.ant = ms;   // com poucos quadros o jogo acompanha o relógio (RN-110)
  const g = comandos(J, ms), semCelular = !!TV && TV.sumiu(), dois = naDupla, semPessoa = !J.medindo && g.sumiu > L.LIM.semCorpo;
  const parado = !dois && (J.ajustando || semPessoa || semCelular);
  contar(!parado);
  if (parado) M.parar(); else {
    M.quadro(ms); J.tempo += passou; J.quadrosJogo++; if (!g.vendo) J.semValido++;
    J.dir = J.medindo ? Math.sin(ms / 1000 * 1.1) : g.dir;                    // na medição o boneco vai sozinho
    let ev = [];
    if (dois) ev = passoDeDois(g, dt); else if (J.contagem > 0) { const n = J.contagem === CONTAGEM ? 0 : Math.ceil(J.contagem); J.contagem -= dt; const m = Math.ceil(J.contagem); if (m !== n) efeitos.tocar(m > 0 ? 'conta' : 'vai'); } else { const voava = J.d.noAr, caindo = J.d.vy; for (let resta = dt; resta > 1e-4 && !ev.includes('fim');) { const h = Math.min(0.05, resta); resta -= h; ev.push(...passo(J.d, aj, J.dir, h, g)); g.joga = false; } if (voava && !J.d.noAr) efeitos.tocar('pouso', Math.min(1, 0.4 - caindo / 12)); }
    if (ev.includes('levou')) { efeitos.tocar('quebra'); efeitos.tocar(tema.macio); } if (ev.includes('esbarrou')) efeitos.tocar(tema.macio); if (ev.includes('acertou')) { efeitos.tocar('quebra'); efeitos.tocar('estrela6'); recadoDeDois('🎯 ACERTOU! +30'); }
    if (ev.includes('pulou')) { J.puloAte = 0; efeitos.tocar('pulo'); }
    if (ev.includes('jogou')) efeitos.tocar('joga');
    if (ev.includes('quebrou')) { efeitos.tocar('quebra'); const t = J.d.quebras[J.d.quebras.length - 1].tipo; efeitos.tocar(t === 'tronco' || t === 'galho' ? 'madeira' : tema.macio, 0.45); }
    if (ev.includes('rampa')) efeitos.tocar('rampa');
    if (ev.includes('estrela')) { J.colar = J.tempo - J.ultimaEstrela < 4 ? Math.min(6, J.colar + 1) : 1; J.ultimaEstrela = J.tempo; efeitos.tocar('estrela' + J.colar); }   // estrelas seguidas sobem de nota
    if (ev.includes('limpa') && J.d.sequencia % 5 === 0 && J.d.sequencia <= 15) efeitos.tocar('sobe');   // o multiplicador subiu
    if (ev.includes('fim')) { if (dois) terminarDeDois(); else terminar(); return; }
    if (ev.includes('bateu')) { efeitos.tocar(noQueBateu()); J.ultimaEstrela = -9; document.body.classList.add('bateu'); setTimeout(() => document.body.classList.remove('bateu'), 250); }
  }
  efeitos.chao(parado || J.medindo || J.contagem > 0 ? null : J.d.noAr ? 'vento' : tema.chao);
  if (mundo.atualizar(J.d, ajuste, J.dir, dt)) efeitos.tocar('revoada');
  if (!parado && (J.canto -= dt) < 0) { J.canto = 4 + Math.random() * 6; efeitos.tocar('passaro', 0.5 + Math.random() * 0.5); }
  if (J.d.partida) placar();
  if (!J.medindo) aviso(dois ? avisoDeDois(semPessoa) : semCelular ? 'O celular parou de responder. Veja se ele está com a tela acesa e com internet' : semPessoa ? 'Volte para a frente da câmera' : J.d.partida && J.d.municao === TIROS && J.d.t < 4 ? (J.modo === 'dedo' ? (TECLADO ? `APERTE X PARA ATIRAR ${tema.coisa}!` : `TOQUE NO ${tema.coisa} PARA ATIRAR!`) : `✋ LEVANTE O BRAÇO: ${tema.coisa}`) : '');
  $('aviso').classList.toggle('alto', dois ? J.contagem <= 0 : !semPessoa && !semCelular && !J.medindo);
  if (ms - J.olhou > 1000) {                                                // uma vez por segundo: a placa e a nitidez
    J.olhou = ms;
    if (J.modo === 'corpo' && !TV && !L.cameraLigada()) { pararTudo('A câmera parou. Toque para começar de novo, ou jogue ' + COM_A_MAO + '.'); return; }
    const r = M.resumo(60), novo = M.recentes();
    const cega = !g.vendo && !J.medindo;
    escrever('placa', [(TECNICO || TV) && ((novo || r).quadros || 0).toFixed(0) + ' quadros/s', TV && 'atraso ' + TV.atraso + ' ms', TECNICO && !TV && J.modo === 'corpo' && L.porSegundo().toFixed(0) + ' leituras/s', cega ? 'não te vejo bem: ' + g.motivo : ms < letreiro.ate && letreiro.nome].filter(Boolean).join(' · '));
    if (!J.medindo && !parado && J.tempo > 1.5 && novo && novo.quadros < 28 && mundo.nivel < 4) { mundo.nitidez(mundo.nivel + (novo.quadros < 15 ? 2 : 1)); nivelBom = mundo.nivel; guardar(GUARDA_NITIDEZ, { n: nivelBom, em: Date.now() }); M.marcar(); }
  }
}
/** Palha ou terra soa fofo; tronco e galho, madeira. */
function noQueBateu() { let perto = null; for (let i = primeiraDesde(J.d, ajuste, J.d.dist - 3); ; i++) { const f = fileira(J.d, ajuste, i); if (f.z > J.d.dist + 3) break; if (!perto || Math.abs(f.z - J.d.dist) < Math.abs(perto.z - J.d.dist)) perto = f; } return perto && (perto.tipo === 'tronco' || perto.tipo === 'galho') ? 'madeira' : tema.macio; }
const letreiro = { nome: '', ate: 0 };
musica.aoTrocar((m) => { const nome = '♪ ' + m.nome + ' · ' + m.autor; if (nome !== letreiro.nome) { letreiro.nome = nome; letreiro.ate = performance.now() + 6000; J.olhou = 0; } botoesDeSom(); });
const escrever = (id, t) => { if ($(id).textContent !== t) $(id).textContent = t; }, milhar = (n) => String(n).replace(/\B(?=(\d{3})+$)/g, '.');
function placar() {
  escrever('hudTempo', Math.ceil(Math.max(0, PARTIDA - J.d.t)) + 's'); escrever('hudPontos', milhar(J.d.pontos)); escrever('hudVezes', 'x' + multiplicador(J.d.sequencia)); comCoisa('btJoga', tema.coisa + ' ' + J.d.municao); $('btJoga').classList.toggle('vazio', !J.d.municao);
  const g = proximoGesto(J.d, ajuste), t = g && g.avisar ? (g.tipo === 'tronco' ? '⬆ PULE!' : '⬇ AGACHE!') : '';
  if (t && !$('dica').classList.contains('on')) efeitos.tocar(g.tipo === 'tronco' ? 'pule' : 'agache');
  if (t) escrever('dica', t); $('dica').classList.toggle('on', !!t);
  escrever('contagem', J.contagem > 0 ? String(Math.ceil(J.contagem)) : ''); $('contagem').classList.toggle('on', J.contagem > 0 && !(naDupla && sala && sala.faltam() === null));
}
/** Escreve um texto que pode trazer a coisa que se joga. Onde ela é desenho nosso (tema.desenho: não há figurinha de lama em toda TV antiga), a marca vira o desenho. */
function comCoisa(id, t) {
  const e = $(id), partes = tema.desenho ? t.split(tema.coisa) : [t]; if (e.textContent === partes.join('') && e.getElementsByTagName('i').length === partes.length - 1) return;
  e.textContent = partes[0]; for (let i = 1; i < partes.length; i++) { const d = document.createElement('i'); d.className = tema.desenho; e.appendChild(d); e.appendChild(document.createTextNode(partes[i])); }
}
function aviso(t) { comCoisa('aviso', t); $('aviso').classList.toggle('on', !!t); }

// ---------- entrar, medir, sair ----------
const NOME_MODO = { desenho: 'Só o desenho', junto: 'Leitura junto', junto15: 'Leitura junto, até 15/s', separada: 'Leitura separada', separadaCPU: 'Leitura separada, no processador' };
let resultado = null;
const jeito = () => { const m = ler(GUARDA_MODO); return m in NOME_MODO && m !== 'desenho' ? m : 'separadaCPU'; };
async function jogar(modo) {
  const vale = sessao(); $('erroInicio').textContent = ''; resultado = null; letreiro.ate = musica.ligada() ? performance.now() + 6000 : 0; musica.comecar(cenario);
  try {
    if (modo === 'corpo' && !TV) {
      L.video.classList.remove('ver'); mostrar('posicao'); $('posTitulo').textContent = 'Carregando…'; $('posTexto').textContent = 'Permita o uso da câmera. Na primeira vez demora alguns segundos.';
      await L.abrirCamera(vale); await usarModo(jeito(), vale); await L.prepararCorpo(); vale();
    }
    await abrirMundo(modo, vale, true);
  } catch (e) { falhou(e, vale); }
}
async function medir() {
  const vale = sessao(), med = {}, espera = async (s) => { await new Promise((ok) => setTimeout(ok, s * 1000)); vale(); }; $('erroInicio').textContent = ''; resultado = null;
  try {
    mostrar('posicao'); $('posTitulo').textContent = 'Ligando a câmera…'; $('posTexto').textContent = 'Permita o uso da câmera. Depois fique em pé na frente do celular: o boneco desce sozinho.';
    await L.abrirCamera(vale); await usarModo('desenho', vale); L.comecarLeitura(); await abrirMundo('corpo', vale, false); J.medindo = true; $('btAjustes').hidden = true;
    let n = 0;
    for (const m of ['desenho', 'junto', 'junto15', 'separada', 'separadaCPU']) {
      aviso('Medindo ' + (++n) + ' de 5: preparando'); const ficou = await usarModo(m, vale);
      if (ficou !== m) { med[m] = null; continue; }
      await espera(1);                                                      // aquece: as primeiras leituras são sempre lentas
      for (let i = 0; m !== 'desenho' && i < 100 && contagem() < 4; i++) await espera(0.1);
      aviso('Medindo ' + n + ' de 5: ' + NOME_MODO[m].toLowerCase()); M.zerar(); zerarLeituras(); const a = performance.now();
      await espera(API.SEG_MEDIDA);
      med[m] = { ...M.resumo(), ...resumoLeitura((performance.now() - a) / 1000) };
    }
    const melhor = escolherModo(med); guardar(GUARDA_MODO, melhor); resultado = { medicao: med, melhor, nitidez: mundo.nivel };
    fecharMundo(); L.soltarCamera(); ficarSoCom(melhor); L.apito(1047, 0.3); relatorio();
  } catch (e) { falhou(e, vale); }
}
// ---------- fim da partida e recorde ----------
const guardaRecorde = () => 'descida3d-recorde' + (cenario === 'sitio' ? '' : '-' + cenario);   // cada cenário tem o seu; o antigo é o do sítio
function recordes() { const r = ler(guardaRecorde()) || {}, ok = {}; for (const k of ['corpo', 'dedo']) if (Number.isFinite(r[k]) && r[k] > 0) ok[k] = r[k]; return ok; }
function mostrarRecordes() { const r = recordes(); $('recordes').textContent = [r.corpo && '🤸 ' + milhar(r.corpo), r.dedo && '👆 ' + milhar(r.dedo)].filter(Boolean).join(' · '); $('recordes').hidden = !r.corpo && !r.dedo; }
function terminar() {
  const d = J.d, modo = J.modo, r = recordes(), antes = r[modo] || 0, vale = valeRecorde(aj), novo = vale && d.pontos > antes;
  guardarNumeros(); fecharMundo(); L.soltarCamera(); efeitos.tocar(novo ? 'recorde' : 'fim');
  if (novo) guardar(guardaRecorde(), { ...r, [modo]: d.pontos });
  mostrarRecordes();
  $('fimPontos').textContent = milhar(d.pontos);
  $('fimRecorde').textContent = !vale ? 'Com a pista mudada nos ajustes, o recorde não vale.' : novo ? '🏆 Novo recorde!' : 'Seu recorde: ' + milhar(antes);
  $('fimDetalhes').textContent = '⭐ ' + d.estrelas + ' estrelas · ' + d.gestos.rampa[0] + ' rampas · ' + d.limpas + ' fileiras limpas · maior sequência ' + d.melhorSequencia + ' · ' + d.batidas + (d.batidas === 1 ? ' batida' : ' batidas');
  $('btDeNovo').onclick = () => jogar(modo); mostrar('fim'); if (TV) TV.noFim();
}
function sair() {
  if (!J.rodando) return;
  if (J.medindo) { pararTudo(); ficarSoCom(jeito()); return; } if (naDupla) { pararTudo(); return; }
  if (!TECNICO) { pararTudo(); return; }
  guardarNumeros(); fecharMundo(); L.soltarCamera(); musica.parar(); relatorio();
}
function guardarNumeros() {
  resultado = { descida: { modo: J.modo, leitura: J.modo === 'corpo' ? modoAtual() : null, segundos: Math.round(J.d.t), metros: Math.round(J.d.dist), pontos: J.d.pontos, estrelas: J.d.estrelas, limpas: J.d.limpas, melhorSequencia: J.d.melhorSequencia, batidas: J.d.batidas, gestos: J.d.gestos, terminou: J.d.acabou, ...M.resumo(), ...(J.modo === 'corpo' ? resumoLeitura(J.tempo) : {}), semTeVerPct: Math.round(100 * J.semValido / Math.max(1, J.quadrosJogo)), nitidez: mundo.nivel } };
}
function relatorio() {
  const linhas = [], r = resultado;
  if (r.medicao) {
    for (const k in r.medicao) { const v = r.medicao[k]; linhas.push([NOME_MODO[k], v ? v.quadros + ' quadros/s' + (k === 'desenho' ? '' : ' · ' + v.leituras + ' leituras/s') : 'não abriu', !!v && v.quadros >= 29.5]); }
    linhas.push(['Vai usar', NOME_MODO[r.melhor], true]);
  } else {
    const d = r.descida; linhas.push(['Quadros por segundo (meta: 30)', d.quadros, d.quadros >= 29.5], ['Quadros que engasgaram', d.engasgos + ' %', d.engasgos <= 3]);
    if (d.modo === 'corpo') linhas.push(['Leituras por segundo (meta: 15)', d.leituras, d.leituras >= 14.5], ['Tempo sem te ver bem', d.semTeVerPct + ' %', d.semTeVerPct <= 5]);
    linhas.push(['Desceu', d.metros + ' m em ' + d.segundos + ' s', true], ['Pontos', milhar(d.pontos), true], ['Batidas', d.batidas, true]);
    for (const [k, nome] of [['tronco', 'Troncos pulados'], ['galho', 'Galhos agachando'], ['rampa', 'Rampas']]) { const [a, b] = d.gestos[k]; if (b) linhas.push([nome, a + ' de ' + b, a / b >= 0.7]); }
  }
  $('relTabela').innerHTML = ''; for (const [a, b, ok] of linhas) { const tr = $('relTabela').insertRow(); tr.insertCell().textContent = a; const c = tr.insertCell(); c.textContent = b; c.className = ok ? 'ok' : 'ruim'; }
  $('relTexto').value = JSON.stringify({ ...L.INFO, jogo: 'descida-3d', quando: new Date().toISOString(), ...r, ajustes: aj, limites: L.LIM });
  mostrar('relatorio');
}
/** A TV busca de novo os arquivos do jogo, passando por cima do que o navegador guardou, e se recarrega. No máximo 2 vezes por visita (RN-109). */
async function renovar() {
  const K = 'descida3d-renovou'; let n = 9; try { n = +sessionStorage.getItem(K) || 0; if (n < 2) sessionStorage.setItem(K, String(n + 1)); } catch (e) { /* sem armazenamento: não arrisca recarregar sem fim */ }
  if (n >= 2) return; escrever('salaTexto', 'Atualizando o jogo na TV…');
  const meus = performance.getEntriesByType('resource').map((r) => r.name).filter((u) => u.indexOf(location.origin) === 0 && /\.(js|mjs|json)(\?|$)/.test(u));
  await Promise.all([location.href].concat(meus).map((u) => fetch(u, { cache: 'reload' }).catch(() => null)));
  location.reload();
}
function falhou(e, vale) {
  try { vale(); } catch (x) { return; }                                     // sessão cancelada: quem cancelou já arrumou a tela
  const nome = e && e.name;
  const texto = nome === 'NotAllowedError' ? 'A câmera foi negada. Dá para jogar ' + COM_A_MAO + ', ou liberar a câmera nas configurações do navegador.'
    : nome === 'NotFoundError' ? 'Não achei câmera neste aparelho. Dá para jogar ' + COM_A_MAO + '.'
    : 'Não consegui abrir (' + String(e && e.message || e).slice(0, 80) + '). Tente de novo, ou jogue ' + COM_A_MAO + '.';
  if (sala && sala.ligada) { fecharMundo(); L.soltarCamera(); musica.parar(); mostrarPronto(); $('duplaFalha').textContent = texto; return; }   // a dupla continua ligada
  if (TV) { porqueTV = !tresD() ? 'esta TV não desenha em 3D' : String(e && e.message || e).slice(0, 120); falhaTV = NAO_ABRIU + ' (' + porqueTV + ')'; pararTudo(); escrever('salaTexto', falhaTV); if (/fetch|import|module|script/i.test(String(e && e.message || e))) renovar(); return; }
  pararTudo(texto);
}

// ---------- botões, dedo e teclado ----------
$('versao').textContent = L.VERSAO;
if (TECLADO) { document.body.classList.add('teclado'); $('btDedo').textContent = '⌨️ Descer com o teclado'; $('btProntoDedo').textContent = '⌨️ Pronto, com o teclado!'; }
$('btCorpo').onclick = () => jogar('corpo'); $('btDedo').onclick = () => jogar('dedo'); $('btMedir').onclick = medir; $('btMedir').hidden = $('btFimNumeros').hidden = !TECNICO;
$('sair').onclick = sair;
$('btCancelar').onclick = () => pararTudo();
$('btRelInicio').onclick = $('btFimInicio').onclick = () => { musica.parar(); mostrar('inicio'); };
$('btFimNumeros').onclick = relatorio;
$('btCopiar').onclick = async () => { const t = $('relTexto'); try { await navigator.clipboard.writeText(t.value); } catch (e) { t.select(); document.execCommand('copy'); } $('btCopiar').textContent = '✔ Copiado'; setTimeout(() => { $('btCopiar').textContent = '📋 Copiar os números'; }, 2000); };
usarFonte(leitorDeCorpo(L.corpo, L.LIM, FORMA));                                  // de onde vêm os comandos; outro aparelho pode entrar aqui no lugar
$('btJoga').onpointerdown = (ev) => { ev.preventDefault(); if (J.rodando && !J.ajustando) J.joga = true; };                                   // no encostar do dedo, sem esperar soltar
const dedoEm = (ev) => { const m = innerWidth * 0.15; J.dedo = Math.max(-1, Math.min(1, ((ev.clientX - m) / (innerWidth - 2 * m)) * 2 - 1)); };
// O primeiro dedo vira. Qualquer dedo que desliza depressa para cima pula; para baixo, agacha.
// Cada dedo guarda o caminho dos últimos 250 ms. Depois de um gesto, voltar o dedo até onde ele começou não faz o contrário.
const riscos = new Map(), DESLIZE = 36;
addEventListener('pointerdown', (ev) => {
  if (!J.rodando || ev.target.id !== 'mundo') return;
  if (J.ponteiro == null) { J.ponteiro = ev.pointerId; dedoEm(ev); }
  riscos.set(ev.pointerId, { pontos: [{ x: ev.clientX, y: ev.clientY, t: ev.timeStamp }], volta: null });
});
addEventListener('pointermove', (ev) => {
  const r = riscos.get(ev.pointerId); if (!J.rodando || !r) return;
  if (ev.pointerId === J.ponteiro) dedoEm(ev);
  const aqui = { x: ev.clientX, y: ev.clientY, t: ev.timeStamp };
  r.pontos = r.pontos.filter((p) => aqui.t - p.t <= 250);
  if (r.volta && aqui.t - r.volta.t > 600) r.volta = null;
  const de = r.pontos.find((p) => {
    const dy = aqui.y - p.y, s = Math.sign(dy), inicio = r.volta && s !== r.volta.s ? r.volta.y : p.y;
    return Math.abs(dy) > DESLIZE && Math.abs(dy) > 1.5 * Math.abs(aqui.x - p.x) && s * (aqui.y - inicio) > DESLIZE;
  });
  if (de) {
    const s = Math.sign(aqui.y - de.y), ms = performance.now(); if (s < 0) J.puloAte = ms + 150; else J.agachaAte = ms + 700;
    r.volta = { s, y: de.y, t: aqui.t }; r.pontos = [];
  }
  r.pontos.push(aqui);
});
for (const e of ['pointerup', 'pointercancel']) addEventListener(e, (ev) => { riscos.delete(ev.pointerId); if (ev.pointerId === J.ponteiro) { J.ponteiro = null; J.dedo = 0; } });
addEventListener('keydown', (ev) => {
  if (TV && (ev.key === 'Enter' || ev.key === 'Escape' || ev.keyCode === 461)) { if (ev.key !== 'Enter' && estadoTV() === 'sala') return; ev.preventDefault(); if (ev.key !== 'Enter') pararTudo(); else if (ev.repeat) return; else if (estadoTV() === 'jogo') musica.comecar(); else if (!TV.sumiu()) TV.pedir(); return; }   // o controle remoto: OK e Voltar
  if (TECLADO && ev.key === 'Enter' && !ev.repeat && !/^(BUTTON|INPUT|SUMMARY|TEXTAREA|A)$/.test(document.activeElement.tagName)) { if ($('inicio').classList.contains('on')) $('btDedo').click(); else if ($('fim').classList.contains('on')) $('btDeNovo').click(); return; }
  if (J.rodando && ev.key === 'Escape') { if (J.ajustando) $('btFecharAjustes').click(); else sair(); return; }
  if (!J.rodando || J.ajustando) return;
  if (ev.key === 'x' || ev.key === 'X') { if (!ev.repeat) J.joga = true; }
  if (ev.key === 'ArrowUp' || ev.key === ' ') { if (!ev.repeat) J.puloAte = performance.now() + 150; ev.preventDefault(); }
  if (ev.key in J.teclas) { J.teclas[ev.key] = true; ev.preventDefault(); }
});
addEventListener('keyup', (ev) => { if (ev.key in J.teclas) J.teclas[ev.key] = false; });
addEventListener('blur', () => { for (const k in J.teclas) J.teclas[k] = false; });
document.addEventListener('visibilitychange', () => {
  M.parar(); J.ant = 0; if (document.hidden) contar(false);
  if (document.hidden && J.medindo) { pararTudo('A medição parou porque a tela apagou ou você saiu da página. Meça de novo, sem trocar de app.'); ficarSoCom(jeito()); }
});
function botoesDeSom() { $('btMusica').textContent = musica.ligada() ? '🎵 Música ligada' : '🎵 Música desligada'; $('btEfeitos').textContent = efeitos.ligados() ? '🔔 Efeitos ligados' : '🔕 Efeitos desligados'; $('btOutra').hidden = !musica.ligada(); }
$('btMusica').onclick = () => { if (!musica.ligada(!musica.ligada())) letreiro.ate = 0; botoesDeSom(); }; $('btEfeitos').onclick = () => { efeitos.ligados(!efeitos.ligados()); botoesDeSom(); }; $('btOutra').onclick = () => musica.outra(); botoesDeSom();
$('creditos').textContent = 'Músicas: ' + [...new Set(MUSICAS.map((m) => m.autor))].map((a) => { const s = MUSICAS.filter((m) => m.autor === a); return a + ' (' + (s[0].licenca === 'own work' ? 'nossas' : s[0].licenca) + '): ' + s.map((m) => m.nome).join(', '); }).join('. ') + '.';
for (const b of document.querySelectorAll('#cenarios button')) b.onclick = () => { escolher(b.dataset.cenario); guardar(GUARDA_CENARIO, cenario); };
{ const g = ler(GUARDA_CENARIO); escolher(oferecidos().includes(g) ? g : 'sitio'); }   // o cenário guardado só vale se esta página o oferece

// ---------- jogar na TV: esta página é a TV ----------
let abrindo = false;
function estadoTV() { return J.rodando || abrindo ? 'jogo' : $('fim').classList.contains('on') ? 'fim' : 'sala'; }
if (NA_TV) {
  document.body.classList.add('tv'); if (!TV_MESMO) document.body.classList.add('outra');
  TV = ladoTV({ cenarios: Object.keys(TEMAS), estado: estadoTV, cenario: (q) => { if (q !== cenario) escolher(q); }, sala: () => pararTudo(), texto: (t, ligada) => { escrever('salaTexto', falhaTV && (ligada || !tresD()) ? falhaTV : t); $('sala').classList.toggle('ligada', !!ligada); },
    falha: () => porqueTV, abrindo: () => abrindo, versao: L.VERSAO, outraVersao: renovar,
    comecar: () => { falhaTV = porqueTV = ''; abrindo = true; const quieto = () => { abrindo = false; }; jogar('corpo').then(quieto, (e) => { quieto(); falhou(e, () => {}); }); } });
  $('salaCodigo').textContent = TV.codigo; $('salaEndereco').textContent += ' · versão ' + L.VERSAO; escrever('salaTexto', 'Ligando à internet…'); mostrar('sala');
  // a TV confere já se consegue desenhar, e adianta o cenário para a primeira descida abrir depressa (RN-108)
  if (!tresD()) { porqueTV = 'esta TV não desenha em 3D'; falhaTV = 'Esta TV não consegue desenhar o jogo em 3D. Jogue no celular ou no tablet.'; escrever('salaTexto', falhaTV); } else preparar(cenario).catch(() => {});
}
// ---------- jogar na TV: esta página é o celular ----------
function largarTV() { if (cel) { cel.sair(); cel = null; } }
const erroTV = (t) => { $('tvErro').textContent = t; $('btLigarTV').disabled = false; };
$('btTV').onclick = () => { $('tvErro').textContent = ''; escrever('posAviso', ''); $('tvLetras').value = ''; mostrar('ligarTV'); $('tvLetras').focus(); };
$('btSouTV').onclick = () => { location.search = '?tv=sim'; };
$('btSemTV').onclick = () => { location.href = location.pathname; };       // abriu a tela das letras sem ser TV (RN-115)
$('btVoltarTV').onclick = () => { largarTV(); $('btLigarTV').disabled = false; mostrar('inicio'); };
$('tvLetras').onkeydown = (ev) => { if (ev.key === 'Enter') $('btLigarTV').click(); };
$('btLigarTV').onclick = () => {
  const codigo = $('tvLetras').value.trim().toUpperCase(); if (!/^[A-Z]{4}$/.test(codigo)) { erroTV('São 4 letras, sem número.'); return; }
  largarTV(); $('btLigarTV').disabled = true; $('tvErro').textContent = 'Procurando a TV…';
  const c = cel = ladoCelular(codigo, (s) => {
    if (c !== cel) return;
    if (s === 'nao') { cel = null; erroTV('Não achei essa TV. Confira as 4 letras, e se a TV e o celular estão com internet.'); }
    if (s === 'cheia') { cel = null; erroTV('Essa TV já está com outro celular. Peça para ele sair primeiro.'); }
    if (s === 'achou') { $('btLigarTV').disabled = false; $('tvErro').textContent = ''; virarControle(); }
    if (s === 'perdeu') { cel = null; pararTudo('Outro celular entrou nessa TV no seu lugar. Para voltar, toque em Jogar na TV.'); }
    escrever('posAviso', c.outra);
    avisoTV = s === 'mudo' ? 'A TV parou de responder. Veja se o jogo ainda está aberto nela. Se as letras mudaram, toque em Sair e digite as novas.' : '';
  }, L.VERSAO);
};
let avisoTV = '';
async function virarControle() {
  const vale = sessao(); $('erroInicio').textContent = '';
  try {
    L.video.classList.remove('ver'); mostrar('posicao'); $('posTitulo').textContent = 'Carregando…'; $('posTexto').textContent = 'Permita o uso da câmera. Na primeira vez demora alguns segundos.'; mostrarCenarioTV();
    await L.abrirCamera(vale); await usarModo(jeito(), vale); await L.prepararCorpo(); vale();
    const f = leitorDeCorpo(L.corpo, L.LIM, FORMA); mostrar('controle'); L.video.classList.add('ver'); L.guia.classList.add('ver'); let ergueu = 0; const lido = () => (document.hidden || performance.now() / 1000 - L.corpo.t > 1.2 ? null : f()); cel.usar(lido);   // câmera parada ou celular guardado: a TV pausa em vez de repetir a última pose
    while (true) { await new Promise((ok) => setTimeout(ok, 100)); vale(); const c = lido(), t = performance.now(); if (c && c.braco && t - ergueu > 500) { ergueu = t; cel.vai(); } L.desenharGuia('', L.corpo.valido ? '#7dffb0' : '#ffb300'); if (!L.cameraLigada()) { pararTudo('A câmera parou. Toque em Jogar na TV para ligar de novo.'); return; } escrever('controleAviso', avisoTV || cel.diz || (L.corpo.valido ? '' : 'Não te vejo bem: ' + L.corpo.motivo)); }
  } catch (e) { falhou(e, vale); }
}
function mostrarCenarioTV() { if (cel) cel.cenario(cenario); for (const b of document.querySelectorAll('#cenariosTV button')) b.setAttribute('aria-pressed', b.dataset.cenario === cenario); }
for (const b of document.querySelectorAll('#cenariosTV button')) b.onclick = () => { escolher(b.dataset.cenario); guardar(GUARDA_CENARIO, cenario); mostrarCenarioTV(); };
$('btComecarTV').onclick = () => { if (cel) cel.vai(); };
$('btSairTV').onclick = () => pararTudo();
addEventListener('pagehide', () => { if (cel) pararTudo(); });              // saiu ou recarregou: a TV fica livre na hora
// ---------- jogar de dois, cada um no seu aparelho (FICHA-CAMADA-7.md) ----------
const doLink = (new URLSearchParams(location.search).get('dupla') || '').toUpperCase(); let recado = '', recadoAte = 0, saiuNoMeio = false, aceitouRede = false, conferindo = false;
function largarSala() { if (sala) { const s = sala; sala = null; s.sair(); } }
const recadoDeDois = (t) => { recado = t; recadoAte = performance.now() + 1300; };
/** Pista nova, igual nos dois: nasce da semente que veio na largada. */
function novaDescida(semente) { J.semente = semente; J.d = criarDescida(ajuste, semente, true); entrarEmDupla(J.d, sala.dono); saiuNoMeio = false; }
const erroDeDois = (t) => { $('duplaErro').textContent = t; $('btEntrarDupla').disabled = $('btConvidar').disabled = false; };
function abrirSala(codigo) {
  largarSala(); aceitouRede = false; $('duplaErro').textContent = '';
  const s = sala = criarSala({ codigo, versao: L.VERSAO, cenario }, (o) => {
    if (s !== sala) return;
    if (o === 'demora') erroDeDois('Ainda não achei. Confira as 4 letras e peça para quem convidou voltar para o jogo. Continuo procurando…');
    if (o === 'nao') { sala = null; erroDeDois('Não achei ninguém com essas letras. Confira as 4 letras, e se os dois estão com internet.'); }
    if (o === 'cheia') { sala = null; erroDeDois('Essa pessoa já está com outra pessoa. Peça letras novas.'); }
    if (o === 'versao') { sala = null; erroDeDois('Um dos dois está com a versão antiga do jogo. Recarreguem a página nos dois e tentem de novo.'); }
    if (o === 'esquecida') pararTudo('A sala ficou parada muito tempo e fechou.');
    if (o === 'achou') { if (s.cenario !== cenario) escolher(s.cenario); mostrarPronto(); }
    if (o === 'largada') { novaDescida(s.semente); efeitos.tocar('conta'); }
    if (o === 'saiu') { if (J.rodando && s.faltam() !== null) saiuNoMeio = true; else if ($('duplaFim').classList.contains('on')) veredito(true); else pararTudo('A outra pessoa saiu do jogo de dois.'); }
  });
}
$('btDupla').onclick = () => { erroDeDois(''); $('duplaConvite').hidden = true; $('duplaEntrada').hidden = false; $('duplaLetras').value = /^[A-Z]{4}$/.test(doLink) ? doLink : ''; mostrar('dupla'); };
$('btVoltarDupla').onclick = () => { largarSala(); mostrar('inicio'); };
$('btConvidar').onclick = () => { abrirSala(null); $('duplaCodigo').textContent = sala.codigo; $('duplaEntrada').hidden = true; $('duplaConvite').hidden = false; $('btMandarConvite').textContent = '📤 Mandar o convite'; };
$('btMandarConvite').onclick = async () => {
  const url = location.origin + location.pathname + '?dupla=' + sala.codigo, texto = 'Vem descer a ladeira comigo no Slide! Toque no link e entre. As letras são ' + sala.codigo + '.';
  try { if (navigator.share) { await navigator.share({ title: 'Slide', text: texto, url }); return; } await navigator.clipboard.writeText(texto + ' ' + url); $('btMandarConvite').textContent = '✔ Convite copiado: cole na conversa'; } catch (e) { /* a pessoa fechou, ou o aparelho não deixa: as letras estão na tela */ }
};
$('btEntrarDupla').onclick = () => { const c = $('duplaLetras').value.trim().toUpperCase(); if (!/^[A-Z]{4}$/.test(c)) { erroDeDois('São 4 letras, sem número.'); return; } abrirSala(c); $('btEntrarDupla').disabled = $('btConvidar').disabled = true; $('duplaErro').textContent = 'Procurando…'; };
$('duplaLetras').onkeydown = (ev) => { if (ev.key === 'Enter') $('btEntrarDupla').click(); };
$('btRedeSim').onclick = () => { aceitouRede = true; };
function mostrarPronto() {
  const s = sala; $('duplaFalha').textContent = ''; mostrar('duplaPronto');
  (function olha() {
    if (s !== sala || !$('duplaPronto').classList.contains('on')) return; const r = s.rede, pergunta = r === 'lenta' && !aceitouRede, espera = r === 'testando' && !aceitouRede;
    escrever('duplaRede', espera ? 'Testando a rede…' : pergunta ? 'A gente testou a rede e ela não está muito rápida. Quer ir mesmo assim?' : r === 'lenta' ? 'Rede lenta: o outro pode andar meio fora do lugar.' : 'Rede boa!');
    $('btRedeSim').hidden = !pergunta; for (const id of ['btProntoCorpo', 'btProntoDedo']) { $(id).hidden = pergunta; $(id).disabled = espera; } escrever('duplaOutro', s.outroPronto ? '✅ A outra pessoa já está pronta!' : ''); setTimeout(olha, 200);
  })();
}
const ficarPronto = (modo) => { jogar(modo).then(() => { if (sala && naDupla) sala.pronto(true); }); };
$('btProntoCorpo').onclick = () => ficarPronto('corpo'); $('btProntoDedo').onclick = () => ficarPronto('dedo'); $('btSairDupla').onclick = $('btDuplaSair').onclick = () => pararTudo();
/** Um quadro da descida de dois. A hora é a do relógio comum, e não a soma dos quadros: assim os dois acabam juntos. */
function passoDeDois(g, dt) {
  const falta = sala ? sala.faltam() : null, antes = Math.ceil(J.contagem), ev = [], d = J.d; if (falta === null && !saiuNoMeio) { J.contagem = CONTAGEM; return ev; }
  if (falta > 0) { J.contagem = falta; const m = Math.ceil(falta); if (m !== antes) efeitos.tocar('conta'); sala.eu(d); d.rival = null; return ev; }
  if (J.contagem > 0) efeitos.tocar('vai'); J.contagem = 0; const voava = d.noAr, caindo = d.vy;
  let resta = saiuNoMeio ? dt : -falta - d.t; if (resta > 0.6) { d.t += resta - 0.05; resta = 0.05; }   // voltou de outra aba: não corre atrás do que perdeu
  for (const l of saiuNoMeio ? [] : sala.lancesNovos()) receberLance(d, ajuste, l);
  while (resta > 1e-4 && !d.acabou) { const h = Math.min(0.05, resta); resta -= h; d.rival = saiuNoMeio ? null : sala.rival(d.t + h, h); ev.push(...passo(d, ajuste, J.dir, h, g), ...duelar(d, ajuste, h)); g.joga = false; }
  if (voava && !d.noAr) efeitos.tocar('pouso', Math.min(1, 0.4 - caindo / 12)); if (sala && !saiuNoMeio) sala.eu(d);
  const r = d.rival; escrever('placarOutro', !r ? '' : Math.abs(r.dist - d.dist) < 1 ? '👯 lado a lado' : r.dist > d.dist ? '🔺 o outro está ' + Math.round(r.dist - d.dist) + ' m à frente' : '🔻 você está ' + Math.round(d.dist - r.dist) + ' m à frente');
  return ev;
}
function avisoDeDois(semPessoa) {
  const d = J.d, vem = d.duelo && d.duelo.vindos.length;
  return saiuNoMeio && d.t < 60 ? 'A outra pessoa saiu ou caiu da internet. Termine a sua descida!' : sala && sala.faltam() === null ? 'Esperando o outro ficar pronto…' : semPessoa ? 'Volte para a frente da câmera' : vem ? '⚠️ LÁ VEM ' + tema.coisa + ' SAIA DAÍ!' : performance.now() < recadoAte ? recado : d.municao === TIROS && d.t > 0 && d.t < 4 ? (J.modo === 'dedo' ? `TOQUE NO ${tema.coisa} PERTO DO OUTRO!` : `✋ BRAÇO: ${tema.coisa} NO OUTRO!`) : '';
}
function terminarDeDois() {
  const d = J.d, saiu = saiuNoMeio; fecharMundo(); L.soltarCamera(); efeitos.tocar('fim'); if (sala) sala.acabei(d.dist, d.pontos);
  $('duplaNumeros').textContent = 'Você: ' + Math.round(d.dist) + ' m · ' + milhar(d.pontos) + ' pontos'; $('duplaVeredito').textContent = 'Conferindo com o outro…'; $('btDuplaDeNovo').hidden = conferindo = true; mostrar('duplaFim'); if (saiu) { veredito(true); return; }
  (function olha() { if (!conferindo || !$('duplaFim').classList.contains('on')) return; if (sala && sala.fimDele) veredito(false); else setTimeout(olha, 100); })();   // se ele cair, quem avisa é a sala
}
function veredito(saiu) {
  if (saiu) { $('btDuplaDeNovo').hidden = true; if (conferindo) $('duplaVeredito').textContent = 'A outra pessoa saiu'; else $('duplaNumeros').textContent += '\nA outra pessoa saiu.'; conferindo = false; return; }
  conferindo = $('btDuplaDeNovo').hidden = false; const v = decide(sala.meuFim, sala.fimDele); $('duplaVeredito').textContent = v === 'ganhou' ? '🏆 Você ganhou!' : v === 'perdeu' ? 'O outro desceu mais!' : '🤝 Empate!'; efeitos.tocar(v === 'ganhou' ? 'recorde' : 'fim');
  $('duplaNumeros').textContent += '\nO outro: ' + Math.round(sala.fimDele[0]) + ' m · ' + milhar(sala.fimDele[1]) + ' pontos';
}
$('btDuplaDeNovo').onclick = () => mostrarPronto();
addEventListener('pagehide', () => { if (sala) pararTudo(); });
if (/^[A-Z]{4}$/.test(doLink) && !NA_TV) $('btDupla').click();
API = window.Descida = { J, L, aj, SEG_MEDIDA: 7, naTela: () => mundo.naTela(), leitoresAbertos, fileira: (i) => fileira(J.d, ajuste, i), desenhos: () => mundo.desenhos(), triangulos: () => mundo.triangulos(), enfeites: () => mundo.enfeites(), nitidez: (n) => mundo.nitidez(n), nivel: () => mundo.nivel, assento: () => mundo.assento(), camadas: (x, dist, seg) => mundo.camadas(x, dist, seg), curvaEm, curva: () => mundo.curva(), curvar: (f) => mundo.curvar(f), semCurva: () => mundo.semCurva(), abertos, desenho: () => ({ perdas, consertos, arrumando }), revoada: (k, em) => mundo.revoada(k, em), som, escuta, usarFonte, pinta: (dt) => mundo.atualizar(J.d, ajuste, J.dir, dt), dupla: () => sala };
