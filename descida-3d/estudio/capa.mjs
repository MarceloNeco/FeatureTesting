// Fotografa o próprio jogo para a tela inicial: sitio/capa.webp ou neve/capa.webp. Rodar da pasta descida-3d: node estudio/capa.mjs [neve]
import { writeFileSync, unlinkSync } from 'node:fs'; import { execFileSync } from 'node:child_process'; import { servir, chromium } from '../teste/util.js';
const s = await servir(), b = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: 720, height: 1700 } }), qual = process.argv[2] || 'sitio', t = new URL(`../${qual}/capa`, import.meta.url).pathname;
await p.goto(`http://localhost:${s.address().port}/FeatureTesting/descida-3d/`);
await p.evaluate(async (qual) => {
  const { criarMundo } = await import('./cena.js'), R = await import('./regras.js'), cv = document.createElement('canvas'); cv.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:99'; document.body.append(cv);
  const m = await criarMundo(cv, qual), aj = { ...R.PADRAO, camera: 6.2 }, d = R.criarDescida(aj, 11, true); let i = 3; while (R.fileira(d, aj, i).tipo !== 'rampa') i++; const f = R.fileira(d, aj, i); f.estrelas[0].pega = f.estrelas[1].pega = true;
  Object.assign(d, { dist: f.z + 7, x: f.passagem, vx: 1.6, vel: 14, y: 1.15, vy: 1, noAr: true, t: 20, livreAte: 0 }); m.nitidez(0); m.aCadaQuadro(() => { d.t += 0.016; m.atualizar(d, aj, 0.25, 0.016); }); setTimeout(() => { document.title = 'pronto'; }, 5000);
}, qual);
await p.waitForFunction(() => document.title === 'pronto'); writeFileSync(t + '.png', await p.screenshot()); await b.close(); s.close();
execFileSync('python3', ['-c', `from PIL import Image\nImage.open('${t}.png').convert('RGB').crop((0,${qual === "neve" ? 120 : 420},720,${qual === "neve" ? 1400 : 1700})).resize((540,960), Image.LANCZOS).save('${t}.webp', quality=60, method=6)`]); unlinkSync(t + '.png');
