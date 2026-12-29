// Aparelho sem WebGL 2 (FICHA-CAMADA-10.md, RN-107 e RN-108).
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { servir, chromium } from './util.js';
let s, b, url;
before(async () => { s = await servir(); url = `http://localhost:${s.address().port}/FeatureTesting/descida-3d/`; b = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] }); });
after(async () => { await b.close(); s.close(); });
const SEM = (quais) => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (q, ...o) { return quais.includes(q) ? null : g.call(this, q, ...o); }; };
async function abre(busca, quais) { const p = await (await b.newContext({ viewport: { width: 480, height: 270 } })).newPage(); p.setDefaultTimeout(30000); p.ruins = []; p.on('pageerror', (e) => p.ruins.push(String(e))); p.on('console', (m) => { if (m.type() === 'error' || /Shader Error/.test(m.text())) p.ruins.push(m.text().slice(0, 300)); }); await p.addInitScript(SEM, quais); await p.goto(url + busca); return p; }
for (const cenario of ['sitio', 'neve', 'skate']) test('CA-158: sem WebGL 2, a descida roda (' + cenario + ')', async () => {
  const p = await abre('?nivel=3', ['webgl2']); await p.click(`#cenarios button[data-cenario=${cenario}]`); await p.click('#btDedo'); await p.waitForFunction(() => Descida.J.rodando && Descida.J.contagem <= 0);
  const r = await p.evaluate(async () => { const a = Descida.J.d.dist; await new Promise((ok) => setTimeout(ok, 1500)); const gl = document.getElementById('mundo').getContext('webgl'); return { andou: Descida.J.d.dist - a, desenhos: Descida.desenhos(), um: !!gl && !(typeof WebGL2RenderingContext !== 'undefined' && gl instanceof WebGL2RenderingContext), menina: Descida.naTela() }; });
  assert.ok(r.um, 'tinha que estar no WebGL 1'); assert.ok(r.andou > 3 && r.desenhos > 10, JSON.stringify(r)); assert.ok(r.menina, 'a menina tem que estar na tela: ' + JSON.stringify(r.menina)); assert.deepEqual(p.ruins.filter((x) => !/could not be created|Failed to create a WebGL2/.test(x)), []); await p.context().close();
});
test('CA-159: a cópia sem WebGL 2 é o three r158 e serve no Chromium 79', () => {
  const ler = (f) => readFileSync(new URL('../semwebgl2/' + f, import.meta.url), 'utf8');
  assert.match(ler('libs/three.module.js'), /="158"/); assert.match(ler('libs/LICENSE-three.txt'), /MIT/);
  for (const f of ['libs/three.module.js', 'libs/three-addons/controls/OrbitControls.js', 'modulos/cena3d/index.js', 'modulos/nucleo/index.js', 'motor.js']) assert.doesNotMatch(ler(f), /[\w)\]]\?\.[a-zA-Z_$([]|\w\s*\?\?\s*\w|static\{|\|\|=/, f);
});
test('CA-160: a TV sem 3D nenhum avisa na tela das letras', async () => {
  const p = await abre('?tv=sim', ['webgl2', 'webgl', 'experimental-webgl']); await p.waitForFunction(() => /não (consegue|desenha)/i.test(document.getElementById('salaTexto').textContent)); await p.context().close();
});
