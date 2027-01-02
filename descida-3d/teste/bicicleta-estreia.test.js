// A bicicleta, fatia 4 (FICHA-CAMADA-11.md): a estreia (a quarta escolha para todos) e os sons. As poças, a marca do pneu e as folhas estão em bicicleta-chao.test.js.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync, readdirSync, statSync } from 'node:fs'; import { createHash } from 'node:crypto'; import { servir, chromium } from './util.js';
let S, B; const ERROS = [], SONS = new URL('../sons/', import.meta.url);
test.before(async () => { S = await servir(); B = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] }); }); test.after(async () => { await B.close(); S.close(); });
async function abrir({ busca = 'nivel=4', antes, ...o } = {}) { const c = await B.newContext({ viewport: { width: 360, height: 740 }, ...o }), p = await c.newPage(); p.setDefaultTimeout(40000); p.on('pageerror', (e) => ERROS.push(String(e))); await p.route('**/kids/**', (r) => r.abort()); if (antes) await antes(p); await p.goto(`http://localhost:${S.address().port}/FeatureTesting/descida-3d/?${busca}`); return p; }
const comeca = async (p) => { await p.click('#btDedo'); await p.waitForFunction(() => Descida.J.rodando && !(Descida.J.contagem > 0) && Descida.J.d.dist > 1); };
const QUATRO = ['sitio', 'neve', 'skate', 'bicicleta'];

test('CA-190: sem nada no endereço, a bicicleta é a quarta escolha nas duas telas, troca a capa, a coisa e o recorde, e fica guardada', async () => {
  const p = await abrir(); for (const onde of ['#cenarios', '#cenariosTV']) { assert.deepEqual(await p.$$eval(onde + ' button', (l) => l.map((b) => b.dataset.cenario)), QUATRO); assert.match(await p.textContent(onde + ' [data-cenario=bicicleta]'), /^🚲\s*Bicicleta na trilha$/); }
  const olha = () => p.evaluate(() => [document.querySelector('#cenarios [aria-pressed=true]').dataset.cenario, getComputedStyle(document.getElementById('inicio')).backgroundImage.match(/(\w+)\/capa/)[1], document.getElementById('coisa').textContent, document.getElementById('recordes').textContent]);
  await p.evaluate(() => { localStorage.setItem('descida3d-recorde', '{"dedo":1230}'); localStorage.setItem('descida3d-recorde-bicicleta', '{"dedo":4560}'); }); await p.reload(); await p.click('#cenarios [data-cenario=bicicleta]');
  assert.deepEqual(await olha(), ['bicicleta', 'bicicleta', 'uma bola de lama', '👆 4.560']); await p.reload(); assert.equal((await olha())[0], 'bicicleta', 'quem guardou a bicicleta volta nela'); await p.context().close();
});
test('CA-190: o endereço antigo, com ?bicicleta, abre igual, sem botão repetido', async () => {
  const p = await abrir({ busca: 'bicicleta&nivel=4' }); for (const onde of ['#cenarios', '#cenariosTV']) assert.deepEqual(await p.$$eval(onde + ' button', (l) => l.map((b) => b.dataset.cenario)), QUATRO); await p.context().close();
});
test('CA-191: os quatro botões cabem em duas linhas de dois, inteiros, do celular estreito à TV', async () => {
  for (const v of [{ width: 320, height: 568 }, { width: 360, height: 740 }, { width: 740, height: 360 }, { width: 1280, height: 720 }]) {
    const p = await abrir({ viewport: v }), nome = v.width + ' x ' + v.height;
    const q = await p.evaluate(() => [...document.querySelectorAll('#cenarios button')].map((b) => { const r = b.getBoundingClientRect(), t = document.createRange(); t.selectNodeContents(b); const linhas = new Set([...t.getClientRects()].map((x) => Math.round(x.top / 6))).size; return { x: r.left, y: r.top + scrollY, w: r.width, h: r.height, linhas, cortado: b.scrollWidth > b.clientWidth + 1 }; }));
    assert.equal(q.length, 4, nome); for (const b of q) { assert.ok(b.x >= 0 && b.x + b.w <= v.width, `${nome}: botão fora da tela (${b.x.toFixed(0)} a ${(b.x + b.w).toFixed(0)})`); assert.ok(b.h >= 40, `${nome}: botão com ${b.h.toFixed(0)} pontos de altura`); assert.equal(b.linhas, 1, nome + ': o nome quebrou em duas linhas'); assert.ok(!b.cortado, nome + ': nome cortado'); }
    assert.ok(Math.abs(q[0].y - q[1].y) < 2 && Math.abs(q[2].y - q[3].y) < 2 && q[2].y >= q[0].y + q[0].h, nome + ': duas linhas de dois: ' + q.map((b) => b.y.toFixed(0))); assert.ok(q[1].x >= q[0].x + q[0].w && q[3].x >= q[2].x + q[2].w, nome + ': um botão por cima do outro');
    assert.ok(Math.abs(q[0].w - q[1].w) < 2 && Math.abs(q[0].w - q[2].w) < 2 && Math.abs(q[0].w - q[3].w) < 2, nome + ': os quatro do mesmo tamanho: ' + q.map((b) => b.w.toFixed(0)));
    for (const id of ['btCorpo', 'btDedo']) assert.ok(await p.evaluate((id) => { const b = document.getElementById(id); b.scrollIntoView({ block: 'center' }); const r = b.getBoundingClientRect(); return r.height > 20 && r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth; }, id), nome + ': o botão ' + id + ' não aparece nem rolando');
    assert.deepEqual(await p.evaluate(() => { const g = (id) => getComputedStyle(document.getElementById(id)); return [g('cenariosTV').flexWrap, g('cenariosTV').display]; }), await p.evaluate(() => { const g = (id) => getComputedStyle(document.getElementById(id)); return [g('cenarios').flexWrap, g('cenarios').display]; }), 'os dois grupos têm o mesmo arranjo'); await p.context().close();
  }
});
test('CA-202: na tela do controle da TV os quatro botões também cabem, em duas linhas de dois', async () => {
  for (const v of [{ width: 320, height: 568 }, { width: 740, height: 360 }]) {
    const p = await abrir({ viewport: v }), nome = 'controle em ' + v.width + ' x ' + v.height; await p.evaluate(() => { for (const t of document.querySelectorAll('.tela')) t.classList.toggle('on', t.id === 'controle'); });
    const q = await p.evaluate(() => [...document.querySelectorAll('#cenariosTV button')].map((b) => { b.scrollIntoView({ block: 'center' }); const r = b.getBoundingClientRect(), t = document.createRange(); t.selectNodeContents(b); return { x: r.left, y: r.top + document.getElementById('controle').scrollTop, w: r.width, h: r.height, linhas: new Set([...t.getClientRects()].map((x) => Math.round(x.top / 6))).size, cortado: b.scrollWidth > b.clientWidth + 1 }; }));
    assert.equal(q.length, 4, nome); for (const b of q) { assert.ok(b.w > 60 && b.x >= 0 && b.x + b.w <= v.width, `${nome}: botão fora da tela (${b.x.toFixed(0)} a ${(b.x + b.w).toFixed(0)})`); assert.ok(b.h >= 40, `${nome}: botão com ${b.h.toFixed(0)} pontos de altura`); assert.equal(b.linhas, 1, nome + ': o nome quebrou em duas linhas'); assert.ok(!b.cortado, nome + ': nome cortado'); }
    assert.ok(Math.abs(q[0].y - q[1].y) < 2 && Math.abs(q[2].y - q[3].y) < 2 && q[2].y >= q[0].y + q[0].h && q[1].x >= q[0].x + q[0].w && q[3].x >= q[2].x + q[2].w, nome + ': duas linhas de dois: ' + JSON.stringify(q.map((b) => [Math.round(b.x), Math.round(b.y)]))); await p.context().close();
  }
});
test('CA-193: os sons novos existem, o laço emenda, a pasta cabe e os sons de sempre são os mesmos', () => {
  const l = JSON.parse(readFileSync(new URL('sons.json', SONS))).sons; assert.ok(l.terra && l.terra.laco === true && l.lama && !l.lama.laco, 'terra é laço e lama não');
  for (const id of ['terra', 'lama']) for (const a of l[id].arquivos) assert.ok(statSync(new URL(a, SONS)).size > 4000, a);
  const peso = readdirSync(SONS).reduce((a, f) => a + statSync(new URL(f, SONS)).size, 0); assert.ok(peso <= 900 * 1024, 'a pasta sons pesa ' + Math.round(peso / 1024) + ' KB');
  const antes = JSON.parse(readFileSync(new URL('sons-de-sempre.json', import.meta.url))); for (const [f, h] of Object.entries(antes)) assert.equal(createHash('sha256').update(readFileSync(new URL(f, SONS))).digest('hex').slice(0, 20), h, f + ' mudou');
  for (const id of Object.keys(l)) if (!['terra', 'lama'].includes(id)) for (const a of l[id].arquivos) assert.ok(antes[a], 'som de sempre fora da lista: ' + a);
  // o laço: o salto do fim para o começo não é maior que os passos de dentro do som
  const w = readFileSync(new URL(l.terra.arquivos[0], SONS)); assert.equal(w.toString('latin1', 0, 4), 'RIFF'); const em = w.indexOf(Buffer.from('data')) + 8, n = (w.length - em) >> 1, x = (i) => w.readInt16LE(em + 2 * i), passos = []; for (let i = 1; i < n; i++) passos.push(Math.abs(x(i) - x(i - 1))); passos.sort((a, b) => a - b);
  assert.ok(n > 40000, 'o laço tem uns segundos'); assert.ok(Math.abs(x(0) - x(n - 1)) <= passos[Math.floor(passos.length * 0.99)], `estalo na emenda: ${Math.abs(x(0) - x(n - 1))}, e os passos de dentro vão até ${passos[Math.floor(passos.length * 0.99)]}`);
});
test('CA-194: no chão toca terra, na praia asfalto, no ar vento, e a bola de lama que acerta faz ouvir lama', async () => {
  const p = await abrir(); await p.click('#cenarios [data-cenario=bicicleta]'); await comeca(p); await p.evaluate(() => { Descida.J.d.semObstaculos = true; }); const lacos = (q) => p.waitForFunction((q) => Descida.som().lacos.join() === q, q).catch(async () => assert.fail(`esperava o laço ${q}, e toca ${await p.evaluate(() => Descida.som().lacos.join())}`));
  await lacos('terra'); await p.keyboard.press('ArrowUp'); await lacos('vento'); await lacos('terra');
  // o tempo que volta começa a descida no primeiro lugar, e o que pula para a frente sem fronteira marcada cai no lugar daquela hora
  for (const [t, q, onde] of [[20, 'terra', 'floresta'], [35, 'terra', 'roca'], [47, 'asfalto', 'praia']]) { await p.evaluate(() => { Descida.J.d.t = 0.01; }); await p.waitForFunction(() => Descida.J.d.t > 0.05); await p.evaluate((t) => { Descida.J.d.t = t; }, t); await p.waitForFunction((onde) => Descida.enfeites().lugar.agora === onde, onde); await lacos(q); }
  await p.evaluate(() => { Descida.J.d.t = 2; }); await lacos('terra'); await p.context().close();
  const q = await abrir(); await q.click('#cenarios [data-cenario=bicicleta]'); await comeca(q); await q.evaluate(() => { window.OUVI = []; Descida.escuta((x) => OUVI.push(x)); const d = Descida.J.d; for (let i = 3; ; i++) { const f = Descida.fileira(i); if (f.tipo === 'desvio' && !f.muro && f.itens.length) { d.dist = f.z - 20; d.proxima = i; d.x = f.itens[0].x; break; } } });
  await q.click('#btJoga'); await q.waitForFunction(() => Descida.J.d.quebras.length === 1); const ouvi = await q.evaluate(() => OUVI); assert.ok(ouvi.includes('lama'), 'ouvi ' + ouvi); assert.ok(!ouvi.includes('agua'), 'a bicicleta não toca o som de água do skate'); await q.context().close();
});
test('CA-194: o cenário diz os sons dele, e nenhum outro usa os da bicicleta', async () => {
  const { TEMAS } = await import('../temas.js'); assert.equal(TEMAS.bicicleta.chao, 'terra'); assert.equal(TEMAS.bicicleta.macio, 'lama'); assert.deepEqual(TEMAS.bicicleta.lugares.map((l) => l.som || TEMAS.bicicleta.chao), ['terra', 'terra', 'terra', 'asfalto']);
  for (const k of ['sitio', 'neve', 'skate']) assert.ok(!['terra', 'lama'].includes(TEMAS[k].chao) && !['terra', 'lama'].includes(TEMAS[k].macio), k); assert.ok(!TEMAS.bicicleta.escondido, 'a bicicleta não é mais escondida');
});
test('nenhum erro de página na estreia', () => assert.deepEqual(ERROS, []));
