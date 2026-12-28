/* Descida 3D: o que um faz com o outro no jogo de dois, sem tela e sem rede (FICHA-CAMADA-7.md): esbarrão, arremesso no outro, quem levou e o vácuo.
   d.rival é o outro agora (dupla.js) ou null. As contas (lances, levadas, esbarroes) só crescem: é por elas que os dois aparelhos se entendem. */
import { fileira, TIROS } from './regras.js';
export const VOO = 0.9;                                                   // segundos da bola até o outro: dá tempo de escapar
const PERTO = 28, ATRAS = -8, LARGO = 0.85, FUNDO = 1, DESCANSO = 1.2, TOMBO = 1, IMUNE = 3, VOLTA = 5, PREMIO = 30;

export function entrarEmDupla(d, dono) {
  d.rival = null; d.vacuo = 1;
  d.duelo = { dono, lances: 0, levadas: 0, esbarroes: 0, acertos: 0, livre: 0, imune: 0, levouEm: -9, volta: 0, vindos: [], lance: null, vistas: 0, sentidos: 0, jogar, anotar };
}
/** Arremesso no outro, se ele está perto. Devolve falso quando não está: aí vale o obstáculo (regras.js). */
function jogar(d, lado) {
  const r = d.rival, longe = r ? r.dist - d.dist : 99; if (!r || longe > PERTO || longe < ATRAS || Math.abs(r.x - d.x) > 6) return false;
  d.duelo.lances++; d.duelo.lance = { alvo: 1, x: r.x, t: d.t, lado, fila: 0, itens: 0 };
  d.tiros.push({ rival: true, itens: [], x: r.x, y: 0.9, z: r.dist, xDe: d.x + 0.35 * lado, yDe: d.y + 1.1, t: d.t, dura: VOO }); return true;
}
/** Arremesso num obstáculo: o outro precisa saber o que sumiu da pista. */
function anotar(d, f, itens, lado) { d.duelo.lances++; d.duelo.lance = { alvo: 0, x: 0, t: d.t, lado, fila: d.filas.indexOf(f), itens: itens.reduce((a, o) => a | (1 << f.itens.indexOf(o)), 0) }; }

/** O outro jogou. No obstáculo: some daqui também. Em mim: a bola vem, e quem diz se acertou sou eu. */
export function receberLance(d, aj, l) {
  if (l.alvo) { d.duelo.vindos.push({ x: l.x, de: d.t, em: Math.max(d.t + 0.35, l.t + VOO), lado: l.lado }); return; }
  const f = fileira(d, aj, l.fila); if (f.z < d.dist) return; let algum = false;
  if (f.tipo === 'tronco' || f.tipo === 'galho') { algum = !f.quebrado; f.quebrado = f.mirado = true; } else f.itens.forEach((o, i) => { if (l.itens & (1 << i) && !o.quebrado) { o.quebrado = o.mirado = true; algum = true; } });
  if (algum) { const os = f.itens.filter((o, i) => l.itens & (1 << i)); d.quebras.push({ tipo: os.length ? os[0].tipo : f.tipo, x: os.length ? os[0].x : 0, y: 0.7, z: f.z, xs: os.map((o) => o.x) }); }
}
function esbarrar(d, r) {
  const u = d.duelo, perto = Math.abs(d.x - r.x) < 0.1, lado = perto ? (u.dono ? -1 : 1) : Math.sign(d.x - r.x);
  u.esbarroes++; u.livre = d.t + DESCANSO; d.vel *= 0.65; d.vx = lado * 9;
}
/** Uma vez por passo, depois de passo(). Devolve: 'esbarrou', 'levou', 'escapou', 'acertou'. */
export function duelar(d, aj, dt) {
  const u = d.duelo, r = d.rival, ev = []; if (!u || d.acabou) return ev;
  if (d.municao < TIROS) { u.volta += dt; if (u.volta >= VOLTA) { u.volta = 0; d.municao++; } } else u.volta = 0;
  const longe = r ? r.dist - d.dist : 0; d.vacuo = longe > 10 ? 1 + Math.min(0.15, (longe - 10) * 0.006) : 1;
  if (r) {
    const encostou = Math.abs(longe) < FUNDO && Math.abs(r.x - d.x) < LARGO && Math.abs(r.y - d.y) < 0.9, sentiu = r.esbarroes > u.sentidos; u.sentidos = Math.max(u.sentidos, r.esbarroes);
    if ((encostou || sentiu) && d.t >= u.livre) { esbarrar(d, r); ev.push('esbarrou'); }
    if (r.levadas > u.vistas) { u.vistas = r.levadas; u.acertos++; d.pontos += PREMIO; ev.push('acertou'); }
    for (const q of d.tiros) if (q.rival) q.z = r.dist;
  }
  u.vindos = u.vindos.filter((v) => {
    if (d.t < v.em) return true; if (d.t < u.imune) return false;
    if (Math.abs(d.x - v.x) > 1 || d.y > 0.7 || d.agachado) { ev.push('escapou'); return false; }
    u.levadas++; u.levouEm = d.t; u.imune = d.t + IMUNE; d.livreAte = Math.max(d.livreAte, d.t + TOMBO + 0.2); d.vel *= 0.4; d.sequencia = 0; d.pendente = null; ev.push('levou'); return false;
  });
  return ev;
}
