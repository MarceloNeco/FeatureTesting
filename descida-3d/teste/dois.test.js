// Jogar de dois na tela (FICHA-CAMADA-7.md): dois navegadores e um serviço de recados de mentira; nenhum recado sai daqui.
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { servir, chromium } from './util.js';
let s, b, url;
before(async () => { s = await servir(); url = `http://localhost:${s.address().port}/FeatureTesting/descida-3d/`; b = await chromium.launch({ args: ['--enable-unsafe-swiftshader', '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] }); });
after(async () => { await b.close(); s.close(); });
/** atraso em ms de ida; some = fração perdida. */
function correio(atraso = 0, some = 0) {
  const ligados = [], C = { recados: [], abertos: 0, ligados, mudo: null, atraso, some };
  C.para = (quem) => (ws) => {
    const eu = { ws, quem, sala: null }; ligados.push(eu); C.abertos++;
    ws.onMessage((t) => { const m = JSON.parse(t); if (m.event === 'phx_join') { eu.sala = m.topic; ws.send(JSON.stringify({ topic: m.topic, event: 'phx_reply', payload: { status: 'ok' }, ref: m.ref })); }
      if (m.event === 'broadcast') { const r = m.payload.payload; C.recados.push({ quem, t: Date.now(), m: r }); if (C.mudo === quem || Math.random() < C.some) return; setTimeout(() => { for (const o of ligados) if (o !== eu && o.sala === eu.sala) o.ws.send(JSON.stringify({ topic: o.sala, event: 'broadcast', payload: { type: 'broadcast', event: 'm', payload: r } })); }, C.atraso); } });
    ws.onClose(() => { const i = ligados.indexOf(eu); if (i >= 0) ligados.splice(i, 1); ws.close(); });
  };
  return C;
}
async function abre(C, quem, busca = '?nivel=5') { const c = await b.newContext({ viewport: { width: 300, height: 540 }, permissions: ['camera'] }), p = await c.newPage(); p.setDefaultTimeout(30000); p.erros = []; p.on('pageerror', (e) => p.erros.push(String(e))); await p.routeWebSocket(/.*/, C.para(quem)); await p.goto(url + busca); return p; }
const codigoDe = async (p) => { await p.waitForFunction(() => /^[A-Z]{4}$/.test(document.getElementById('duplaCodigo').textContent)); return p.textContent('#duplaCodigo'); };
async function sala(C) { const [a, c] = await Promise.all([abre(C, 'a'), abre(C, 'c')]); await a.click('#btDupla'); await a.click('#btConvidar'); const cod = await codigoDe(a); await c.click('#btDupla'); await c.fill('#duplaLetras', cod.toLowerCase()); await c.click('#btEntrarDupla'); await Promise.all([a, c].map((p) => p.waitForSelector('#duplaPronto.on'))); return { a, c, cod }; }
const pronto = async (ps) => { await Promise.all(ps.map((p) => p.waitForSelector('#btProntoDedo:not([disabled])'))); await Promise.all(ps.map((p) => p.click('#btProntoDedo'))); };
const largou = (ps) => Promise.all(ps.map((p) => p.waitForFunction(() => Descida.J.rodando && Descida.J.d.t > 0, null, { timeout: 45000, polling: 30 })));
const fecha = async (...ps) => { for (const p of ps) { assert.deepEqual(p.erros, []); await p.context().close(); } };

test('CA-110, CA-111, CA-117, CA-124: letras, "Pronto" nos dois, a mesma hora e a mesma pista; no fim, o mesmo vencedor; "De novo" muda a pista', async () => {
  const C = correio(40), { a, c } = await sala(C); await pronto([a, c]);
  await Promise.all([a, c].map((p) => p.waitForFunction(() => Descida.dupla().faltam() !== null, null, { polling: 30 })));
  const hora = (p) => p.evaluate(() => Date.now() + Descida.dupla().faltam() * 1000), [ha, hc] = await Promise.all([hora(a), hora(c)]); assert.ok(Math.abs(ha - hc) < 150, 'largadas com ' + Math.round(ha - hc) + ' ms de diferença');
  await largou([a, c]); const pista = (p) => p.evaluate(() => { const r = []; for (let i = 0; i < 60; i++) { const f = Descida.fileira(i); r.push([f.z.toFixed(2), f.tipo, f.itens.map((o) => o.tipo + o.x.toFixed(2)).join()].join()); } return r.join('|'); });
  const p1 = await pista(a); assert.equal(p1, await pista(c)); assert.equal(await a.isVisible('#btAjustes'), false); const de = Date.now(); await a.waitForTimeout(4000); const seg = (Date.now() - de) / 1000;
  const ts = await Promise.all([a, c].map((p) => p.evaluate(() => Descida.J.d.t))); assert.ok(Math.abs(ts[0] - ts[1]) < 0.6, 'relógios ' + ts);
  for (const q of ['a', 'c']) { const n = C.recados.filter((r) => r.quem === q && r.t >= de && r.t < de + seg * 1000).length / seg; assert.ok(n < 13 && n > 3, q + ' mandou ' + n.toFixed(1) + ' por segundo'); }
  await Promise.all([a, c].map((p) => p.waitForFunction(() => Descida.J.d.rival && Descida.J.d.rival.dist > 5)));
  const cabem = { oi: ['t', 'de', 'v'], ola: ['t', 'de', 'para', 'v', 's'], r: ['t', 'de', 'n', 'h', 'e', 'd', 'k', 'q', 'em', 'g', 'fd', 'fp'], a: ['t', 'de', 'n', 'q', 'h', 'z', 'x', 'y', 'v', 'u', 'w', 'g', 'c', 'o', 'p', 'l', 'b', 'j', 'jh', 'jl', 'jx', 'ja', 'jf', 'ji'], tchau: ['t', 'de'], cheia: ['t', 'para', 'de'] };
  // corre para o fim: um bem mais à frente
  await Promise.all([a.evaluate(() => { Descida.J.d.dist += 200; Descida.dupla().adianta(55000); }), c.evaluate(() => Descida.dupla().adianta(55000))]);
  await Promise.all([a, c].map((p) => p.waitForSelector('#duplaFim.on', { timeout: 40000 }))); await Promise.all([a, c].map((p) => p.waitForFunction(() => /ganhou|desceu mais|empate/i.test(document.getElementById('duplaVeredito').textContent))));
  assert.match(await a.textContent('#duplaVeredito'), /você ganhou/i); assert.match(await c.textContent('#duplaVeredito'), /desceu mais/i);
  assert.equal(await a.evaluate(() => Object.keys(localStorage).some((k) => k.includes('recorde'))), false, 'a dupla não vale recorde');
  await a.click('#btDuplaDeNovo'); await c.click('#btDuplaDeNovo'); await pronto([a, c]); await largou([a, c]); const p2 = await pista(a); assert.notEqual(p2, p1); assert.equal(p2, await pista(c));
  for (const r of C.recados) for (const k in r.m) assert.ok(cabem[r.m.t] && cabem[r.m.t].includes(k), 'campo fora da tabela: ' + r.m.t + '.' + k);
  await fecha(a, c);
});
test('CA-113, CA-114: esbarrão e bola valem nos dois aparelhos', async () => {
  const C = correio(40), { a, c } = await sala(C); await pronto([a, c]); await largou([a, c]); const junto = (x) => { const d = Descida.J.d; d.semObstaculos = true; d.x = x; d.dist = 60 + 12 * d.t; d.vel = 12; };
  await Promise.all([a.evaluate(junto, 0.3), c.evaluate(junto, 0.1)]); await Promise.all([a, c].map((p) => p.waitForFunction(() => Descida.J.d.duelo.esbarroes === 1)));
  const solta = () => { Descida.J.d.duelo.livre = 99; }; await Promise.all([a.evaluate(solta), c.evaluate(solta)]); await Promise.all([a.evaluate(junto, 2), c.evaluate(() => { const d = Descida.J.d; d.x = 2; d.dist = 72 + 12 * d.t; d.vel = 12; })]); await a.waitForFunction(() => { const d = Descida.J.d; return d.rival && d.rival.dist - d.dist > 6 && Math.abs(d.rival.x - 2) < 0.4; });
  await a.evaluate(() => { Descida.J.joga = true; }); await c.waitForFunction(() => Descida.J.d.duelo.levadas === 1); await a.waitForFunction(() => Descida.J.d.rival.levadas === 1 && Descida.J.d.duelo.acertos === 1); await fecha(a, c);
});
test('CA-115: rede lenta pergunta antes, e "Sim" deixa jogar', async () => {
  const C = correio(260), { a, c } = await sala(C); await a.waitForFunction(() => /não está muito rápida/i.test(document.getElementById('duplaRede').textContent)); assert.equal(await a.isVisible('#btProntoDedo'), false); await Promise.all([a, c].map((p) => p.click('#btRedeSim'))); await pronto([a, c]); await largou([a, c]); await fecha(a, c);
});
test('CA-116: quem sai no meio avisa o outro, que termina sozinho', async () => {
  const C = correio(20), { a, c } = await sala(C); await pronto([a, c]); await largou([a, c]); const de = Date.now(); C.mudo = 'c'; await a.waitForFunction(() => /outra pessoa (saiu|caiu)/i.test(document.getElementById('aviso').textContent), null, { timeout: 9000 }); assert.ok(Date.now() - de < 6800);
  const t = await a.evaluate(() => Descida.J.d.t); await a.waitForFunction((x) => Descida.J.d.t > x + 0.3, t); await a.evaluate(() => { Descida.J.d.t = 59.5; }); await a.waitForSelector('#duplaFim.on', { timeout: 40000 }); assert.match(await a.textContent('#duplaVeredito'), /saiu/i); await fecha(a, c);
});
test('CA-118, CA-125: nada se liga sem tocar; o link entra com um toque; o terceiro é recusado; letras erradas avisam', async () => {
  const C = correio(), a = await abre(C, 'a'); await a.click('#btDupla'); await a.waitForTimeout(300); assert.equal(C.abertos, 0); await a.click('#btConvidar'); const cod = await codigoDe(a);
  const c = await abre(C, 'c', '?nivel=5&dupla=' + cod); assert.equal(C.abertos, 1); assert.equal(await c.inputValue('#duplaLetras'), cod); await c.click('#btEntrarDupla'); await c.waitForSelector('#duplaPronto.on');
  const e = await abre(C, 'e', '?nivel=5&dupla=' + cod); await e.click('#btEntrarDupla'); await e.waitForFunction(() => /já está com outra pessoa/i.test(document.getElementById('duplaErro').textContent)); await e.fill('#duplaLetras', cod === 'AAAA' ? 'BBBB' : 'AAAA'); await e.click('#btEntrarDupla'); await e.waitForFunction(() => /não achei/i.test(document.getElementById('duplaErro').textContent), null, { timeout: 9000 });
  assert.equal(await c.evaluate(() => document.querySelector('.tela.on').id + ' ' + document.getElementById('erroInicio').textContent), 'duplaPronto ', 'os dois de dentro seguem ligados'); await c.click('#btSairDupla'); await a.waitForFunction(() => /saiu/i.test(document.getElementById('erroInicio').textContent)); await fecha(a, c, e);
});
test('CA-119: com os dois na tela, a cena continua leve nos dois cenários', async () => {
  for (const cen of ['sitio', 'neve', 'skate']) {
    const C = correio(), p = await abre(C, 'a', '?nivel=1'); await p.click(`#cenarios [data-cenario=${cen}]`); await p.click('#btDedo'); await p.waitForFunction(() => Descida.J.rodando && Descida.J.contagem <= 0, null, { timeout: 45000 });
    let maior = [0, 0]; for (const m of [120, 420, 820]) { const r = await p.evaluate((x) => { const d = Descida.J.d; d.dist = x; d.livreAte = 1e9; d.rival = { dist: x + 4, x: 1.5, y: 0, vel: 14, vx: 0, vy: 0, t: d.t, noAr: false, agachado: false, livreAte: 0, batidas: 0, jogouEm: -9, jogouLado: 1, levouEm: -9 }; Descida.nitidez(1); Descida.pinta(0.016); return [Descida.desenhos(), Descida.triangulos()]; }, m); maior = maior.map((v, i) => Math.max(v, r[i])); }
    console.log('dois na tela,', cen, maior.join(' e ')); assert.ok(maior[0] < 45 && maior[1] <= 320000, cen + ' ' + maior); await fecha(p);
  }
});
test('CA-127: o resultado espera quem ainda está terminando; quem sai é avisado uma vez só', async () => {
  const C = correio(20), { a, c } = await sala(C); await pronto([a, c]); await largou([a, c]);
  await c.evaluate(() => { window.fila = []; window.raf = window.requestAnimationFrame; window.requestAnimationFrame = (f) => { fila.push(f); return 0; }; }); await a.evaluate(() => Descida.dupla().adianta(57000)); await a.waitForSelector('#duplaFim.on'); await a.waitForTimeout(7000); assert.match(await a.textContent('#duplaVeredito'), /conferindo/i);
  await c.evaluate(() => { Descida.dupla().adianta(57000); window.requestAnimationFrame = window.raf; for (const f of fila.splice(0)) requestAnimationFrame(f); }); await Promise.all([a, c].map((p) => p.waitForFunction(() => /ganhou|desceu mais|empate/i.test(document.getElementById('duplaVeredito').textContent)))); assert.ok(await a.isVisible('#btDuplaDeNovo'));
  await c.click('#btDuplaSair'); await a.waitForFunction(() => /saiu/i.test(document.getElementById('duplaNumeros').textContent)); await a.waitForTimeout(500); assert.equal((await a.textContent('#duplaFim')).match(/saiu/gi).length, 1); assert.equal(await a.isVisible('#btDuplaDeNovo'), false); await fecha(a, c);
});
test('CA-128: câmera negada não desfaz a dupla', async () => {
  const C = correio(20), { a, c } = await sala(C); await a.evaluate(() => { navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException('não', 'NotAllowedError')); }); await a.waitForSelector('#btProntoCorpo:not([disabled])'); await a.click('#btProntoCorpo');
  await a.waitForFunction(() => /câmera foi negada/i.test(document.getElementById('duplaFalha').textContent)); assert.ok(await a.isVisible('#duplaPronto')); assert.ok(await c.isVisible('#duplaPronto')); await pronto([a, c]); await largou([a, c]); await fecha(a, c);
});
test('CA-129: quem entra espera quem convidou voltar para o jogo; na sala, sumir um pouco não desfaz', async () => {
  const C = correio(20), a = await abre(C, 'a'); await a.click('#btDupla'); await a.click('#btConvidar'); const cod = await codigoDe(a); C.mudo = 'a'; const c = await abre(C, 'c', '?nivel=5&dupla=' + cod); await c.click('#btEntrarDupla'); await c.waitForFunction(() => /ainda não achei/i.test(document.getElementById('duplaErro').textContent), null, { timeout: 9000 }); C.mudo = null; await Promise.all([a, c].map((p) => p.waitForSelector('#duplaPronto.on')));
  C.mudo = 'a'; await a.waitForTimeout(7000); C.mudo = null; assert.ok(await c.isVisible('#duplaPronto')); await pronto([a, c]); await largou([a, c]); await fecha(a, c);
});
test('CA-192: no jogo de dois, quem entra acompanha a bicicleta de quem convidou, sem nada no endereço', async () => {
  const C = correio(), [a, c] = await Promise.all([abre(C, 'a'), abre(C, 'c')]); await a.click('#cenarios [data-cenario=bicicleta]'); await a.click('#btDupla'); await a.click('#btConvidar'); const cod = await codigoDe(a);
  await c.click('#btDupla'); await c.fill('#duplaLetras', cod.toLowerCase()); await c.click('#btEntrarDupla'); await Promise.all([a, c].map((p) => p.waitForSelector('#duplaPronto.on'))); await c.waitForFunction(() => document.body.dataset.cenario === 'bicicleta'); await fecha(a, c);
});
