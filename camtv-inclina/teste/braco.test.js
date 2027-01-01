// Dado uma lista de leituras inventadas, Quando o braço é contado, Então cada subida vale uma vez só.
import test from 'node:test'; import assert from 'node:assert/strict';
import { corpoFalso as c, punhoPerdido } from './corpo.js';
const contar = async (leituras) => { const { criarBraco } = await import('../braco.js'), b = criarBraco({ braco: 0.3, visivel: 0.5 }); let n = 0, antes = false; for (const l of leituras) { const a = b(l); if (a && !antes) n++; antes = a; } return n; };
const vezes = (n, f) => Array.from({ length: n }, (_, i) => f(i)), baixo = c();
const girar = (l, graus) => { const a = graus * Math.PI / 180; return l.map((v) => { const x = v.x - 0.5, y = v.y - 0.5; return { ...v, x: 0.5 + x * Math.cos(a) - y * Math.sin(a), y: 0.5 + x * Math.sin(a) + y * Math.cos(a) }; }); };

test('CA-1: uma subida conta uma vez; duas subidas, duas; serve qualquer braço', async () => {
  assert.equal(await contar([baixo, c(-0.8, 0.8), c(-0.8, 0.8), baixo]), 1); assert.equal(await contar([baixo, c(0.8, -0.8), baixo, c(-0.8, 0.8), baixo]), 2);
});
test('CA-2: com o braço no alto, o punho que pisca não conta de novo', async () => {
  for (const k of [15, 16]) assert.equal(await contar([baixo, ...vezes(40, (i) => { const l = k === 15 ? c(0.8, -0.8) : c(-0.8, 0.8); return i % 3 === 2 ? punhoPerdido(l, k) : l; }), baixo]), 1, 'punho ' + k);
});
test('CA-3: de braços abertos, inclinar não conta', async () => {
  for (const g of [10, 15, 20, 25]) for (const lado of [1, -1]) { const aberto = c(0.1, 0.1); aberto[15].x = 0.9; aberto[16].x = 0.1; assert.equal(await contar([baixo, ...vezes(20, (i) => girar(aberto, lado * g * Math.sin(i / 6))), baixo]), 0, g * lado + ' graus'); }
});
test('CA-4: punho fora da imagem com o cotovelo no alto conta uma vez', async () => assert.equal(await contar([baixo, ...vezes(10, () => punhoPerdido(c(-0.8, 0.8), 16)), baixo]), 1));
test('CA-5: o outro braço escondido não trava a contagem', async () => {
  const some = (l) => { const s = punhoPerdido(l, 15); s[13].visibility = 0.1; return s; };
  assert.equal(await contar([some(baixo), some(c(-0.8, 0.8)), some(baixo), some(c(-0.8, 0.8)), some(baixo)]), 2);
});
test('CA-6: sem ver os ombros ou sem corpo, mantém o que sabia', async () => {
  const sem = c(-0.8, -0.8); sem[11].visibility = 0.1; assert.equal(await contar([baixo, c(-0.8, 0.8), sem, null, c(-0.8, 0.8), baixo]), 1);
});
