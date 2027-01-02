// Testes das páginas "Testes na TV" (solverone.com.br/tv/teste). Nada fala com a internet: o canal de recados é trocado
// por um falso (BroadcastChannel) e as duas pontas do vídeo ao vivo são duas abas do mesmo navegador.
// Uso: NODE_PATH=$(npm root -g) node --test camtv-tv/teste/*.test.js
import test from 'node:test'; import assert from 'node:assert/strict'; import http from 'node:http'; import { readFile } from 'node:fs/promises'; import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const RAIZ = new URL('../../', import.meta.url), TIPO = { html: 'text/html', js: 'text/javascript' };
const CANAL_FALSO = `(function (r) { r.CamTVCanal = { VERSAO_KIT: 'falso', codigoNovo: function () { if (!r.__sorteia) return 'TEST'; var c = ''; for (var i = 0; i < 4; i++) c += 'ABCDEFGHJKLMNPRSTUVWXYZ'.charAt(Math.floor(Math.random() * 23)); return c; }, resumo: function () { return null; },
  abrir: function (c, rec, mud) { var b = new BroadcastChannel('camtv-' + c); b.onmessage = function (e) { rec(e.data); }; setTimeout(function () { if (mud) mud('pronto', 1); }, 0);
    return { mandar: function (o) { b.postMessage(o); }, fechar: function () { b.close(); }, estado: function () { return { pronto: true, abriuEmMs: 1 }; } }; } }; })(this);`;
const aberto = async (fazer, tela = { width: 1920, height: 1080 }) => {
  const s = http.createServer(async (q, r) => { const p = q.url.split('?')[0].replace(/\/$/, '/index.html');
    try { r.writeHead(200, { 'content-type': TIPO[p.split('.').pop()] || 'application/octet-stream' }); r.end(p.endsWith('/camtv-fase0/canal.js') ? CANAL_FALSO : await readFile(new URL('.' + p, RAIZ))); } catch { r.writeHead(404); r.end('não achei'); } });
  await new Promise((ok) => s.listen(0, ok));
  const b = await chromium.launch({ args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--allow-loopback-in-peer-connection'] });
  try { const c = await b.newContext({ viewport: tela, permissions: ['camera'] }), erros = [];
    const nova = async (caminho, antes) => { const p = await c.newPage(); p.on('pageerror', (e) => erros.push(caminho + ': ' + e)); if (antes) await p.addInitScript(antes); await p.goto('http://localhost:' + s.address().port + caminho); return p; };
    await fazer(nova); assert.deepEqual(erros, []);
  } finally { await b.close(); s.close(); }
};

test('CA-1: a entrada tem os dois testes, a seta do controle troca de botão e o OK abre', { timeout: 30000 }, () => aberto(async (nova) => {
  const p = await nova('/camtv-tv/');
  assert.equal((await p.innerText('#btEngasga')).trim(), '1 · Onde o jogo engasga'); assert.equal((await p.innerText('#btVideo')).trim(), '2 · Vídeo ao vivo');
  assert.equal(await p.evaluate(() => document.activeElement.id), 'btEngasga');
  await p.keyboard.press('ArrowDown'); assert.equal(await p.evaluate(() => document.activeElement.id), 'btVideo');
  await p.keyboard.press('ArrowUp'); assert.equal(await p.evaluate(() => document.activeElement.id), 'btEngasga');
  await p.keyboard.press('ArrowDown'); await p.keyboard.press('Enter'); await p.waitForURL(/camtv-tv\/video\.html/);
  const q = await nova('/camtv-tv/'); await q.click('#btEngasga'); await q.waitForURL(/camtv-tv\/engasga\.html/);
}));

test('CA-2: "onde engasga" roda as 6 rodadas sozinho e mostra os números e a leitura', { timeout: 60000 }, () => aberto(async (nova) => {
  const p = await nova('/camtv-tv/engasga.html?rapido=1'); await p.waitForFunction(() => window.CamTVEngasga, null, { timeout: 40000 });
  const r = await p.evaluate(() => window.CamTVEngasga);
  assert.deepEqual(r.rodadas.map((x) => x.altura + '/' + x.objetos), ['1080/300', '1080/150', '720/300', '720/150', '540/300', '540/150']);
  for (const x of r.rodadas) { assert.ok(x.qps > 0 && x.qps < 500, 'quadros por segundo: ' + x.qps); assert.ok(x.pior >= 0 && x.travadas >= 0 && x.logicaMs >= 0); }
  assert.ok(['pixels', 'logica', 'os dois', 'nenhum'].includes(r.leitura));
  assert.equal(await p.locator('#tabela tr').count(), 7); assert.match(await p.innerText('#tabela'), /1920 x 1080/); assert.ok((await p.innerText('#leitura')).length > 20);
  assert.match(await p.innerText('body'), /foto/i);
}));

test('CA-3: "vídeo ao vivo": a TV mostra o código, recebe o vídeo do outro aparelho e mostra quadros recebidos, perdidos e o decodificador', { timeout: 90000 }, () => aberto(async (nova) => {
  const tv = await nova('/camtv-tv/video.html'); assert.equal((await tv.innerText('#codigo')).trim(), 'TEST'); assert.match(await tv.innerText('#end'), /camtv-tv\/mandar\.html$/);
  const de = await nova('/camtv-tv/mandar.html?rapido=1#TEST');
  await tv.waitForFunction(() => window.CamTVVideo && window.CamTVVideo.acabou, null, { timeout: 70000 });
  const r = await tv.evaluate(() => window.CamTVVideo);
  assert.deepEqual(r.rodadas.map((x) => x.formato + ' ' + x.altura), ['H264 720', 'VP8 720', 'H264 1080']);
  const vp8 = r.rodadas[1]; assert.equal(vp8.abriu, true, JSON.stringify(vp8)); assert.ok(vp8.quadros > 5, 'quadros decodificados: ' + vp8.quadros); assert.ok(vp8.perdidos >= 0); assert.ok(vp8.decodificador);
  assert.ok(!/\d+\.\d+\.\d+\.\d+/.test(JSON.stringify(r)), 'nenhum endereço de rede no resultado');
  assert.equal(await tv.locator('#tabela tr').count(), 4); assert.match(await tv.innerText('body'), /foto/i);
  assert.match(await de.innerText('#estado'), /Pronto/);
}));

test('CA-4: se a ligação direta não abre, quem manda oferece tentar com a permissão da câmera, e o botão refaz o teste', { timeout: 90000 }, () => aberto(async (nova) => {
  const surdo = () => { RTCPeerConnection.prototype.addIceCandidate = () => Promise.resolve(); const f = RTCPeerConnection.prototype.setRemoteDescription; RTCPeerConnection.prototype.setRemoteDescription = function (d) { return f.call(this, { type: d.type, sdp: d.sdp.replace(/a=candidate:.*\r\n/g, '') }); };
    const g = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices); window.__pediu = 0; navigator.mediaDevices.getUserMedia = (o) => { window.__pediu++; return g(o); }; };
  const tv = await nova('/camtv-tv/video.html', surdo), de = await nova('/camtv-tv/mandar.html?rapido=1#TEST', surdo);
  await de.waitForSelector('#btPermissao:not([hidden])', { timeout: 40000 }); assert.match(await de.innerText('#btPermissao'), /permissão da câmera/); assert.match(await de.innerText('body'), /não é enviada nem gravada/);
  assert.equal(await de.evaluate(() => window.__pediu), 0);
  await de.click('#btPermissao'); await tv.waitForFunction(() => window.CamTVVideo.rodadas.length === 6, null, { timeout: 40000 });
  assert.equal(await de.evaluate(() => window.__pediu), 1); assert.equal((await tv.evaluate(() => window.CamTVVideo)).rodadas.every((x) => !x.abriu), true);
}));

test('CA-7: sem o código no endereço, quem manda digita as 4 letras e o botão Entrar liga com a TV', { timeout: 30000 }, () => aberto(async (nova) => {
  const de = await nova('/camtv-tv/mandar.html?rapido=1'); assert.match(await de.innerText('#estado'), /Esperando o código/);
  await de.fill('#codigoDigitado', 'ab'); await de.click('#btEntrar'); assert.match(await de.innerText('#estado'), /4 letras/);
  await de.fill('#codigoDigitado', 'test'); await de.click('#btEntrar'); assert.match(await de.innerText('#estado'), /Ligando com a TV TEST/);
  const tv = await nova('/camtv-tv/video.html'); await tv.waitForFunction(() => window.CamTVVideo.rodadas.length >= 1, null, { timeout: 20000 });
}, { width: 390, height: 844 }));

test('CA-8: abrir a página da TV de novo mantém o mesmo código, para o celular que já entrou não ficar em outra sala', { timeout: 30000 }, () => aberto(async (nova) => {
  const tv = await nova('/camtv-tv/video.html', () => { window.__sorteia = true; });
  const antes = (await tv.innerText('#codigo')).trim(); assert.match(antes, /^[A-Z]{4}$/); await tv.reload(); assert.equal((await tv.innerText('#codigo')).trim(), antes);
}));

test('CA-5: o lado da TV não usa o que o navegador de 2019 não entende', async () => {
  for (const f of ['index.html', 'engasga.html', 'engasga.js', 'video.html', 'video.js']) { const t = await readFile(new URL('camtv-tv/' + f, RAIZ), 'utf8');
    assert.ok(!/\?\.[A-Za-z_$(\[]/.test(t), f + ': usa ?.'); assert.ok(!/\?\?/.test(t), f + ': usa ??'); assert.ok(!/:has\(|aspect-ratio|\bgap\s*:/.test(t), f + ': CSS novo demais'); }
});

test('CA-6: a página inicial do Feature Testing tem o cartão que leva aos testes da TV', { timeout: 30000 }, () => aberto(async (nova) => {
  const p = await nova('/'); const a = p.locator('a[href="camtv-tv/"]'); assert.equal(await a.count(), 1); assert.match(await a.innerText(), /CamTV: testes na TV/);
  assert.match(await a.innerText(), /solverone\.com\.br\/tv\/teste/);
}, { width: 390, height: 844 }));
