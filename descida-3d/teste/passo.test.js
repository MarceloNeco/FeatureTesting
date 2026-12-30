// No jogo aberto, um passo para o lado sem inclinar move a menina, e a tela do começo fala nele (FICHA-CAMADA-12.md, parte A, CA-195 e CA-196).
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { servir, chromium } from './util.js';
let s, b, url;
before(async () => { s = await servir(); url = `http://localhost:${s.address().port}/FeatureTesting/descida-3d/?nivel=4`; b = await chromium.launch({ args: ['--enable-unsafe-swiftshader', '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] }); });
after(async () => { await b.close(); s.close(); });
async function abrir() { const c = await b.newContext({ viewport: { width: 360, height: 740 }, hasTouch: true, permissions: ['camera'] }), p = await c.newPage(); p.setDefaultTimeout(30000); p.erros = []; p.on('pageerror', (e) => p.erros.push(String(e))); await p.route('**/kids/**', (r) => r.abort()); await p.goto(url); return p; }
/** Uma pessoa em pé feita de números; PASSO a leva de lado na imagem, de tronco reto (para a esquerda da imagem = para a direita dela). */
async function comCorpo(p) {
  await p.click('#btCorpo'); await p.waitForFunction(() => Descida.L.leitorAtual() && document.getElementById('posicao').classList.contains('on'));
  await p.evaluate(() => {
    const l = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, z: 0, visibility: 1 })), por = (i, x, y) => { l[i].x = x; l[i].y = y; }; window.PASSO = 0;
    por(0, 0.5, 0.15); por(11, 0.58, 0.28); por(12, 0.42, 0.28); por(23, 0.55, 0.52); por(24, 0.45, 0.52); por(25, 0.55, 0.7); por(26, 0.45, 0.7); por(27, 0.55, 0.88); por(28, 0.45, 0.88);
    Descida.L.trocarLeitor({ detectForVideo: () => ({ landmarks: [l.map((q) => ({ ...q, x: q.x - window.PASSO }))] }) });
  });
  await p.waitForFunction(() => Descida.J.rodando && !(Descida.J.contagem > 0) && Descida.J.d.dist > 1, null, { timeout: 60000 }); await p.evaluate(() => { Descida.J.d.semObstaculos = true; });
}

test('CA-195: um passo para o lado, sem inclinar, leva a menina para aquele lado', async () => {
  for (const lado of [1, -1]) {
    const p = await abrir(); await comCorpo(p); await p.waitForTimeout(1200);
    const antes = await p.evaluate(() => ({ x: Descida.J.d.x, dir: Descida.J.dir })); assert.ok(Math.abs(antes.dir) < 0.05, 'parada, a direção era ' + antes.dir);
    await p.evaluate((l) => { window.PASSO = 0.12 * l; }, lado);            // 0,12 da largura da imagem: mais de meio tronco desta pessoa
    await p.waitForFunction((l) => Descida.J.dir * l >= 0.5, lado, { timeout: 3000 }); await p.waitForTimeout(700);
    const d = await p.evaluate(() => Descida.J.d.x); assert.ok((d - antes.x) * lado > 0.8, `passo para ${lado > 0 ? 'a direita' : 'a esquerda'}: a menina foi de ${antes.x.toFixed(2)} para ${d.toFixed(2)}`);
    assert.deepEqual(p.erros, []); await p.context().close();
  }
});

test('CA-196: o começo do jogo diz, à vista, que dá para dar um passo para o lado', async () => {
  const p = await abrir(); await p.waitForSelector('#inicio.on'); const t = p.locator('#inicio').getByText(/passo para o lado/i).first(); assert.ok(await t.isVisible());
  const c = await t.boundingBox(); assert.ok(c.y + c.height <= 740 && c.y >= 0, 'o texto ficou fora da tela'); await p.context().close();
});
