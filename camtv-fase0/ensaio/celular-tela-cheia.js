/* Ensaio de laboratório da tela do celular do kit CamTV fase 0 (usado em 30/Dez/2026 no kit 0.2.1).
   Abre celular.html num celular simulado com câmera falsa e confere: câmera em tela cheia, pedido por cima, botão de
   diminuir e volta ao normal. NÃO prova a leitura do corpo: a câmera falsa não mostra ninguém.
   Como rodar: sirva por HTTP, na porta 8765, uma pasta que tenha FeatureTesting/ e kids/ lado a lado (o teste do corpo lê
   /kids/libs/mediapipe/). Crie a pasta de saída com uma subpasta shots/ e rode: node celular-tela-cheia.js <pasta de saída>
   Precisa do Playwright com Chromium. */
const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = await b.newContext({ ...devices['Pixel 7'], permissions: ['camera'] });
  const p = await ctx.newPage(); const erros = [];
  p.on('pageerror', (e) => erros.push('pageerror: ' + e.message)); p.on('console', (m) => { if (m.type() === 'error') erros.push('console: ' + m.text().slice(0, 200)); });
  await p.goto('http://localhost:8765/FeatureTesting/camtv-fase0/celular.html');
  const S = process.argv[2];
  const estado = () => p.evaluate(() => { const v = document.getElementById('vista'), o = document.getElementById('ordem'), vd = document.getElementById('video'), c = document.getElementById('pontos'); const r = (e) => { const q = e.getBoundingClientRect(); return [Math.round(q.left), Math.round(q.top), Math.round(q.width), Math.round(q.height)]; };
    return { cheia: v.classList.contains('cheia'), vista: r(v), video: r(vd), pontos: r(c), ordemVisivel: getComputedStyle(o).display, ordem: o.textContent, ordemCaixa: r(o), fonte: getComputedStyle(o).fontSize, janela: [innerWidth, innerHeight], kit: window.CamTVCanal.VERSAO_KIT, topo: document.elementFromPoint(innerWidth / 2, 30).id }; });
  console.log('antes', JSON.stringify(await estado()));
  await p.click('#rosto');
  const vistos = new Set();
  for (let i = 0; i < 110; i++) { await p.waitForTimeout(1000); const e = await estado(); if (!vistos.has(e.ordem)) { vistos.add(e.ordem); console.log(i + 's', JSON.stringify(e)); if (vistos.size <= 4 || /2 METROS|JOINHA/.test(e.ordem)) await p.screenshot({ path: `${S}/shots/rosto-${vistos.size}.png` }); } if (!e.cheia && i > 5) break; }
  console.log('fim rosto', JSON.stringify(await estado()), await p.textContent('#resRosto'));
  // diminuir no meio do teste do corpo
  await p.click('#cam'); await p.waitForTimeout(4000); console.log('corpo', JSON.stringify(await estado())); await p.screenshot({ path: `${S}/shots/corpo.png` });
  await p.click('#sairCheia'); await p.waitForTimeout(500); console.log('diminuida', JSON.stringify(await estado())); await p.screenshot({ path: `${S}/shots/diminuida.png`, fullPage: false });
  console.log('erros', JSON.stringify(erros.slice(0, 8)));
  await b.close();
})();
