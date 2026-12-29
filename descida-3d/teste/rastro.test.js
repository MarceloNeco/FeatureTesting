// Resposta em aparelho lento (FICHA-CAMADA-10.md): entre duas leituras, o corpo é seguido na imagem pequena.
import test from 'node:test'; import assert from 'node:assert/strict';
import { criarSeguidor, borrar } from '../rastro.js'; import { criarDono, afastar } from '../dono.js'; import { leitorDeCorpo } from '../comandos.js'; import { leituraSemTela } from './pessoa.js'; import { servir, chromium } from './util.js';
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
  let atual, agora = 0; const s = criarSeguidor(() => ({ g: borrar(atual, W, H), W, H })), saida = []; let vem = null, usado = null, seguidos = 0;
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
const gente = (x, T, y = 0.75) => { const l = Array.from({ length: 33 }, () => ({ x, y: 0.5, z: 0, visibility: 1 })); for (const [i, dx, v] of [[11, 0.2, 1], [12, -0.2, 1], [23, 0.12, 0], [24, -0.12, 0]]) { l[i].x = x + dx * T * H / W; l[i].y = y - v * T; } return l; };
test('CA-148, CA-149: quem passa do lado não toma o lugar; quem saiu libera', () => {
  const d = criarDono(); for (let t = 0; t < 1000; t += 100) assert.ok(d.confere(gente(0.5, 0.3), t, W / H));
  assert.equal(d.confere(gente(0.82, 0.3), 1100, W / H), null, 'ao lado'); assert.equal(d.confere(gente(0.52, 0.55, 0.95), 1500, W / H), null, 'mais perto da câmera'); assert.ok(d.confere(gente(0.5, 0.3), 1900, W / H), 'voltou');
  assert.equal(d.confere(gente(0.85, 0.3), 2100, W / H), null); assert.equal(d.confere(null, 3000, W / H), null); assert.ok(d.confere(gente(0.85, 0.3), 4500, W / H), 'lugar livre');
  const c = d.caixa(4500); assert.ok(c.x0 > 0.3 && c.x1 > 0.95, JSON.stringify(c)); assert.equal(d.caixa(9000), null, 'sem ninguém, olha tudo');
});
test('CA-150: quem joga nunca é recusado, nem com leitura de 400 ms', () => {
  const d = criarDono(); for (let t = 0; t < 12000; t += 400) { const s = t / 1000, c = d.caixa(t), x = 0.5 + 0.2 * Math.sin(s * 1.5), y = 0.75 + 0.09 * Math.sin(s * 5); assert.ok(d.confere(gente(x, 0.3 * (1 + 0.15 * Math.sin(s * 2)), y), t, W / H), t + ' ms'); if (c) assert.ok(c.x0 < x - 0.12 && c.x1 > x + 0.12, 'fora da caixa em ' + t); }
});
/** A pessoa passa pela imagem, pelo seguidor, pela leitura e pelos comandos. perto: a câmera corta o quadril (pontos para baixo). */
function joga({ demora, gesto, dur, perto = 0 }) {
  let atual, agora = 0; const s = criarSeguidor(() => ({ g: borrar(atual, W, H), W, H })), L = leituraSemTela(() => agora, W, H), le = leitorDeCorpo(L.corpo, L.LIM), saida = []; let vem = null;
  const entra = (l) => { L.ler({ landmarks: [afastar(l)] }); L.corpo.pontos = l; };
  for (let q = 0; q < dur * 25; q++) { const t = q / 25; agora = 1000 + t * 1000; const [a, b] = gesto(t), y = b + perto; atual = foto(a, y);
    if (vem && agora >= vem.em) { entra(s.chegou(vem.l, agora)); vem = null; }
    const r = s.quadro(agora); if (r) entra(r); if (!vem) { s.pediu(agora); const l = pontos(a, y); for (const p of l) { p.x += (sorte() - 0.5) * 0.008; p.y += (sorte() - 0.5) * 0.008; } for (const i of [27, 28]) { l[i].y = 1.4; l[i].visibility = 0.1; } vem = { em: agora + demora, l }; }
    const c = le(); saida.push({ t, a: c.agachado, p: c.pulando }); }
  return saida;
}
const ida = (t, t0, d, s) => (t < t0 || t > t0 + 2 * d + s ? 0 : t < t0 + d ? (1 - Math.cos(Math.PI * (t - t0) / d)) / 2 : t < t0 + d + s ? 1 : (1 + Math.cos(Math.PI * (t - t0 - d - s) / d)) / 2);
for (const [nome, perto] of [['CA-152', 0], ['CA-153 (quadril fora da imagem)', 32]]) test(nome + ': agachar e pular com leitura lenta', () => {
  for (const demora of [250, 400]) { let agachou = 0, pulou = 0, trocou = 0; const N = 12;
    for (let i = 0; i < N; i++) { const t0 = 3.5 + i * 0.09;
      const a = joga({ demora, perto, dur: 6, gesto: (t) => [0, 16 * ida(t, t0, 0.3, 0.4)] }), h = a.find((x) => x.t > t0 && x.a); if (h && h.t - t0 <= 0.35) agachou++; trocou += a.some((x) => x.t > 1.5 && x.p) || a.some((x) => x.t > 1.5 && x.t < t0 && x.a) ? 1 : 0;
      const p = joga({ demora, perto, dur: 6, gesto: (t) => [0, 5 * ida(t, t0, 0.15, 0) - 11 * ida(t, t0 + 0.3, 0.2, 0)] }), g = p.find((x) => x.t > t0 && x.p); if (g && g.t - t0 - 0.3 <= 0.35) pulou++; }
    assert.ok(agachou >= 11 && pulou >= 11 && trocou <= 1, JSON.stringify({ demora, agachou, pulou, trocou })); }
  const b = joga({ demora: 400, perto, dur: 14, gesto: (t) => [18 * Math.sin(t * 2.2), 0] }); assert.equal(b.filter((x) => x.t > 1.5 && (x.a || x.p)).length, 0, 'balançar virou gesto');
});
test('CA-154: braço no alto vale de qualquer jeito', () => {
  const ve = (muda) => { const l = pontos(0); Object.assign(l[13], { visibility: 0.9 }); Object.assign(l[14], { visibility: 0.9 }); for (const i of [15, 16]) l[i] = { x: l[i - 2].x, y: l[i - 2].y + 0.15, z: 0, visibility: 0.9 }; muda(l); const o = { pontos: l, t: 1, valido: false, ultimoVisto: 0, dir: 0 }; return leitorDeCorpo(o, { visivel: 0.5 })().braco; }, om = pontos(0)[11].y;
  assert.equal(ve(() => {}), false, 'soltos'); assert.equal(ve((l) => { for (const i of [13, 14, 15, 16]) l[i].y = om + 0.02; }), false, 'abertos');
  assert.equal(ve((l) => { l[15].y = -0.1; l[15].visibility = 0.05; }), true, 'mão fora da imagem'); assert.equal(ve((l) => { l[16].y = om - 0.12; l[16].visibility = 0.3; }), true, 'mal vista');
  assert.equal(ve((l) => { l[14].y = om - 0.05; l[16].visibility = 0; }), true, 'só o cotovelo'); assert.equal(ve((l) => { l[15].y = om - 0.2; l[23].visibility = l[24].visibility = 0.1; }), true, 'sem quadril');
});
test('CA-147, CA-151: no jogo, com leitura de 400 ms, a direção vira logo depois do corpo', async () => {
  const s = await servir(), b = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] }), p = await (await b.newContext({ viewport: { width: 320, height: 200 } })).newPage(); p.setDefaultTimeout(40000);
  await p.addInitScript(() => {
    const W = 320, H = 240, r = Math.PI / 180, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); window.ANG = 0; const cor = Array.from({ length: 150 }, (_, i) => `hsl(${i * 47} 60% ${30 + i * 37 % 50}%)`);
    const pinta = () => { x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = '#6a7078'; x.fillRect(0, 0, W, H); x.translate(160, 184); x.rotate(ANG * r); for (let i = 0; i < 150; i++) { x.fillStyle = cor[i]; x.fillRect(-30 + i % 10 * 6, -92 + Math.floor(i / 10) * 8, 6, 8); } }; setInterval(pinta, 33); pinta();
    navigator.mediaDevices.getUserMedia = async () => c.captureStream(30);
    window.Worker = class { constructor() { setTimeout(() => this.onmessage({ data: { pronta: 'CPU' } }), 10); } terminate() {} postMessage(d) { if (d.bib) return; const l = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, z: 0, visibility: 1 })), co = Math.cos(ANG * r), se = Math.sin(ANG * r), por = (i, u, v) => { l[i].x = (160 + u * co + v * se) / W; l[i].y = (184 + u * se - v * co) / H; }; por(0, 0, 110); por(11, 28, 84); por(12, -28, 84); por(13, 34, 50); por(14, -34, 50); por(15, 34, 20); por(16, -34, 20); por(23, 16, 0); por(24, -16, 0); for (const [i, u] of [[25, 16], [26, -16], [27, 16], [28, -16]]) { l[i].x = (160 + u) / W; l[i].y = i > 26 ? 0.97 : 0.87; } { const k = new OffscreenCanvas(d.imagem.width, d.imagem.height).getContext('2d'); k.drawImage(d.imagem, 0, 0); const y = d.imagem.height * 0.2 | 0; window.CANTO = [...k.getImageData(1, y, 1, 1).data].slice(0, 3); window.MEIO = [...k.getImageData(d.imagem.width / 2 | 0, d.imagem.height * 0.6 | 0, 1, 1).data].slice(0, 3); } d.imagem.close(); setTimeout(() => this.onmessage({ data: { r: { landmarks: [l] }, ms: 390 } }), 400); } };
  });
  await p.goto(`http://localhost:${s.address().port}/FeatureTesting/descida-3d/?nivel=4`); await p.click('#btCorpo'); await p.waitForFunction(() => Descida.J.rodando && Descida.J.contagem <= 0); await p.evaluate(() => { Descida.J.d.semObstaculos = true; });
  // o corpo balança; conta quanto a leitura (espelhada) anda atrás dele
  const v = await p.evaluate(async () => { const v = [], a = performance.now(); await new Promise((ok) => { const f = () => { const t = performance.now() - a; ANG = 18 * Math.sin(t / 1000 * 2.6); if (t > 1500) v.push([ANG, Descida.L.corpo.angCru]); if (t > 9000) ok(); else setTimeout(f, 20); }; f(); }); return { v, passo: 7500 / v.length }; });
  const cor = await p.evaluate(() => [CANTO, MEIO]); await b.close(); s.close(); assert.ok(Math.max(...cor[0]) < 12 && Math.max(...cor[1]) > 30, 'CA-151: ' + JSON.stringify(cor));
  let melhor = [1e9, 0]; for (let k = 0; k * v.passo < 900; k++) { let e = 0; for (let i = k; i < v.v.length; i++) e += Math.abs(v.v[i][1] + v.v[i - k][0]); e /= v.v.length - k; if (e < melhor[0]) melhor = [e, Math.round(k * v.passo)]; }
  if (process.env.VER) console.log('erro e atraso', melhor); assert.ok(melhor[1] <= 250 && melhor[0] < 7, melhor.join(' '));
});
