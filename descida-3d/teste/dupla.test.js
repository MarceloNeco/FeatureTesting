// Jogar de dois (FICHA-CAMADA-7.md), a parte sem tela: relógio, movimento do outro, esbarrão, arremesso e resultado.
import test from 'node:test';
import assert from 'node:assert/strict';
import { seguidor, relogio, decide } from '../dupla.js';
import { entrarEmDupla, duelar, receberLance } from '../duelo.js';
import { criarDescida, passo, fileira, PADRAO, TIROS } from '../regras.js';
const DT = 1 / 60;
const nova = (dono = true) => { const d = criarDescida(PADRAO, 7, true); entrarEmDupla(d, dono); d.semObstaculos = true; d.vel = 14; d.dist = 100; return d; };
const rival = (d, o = {}) => ({ dist: d.dist, x: d.x, y: 0, vel: 14, vx: 0, levadas: 0, esbarroes: 0, ...o });
/** Anda seg segundos com o outro onde onde(d) disser. */
function anda(d, seg, onde, gesto = () => ({}), dir = 0) { const ev = []; for (let t = 0; t < seg; t += DT) { d.rival = onde(d); ev.push(...passo(d, PADRAO, dir, DT, gesto(t)), ...duelar(d, PADRAO, DT)); } return ev; }
const conta = (ev, e) => ev.filter((x) => x === e).length;

test('CA-111: a mesma semente dá as mesmas 60 fileiras, mesmo com partidas diferentes', () => {
  const a = criarDescida(PADRAO, 99, true), b = criarDescida(PADRAO, 99, true); fileira(a, PADRAO, 60); for (let i = 0; i <= 60; i++) fileira(b, PADRAO, i);
  assert.deepEqual(a.filas.slice(0, 60), b.filas.slice(0, 60));
});
test('CA-112: com 150 ms de atraso e 5 % de falha, o outro anda sem tranco, mesmo batendo e pulando', () => {
  for (let semente = 1; semente <= 6; semente++) {
    let s = semente; const sorte = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    const d = criarDescida(PADRAO, semente, true), seg = seguidor(), fila = []; let manda = 0, antes = null, pior = 0, longe = 0, n = 0;
    for (let T = 0; T < 58; T += DT) {
      passo(d, PADRAO, Math.sin(T * 0.9), DT, { pulo: Math.sin(T * 0.7) > 0.99 });
      if (T >= manda) { manda = T + 0.125; if (sorte() > 0.05) fila.push({ em: T + 0.12 + sorte() * 0.06, m: { h: d.t, z: d.dist, x: d.x, y: d.y, v: d.vel, u: d.vx, w: d.vy, g: 0, c: 0, o: d.noAr ? 1 : 0, p: d.pontos, l: 0, b: 0, j: 0, jh: 0, jl: 1 } }); }
      while (fila.length && fila[0].em <= T) seg.recebe(fila.shift().m);
      const r = seg.em(d.t, DT); if (!r) continue;
      if (antes) { pior = Math.max(pior, Math.abs(r.dist - antes.dist - r.vel * DT), Math.abs(r.x - antes.x) - PADRAO.lateral * DT); }
      antes = { dist: r.dist, x: r.x }; if (T > 1) { longe += Math.abs(r.dist - d.dist); n++; }
    }
    assert.ok(pior < 0.5, 'semente ' + semente + ': pulou ' + pior.toFixed(2)); assert.ok(longe / n < 0.6, 'longe do lugar certo: ' + (longe / n).toFixed(2));
  }
});
test('CA-110: o relógio acerta a hora do outro mesmo com a rede tremendo', () => {
  let s = 5; const sorte = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; const r = relogio(), DELE = 123456;
  for (let i = 0; i < 20; i++) { const sai = i * 250, ida = 40 + sorte() * 80, volta = 40 + sorte() * 80, parado = 90; r.amostra({ mandei: sai, dele: sai + ida + parado + DELE, espera: parado, agora: sai + ida + parado + volta }); }
  assert.ok(Math.abs(r.ajuste - DELE) < 60, 'erro ' + (r.ajuste - DELE)); assert.ok(r.idaEVolta > 80 && r.idaEVolta < 240);
});
test('CA-113: esbarrar tira velocidade e empurra para o lado, uma vez só', () => {
  const d = nova(), ev = anda(d, 0.3, (q) => rival(q, { x: 0.3 })); assert.equal(conta(ev, 'esbarrou'), 1); assert.ok(d.vel < 12, 'vel ' + d.vel); assert.ok(d.x < -0.4, 'x ' + d.x);
  const e = nova(), ev2 = anda(e, 0.3, (q) => rival(q, { x: 4 })); assert.equal(conta(ev2, 'esbarrou'), 0);
  // o outro sentiu e eu não: vale também para mim, e só uma vez
  const f = nova(), ev3 = anda(f, 0.5, (q) => rival(q, { x: 1.2, esbarroes: 1 })); assert.equal(conta(ev3, 'esbarrou'), 1);
  const g = nova(), ev4 = anda(g, 0.5, (q) => rival(q, { x: 0.3, y: 1.5 })); assert.equal(conta(ev4, 'esbarrou'), 0, 'um voando por cima do outro não esbarra');
});
test('CA-114 e CA-123: a bola que chega derruba uma vez; sair do lugar, pular ou agachar escapa', () => {
  const lance = (d) => receberLance(d, PADRAO, { alvo: 1, x: 0, t: d.t, lado: 1 });
  let d = nova(); lance(d); let ev = anda(d, 1.3, (q) => rival(q, { dist: q.dist - 6 })); assert.equal(conta(ev, 'levou'), 1); assert.equal(d.duelo.levadas, 1); assert.ok(d.vel < 11);
  lance(d); ev = anda(d, 1.2, (q) => rival(q, { dist: q.dist - 6 })); assert.equal(conta(ev, 'levou'), 0, 'protegido');
  anda(d, 1.5, (q) => rival(q, { dist: q.dist - 6 })); lance(d); d.duelo.vindos[0].x = d.x; ev = anda(d, 1.2, (q) => rival(q, { dist: q.dist - 6 })); assert.equal(conta(ev, 'levou'), 1, 'depois de 2 s pode de novo');
  d = nova(); lance(d); ev = anda(d, 1.2, (q) => rival(q, { dist: q.dist - 6 }), undefined, 1); assert.equal(conta(ev, 'levou'), 0, 'saiu do lugar'); assert.equal(conta(ev, 'escapou'), 1);
  d = nova(); lance(d); ev = anda(d, 1.2, (q) => rival(q, { dist: q.dist - 6 }), () => ({ agacha: true })); assert.equal(conta(ev, 'levou'), 0, 'agachou');
  d = nova(); lance(d); ev = anda(d, 1.2, (q) => rival(q, { dist: q.dist - 6 }), (t) => ({ pulo: t > 0.45 && t < 0.5 })); assert.equal(conta(ev, 'levou'), 0, 'pulou');
});
test('RN-82 e RN-83: mira o outro quando está perto, senão o obstáculo; os arremessos voltam; quem ficou para trás anda mais', () => {
  let d = nova(); d.semObstaculos = false; let ev = anda(d, DT, (q) => rival(q, { dist: q.dist + 15, x: 1 }), () => ({ joga: true })); assert.equal(conta(ev, 'jogou'), 1); assert.equal(d.duelo.lance.alvo, 1); assert.equal(d.municao, TIROS - 1); assert.equal(d.duelo.lances, 1);
  anda(d, 5.2, (q) => rival(q, { dist: q.dist + 40 })); assert.equal(d.municao, TIROS);
  d = nova(); d.semObstaculos = false; for (let i = 0; i < 400 && !d.duelo.lances; i++) anda(d, DT, (q) => rival(q, { dist: q.dist + 60 }), () => ({ joga: true })); assert.equal(d.duelo.lance.alvo, 0); const L = d.duelo.lance;
  const e = nova(); e.semObstaculos = false; receberLance(e, PADRAO, L); const f = fileira(e, PADRAO, L.fila); assert.ok(f.quebrado || f.itens.some((o) => o.quebrado), 'o que um quebra some para o outro');
  const a = nova(), b = nova(); anda(a, 3, (q) => rival(q, { dist: q.dist + 40 })); anda(b, 3, (q) => rival(q, { dist: q.dist - 40 })); assert.ok(a.dist > b.dist + 2, a.dist + ' ' + b.dist);
  const c = nova(), p = c.pontos; ev = anda(c, 0.1, (q) => rival(q, { dist: q.dist + 40, levadas: 1 })); assert.equal(conta(ev, 'acertou'), 1); assert.equal(c.pontos, p + 30);
});
test('CA-124: os dois chegam ao mesmo resultado', () => {
  assert.equal(decide([900, 100], [890, 900]), 'ganhou'); assert.equal(decide([890, 900], [900, 100]), 'perdeu'); assert.equal(decide([900, 100], [900.8, 90]), 'ganhou'); assert.equal(decide([900.8, 90], [900, 100]), 'perdeu'); assert.equal(decide([900, 100], [900.4, 100]), 'empate');
});
