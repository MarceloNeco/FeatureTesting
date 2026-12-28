// Pinta sitio/fundo.webp e sitio/grama.webp com o navegador (Playwright) e o Python (Pillow). Rodar da pasta descida-3d, depois de: node estudio/gerar.mjs estudio/casa.bin
import { writeFileSync, unlinkSync } from 'node:fs'; import { execFileSync } from 'node:child_process'; import { servir, chromium } from '../teste/util.js';
const s = await servir(), b = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] }), p = await b.newPage(); p.on('pageerror', (e) => console.log('ERRO', String(e))); p.on('console', (m) => m.type() === 'error' && console.log(m.text().slice(0, 400)));
await p.goto(`http://localhost:${s.address().port}/FeatureTesting/descida-3d/estudio/pintar.html`); await p.waitForFunction(() => document.title.startsWith('pronto'), null, { timeout: 100000 }); console.log(await p.title());
for (const [n, v, w, q] of [['fundo', 'FUNDO', 2048, 86], ['grama', 'GRAMA', 512, 80]]) { const t = new URL(`../sitio/${n}`, import.meta.url).pathname; writeFileSync(t + '.png', Buffer.from((await p.evaluate((k) => window[k], v)).split(',')[1], 'base64'));
  execFileSync('python3', ['-c', `from PIL import Image\ni=Image.open('${t}.png').convert('RGB'); i.resize((${w}, round(i.height*${w}/i.width)), Image.LANCZOS).save('${t}.webp', quality=${q}, method=6)`]); unlinkSync(t + '.png'); }
await b.close(); s.close();
