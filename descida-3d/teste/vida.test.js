import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync, readdirSync, statSync } from 'node:fs';
import { servir, chromium } from './util.js'; import { MUSICAS } from '../musicas.js';
const aqui = (n) => new URL('../' + n, import.meta.url).pathname;
test('CA-60: toda música está no catálogo do kids, com o mesmo nome, autor e licença', () => {
  const j = JSON.parse(readFileSync(new URL('../../../kids/musicas/catalogo.json', import.meta.url))), lista = Array.isArray(j) ? j : Object.values(j).find(Array.isArray); assert.ok(MUSICAS.length >= 10);
  for (const m of MUSICAS) { if (m.nossa) { assert.ok(statSync(aqui('musicas/' + m.arquivo)).size > 5e5); assert.ok(readFileSync(aqui('CREDITOS.md'), 'utf8').includes(m.nome)); continue; } const c = lista.find((x) => x.file === m.arquivo); assert.ok(c, m.arquivo); assert.notEqual(c.use, 'retired'); assert.equal(m.nome, c.title); assert.equal(m.autor, c.author); assert.equal(m.licenca, c.license); assert.equal(m.lufs, c.loudnessLufs); assert.ok(readFileSync(aqui('CREDITOS.md'), 'utf8').includes(m.nome), m.nome + ' nos créditos'); }
});
test('CA-126: cada cenário tem a sua música, que abre a partida', () => { for (const q of ['sitio', 'neve']) assert.equal(MUSICAS.filter((m) => m.nossa === q).length, 1, q); });
test('CA-59 e CA-64: os sons são leves, não estouram, não são mudos e os laços emendam', () => {
  const lista = JSON.parse(readFileSync(aqui('sons/sons.json'))).sons, peso = readdirSync(aqui('sons')).reduce((a, f) => a + statSync(aqui('sons/' + f)).size, 0); assert.ok(peso < 900 * 1024, Math.round(peso / 1024) + ' KB');   // 900 desde a bicicleta (FICHA-CAMADA-11.md, RN-131); eram 700
  for (const id in lista) for (const a of lista[id].arquivos) { const b = readFileSync(aqui('sons/' + a)); if (!a.endsWith('.wav')) { assert.ok(b.length > 2000, a); continue; }
    const x = Array.from({ length: (b.length - 44) >> 1 }, (_, i) => b.readInt16LE(44 + i * 2) / 32768), pico = Math.max(...x.map(Math.abs)); assert.ok(pico > 0.1 && pico < 0.98, a + ' pico ' + pico);
    if (lista[id].laco) { let maior = 0; for (let i = 1; i < x.length; i++) maior = Math.max(maior, Math.abs(x[i] - x[i - 1])); assert.ok(Math.abs(x[0] - x[x.length - 1]) <= maior, a + ' estala na emenda'); } else assert.ok(Math.abs(x[0]) < 0.02 && Math.abs(x[x.length - 1]) < 0.02, a + ' começa ou acaba cortado'); }
});

let S, B; const ERROS = [];
test.before(async () => { S = await servir(); B = await chromium.launch({ args: ['--enable-unsafe-swiftshader', '--autoplay-policy=user-gesture-required'] }); }); test.after(async () => { await B.close(); S.close(); });
async function abrir({ busca = '?nivel=4', antes, contexto } = {}) { const c = contexto || await B.newContext({ viewport: { width: 360, height: 740 } }), p = await c.newPage(); p.setDefaultTimeout(15000); p.on('pageerror', (e) => ERROS.push(String(e))); if (antes) await antes(p); await p.goto(`http://localhost:${S.address().port}/FeatureTesting/descida-3d/${busca}`); return p; }
const comeca = async (p) => { await p.click('#btDedo'); await p.waitForFunction(() => Descida.J.rodando && !(Descida.J.contagem > 0) && Descida.J.d.dist > 1); };

test('CA-57: ao ir para o lado, o que está perto anda mais; as nuvens andam sozinhas', async () => {
  const p = await abrir(); await comeca(p); await p.evaluate(() => { Descida.J.d.semObstaculos = true; });
  const r = await p.evaluate(async () => { const q = (n) => new Promise((ok) => { const f = () => (n-- ? requestAnimationFrame(f) : ok()); f(); }), d = Descida.J.d; Descida.J.rodando = false; d.x = 0; await q(2); const prova = (x) => Descida.camadas(x, 100); const a = prova(-3), b = prova(3); return { mata: Math.abs(b.mata - a.mata), morros: Math.abs(b.morros - a.morros), nuvens: Math.abs(b.nuvens - a.nuvens), anda: [Descida.camadas(0, 100, 0).nuvens, Descida.camadas(0, 100, 30).nuvens] }; });
  assert.ok(r.mata > r.morros * 1.5 && r.morros > r.nuvens * 1.5 && r.nuvens >= 0, JSON.stringify(r)); assert.ok(r.mata > 0.02, 'dá para ver'); assert.ok(Math.abs(r.anda[1] - r.anda[0]) > 0.005); await p.context().close();
});
test('CA-58: os passarinhos da cerca levantam voo quando ela chega, e não cruzam a pista baixo', async () => {
  const p = await abrir(); await comeca(p);
  const r = await p.evaluate(() => { const lista = []; for (let k = 0; k < 8; k++) for (let em = 60; em > -10; em -= 1.5) for (const a of Descida.revoada(k, em)) lista.push({ k, em, ...a }); return lista; });
  assert.ok(r.length > 200); const longe = r.filter((a) => a.em > 40), perto = r.filter((a) => a.em < 2); assert.ok(longe.every((a) => !a.voando && a.y > 0.8 && a.y < 3.5), 'pousados'); assert.ok(perto.every((a) => a.voando && a.y > 2), 'no ar');
  for (const a of r) assert.ok(Math.abs(a.x) > 5 || a.y > 2.5, JSON.stringify(a)); await p.context().close();
});
test('CA-61: a música toca ao descer, para no início, e desligada fica lembrada', async () => {
  const p = await abrir(); assert.equal(await p.evaluate(() => Descida.som().tocando), false); await comeca(p); await p.waitForFunction(() => Descida.som().tocando && Descida.som().segundos > 0.2);
  assert.match(await p.textContent('#placa'), /♪/); const antes = await p.evaluate(() => Descida.som().musica);
  await p.click('#btAjustes'); await p.click('#btOutra'); await p.waitForFunction((n) => Descida.som().musica !== n && Descida.som().tocando, antes);
  await p.click('#btMusica'); await p.waitForFunction(() => !Descida.som().tocando); assert.match(await p.textContent('#btMusica'), /desligada/); await p.click('#btMusica'); await p.waitForFunction(() => Descida.som().tocando); await p.click('#btFecharAjustes');
  await p.click('#sair'); assert.ok(await p.isVisible('#btDedo')); await p.waitForFunction(() => !Descida.som().tocando);
  await comeca(p); await p.click('#btAjustes'); await p.click('#btMusica'); await p.click('#btEfeitos'); assert.match(await p.textContent('#btEfeitos'), /desligados/);
  const q = await abrir({ contexto: p.context() }); await comeca(q); await q.waitForTimeout(500); assert.deepEqual(await q.evaluate(() => [Descida.som().tocando, Descida.som().efeitosMudos]), [false, true]); await p.context().close();
});
test('CA-62: sem as músicas e sem os sons, o jogo segue', async () => {
  const p = await abrir({ antes: async (q) => { await q.route('**/kids/**', (t) => t.abort()); await q.route('**/musicas/**', (t) => t.abort()); await q.route('**/sons/**', (t) => t.abort()); } }); await comeca(p); await p.waitForTimeout(1500); assert.ok(await p.evaluate(() => Descida.J.rodando)); assert.equal(await p.evaluate(() => Descida.som().tocando), false); await p.context().close();
});
test('CA-63: cada coisa que acontece pede o seu efeito', async () => {
  const p = await abrir(); await p.waitForFunction(() => Descida.som().prontos.length > 10);
  await p.evaluate(() => { window.pedidos = []; Descida.escuta((x) => window.pedidos.push(x)); }); const pediu = (n) => p.waitForFunction((x) => window.pedidos.includes(x), n), limpa = () => p.evaluate(() => { window.pedidos.length = 0; });
  await comeca(p); await pediu('conta'); await pediu('vai'); await p.evaluate(() => { Descida.J.d.semObstaculos = true; }); await p.waitForFunction(() => Descida.som().lacos.join() === 'grama');
  await limpa(); await p.keyboard.press('ArrowUp'); await pediu('pulo'); await p.waitForFunction(() => Descida.som().lacos.join() === 'vento'); await pediu('pouso'); await p.waitForFunction(() => Descida.som().lacos.join() === 'grama');
  await p.click('#btAjustes'); await p.waitForFunction(() => Descida.som().lacos.length === 0); await p.click('#btFecharAjustes');
  const vaiPara = (tipo, bate) => p.evaluate(([tipo, bate]) => { const d = Descida.J.d; d.semObstaculos = false; d.noAr = false; d.y = 0; for (let i = d.proxima || 3; ; i++) { const f = Descida.fileira(i); if (f.tipo !== tipo || f.z < d.dist + 20 || (bate && tipo === 'desvio' && !f.itens.length)) continue; d.dist = f.z - 6; d.proxima = i; d.livreAte = 0; d.x = bate && tipo === 'desvio' ? f.itens[0].x : f.passagem; d.vx = 0; break; } }, [tipo, bate]);
  await limpa(); await vaiPara('desvio', true); await pediu('palha'); await limpa(); await vaiPara('tronco', true); await pediu('madeira'); await limpa(); await vaiPara('rampa'); await pediu('rampa'); await p.waitForFunction(() => window.pedidos.some((x) => /^estrela/.test(x))); await p.context().close();
});
test('CA-65: sem ?medir não há número técnico na tela, e Sair volta ao início', async () => {
  const p = await abrir(); await comeca(p); await p.waitForTimeout(1300); assert.doesNotMatch(await p.textContent('#placa'), /quadros/); await p.evaluate(() => { Descida.J.d.t = 59.9; }); await p.waitForSelector('#fim.on'); assert.equal(await p.isVisible('#btFimNumeros'), false);
  await p.click('#btDeNovo'); await p.waitForFunction(() => Descida.J.rodando); await p.click('#sair'); assert.ok(await p.isVisible('#inicio')); assert.equal(await p.isVisible('#relatorio'), false); await p.context().close();
});
test('nenhum erro de página', () => { assert.deepEqual(ERROS, []); });

test('CA-66: ao abrir os Ajustes, o botão Pronto e os da música já estão à vista, em qualquer tamanho', async () => {
  for (const [width, height] of [[320, 568], [360, 740], [740, 360]]) {
    const p = await abrir(); await p.setViewportSize({ width, height }); await comeca(p); await p.click('#btAjustes'); await p.waitForTimeout(200); if (width === 320) await p.evaluate(() => { btMusica.click(); btEfeitos.click(); });
    const fora = await p.evaluate(() => ['btFecharAjustes', 'btMusica', 'btEfeitos'].filter((id) => { const r = document.getElementById(id).getBoundingClientRect(), t = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return r.bottom > innerHeight || r.top < 0 || r.left < 0 || r.right > innerWidth || !t || t.id !== id; }));
    assert.deepEqual(fora, [], width + 'x' + height); await p.context().close();
  }
});

test('CA-67: em aparelho que não deixa mudar o volume (iPhone), a música para ao sair e fica na altura certa', async () => {
  const p = await abrir({ antes: (p) => p.addInitScript(() => { Object.defineProperty(HTMLMediaElement.prototype, 'volume', { get: () => 1, set: () => {}, configurable: true }); }) });
  await comeca(p); await p.waitForFunction(() => Descida.som().tocando); const r = await p.evaluate(() => Descida.som()); assert.ok(r.volume > 0.05 && r.volume < 0.8, 'volume ' + r.volume);
  await p.click('#sair'); await p.waitForFunction(() => !Descida.som().tocando, null, { timeout: 3000 }); await p.context().close();
});
test('CA-68: ao voltar de outro app, o som da grama volta; e a contagem apita no 3, no 2, no 1 e no Vai', async () => {
  const p = await abrir({ antes: (p) => p.addInitScript(() => { window.OUVI = []; addEventListener('load', () => { const f = () => (window.Descida ? Descida.escuta((id) => OUVI.push(id)) : setTimeout(f, 5)); f(); }); }) });
  await p.waitForFunction(() => window.Descida && Descida.som().prontos.length > 10); await comeca(p); assert.deepEqual((await p.evaluate(() => OUVI)).slice(0, 4), ['conta', 'conta', 'conta', 'vai']);
  await p.evaluate(() => { Descida.J.d.semObstaculos = true; }); await p.waitForFunction(() => Descida.som().lacos.includes('grama'));
  for (const oculta of [true, false]) { await p.evaluate((o) => { Object.defineProperty(document, 'hidden', { get: () => o, configurable: true }); Object.defineProperty(document, 'visibilityState', { get: () => (o ? 'hidden' : 'visible'), configurable: true }); document.dispatchEvent(new Event('visibilitychange')); }, oculta); await p.waitForTimeout(400); if (oculta) assert.deepEqual(await p.evaluate(() => [Descida.som().lacos.length, Descida.som().tocando]), [0, false]); }
  await p.waitForFunction(() => Descida.som().lacos.includes('grama') && Descida.som().tocando, null, { timeout: 3000 }); await p.context().close();
});
test('CA-69: com a música desligada, a tela não anuncia música; com ela ligada, o nome cabe numa linha', async () => {
  const p = await abrir(); await p.setViewportSize({ width: 320, height: 568 }); await comeca(p); await p.waitForFunction(() => /♪/.test(document.getElementById('placa').textContent));
  assert.ok(await p.evaluate(() => document.getElementById('placa').getBoundingClientRect().height) < 24); await p.click('#btAjustes'); await p.click('#btMusica'); await p.click('#btFecharAjustes'); await p.click('#sair'); await comeca(p); await p.waitForTimeout(600);
  assert.equal(await p.textContent('#placa'), ''); await p.context().close();
});
