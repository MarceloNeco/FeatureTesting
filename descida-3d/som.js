/* Música e efeitos da Descida 3D. Ficha: FICHA-CAMADA-3B.md (RN-29 a RN-31).
   Cada cenário abre com a sua música (musicas/); as outras são do acervo da Bolinho FM e tocam do endereço delas, em /kids/ (nenhuma cópia aqui). Os efeitos moram em sons/ e quem toca
   é o motor de efeitos do SonarONE (../motor-audio/motor-audio-efeitos.js, carregado no index.html). Sem som, o jogo segue. */
import { MUSICAS } from './musicas.js';
const KIDS = '../../kids/', GUARDA = 'descida3d-musica', ALTURA = -21;    // todas as músicas soam nesta altura (LUFS), abaixo dos efeitos

// ---------- música ----------
let tocador = null, fila = [], agora = null, quer = false, falhas = 0, aoTrocar = () => {}, desce = 0, ganho = null, cena = null;
const alheia = (m) => !!m.nossa && m.nossa !== cena;                        // a música própria de outro cenário: nunca entra sozinha
let muda = false; try { muda = localStorage.getItem(GUARDA) === 'desligada'; } catch (e) { /* vale até fechar */ }
const altura = () => (agora ? Math.min(1, 10 ** ((ALTURA - agora.lufs) / 20)) : 0);
function proxima() {
  let m; do {
    if (!fila.length) { fila = MUSICAS.filter((x) => x !== agora); for (let i = fila.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [fila[i], fila[j]] = [fila[j], fila[i]]; } }
    m = fila.pop();
  } while (alheia(m));                                                      // vale para a que termina, a que falha e o botão "outra"
  por(m);
}
function por(m) { agora = m; tocador.src = (m.nossa ? 'musicas/' : KIDS) + m.arquivo; volume(altura()); toca(); }
/** O iPhone não deixa a página mudar o volume do tocador: lá a altura passa por um botão de ganho do próprio navegador. */
function volume(v) { if (ganho) ganho.gain.value = v; else tocador.volume = v; }
function toca() { if (ganho && ganho.context.state !== 'running') ganho.context.resume().catch(() => { /* o próximo toque tenta de novo */ });
  if (quer && !muda && !document.hidden && agora) { const p = tocador.play(); if (p) p.catch(() => { /* bloqueada ou trocada: o próximo toque tenta de novo */ }); } }
function abrirTocador() {
  if (tocador) return; tocador = new Audio(); tocador.preload = 'auto';
  tocador.volume = 0.5; const Som = window.AudioContext || window.webkitAudioContext;
  if (tocador.volume !== 0.5 && Som) { const c = new Som(); ganho = c.createGain(); c.createMediaElementSource(tocador).connect(ganho).connect(c.destination); }
  tocador.addEventListener('playing', () => { if (falhas >= 0 && agora) aoTrocar(agora); falhas = 0; });
  tocador.addEventListener('ended', proxima);
  tocador.addEventListener('error', () => { if (quer && ++falhas < 4) proxima(); });   // pula a que não abre; depois de quatro seguidas, desiste
}
export const musica = {
  /** Chamar dentro do toque da pessoa: é o que libera o som no celular. */
  comecar(cenario) { clearInterval(desce); quer = true; if (cenario) cena = cenario; if (muda) return; abrirTocador(); const sua = MUSICAS.find((x) => x.nossa === cenario); if (sua) { falhas = 0; fila = fila.filter((x) => x !== sua); por(sua); } else if (agora && !agora.nossa && !tocador.error) { volume(altura()); toca(); } else { falhas = 0; proxima(); } },   // cenário sem música própria: uma do catálogo, nunca a de outro cenário
  /** Some aos poucos e para. */
  parar() { quer = false; if (!tocador || tocador.paused) return; clearInterval(desce); const v = altura(); let n = 12; desce = setInterval(() => { if (--n > 0) volume(v * n / 12); else { clearInterval(desce); tocador.pause(); } }, 40); },
  outra() { if (tocador && !muda) { falhas = 0; proxima(); } },
  ligada(v) { if (v === undefined) return !muda; muda = !v; try { if (muda) localStorage.setItem(GUARDA, 'desligada'); else localStorage.removeItem(GUARDA); } catch (e) { /* vale até fechar */ } if (muda) { if (tocador) tocador.pause(); } else if (quer) this.comecar(); return !muda; },
  aoTrocar(f) { aoTrocar = f; }
};
document.addEventListener('visibilitychange', () => { if (!tocador) return; if (document.hidden) tocador.pause(); else toca(); });

// ---------- efeitos ----------
const motor = window.MotorAudioEfeitos ? window.MotorAudioEfeitos.criar({ app: 'descida-3d', base: 'sons/' }) : null; let prontos = [], laco = null, ouvinte = null;
document.addEventListener('visibilitychange', () => { laco = null; });   // o motor corta os laços com a aba escondida; o jogo pede de novo ao voltar
if (motor) motor.carregar().then((r) => { prontos = r.prontos; });
export const efeitos = {
  tocar(id, volume = 1) { if (ouvinte) ouvinte(id); if (motor) motor.tocar(id, { volume }); },
  /** Um laço por vez: 'grama' no chão, 'vento' no ar, nada em pausa. */
  chao(id) { if (id === laco || !motor) return; if (laco) motor.desligar(laco); laco = id && prontos.includes(id) ? id : null; if (laco) motor.ligar(laco); },
  ligados(v) { if (!motor) return false; if (v !== undefined) motor.mudo(!v); return !motor.mudo(); }
};
/** Para os testes. */
export const estado = () => ({ tocando: !!tocador && !tocador.paused && !tocador.ended && !tocador.error, volume: !tocador ? 0 : ganho ? ganho.gain.value : tocador.volume, segundos: tocador ? tocador.currentTime : 0, musica: agora && agora.nome, efeitosMudos: !!motor && motor.mudo(), prontos, lacos: motor ? motor.diagnostico().lacos : [] });
export const escuta = (f) => { ouvinte = f; };
