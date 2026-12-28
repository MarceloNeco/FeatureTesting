import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { servir, chromium } from './util.js';
let s, b, url; const FORA = [], ERROS = [];
before(async () => { s = await servir(); url = `http://localhost:${s.address().port}/FeatureTesting/descida-3d/`; b = await chromium.launch({ args: ['--enable-unsafe-swiftshader', '--use-fake-device-for-media-stream'] }); });
after(async () => { await b.close(); s.close(); });
async function abrir(opcoes = {}, semCamera) {
  const c = await b.newContext({ viewport: { width: 360, height: 740 }, hasTouch: true, ...opcoes }), p = await c.newPage(); p.setDefaultTimeout(15000);
  c.on('request', (r) => { if (!/^(http:\/\/localhost|blob:|data:)/.test(r.url())) FORA.push(r.url()); });
  p.on('pageerror', (e) => ERROS.push(String(e)));
  if (semCamera) await p.addInitScript((n) => { navigator.mediaDevices.getUserMedia = async () => { throw new DOMException('x', n); }; }, semCamera);
  await p.goto(url); return p;
}
const jogar = async (p) => { await p.click('#btDedo'); await p.waitForFunction(() => window.Descida.J.rodando && window.Descida.J.d.dist > 1, null, { timeout: 20000 }); await p.evaluate(() => { Descida.J.d.semObstaculos = true; }); };

test('CA-4 e CA-7: teclado e dedo viram o boneco, e soltar endireita', async () => {
  const p = await abrir(); await jogar(p);
  const tela = () => p.evaluate(() => Descida.naTela());
  await p.keyboard.down('ArrowRight'); await p.waitForFunction(() => Descida.J.d.x > 1); assert.equal(await p.evaluate(() => Descida.J.dir), 1);
  assert.ok((await tela()).boneco > (await tela()).meio, 'na tela também vai para a direita');
  await p.keyboard.up('ArrowRight'); await p.waitForFunction(() => Descida.J.dir === 0);
  await p.mouse.move(30, 400); await p.mouse.down(); await p.waitForFunction(() => Descida.J.d.x < -0.5); await p.mouse.up(); await p.waitForFunction(() => Descida.J.dir === 0);
  assert.ok(await p.evaluate(() => Descida.desenhos()) < 25, 'menos de 25 desenhos por quadro');
  await p.click('#sair'); await p.waitForSelector('#relatorio.on'); const r = JSON.parse(await p.inputValue('#relTexto')); assert.ok(r.descida.quadros > 0); assert.equal(r.ajustes.vel, 14);
  await p.context().close();
});
test('CA-8: câmera negada ou ausente avisa e deixa jogar com o dedo', async () => {
  for (const [n, re] of [['NotAllowedError', /câmera foi negada/], ['NotFoundError', /Não achei câmera/]]) {
    const p = await abrir({}, n); await p.click('#btCorpo'); await p.waitForFunction(() => document.getElementById('erroInicio').textContent);
    assert.match(await p.textContent('#erroInicio'), re); assert.ok(await p.isVisible('#btDedo')); await jogar(p); await p.context().close();
  }
});
test('CA-9: ajuste vale na hora, pausa, fica guardado e volta ao padrão', async () => {
  const p = await abrir(); await jogar(p); await p.click('#btAjustes');
  const a = await p.evaluate(() => Descida.J.d.dist); await p.waitForTimeout(300); assert.equal(await p.evaluate(() => Descida.J.d.dist), a, 'pausado');
  await p.locator('#aj-vel').fill('20'); await p.click('#boneco-sentado'); assert.equal(await p.evaluate(() => Descida.aj.vel), 20);
  await p.click('#btFecharAjustes'); await p.waitForFunction((v) => Descida.J.d.dist > v, a);
  await p.reload(); assert.deepEqual(await p.evaluate(() => [Descida.aj.vel, Descida.aj.boneco]), [20, 'sentado']);
  await jogar(p); await p.click('#btAjustes'); await p.click('#btPadrao'); assert.deepEqual(await p.evaluate(() => [Descida.aj.vel, Descida.aj.boneco]), [14, 'pe']);
  await p.context().close();
});
test('CA-13: sem ver a pessoa pausa; quando volta, segue', async () => {
  const p = await abrir(); await jogar(p);
  await p.evaluate(() => { Descida.J.modo = 'corpo'; Descida.L.corpo.ultimoVisto = performance.now() / 1000 - 6; }); await p.waitForSelector('#aviso.on');
  assert.match(await p.textContent('#aviso'), /Volte para a frente/);
  await p.evaluate(() => { setInterval(() => { Descida.L.corpo.ultimoVisto = performance.now() / 1000; Descida.L.corpo.valido = true; }, 50); }); await p.waitForSelector('#aviso:not(.on)', { state: 'attached' });
  await p.context().close();
});
test('CA-15: na borda o boneco aparece inteiro, e o que já passou não tapa o boneco', async () => {
  for (const viewport of [{ width: 320, height: 720 }, { width: 740, height: 360 }]) for (const boneco of ['pe', 'sentado']) {
    const p = await abrir({ viewport }); await jogar(p); await p.evaluate((b) => { Descida.aj.boneco = b; }, boneco);
    await p.keyboard.down('ArrowLeft'); await p.waitForFunction(() => Descida.J.d.x < -4.5); await p.waitForTimeout(500);
    const r = await p.evaluate(() => Descida.naTela()); assert.ok(r.esquerda > -1 && r.direita < 1 && r.baixo > -1 && r.cima < 1, JSON.stringify([viewport, boneco, r]));
    await p.keyboard.up('ArrowLeft'); await p.evaluate(() => { Descida.J.d.semObstaculos = false; Descida.J.d.livreAte = 1e9; Descida.J.d.dist = 38; });
    for (let i = 0; i < 25; i++) { assert.ok(await p.evaluate(() => Descida.naTela().atras) <= 1.3); await p.waitForTimeout(40); }
    await p.context().close();
  }
});
test('cabe no celular pequeno e deitado: os botões do início aparecem ou rolam', async () => {
  for (const v of [{ width: 320, height: 568 }, { width: 740, height: 360 }]) { const p = await abrir({ viewport: v }); for (const id of ['#btCorpo', '#btMedir', '#btDedo']) { await p.locator(id).scrollIntoViewIfNeeded(); const q = await p.locator(id).boundingBox(); assert.ok(q.x >= 0 && q.x + q.width <= v.width && q.y >= 0 && q.y + q.height <= v.height, id + JSON.stringify([v, q])); } await p.context().close(); }
});
test('CA-11 e CA-12: a leitura separada abre, alimenta a mesma regra, a medição termina e nada sai do site', async () => {
  const p = await abrir({ permissions: ['camera'] });
  await p.evaluate(() => { Descida.SEG_MEDIDA = 1.5; }); await p.click('#btMedir'); await p.waitForSelector('#relatorio.on', { timeout: 55000 });
  const r = JSON.parse(await p.inputValue('#relTexto'));
  for (const k of ['desenho', 'junto', 'junto15', 'separada', 'separadaCPU']) assert.ok(r.medicao[k] && r.medicao[k].quadros > 0, k + JSON.stringify(r));
  for (const k of ['separada', 'separadaCPU']) assert.ok(r.medicao[k].leituras > 0, k + JSON.stringify(r.medicao)); assert.equal(r.medicao.desenho.leituras, 0);
  assert.deepEqual(FORA, []); await p.context().close();
});
test('nenhum erro de página em todos os testes', () => assert.deepEqual(ERROS, []));
