// A página de verdade, com câmera falsa e leitor falso: a pessoa inventada levanta o braço 3 vezes, com o punho piscando.
// O relógio da página anda 8 vezes mais rápido para a medição caber em poucos segundos.
import test from 'node:test'; import assert from 'node:assert/strict'; import http from 'node:http'; import { readFile } from 'node:fs/promises'; import { createRequire } from 'node:module';
import { corpoFalso, punhoPerdido } from './corpo.js';
const { chromium } = createRequire(import.meta.url)('playwright');
const PASTA = new URL('../', import.meta.url), TIPO = { html: 'text/html', js: 'text/javascript', mjs: 'text/javascript' };
const LEITOR = `export const FilesetResolver = { forVisionTasks: async () => ({}) };
export const PoseLandmarker = { createFromOptions: async () => ({ detectForVideo: () => ({ landmarks: [window.__corpo()] }) }) };`;
const comeco = ({ baixo, alto, perdido }) => {
  const agora = performance.now.bind(performance), espera = window.setTimeout.bind(window); performance.now = () => agora() * 8; window.setTimeout = (f, ms, ...r) => espera(f, (ms || 0) / 8, ...r);
  const escreve = CanvasRenderingContext2D.prototype.fillText; let desde = 0, n = 0;
  CanvasRenderingContext2D.prototype.fillText = function (s, ...r) { if (!desde && /^(Levante um braço|Incline! Braço)/.test(s)) desde = performance.now(); return escreve.call(this, s, ...r); };
  window.__tiros = 0; const som = AudioContext.prototype.createOscillator; AudioContext.prototype.createOscillator = function () { const o = som.call(this), liga = o.start.bind(o); o.start = () => { if ([200, 300].includes(o.frequency.value)) window.__tiros++; liga(); }; return o; };
  // sobe 1,5 s e desce 1,5 s, três vezes; no alto, uma leitura em cada três perde o punho
  window.__corpo = () => { const t = desde ? (performance.now() - desde) / 1000 : 0, subiu = t > 1 && t < 10 && (t - 1) % 3 < 1.5; return !subiu ? baixo : ++n % 3 === 2 ? perdido : alto; };
};
const aberta = async (fazer) => {
  const s = http.createServer(async (q, r) => { let p = q.url.split('?')[0]; if (p.endsWith('vision_bundle.mjs')) { r.writeHead(200, { 'content-type': 'text/javascript' }); r.end(LEITOR); return; } p = p.replace('/camtv-inclina/', '') || 'index.html'; try { const b = await readFile(new URL(p, PASTA)); r.writeHead(200, { 'content-type': TIPO[p.split('.').pop()] || 'text/plain' }); r.end(b); } catch (e) { r.writeHead(404); r.end(); } });
  await new Promise((ok) => s.listen(0, ok));
  const b = await chromium.launch({ args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] });
  try {
    const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, permissions: ['camera'], timezoneId: 'America/Sao_Paulo' })).newPage(), erros = []; p.on('pageerror', (e) => erros.push(String(e)));
    await p.addInitScript(comeco, { baixo: corpoFalso(), alto: corpoFalso(-0.8, 0.8), perdido: punhoPerdido(corpoFalso(-0.8, 0.8), 16) });
    await p.goto('http://localhost:' + s.address().port + '/camtv-inclina/'); await fazer(p); assert.deepEqual(erros, []);
  } finally { await b.close(); s.close(); }
};
test('CA-7: na medição, 3 braços levantados com o punho piscando dão "3 de 5"', { timeout: 60000 }, () => aberta(async (p) => {
  await p.click('#btMedir'); await p.waitForFunction(() => window.InclinaRel, null, { timeout: 45000 }); const rel = await p.evaluate(() => window.InclinaRel);
  assert.equal(rel.braco.contados, 3); assert.match(await p.innerText('#relTabela'), /Braços para cima contados\s+3 de 5/);
}));
test('CA-8: no jogo, os mesmos 3 braços disparam 3 vezes (o apito do tiro: 200 ou 300)', { timeout: 60000 }, () => aberta(async (p) => {
  await p.click('#btCorpo'); await p.waitForSelector('#fim.on', { timeout: 45000 }); assert.equal(await p.evaluate(() => window.__tiros), 3);
}));
