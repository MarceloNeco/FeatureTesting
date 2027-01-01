// A roça e a praia, os dois últimos lugares da descida de bicicleta (FICHA-CAMADA-11.md, fatia 3): o que cada uma mostra na trilha (RN-128, RN-129; CA-170, CA-182, CA-187 a CA-189).
// As peças e as imagens têm testes próprios: bicicleta-roca.test.js e bicicleta-praia.test.js.
import { readFileSync } from 'node:fs'; import test from 'node:test'; import assert from 'node:assert/strict'; import { TEMAS } from '../temas.js'; import { ERROS, abrir, naLousa } from './lugares-ajuda.js';
const DEITADA = { width: 960, height: 540 }, LUGARES = ['chapada', 'floresta', 'roca', 'praia'], OBSTACULOS = ['feno', 'cupim', 'tronco', 'galho', 'rampa'];
/** Põe a descida bem dentro do lugar número k (0 a 3), a "dentro" metros da entrada dele, com a trilha reta; devolve o que a cena conta. */
const dentroDe = (p, k, dentro, dt = 0) => p.evaluate(([k, dentro, dt]) => { Descida.curvar(0); const F = k ? T.fronteira(300, k - 1) : 300; const e = T.poe(k ? T.hora(k - 1) : 0, F + dentro, dt); return { ...e, F, dist: F + dentro }; }, [k, dentro, dt]);

test('CA-182: na tela deitada, em cada um dos quatro lugares há coisas da beira nas duas faixas laterais, em qualquer ponto', async () => {
  const p = await abrir({ nivel: 2, viewport: DEITADA }), vazios = [];
  for (let k = 0; k < 4; k++) for (let x = 15; x <= 140; x += 25) { const e = await dentroDe(p, k, x); assert.equal(e.lugar.agora, LUGARES[k]);
    const n = [-1, 1].map((l) => e.beira.filter((b) => !['cerca', ...OBSTACULOS].includes(b[0]) && b[5] * l > 0.6 && b[5] * l <= 1.05 && Math.abs(b[6]) < 1 && b[2] - e.dist < 70).length); if (Math.min(...n) < 1) vazios.push(`${LUGARES[k]} a ${x} m da entrada: ${n}`); }
  await p.context().close(); assert.deepEqual(vazios, [], 'faixas laterais vazias');
});
test('RN-128: na roça tudo é da roça: cerca dos dois lados sem falha, milharal em blocos com vãos, vacas; os obstáculos são os da terra', async () => {
  const p = await abrir({ nivel: 2, viewport: DEITADA }), l = []; for (const x of [15, 60, 100]) l.push(await dentroDe(p, 2, x)); await p.context().close();
  for (const e of l) { const meus = e.beira.filter((b) => b[1] === 'roca'), lado = (q, s) => meus.filter((b) => b[0] === q && b[3] * s > 0);
    for (const s of [-1, 1]) { const c = lado('cerca', s).map((b) => b[2]).sort((a, b) => a - b); for (let i = 1; i < c.length; i++) assert.ok(c[i] - c[i - 1] < 2.6, 'falta um pedaço de cerca'); const m = lado('casa', s).length; assert.ok(m >= 2 && m <= 8, 'blocos de milho de um lado: ' + m); }
    for (const b of meus) assert.equal(b[4], OBSTACULOS.includes(b[0]) ? '' : 'roca', `a peça "${b[0]}" na roça`); }
  assert.ok(l.some((e) => e.beira.some((b) => b[0] === 'vaca' && b[1] === 'roca')), 'há vacas na roça');
});
test('CA-187: a porteira aparece uma vez só, na entrada, e a pista fica livre; o cata-vento fica parado e a roda dele gira', async () => {
  const p = await abrir({ nivel: 2 }), so = (e, q) => e.beira.filter((b) => b[0] === q), antes = await dentroDe(p, 2, -30), dentro = await dentroDe(p, 2, 20);
  assert.equal(so(antes, 'porteira').length, 1, 'uma porteira'); const [, lugar, em, x, desenho] = so(antes, 'porteira')[0]; assert.ok(em - antes.F >= 0 && em - antes.F <= 8, 'na entrada: a ' + (em - antes.F) + ' m da fronteira'); assert.deepEqual([lugar, desenho], ['roca', 'roca']); assert.ok(Math.abs(x) < 0.01, 'no meio da pista');
  for (const x2 of [60, 120, 180]) assert.equal(so(await dentroDe(p, 2, x2), 'porteira').length, 0, 'não se repete');
  assert.equal(so(dentro, 'catavento').length, 1, 'um cata-vento'); assert.equal(so(dentro, 'roda').length, 1); assert.ok(Math.abs(so(dentro, 'catavento')[0][3]) > 5 + 4, 'o cata-vento fica fora da pista');
  const [, , torreEm, torreX] = so(dentro, 'catavento')[0], atravessa = dentro.beira.filter((b) => ['mangueira', 'jacaranda', 'casa', 'vaca', 'pedra'].includes(b[0]) && b[3] * torreX > 0 && Math.abs(b[2] - torreEm) < 5); assert.deepEqual(atravessa.map((b) => b[0]), [], 'árvore, milho ou bicho atravessado na torre');
  await dentroDe(p, 2, 20); const gira = await p.evaluate(async () => { const v = [], d = Descida.J.d; for (let i = 0; i < 6; i++) { Descida.pinta(0.1); const e = Descida.enfeites(); v.push([e.roda, e.beira.find((b) => b[0] === 'catavento').slice(2, 4), e.beira.find((b) => b[0] === 'roda').slice(2, 4)]); } return v; });
  for (let i = 1; i < 6; i++) { const passo = Math.abs(gira[i][0] - gira[i - 1][0]); assert.ok(Math.min(passo, Math.PI * 2 - passo) > 0.03, 'a roda não girou: ' + gira.map((g) => g[0])); assert.deepEqual(gira[i].slice(1), gira[0].slice(1), 'a torre e o eixo ficam parados'); }
  for (const k of [0, 1, 3]) { const e = await dentroDe(p, k, 40); for (const q of ['porteira', 'catavento', 'roda']) assert.equal(e.beira.filter((b) => b[0] === q).length, 0, `${q} fora da roça (${LUGARES[k]})`); } await p.context().close();
});
test('CA-170 (ciclovia): na praia os cinco obstáculos são os da praia; nos outros três lugares, nenhum deles é', async () => {
  const p = await abrir({ nivel: 2 }), visto = {}; for (let k = 0; k < 4; k++) for (const x of [2, 60, 110]) for (const b of (await dentroDe(p, k, x)).beira) if (OBSTACULOS.includes(b[0])) (visto[b[1]] = visto[b[1]] || {})[b[0] + '|' + b[4]] = 1; await p.context().close();
  assert.ok(Object.keys(visto.praia).length >= 3, 'poucos obstáculos na praia para o teste valer: ' + Object.keys(visto.praia)); for (const x of Object.keys(visto.praia)) assert.equal(x.split('|')[1], 'praia', 'obstáculo da terra na praia: ' + x);
  for (const l of ['chapada', 'floresta', 'roca']) for (const x of Object.keys(visto[l])) assert.notEqual(x.split('|')[1], 'praia', `obstáculo da praia em ${l}: ${x}`);
});
/** Lê uma linha da tela, do meio para um lado, e diz por que cores ela passa: [nome, quantos pontos]. Medido: a faixa é 225, 223, 216 (quase neutra) e a areia mais clara é 230, 218, 173. */
const linha = async (p, y, l) => { const png = (await p.screenshot()).toString('base64'); return naLousa(async ([png, y, l]) => { const i = new Image(); i.src = 'data:image/png;base64,' + png; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d'); g.drawImage(i, 0, 0);
  const d = g.getImageData(0, y, i.width, 1).data, r = []; for (let x = i.width / 2 + l * 90; x >= 0 && x < i.width; x += l) { const [R, G, B] = d.slice(x * 4, x * 4 + 3), nome = R > 1.55 * G && R > 1.55 * B ? 'vermelho' : Math.min(R, G, B) > 175 && Math.max(R, G, B) - Math.min(R, G, B) < 22 ? 'branco' : R >= G && G > B && R > 120 && R < 1.5 * G ? 'areia' : 'outra'; const u = r[r.length - 1]; if (u && u[0] === nome) u[1]++; else r.push([nome, 1]); } return r; }, [png, y, l]); };
test('CA-188: na praia a pista é vermelha, com a faixa branca nas duas beiras, e do lado de fora é areia; nos outros lugares não há faixa', async () => {
  for (const sem of [null, ['webgl2']]) { const p = await abrir({ nivel: 2, viewport: DEITADA, sem }); await p.evaluate(() => { Descida.J.d.semObstaculos = true; }); await dentroDe(p, 3, 60); await p.evaluate(() => T.quadros(4));
    for (const l of [-1, 1]) { let boas = 0; const vi = []; for (const y of [330, 345, 360, 375]) { const c = (await linha(p, y, l)).filter((x) => x[1] >= 3), i = c.findIndex((x) => x[0] === 'branco'), v = c.slice(0, i).reduce((a, x) => a + (x[0] === 'vermelho' ? x[1] : 0), 0), a = c.slice(i + 1).reduce((s, x) => s + (x[0] === 'areia' ? x[1] : 0), 0); vi.push(c.map((x) => x.join(' ')).join(', ')); if (i > 0 && v >= 60 && a >= 15) boas++; }
      assert.ok(boas >= 2, `${sem ? 'WebGL 1, ' : ''}lado ${l}: vermelho, branco e areia nesta ordem em só ${boas} de 4 linhas: ${vi.join(' // ')}`); }
    if (!sem) for (const k of [0, 1, 2]) { await dentroDe(p, k, 60); await p.evaluate(() => T.quadros(4)); for (const l of [-1, 1]) { const c = await linha(p, 360, l); assert.ok(!c.some((x) => x[0] === 'branco' && x[1] >= 6), `faixa branca em ${LUGARES[k]}: ${JSON.stringify(c)}`); } }
    assert.deepEqual(await p.evaluate(() => { Descida.curvar(1); Descida.pinta(0); const r = Descida.semCurva(); Descida.curvar(null); return r; }), []); await p.context().close(); }
});
// Os dois pontos da revisão independente (31/Dez/2026).
test('CA-188 na troca: a faixa branca só existe do lado da praia; chegando nela não há faixa na beira da estrada de terra, e depois de entrar há sempre', async () => {
  const p = await abrir({ nivel: 4, viewport: DEITADA }); const F = await p.evaluate(() => { Descida.J.d.semObstaculos = true; Descida.curvar(0); return T.fronteira(700, 2); }), vi = [];
  for (let falta = 40; falta >= -20; falta -= 4) { await p.evaluate(async (x) => { T.poe(T.hora(2), x); await T.quadros(); }, F - falta); let n = 0; for (const l of [-1, 1]) if ((await linha(p, 360, l)).some((x) => x[0] === 'branco' && x[1] >= 6)) n++; vi.push(n); } await p.context().close();
  assert.deepEqual(vi.slice(0, 5), [0, 0, 0, 0, 0], 'faixa branca na estrada de terra: ' + vi); assert.deepEqual(vi.slice(-5), [2, 2, 2, 2, 2], 'falta a faixa branca na praia: ' + vi); assert.ok(vi.every((n, k) => !k || n >= vi[k - 1]), 'a faixa aparece e some: ' + vi);
});
test('RN-129: o fundo pintado da praia não tem outra pista: a única ciclovia é a do jogo', async () => {
  const r = await naLousa(async (b) => { const i = new Image(); i.src = 'data:image/webp;base64,' + b; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d'); g.drawImage(i, 0, 0); let maior = 0, onde = 0;
    for (let y = Math.round(i.height * 0.72); y < i.height; y += 4) { const d = g.getImageData(0, y, i.width, 1).data; let n = 0; for (let x = 0; x < i.width; x++) { n = d[x * 4] > 1.8 * d[x * 4 + 1] && d[x * 4] > 1.8 * d[x * 4 + 2] ? n + 1 : 0; if (n > maior) { maior = n; onde = y; } } } return { maior, onde }; }, readFileSync(new URL('../bicicleta/perto-praia.webp', import.meta.url)).toString('base64'));
  assert.ok(r.maior < 60, `um pedaço vermelho de ${r.maior} pontos de largura na areia do fundo (linha ${r.onde}): parece outra pista (toalha e guarda-sol têm até uns 50)`);
});
test('RN-129: na praia tudo é da praia: coqueiros, barracas e vários guarda-sóis abertos na tela, dos dois lados', async () => {
  const p = await abrir({ nivel: 2, viewport: DEITADA }); for (const x of [10, 50, 90, 130]) { const e = await dentroDe(p, 3, x), n = (q) => [-1, 1].map((l) => e.beira.filter((b) => b[0] === q && b[1] === 'praia' && b[3] * l > 0).length); for (const b of e.beira) if (b[1] === 'praia') assert.equal(b[4], 'praia', `a peça "${b[0]}" na praia`);
    assert.ok(Math.min(...n('vaca')) >= 3, `guarda-sóis a ${x} m da entrada: ${n('vaca')}`); assert.ok(n('mangueira').concat(n('jacaranda')).reduce((a, b) => a + b) >= 4, 'coqueiros'); assert.ok(n('casa').reduce((a, b) => a + b) >= 1, 'barracas'); } await p.context().close();
});
// O defeito visto nas fotos: na troca de fundo, retângulos claros no céu, porque a mistura usava a cor que a imagem guarda escondida onde é transparente.
test('RN-126: na troca de fundo, onde um dos dois é transparente aparece o céu com o outro por cima, sem retângulos nem manchas escuras', async () => {
  const p = await abrir({ nivel: 4 }); await p.evaluate(() => { Descida.J.d.semObstaculos = true; Descida.curvar(0); }); const X = 700, foto = async (f) => { await p.evaluate(f, X); await p.evaluate(() => T.quadros(4)); return (await p.screenshot({ clip: { x: 0, y: 130, width: 360, height: 60 } })).toString('base64'); };
  const roca = await foto((x) => { T.poe(0, x); T.poe(31, x); }), praia = await foto((x) => { T.poe(0, x); T.poe(46, x); }), meio = await foto((x) => { T.fronteira(x - 105, 2); T.poe(44, x); }), m = await p.evaluate(() => Descida.enfeites().lugar.mistura - 2); await p.context().close(); assert.ok(m > 0.4 && m < 0.6, 'o teste olha o meio da troca: ' + m);
  const r = await naLousa(async ([fotos, m]) => { const [a, b, c] = await Promise.all(fotos.map(async (f) => { const i = new Image(); i.src = 'data:image/png;base64,' + f; await i.decode(); const q = document.createElement('canvas'); q.width = i.width; q.height = i.height; const g = q.getContext('2d'); g.drawImage(i, 0, 0); return g.getImageData(0, 0, i.width, i.height).data; }));
    let mudam = 0, ruins = 0, soma = 0; for (let k = 0; k < a.length; k += 4) { let muda = 0, erro = 0; for (let j = 0; j < 3; j++) { muda = Math.max(muda, Math.abs(a[k + j] - b[k + j])); const e = Math.abs(c[k + j] - (a[k + j] * (1 - m) + b[k + j] * m)); erro = Math.max(erro, e); } if (muda > 12) { mudam++; soma += erro; if (erro > 14) ruins++; } } return { mudam, parte: ruins / mudam, media: soma / mudam }; }, [[roca, praia, meio], m]);
  console.log(`fundo no meio da troca (${m.toFixed(2)}): ${r.mudam} pontos mudam; ${(r.parte * 100).toFixed(0)} % longe do meio do caminho, erro médio ${r.media.toFixed(1)}`); assert.ok(r.mudam > 3000, 'poucos pontos mudam para a medida valer: ' + r.mudam); assert.ok(r.parte < 0.1, `${(r.parte * 100).toFixed(0)} % dos pontos do fundo saem do caminho entre os dois lugares`);
});
// Medido na versão publicada antes da fatia 3 (0.12.2, commit b38e876), com o jogo parado, sem obstáculos, no nível 4: desenhos, triângulos e quantas coisas de cada peça.
const ANTES = { chapada: [[19, 71013, { cerca: 30, casa: 6, mangueira: 7, jacaranda: 1, moita: 20, pedra: 8, vaca: 2 }], [19, 66300, { cerca: 32, casa: 7, mangueira: 6, jacaranda: 1, moita: 20, pedra: 5, vaca: 2 }]],
  floresta: [[18, 83252, { cerca: 30, casa: 24, mangueira: 14, jacaranda: 9, moita: 20, pedra: 2, vaca: 3 }], [18, 82170, { cerca: 32, casa: 23, mangueira: 16, jacaranda: 7, moita: 20, pedra: 3, vaca: 2 }]] };
test('CA-189: a chapada e a mata continuam iguais ao que está publicado (os mesmos desenhos, triângulos e coisas)', async () => {
  const p = await abrir(), r = await p.evaluate(async () => { const d = Descida.J.d; d.semObstaculos = true; Descida.nitidez(4); const conta = async (t, x) => { const e = T.poe(t, x), l = {}; await T.quadros(4); for (const b of e.beira) l[b[0]] = (l[b[0]] || 0) + 1; return [Descida.desenhos(), Descida.triangulos(), l]; };
    const r = { chapada: [await conta(0, 200), await conta(0, 700)] }; await conta(0, 100); await conta(14, 100); r.floresta = [await conta(14, 430), await conta(14, 700)]; return r; });
  await p.context().close(); assert.deepEqual(r, ANTES);
});
test('nenhum erro de página na roça e na praia', () => assert.deepEqual(ERROS, []));
