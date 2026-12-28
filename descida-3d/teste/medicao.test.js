import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { servir, chromium } from './util.js';
let s, b, url; const FORA = [], ERROS = [];
before(async () => { s = await servir(); url = `http://localhost:${s.address().port}/FeatureTesting/descida-3d/?nivel=4&medir`; b = await chromium.launch({ args: ['--enable-unsafe-swiftshader', '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] }); });
after(async () => { await b.close(); s.close(); });
async function abrir(opcoes = {}, semCamera) {
  const c = await b.newContext({ viewport: { width: 360, height: 740 }, hasTouch: true, ...opcoes }), p = await c.newPage(); p.setDefaultTimeout(15000);
  c.on('request', (r) => { if (!/^(http:\/\/localhost|blob:|data:)/.test(r.url())) FORA.push(r.url()); });
  p.on('pageerror', (e) => ERROS.push(String(e)));
  if (semCamera) await p.addInitScript((n) => { navigator.mediaDevices.getUserMedia = async () => { throw new DOMException('x', n); }; }, semCamera);
  await p.goto(url); return p;
}

test('CA-11 e CA-12: a leitura separada abre, alimenta a mesma regra, a medição termina e nada sai do site', async () => {
  const p = await abrir({ permissions: ['camera'] });
  await p.evaluate(() => { Descida.SEG_MEDIDA = 1.5; }); await p.click('#btMedir'); await p.waitForSelector('#relatorio.on', { timeout: 55000 });
  const r = JSON.parse(await p.inputValue('#relTexto'));
  for (const k of ['desenho', 'junto', 'junto15', 'separada', 'separadaCPU']) assert.ok(r.medicao[k] && r.medicao[k].quadros > 0, k + JSON.stringify(r));
  for (const k of ['separada', 'separadaCPU']) assert.ok(r.medicao[k].leituras > 0, k + JSON.stringify(r.medicao)); assert.equal(r.medicao.desenho.leituras, 0);
  assert.equal((await p.evaluate(() => Descida.leitoresAbertos())).length, 1, 'só o escolhido fica na memória');
  await p.click('#btRelInicio'); assert.equal(await p.evaluate(() => Descida.L.cameraLigada()), false, 'câmera desligada');
  assert.deepEqual(FORA, []); await p.context().close();
});
test('nenhum erro de página em todos os testes', () => assert.deepEqual(ERROS, []));
