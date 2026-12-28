// Resposta em aparelho lento (FICHA-CAMADA-10.md): entre duas leituras, o corpo é seguido na imagem pequena.
import test from 'node:test'; import assert from 'node:assert/strict';
import { criarSeguidor } from '../rastro.js'; import { servir, chromium } from './util.js';
const W = 160, H = 120, rad = Math.PI / 180;
let seme = 7; const sorte = () => (seme = seme * 48271 % 2147483647) / 2147483647, TEC = Array.from({ length: 64 * 64 }, () => 90 + sorte() * 130), FUNDO = Array.from({ length: W * H }, (_, i) => 60 + 25 * Math.sin(i % W / 9) + 12 * sorte());
/** Pessoa de camisa estampada, desenhada em cinza: quadril em (80, 95 + baixa), tronco de 42 pontos inclinado. */
function foto(ang, baixa = 0) {
  const g = new Uint8Array(W * H), c = Math.cos(ang * rad), s = Math.sin(ang * rad), qx = 80, qy = 92 + baixa;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const dx = x - qx, dy = qy - y, u = dx * c - dy * s, v = dx * s + dy * c; let k = FUNDO[y * W + x]; if (v > -14 && v < 46 && Math.abs(u) < 15) k = TEC[(((v + 20) / 3) & 63) * 64 + (((u + 32) / 3) & 63)]; g[y * W + x] = k + (sorte() - 0.5) * 10; }
  return g;
}
function pontos(ang, baixa = 0) { const l = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, z: 0, visibility: 1 })), c = Math.cos(ang * rad), s = Math.sin(ang * rad), por = (i, u, v) => { l[i].x = (80 + u * c + v * s) / W; l[i].y = (92 + baixa + u * s - v * c) / H; }; por(11, -14, 42); por(12, 14, 42); por(13, -18, 25); por(14, 18, 25); por(23, -8, 0); por(24, 8, 0); return l; }
const angulo = (l) => { const ox = (l[11].x + l[12].x) / 2 * W, oy = (l[11].y + l[12].y) / 2 * H, qx = (l[23].x + l[24].x) / 2 * W, qy = (l[23].y + l[24].y) / 2 * H; return Math.atan2(ox - qx, qy - oy) / rad; };
/** Roda a câmera a 25 quadros por segundo com um leitor que demora. Devolve [t, verdade, usado]. */
function roda({ demora, dur = 8, gesto = (t) => [18 * Math.sin(t * 2.6), 0], medida = angulo, estraga = () => false }) {
  let atual, agora = 0; const s = criarSeguidor(() => ({ g: atual, W, H })), saida = []; let vem = null, usado = null, seguidos = 0;
  for (let q = 0; q < dur * 25; q++) { const t = q / 25; agora = t * 1000; const [a, b] = gesto(t); atual = estraga(t) ? foto(0).map(() => sorte() * 255) : foto(a, b);
    if (vem && agora >= vem.em) { usado = s.chegou(vem.l, agora); vem = null; }
    const r = s.quadro(agora); if (r) { usado = r; seguidos++; }
    if (!vem) { s.pediu(agora); vem = { em: agora + demora, l: pontos(a, b) }; }
    if (usado && t > 1.5) saida.push([t, medida(pontos(a, b)), medida(usado)]); }
  return { saida, seguidos };
}
/** Quantos ms a segunda coluna anda atrás da primeira. */
function atraso(s) { let melhor = [1e9, 0]; for (let k = 0; k < 20; k++) { let e = 0, n = 0; for (let i = k; i < s.length; i++) { e += Math.abs(s[i][2] - s[i - k][1]); n++; } if (e / n < melhor[0]) melhor = [e / n, k * 40]; } return melhor; }
test('CA-143: com leitura de 400 ms, o ângulo anda perto do corpo', () => { const { saida } = roda({ demora: 400 }), [erro, ms] = atraso(saida); assert.ok(ms <= 120, ms + ' ms'); assert.ok(erro < 3, 'erro ' + erro); });
test('CA-144: abaixar também', () => { const { saida } = roda({ demora: 400, gesto: (t) => [0, 9 + 9 * Math.sin(t * 2.6)], medida: (l) => (l[11].y + l[12].y) / 2 * H }), [erro, ms] = atraso(saida); assert.ok(ms <= 120, ms + ' ms'); assert.ok(erro < 1.5, 'erro ' + erro); });
test('CA-145: leitura rápida não usa a imagem', () => { assert.equal(roda({ demora: 60 }).seguidos, 0); assert.ok(roda({ demora: 200 }).seguidos > 50); });
test('CA-146: imagem estragada não inventa movimento', () => { const { saida } = roda({ demora: 400, gesto: () => [0, 0], estraga: (t) => t > 3 && t < 3.6 }); for (const [t, , u] of saida) assert.ok(Math.abs(u) < 3, t + 's: ' + u); });
test('CA-147: no jogo, com leitura de 400 ms, a direção vira logo depois do corpo', async () => {
  const s = await servir(), b = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] }), p = await (await b.newContext({ viewport: { width: 740, height: 460 } })).newPage(); p.setDefaultTimeout(40000);
  await p.addInitScript(() => {
    const W = 320, H = 240, r = Math.PI / 180, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); window.ANG = 0; const cor = Array.from({ length: 150 }, (_, i) => `hsl(${i * 47} 60% ${30 + i * 37 % 50}%)`);
    const pinta = () => { x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = '#6a7078'; x.fillRect(0, 0, W, H); x.translate(160, 184); x.rotate(ANG * r); for (let i = 0; i < 150; i++) { x.fillStyle = cor[i]; x.fillRect(-30 + i % 10 * 6, -92 + Math.floor(i / 10) * 8, 6, 8); } }; setInterval(pinta, 33); pinta();
    navigator.mediaDevices.getUserMedia = async () => c.captureStream(30);
    window.Worker = class { constructor() { setTimeout(() => this.onmessage({ data: { pronta: 'CPU' } }), 10); } terminate() {} postMessage(d) { if (d.bib) return; const l = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, z: 0, visibility: 1 })), co = Math.cos(ANG * r), se = Math.sin(ANG * r), por = (i, u, v) => { l[i].x = (160 + u * co + v * se) / W; l[i].y = (184 + u * se - v * co) / H; }; por(0, 0, 110); por(11, 28, 84); por(12, -28, 84); por(13, 34, 50); por(14, -34, 50); por(15, 34, 20); por(16, -34, 20); por(23, 16, 0); por(24, -16, 0); for (const [i, u] of [[25, 16], [26, -16], [27, 16], [28, -16]]) { l[i].x = (160 + u) / W; l[i].y = i > 26 ? 0.97 : 0.87; } d.imagem.close(); setTimeout(() => this.onmessage({ data: { r: { landmarks: [l] }, ms: 390 } }), 400); } };
  });
  await p.goto(`http://localhost:${s.address().port}/FeatureTesting/descida-3d/?nivel=4`); await p.click('#btCorpo'); await p.waitForFunction(() => Descida.J.rodando && Descida.J.contagem <= 0); await p.evaluate(() => { Descida.J.d.semObstaculos = true; });
  const ms = await p.evaluate(async () => { const v = []; for (let i = 0; i < 6; i++) { const alvo = i % 2 ? -16 : 16; await new Promise((ok) => setTimeout(ok, 900 + i * 70)); const a = performance.now(), de = ANG; const sinal = () => Math.sign(Descida.J.dir); const antes = sinal(); await new Promise((ok) => { const f = () => { const k = Math.min(1, (performance.now() - a) / 200); ANG = de + (alvo - de) * k; if (k === 1 && sinal() !== 0 && sinal() !== antes && Math.abs(Descida.J.dir) > 0.7 || performance.now() - a > 3000) ok(); else setTimeout(f, 8); }; f(); }); v.push(Math.round(performance.now() - a - 200)); } return v; });
  await b.close(); s.close(); const o = [...ms].sort((x, y) => x - y); assert.ok(o[3] <= 250, ms.join(' '));
});
