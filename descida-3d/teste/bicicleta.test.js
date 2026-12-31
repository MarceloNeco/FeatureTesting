// A bicicleta, fatia 1 (FICHA-CAMADA-11.md): a escolha escondida, o que é baixado, a bola de lama e o recorde. As poses estão em bicicleta-pose.test.js e as peças em bicicleta-pecas.test.js.
import test from 'node:test'; import assert from 'node:assert/strict'; import { servir, chromium } from './util.js';
let S, B; const ERROS = [];
test.before(async () => { S = await servir(); B = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] }); }); test.after(async () => { await B.close(); S.close(); });
async function abrir({ nivel = 4, antes, com = true, ...o } = {}) { const c = await B.newContext({ viewport: { width: 360, height: 740 }, ...o }), p = await c.newPage(); p.setDefaultTimeout(40000); p.on('pageerror', (e) => ERROS.push(String(e))); await p.route('**/kids/**', (r) => r.abort()); if (antes) await antes(p); await p.goto(`http://localhost:${S.address().port}/FeatureTesting/descida-3d/?${com ? 'bicicleta&' : ''}nivel=${nivel}`); return p; }
const comeca = async (p) => { await p.click('#btDedo'); await p.waitForFunction(() => Descida.J.rodando && !(Descida.J.contagem > 0) && Descida.J.d.dist > 1); };
const bici = async (o) => { const p = await abrir(o); await p.click('#cenarios [data-cenario=bicicleta]'); return p; };
const figurinha = /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}]/u;   // qualquer figurinha: a TV antiga não tem a de lama

test('RN-116: até a estreia, a bicicleta só existe com ?bicicleta no endereço', async () => {
  const p = await abrir({ com: false, antes: (q) => q.addInitScript(() => localStorage.setItem('descida3d-cenario', '"bicicleta"')) });
  for (const onde of ['#cenarios', '#cenariosTV']) assert.deepEqual(await p.$$eval(onde + ' button', (l) => l.map((b) => b.dataset.cenario)), ['sitio', 'neve', 'skate']);
  assert.equal(await p.evaluate(() => document.body.dataset.cenario), 'sitio', 'quem guardou a bicicleta e abre sem o endereço de teste cai no sítio'); await p.context().close();
});
test('RN-116: com o endereço de teste, a quarta escolha existe nas duas telas e troca a capa, a coisa e o recorde', async () => {
  const p = await abrir(); for (const onde of ['#cenarios', '#cenariosTV']) { assert.deepEqual(await p.$$eval(onde + ' button', (l) => l.map((b) => b.dataset.cenario)), ['sitio', 'neve', 'skate', 'bicicleta']); assert.match(await p.textContent(onde + ' [data-cenario=bicicleta]'), /🚲\s*Bicicleta na trilha/); }
  const olha = () => p.evaluate(() => [document.querySelector('#cenarios [aria-pressed=true]').dataset.cenario, getComputedStyle(document.getElementById('inicio')).backgroundImage.match(/(\w+)\/capa/)[1], document.getElementById('coisa').textContent, document.getElementById('recordes').textContent]);
  await p.evaluate(() => { localStorage.setItem('descida3d-recorde', '{"dedo":1230}'); localStorage.setItem('descida3d-recorde-bicicleta', '{"dedo":4560}'); }); await p.reload(); await p.click('#cenarios [data-cenario=bicicleta]');
  assert.deepEqual(await olha(), ['bicicleta', 'bicicleta', 'uma bola de lama', '👆 4.560']); await p.reload(); assert.equal((await olha())[0], 'bicicleta'); await p.context().close();
});
test('CA-178: com a bicicleta, nada do sítio, da neve nem do skate é baixado, e o contrário também', async () => {
  for (const [um, outros] of [['bicicleta', ['sitio', 'neve', 'skate']], ['skate', ['bicicleta']], ['sitio', ['bicicleta']], ['neve', ['bicicleta']]]) { const l = [], p = await abrir({ antes: (q) => q.addInitScript((c) => localStorage.setItem('descida3d-cenario', JSON.stringify(c)), um) }); p.on('request', (r) => l.push(r.url())); await p.reload(); await comeca(p); assert.ok(l.some((u) => u.includes(`/${um}/modelos.bin`)), um); for (const o of outros) assert.deepEqual(l.filter((u) => u.includes(`/${o}/`)), [], `${um} baixou coisa de ${o}`); await p.context().close(); }
});
test('CA-179: de bicicleta se joga bola de lama, e o botão mostra o desenho dela, sem figurinha', async () => {
  const p = await bici(); await comeca(p);
  const botao = () => p.evaluate(() => { const b = document.getElementById('btJoga'), d = b.querySelector('.lama'), r = d && d.getBoundingClientRect(), e = d && getComputedStyle(d), cor = e && (e.backgroundImage + e.backgroundColor).match(/rgba?\((\d+), (\d+), (\d+)/); return { texto: b.textContent.trim(), larg: r ? r.width : 0, alt: r ? r.height : 0, redondo: e ? parseFloat(e.borderTopLeftRadius) : 0, cor: cor ? cor.slice(1).map(Number) : null, dentro: !!r && r.left >= b.getBoundingClientRect().left && r.right <= b.getBoundingClientRect().right }; });
  let b = await botao(); assert.equal(b.texto, '5'); assert.ok(!figurinha.test(await p.textContent('#btJoga')), 'o botão não usa figurinha');
  assert.ok(b.larg >= 24 && Math.abs(b.larg - b.alt) < 2 && b.redondo > 0 && b.dentro, 'a bola aparece redonda, dentro do botão: ' + JSON.stringify(b)); assert.ok(b.cor && b.cor[0] > b.cor[1] && b.cor[1] > b.cor[2] && b.cor[0] < 200, 'cor de lama: ' + b.cor);
  await p.evaluate(() => { window.OUVI = []; Descida.escuta((x) => OUVI.push(x)); const d = Descida.J.d; for (let i = 3; ; i++) { const f = Descida.fileira(i); if (f.tipo === 'desvio' && !f.muro && f.itens.length) { d.dist = f.z - 20; d.proxima = i; d.x = f.itens[0].x; break; } } });
  await p.click('#btJoga'); await p.waitForFunction(() => Descida.J.d.quebras.length === 1); b = await botao(); assert.equal(b.texto, '4'); assert.ok(b.larg >= 24, 'o desenho continua depois de jogar'); await p.context().close();
});
test('CA-179: o aviso de como jogar mostra o mesmo desenho, sem figurinha de outra coisa', async () => {
  const p = await bici(); await comeca(p); await p.waitForFunction(() => document.getElementById('aviso').classList.contains('on') && /ATIRAR/.test(document.getElementById('aviso').textContent));
  const a = await p.evaluate(() => { const e = document.getElementById('aviso'), d = e.querySelector('.lama'), r = d && d.getBoundingClientRect(); return { texto: e.textContent, larg: r ? r.width : 0, html: e.innerHTML }; });
  assert.match(a.texto, /^(TOQUE N[AO]\s+PARA ATIRAR!|APERTE X PARA ATIRAR\s*!)$/); assert.ok(a.larg >= 16, 'o desenho da bola está no aviso: ' + a.html); assert.ok(!/[🍅❄🎈🟤]/u.test(a.texto));
  await p.evaluate(() => { Descida.J.d.t = 20; }); await p.waitForFunction(() => !document.getElementById('aviso').classList.contains('on')); assert.equal(await p.evaluate(() => document.getElementById('aviso').innerHTML), '', 'o aviso some inteiro'); await p.context().close();
});
test('CA-179: nos outros cenários o botão e o aviso continuam com a figurinha', async () => {
  const p = await abrir(); await p.click('#cenarios [data-cenario=skate]'); await comeca(p); assert.match(await p.textContent('#btJoga'), /🎈\s*5/); assert.equal(await p.$('#btJoga .lama'), null); assert.equal(await p.$('#aviso .lama'), null); await p.context().close();
});
test('CA-181: o recorde da bicicleta não mexe nos outros três', async () => {
  const p = await bici(); await p.evaluate(() => { localStorage.setItem('descida3d-recorde', '{"dedo":50}'); localStorage.setItem('descida3d-recorde-neve', '{"dedo":60}'); localStorage.setItem('descida3d-recorde-skate', '{"dedo":70}'); }); await comeca(p); await p.evaluate(() => { Descida.J.d.pontos = 777; Descida.J.d.t = 59.9; }); await p.waitForSelector('#fim.on');
  assert.deepEqual(await p.evaluate(() => [localStorage.getItem('descida3d-recorde'), localStorage.getItem('descida3d-recorde-neve'), localStorage.getItem('descida3d-recorde-skate'), JSON.parse(localStorage.getItem('descida3d-recorde-bicicleta')).dedo >= 777]), ['{"dedo":50}', '{"dedo":60}', '{"dedo":70}', true]); await p.context().close();
});
test('RN-123: até ter música própria, a bicicleta abre com uma do catálogo, nunca com a de outro cenário, mesmo quando a do catálogo não chega', async () => {
  const p = await abrir(); await p.click('#cenarios [data-cenario=neve]'); await comeca(p); assert.equal(await p.evaluate(() => Descida.som().musica), 'Avalanche'); await p.click('#sair'); await p.click('#cenarios [data-cenario=bicicleta]');
  // aqui o acervo (kids) não responde: cada começo sorteia outra música, que falha e chama a seguinte. Em nenhuma das vezes pode cair na de outro cenário
  for (let i = 0; i < 6; i++) { await comeca(p); await p.waitForTimeout(700); assert.ok(!['Avalanche', 'Ladeira Abaixo'].includes(await p.evaluate(() => Descida.som().musica)), 'tocou a música de outro cenário, na vez ' + i); await p.click('#sair'); }
  await p.context().close();
});
test('RN-122 e RN-124: na chapada há paredões dos dois lados da trilha, a roda levanta poeira e não há pipas no céu', async () => {
  const p = await bici({ viewport: { width: 960, height: 540 } }); await comeca(p);
  const olha = (dist) => p.evaluate(async (dist) => { const d = Descida.J.d; Descida.J.rodando = false; d.dist = dist; d.x = 0; d.vx = 0; d.vel = 14; d.noAr = false; for (let i = 0; i < 12; i++) Descida.pinta(0.03); return Descida.enfeites(); }, dist);
  const lados = [0, 0]; let poeira = 0; for (const dist of [120, 260, 400, 540]) { const e = await olha(dist); assert.equal(e.pipas, 0, 'pipas no céu da chapada'); assert.ok(e.paredoes && e.paredoes.length === 2, 'a cena conta os paredões de cada lado: ' + JSON.stringify(e.paredoes)); lados[0] += e.paredoes[0]; lados[1] += e.paredoes[1]; poeira += e.poeira; }
  assert.ok(lados[0] >= 4 && lados[1] >= 4, 'paredões à esquerda e à direita nos quatro trechos: ' + lados); assert.ok(poeira >= 8, 'poeira atrás da roda em linha reta: ' + poeira);
  assert.deepEqual(await p.evaluate(() => Descida.semCurva()), [], 'os paredões entortam com a pista'); assert.ok(await p.evaluate(() => Descida.desenhos()) <= 40); await p.context().close();
});
test('RN-122: nos outros cenários nada disso muda (sem paredão, e a poeira só sai na curva)', async () => {
  const p = await abrir(); await p.click('#cenarios [data-cenario=sitio]'); await comeca(p);
  const e = await p.evaluate(async () => { const d = Descida.J.d; Descida.J.rodando = false; d.dist = 260; d.x = 0; d.vx = 0; d.vel = 14; d.noAr = false; for (let i = 0; i < 12; i++) Descida.pinta(0.03); return Descida.enfeites(); });
  assert.deepEqual([e.paredoes, e.poeira, e.pipas], [null, 0, 3]); await p.context().close();
});
test('nenhum erro de página na bicicleta', () => assert.deepEqual(ERROS, []));
