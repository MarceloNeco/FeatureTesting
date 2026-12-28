// Camada 8: o acabamento da neve. Ficha: FICHA-CAMADA-8.md
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs'; import { execFileSync } from 'node:child_process'; import { tmpdir } from 'node:os';
import { servir, chromium } from './util.js';
let S, B; const ERROS = [];
test.before(async () => { S = await servir(); B = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] }); }); test.after(async () => { await B.close(); S.close(); });
async function abrir(cenario, nivel, antes) {
  const c = await B.newContext({ viewport: { width: 360, height: 640 } }), p = await c.newPage(), pedidos = []; p.setDefaultTimeout(40000); p.on('pageerror', (e) => ERROS.push(String(e))); p.on('console', (m) => { if (m.type() === 'error' && /THREE|shader|WebGL/i.test(m.text())) ERROS.push(m.text().slice(0, 300)); }); p.on('request', (r) => pedidos.push(r.url())); await p.route('**/kids/**', (r) => r.abort());
  if (antes) await p.addInitScript(antes); await p.addInitScript((q) => localStorage.setItem('descida3d-cenario', JSON.stringify(q)), cenario); await p.goto(`http://localhost:${S.address().port}/FeatureTesting/descida-3d/?nivel=${nivel}`); await p.click('#btDedo'); await p.waitForFunction(() => Descida.J.rodando && !(Descida.J.contagem > 0) && Descida.J.d.dist > 0.3); await p.evaluate(() => { Descida.J.d.semObstaculos = true; }); return { p, pedidos };
}
/** Pedaço da foto da tela, em números de 0 a 1: claridade média, quanto é branco estourado e quanto varia. */
async function mede(p, area) {
  const f = mkdtempSync(tmpdir() + '/v-') + '/f.png'; writeFileSync(f, await p.screenshot({ clip: area }));
  return JSON.parse(execFileSync('python3', ['-c', 'import sys,json\nfrom PIL import Image,ImageStat\ni=Image.open(sys.argv[1]).convert("RGB"); d=list(i.convert("L").getdata()); s=ImageStat.Stat(i)\nprint(json.dumps({"media":sum(d)/len(d)/255,"branco":sum(1 for v in i.getdata() if min(v)>=254)/len(d),"varia":max(s.stddev)/255}))', f]));
}
const PISTA = { x: 20, y: 380, width: 90, height: 120 };
test('CA-96: a menina tem cor e relevo da escultura e não está do avesso', async () => {
  const b = readFileSync(new URL('../neve/modelos.bin', import.meta.url)), n = b.readUInt32LE(0), c = JSON.parse(b.subarray(4, 4 + n)).menina, q = 4 + n; assert.ok(c.uv != null && c.i / 3 < 16000, 'modelo leve com imagem');
  const P = (i) => [0, 1, 2].map((j) => b.readInt16LE(q + c.pos + i * 6 + j * 2) / 32767 * c.escala); let v = 0; for (let t = 0; t < c.i; t += 3) { const [x, y, z] = [0, 1, 2].map((k) => P(b.readUInt16LE(q + c.idx + (t + k) * 2))); v += x[0] * (y[1] * z[2] - y[2] * z[1]) - x[1] * (y[0] * z[2] - y[2] * z[0]) + x[2] * (y[0] * z[1] - y[1] * z[0]); }
  assert.ok(v / 6 > 0.05, 'volume ' + v / 6); const { p } = await abrir('neve', 3); assert.equal((await p.evaluate(() => Descida.enfeites())).relevo, true); await p.context().close();
});
test('CA-98 e CA-101: com e sem o tratamento a neve fica clara, sem estourar, e o aparelho lento desliga', async () => {
  const { p } = await abrir('neve', 2);
  for (const [nivel, liga] of [[2, true], [3, false], [4, false], [2, true]]) {
    assert.equal(await p.evaluate(async (k) => { Descida.J.rodando = false; Descida.nitidez(k); Descida.pinta(1 / 60); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); return Descida.enfeites().filme; }, nivel), liga, 'nível ' + nivel); await p.waitForTimeout(300); const m = await mede(p, PISTA);
    assert.ok(m.media > 0.6 && m.media < 0.97 && m.branco < 0.05 && m.varia > 0.004, `nível ${nivel}: ${JSON.stringify(m)}`);
  } await p.context().close();
});
test('CA-98: aparelho fraco, ou placa de vídeo sem o recurso, já começa sem o tratamento e com a neve clara', async () => {
  for (const antes of [() => localStorage.setItem('motor.modoLeve', '1'), () => { const f = WebGL2RenderingContext.prototype.getExtension; WebGL2RenderingContext.prototype.getExtension = function (n) { return /color_buffer/.test(n) ? null : f.call(this, n); }; }]) {
    const { p } = await abrir('neve', 2, antes); assert.equal(await p.evaluate(async () => { Descida.J.rodando = false; Descida.nitidez(1); Descida.pinta(1 / 60); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); return Descida.enfeites().filme; }), false); const m = await mede(p, PISTA); assert.ok(m.media > 0.6 && m.media < 0.97 && m.branco < 0.05, JSON.stringify(m)); await p.context().close();
  }
});
test('CA-99: no sítio nada do acabamento é baixado nem ligado', async () => { const { p, pedidos } = await abrir('sitio', 3); assert.deepEqual(pedidos.filter((u) => /menina-(cor|relevo)/.test(u)), []); const e = await p.evaluate(() => Descida.enfeites()); assert.deepEqual([e.filme, e.relevo], [false, false]); await p.context().close(); });
test('CA-100: nenhuma árvore dentro da pista nem no caminho das cadeirinhas, com mata dos dois lados', async () => {
  const { p } = await abrir('neve', 3); const lados = [0, 0];
  for (const larg of [7, 10, 14]) { await p.evaluate((l) => { Descida.aj.largura = l; }, larg); for (let m = 50; m <= 600; m += 110) { for (const [x] of await p.evaluate((x) => { Descida.J.d.dist = x; Descida.nitidez(3); Descida.pinta(1 / 60); return Descida.enfeites().arvores; }, m)) { lados[x < 0 ? 0 : 1]++; assert.ok(Math.abs(x) > larg / 2 + 4, `pista ${larg}: árvore a ${x}`); assert.ok(x > 0 || Math.abs(-x - larg / 2 - 12.5) >= 4.75, `pista ${larg}: no caminho das cadeirinhas, ${x}`); } } }
  assert.ok(Math.min(...lados) > 300, 'mata dos dois lados ' + lados); await p.context().close();
});
test('nenhum erro de desenho', () => assert.deepEqual(ERROS, []));
