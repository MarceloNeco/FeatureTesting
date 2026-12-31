// Os lugares da descida de bicicleta trocam no caminho (FICHA-CAMADA-11.md, RN-125 a RN-127; CA-173; CA-174, CA-183 e CA-177 na primeira troca; CA-184). As outras duas trocas: bicicleta-trocas.test.js; a roça e a praia: bicicleta-quatro-lugares.test.js.
// O jogo fica parado e o teste põe a descida em cada ponto (tempo e metros). O que a cena conta vem em Descida.enfeites(): "lugar" (onde ela está, as fronteiras, o ar) e
// "beira" (cada coisa da beira e cada obstáculo na tela: [peça, lugar, metros desde o começo, lado, desenho, x na tela, y na tela]; a tela vai de -1 a 1). As peças da mata têm o teste delas em bicicleta-floresta.test.js.
import test from 'node:test'; import assert from 'node:assert/strict'; import { existsSync, readFileSync } from 'node:fs';
import { TEMAS } from '../temas.js'; import { VISAO, OUTROS, ERROS, abrir, cores, claro, longe, naLousa, AOLADO, quadroAQuadro, chaoNaTela, nadaReto, conta } from './lugares-ajuda.js';

test('RN-125: a lista de lugares fica no tema; só a bicicleta tem lugares', () => {
  const L = TEMAS.bicicleta.lugares; assert.ok(Array.isArray(L), 'falta a lista de lugares da bicicleta'); assert.deepEqual(L.map((l) => l.nome), ['chapada', 'floresta', 'roca', 'praia']); for (const l of L) assert.ok(['chapada', 'floresta', 'roca', 'praia'].includes(l.nome), 'nome de lugar fora da ficha: ' + l.nome);
  assert.deepEqual(L.slice(0, 3).map((l) => l.dura), [15, 15, 15], 'cada um dos três primeiros dura 15 segundos; a praia vai até o fim'); assert.deepEqual(L.slice(2).map((l) => l.curva), [1.2, 1.2], 'a curva da roça e da praia'); assert.equal(new Set(L.map((l) => l.chao)).size, 4); assert.equal(new Set(L.map((l) => l.perto)).size, 4); for (const l of L) { for (const k of ['chao', 'perto']) assert.ok(l[k] && existsSync(new URL('../bicicleta/' + l[k], import.meta.url)), `${l.nome}: falta a imagem "${k}"`); assert.ok(l.curva > 0, l.nome + ': falta a força da curva'); }
  assert.ok(Math.abs(L[1].curva / L[0].curva - 1.5) < 1e-9, 'RN-127: a curva da mata é uma vez e meia a da chapada'); assert.notEqual(L[1].chao, L[0].chao); assert.notEqual(L[1].perto, L[0].perto); assert.ok(L[1].sufixo, 'a mata diz o sufixo das peças dela');
  for (const k of OUTROS) assert.equal(TEMAS[k].lugares, undefined, k + ' não tem lugares');
});

/** Uma descida inteira com as regras de verdade, um passo de cada vez (sem esperar o relógio). bate: de quantos em quantos segundos ela bate (0 = nunca). */
const descer = (p, bate) => p.evaluate(async (bate) => {
  const R = await import(new URL('regras.js', location.href).href), aj = Descida.aj, d = Descida.J.d = R.criarDescida(aj, 7, true), r = { visto: [], fronteiras: {}, moveu: 0, batidas: 0 }; Descida.J.rodando = false; d.livreAte = 1e9; let bati = 0, antes = '';
  while (d.t < 59.9) {
    R.passo(d, aj, 0, 0.05, {}); if (bate && d.t - bati >= bate) { bati = d.t; d.vel = aj.vel * 0.35; r.batidas++; } Descida.pinta(0.05); const L = Descida.enfeites().lugar;
    if (L.agora !== antes) { r.visto.push([L.agora, +d.t.toFixed(2), Math.round(d.dist)]); antes = L.agora; }
    for (const f of L.fronteiras) { const nome = f.de + '>' + f.para, x = r.fronteiras[nome] = r.fronteiras[nome] || { em: f.em, t: d.t, falta: f.em - d.dist }; r.moveu = Math.max(r.moveu, Math.abs(f.em - x.em)); }
  }
  r.fim = Descida.enfeites().lugar.agora; r.lista = Descida.enfeites().lugar.lista; r.metros = Math.round(d.dist); return r;
}, bate);
test('CA-173 e RN-126: numa descida sem batida ela passa pelos quatro lugares, na ordem e na hora, e termina na praia; com muitas batidas chega mais tarde, mas chega', async () => {
  const p = await abrir(), limpa = await descer(p, 0), batida = await descer(p, 1.2), ORDEM = ['chapada', 'floresta', 'roca', 'praia']; await p.context().close();
  console.log(`troca de lugar: sem batida ${limpa.visto.map((v) => v[0] + ' ' + v[1] + ' s (' + v[2] + ' m)').join(', ')}; com ${batida.batidas} batidas ${batida.visto.map((v) => v[0] + ' ' + v[1] + ' s').join(', ')}`);
  assert.deepEqual(limpa.lista, ORDEM); assert.ok(batida.batidas > 30, 'a descida de teste bate muito: ' + batida.batidas);
  for (const [nome, r] of [['sem batida', limpa], ['com batidas', batida]]) {
    assert.deepEqual(r.visto.map((v) => v[0]), ORDEM, nome + ', os lugares por que ela passou: ' + JSON.stringify(r.visto)); assert.equal(r.fim, 'praia'); assert.equal(r.moveu, 0, nome + ': a fronteira não sai do lugar');
    assert.deepEqual(Object.keys(r.fronteiras), ['chapada>floresta', 'floresta>roca', 'roca>praia']); for (const k in r.fronteiras) assert.ok(r.fronteiras[k].falta > VISAO, `${nome}: a fronteira ${k} é marcada além do que a tela desenha: nasceu a ${r.fronteiras[k].falta.toFixed(0)} m`);
  }
  for (const k of [1, 2, 3]) { assert.ok(Math.abs(limpa.visto[k][1] - 15 * k) <= 3, `sem batida, ${ORDEM[k]} começou aos ${limpa.visto[k][1]} s`); assert.ok(batida.visto[k][1] > limpa.visto[k][1], 'quem bate muito chega mais tarde'); }
  assert.ok(batida.visto[3][1] <= 57, 'com muitas batidas ainda sobra praia: chegou aos ' + batida.visto[3][1] + ' s');
});

test('RN-126: o tempo que pula e a descida nova (o teste mexe no tempo e nos metros à mão)', async () => {
  const p = await abrir(), lugares = (e) => [...new Set(e.beira.map((b) => b[1]))].sort().join();
  const r = await p.evaluate(() => {
    const r = {}, ve = (e) => ({ agora: e.lugar.agora, n: e.lugar.fronteiras.length, em: e.lugar.fronteiras[0] ? e.lugar.fronteiras[0].em : null, beira: e.beira, mistura: e.lugar.mistura });
    r.comeco = ve(T.poe(0, 300)); r.pulou = ve(T.poe(20, 300)); r.voltou = ve(T.poe(2, 300)); r.marcou = ve(T.poe(14, 300)); r.depois = ve(T.poe(16, 350)); r.antes = ve(T.poe(17, r.marcou.em - 1)); r.passou = ve(T.poe(17, r.marcou.em + 1)); r.longe = ve(T.poe(18, r.marcou.em + 200)); r.fim = ve(T.poe(50, 900)); return r;
  });
  assert.deepEqual([r.comeco.agora, r.comeco.n, lugares(r.comeco)], ['chapada', 0, 'chapada'], 'no começo é tudo chapada');
  assert.equal(r.pulou.agora, 'floresta', 'o tempo pulou para depois da troca sem fronteira marcada: o lugar é o que o tempo diz'); assert.equal(lugares(r.pulou), 'floresta'); assert.equal(r.pulou.mistura, 1);
  assert.deepEqual([r.voltou.agora, r.voltou.n, lugares(r.voltou), r.voltou.mistura], ['chapada', 0, 'chapada', 0], 'o tempo voltou: é descida nova, começa de novo na chapada');
  assert.equal(r.marcou.agora, 'chapada'); assert.ok(r.marcou.em - 300 > VISAO, 'a fronteira nasce além do que a tela desenha: ' + (r.marcou.em - 300)); assert.equal(lugares(r.marcou), 'chapada', 'ao marcar a fronteira nada muda na tela');
  assert.equal(r.depois.em, r.marcou.em, 'depois de marcada, a fronteira não sai do lugar'); assert.equal(r.antes.agora, 'chapada'); assert.equal(r.passou.agora, 'floresta'); assert.equal(r.passou.em, r.marcou.em); assert.deepEqual([r.longe.agora, lugares(r.longe), r.longe.mistura], ['floresta', 'floresta', 1]); assert.equal(r.fim.agora, 'praia', 'o tempo pulou para o fim: o lugar é o que o tempo diz');
  // a partida seguinte começa de novo na chapada, tenha o jogo reaberto o cenário ou não
  await p.evaluate(() => { T.poe(50, 900); Descida.J.rodando = true; document.getElementById('sair').click(); }); await p.click('#btDedo'); await p.waitForFunction(() => Descida.J.rodando && !(Descida.J.contagem > 0) && Descida.J.d.dist > 1);
  const nova = await p.evaluate(() => { const L = Descida.enfeites().lugar; return [L.agora, L.fronteiras.length]; }); assert.deepEqual(nova, ['chapada', 0], 'a partida seguinte'); await p.context().close();
});

test('CA-174 (quadro a quadro, com as sombras ligadas): na troca nada aparece, some ou muda de desenho a menos de 40 m dela, e o ar não dá salto', () => quadroAQuadro(0));

test('CA-174 (na tela): o chão dos dois lugares se mistura sem emenda dura, e o fundo e a névoa não dão salto', () => chaoNaTela(0));

test('CA-183: na mata a curva do desenho é uma vez e meia a da chapada, passa aos poucos, e nada fica reto na chapada, na travessia e na mata', () => nadaReto(0));

test('CA-177 (na troca, com as sombras ligadas): até 40 desenhos e 300 mil triângulos com os dois lugares na tela', () => conta(0));

/** As peças que o pacote da bicicleta traz para um lugar (nomes "peça@lugar"), lidas do cabeçalho do arquivo. */
const pecasDe = (lugar) => { const bin = readFileSync(new URL('../bicicleta/modelos.bin', import.meta.url)), n = bin.readUInt32LE(0); return Object.keys(JSON.parse(bin.subarray(4, 4 + n))).filter((k) => k.endsWith('@' + lugar)).map((k) => k.split('@')[0]); };
test('RN-127 e CA-184: na mata a beira fecha dos dois lados, também nas faixas laterais da tela deitada; cada peça da mata que o pacote traz é a desenhada', async () => {
  const p = await abrir({ nivel: 2, viewport: { width: 960, height: 540 } }), F = await p.evaluate(() => T.fronteira(300)), ALTAS = ['mangueira', 'jacaranda', 'casa'];
  const lados = (e, pecas) => [-1, 1].map((l) => e.beira.filter((b) => pecas.includes(b[0]) && b[3] * l > 0).length), ve = (x) => p.evaluate((x) => { Descida.curvar(0); const e = T.poe(14, x); Descida.curvar(null); return e; }, x), chapada = await ve(F - 200), mata = await ve(F + 260);
  assert.ok(chapada.beira.length && chapada.beira.every((b) => b[1] === 'chapada' && b[4] === ''), 'na chapada, tudo é da chapada'); assert.ok(mata.beira.length && mata.beira.every((b) => b[1] === 'floresta'), 'no fundo da mata, tudo é da mata');
  const arvM = lados(mata, ['mangueira', 'jacaranda']), arvC = lados(chapada, ['mangueira', 'jacaranda']), fundoM = lados(mata, ['casa']), sam = lados(mata, ['moita']);
  assert.ok(Math.min(...arvM) >= 2 * Math.max(1, ...arvC), `a mata tem muito mais árvore que a chapada, dos dois lados: ${arvM} e ${arvC}`); assert.ok(Math.min(...sam) >= 8, 'samambaias dos dois lados: ' + sam);
  assert.ok(Math.min(...fundoM) >= 10, 'a cortina de mata fecha os dois lados, quase sem vão: ' + fundoM); assert.deepEqual(mata.paredoes, fundoM, 'a cena conta o que fecha cada lado');
  // tela deitada: o pé de árvores e cortinas cai nas duas faixas laterais (o quinto de cada lado), a menos de 60 m dela
  const naFaixa = [-1, 1].map((l) => mata.beira.filter((b) => ALTAS.includes(b[0]) && b[5] * l > 0.6 && b[5] * l <= 1 && Math.abs(b[6]) < 1 && b[2] - (F + 260) < 60).length); assert.ok(Math.min(...naFaixa) >= 3, 'coisas altas de beira nas duas faixas laterais da tela deitada: ' + naFaixa);
  // o contrato das peças: a que tem desenho da mata no pacote é desenhada com ele; a que não tem usa a da chapada
  const tem = pecasDe('floresta'), usadas = {}; for (const b of mata.beira) (usadas[b[0]] = usadas[b[0]] || new Set()).add(b[4]);
  for (const peca in usadas) assert.deepEqual([...usadas[peca]], [tem.includes(peca) ? 'floresta' : ''], `a peça "${peca}" na mata`); for (const peca of tem) if (peca !== 'cupim') assert.ok(usadas[peca], `o pacote traz "${peca}@floresta" e a mata não usa`);
  console.log('peças da mata no pacote:', tem.join(', ') || 'nenhuma ainda (a mata usa as da chapada)'); await p.context().close();
});

test('revisão, RN-127: a mata não começa com uma parede lisa: a cortina só entra atrás das primeiras árvores; e a mata é cheia de árvore', async () => {
  const p = await abrir({ viewport: { width: 960, height: 540 }, nivel: 2 }), r = await p.evaluate(() => { const F = T.fronteira(300), l = (e, q) => [-1, 1].map((k) => e.beira.filter((b) => b[0] === q && b[1] === 'floresta' && b[3] * k > 0).map((b) => b[2] - F)); const e = T.poe(14, F - 20); return { cortina: l(e, 'casa'), arvores: l(e, 'mangueira'), funda: T.poe(20, F + 260).beira.filter((b) => ['mangueira', 'jacaranda'].includes(b[0])).length }; });
  for (const k of [0, 1]) { const lado = k ? 'direita' : 'esquerda', primeira = Math.min(...r.cortina[k]); assert.ok(r.cortina[k].length >= 5, `cortina na ${lado}: ${r.cortina[k].length}`); assert.ok(primeira >= 15, `a cortina da ${lado} começa a ${primeira.toFixed(1)} m da fronteira, sem nada na frente`); const na = r.arvores[k].filter((s) => s < primeira).length; assert.ok(na >= 4, `árvores na frente da cortina da ${lado}: ${na}`); }
  console.log('árvores no fundo da mata:', r.funda); assert.ok(r.funda >= 70, 'árvores na tela, no fundo da mata: ' + r.funda); await p.context().close();
});
test('revisão, RN-127: na curva da mata as árvores do fundo somem na névoa, sem recortes claros com buracos escuros', async () => {
  const p = await abrir({ viewport: { width: 960, height: 540 }, nivel: 1 }); await p.evaluate(async () => { Descida.J.d.semObstaculos = true; const F = T.fronteira(120); Descida.nitidez(1); Descida.curvar(-1); T.poe(20, F + 300); await T.quadros(3); });
  const png = (await p.screenshot()).toString('base64'), saltos = await naLousa(async (png) => { const i = new Image(); i.src = 'data:image/png;base64,' + png; await i.decode(); const c = document.createElement('canvas'); c.width = 960; c.height = 540; const g = c.getContext('2d'); g.drawImage(i, 0, 0); const W = 115, d = g.getImageData(325, 140, W, 72).data, l = (k) => d[k * 4] * 0.3 + d[k * 4 + 1] * 0.6 + d[k * 4 + 2] * 0.1; let n = 0; for (let k = 0; k < W * 72 - 1; k++) if (k % W < W - 1 && Math.abs(l(k) - l(k + 1)) > 60) n++; return n; }, png);
  console.log('pontos em que o claro vira escuro de repente:', saltos); assert.ok(saltos <= 120, 'recortes claros com buracos escuros no fundo da mata: ' + saltos); await p.context().close();
});
test('RN-126: a poeira, o respingo e os cacos são da cor do lugar onde ela está', () => {
  const L = TEMAS.bicicleta.lugares, C = TEMAS.bicicleta; for (const k of ['ciscos', 'respingo']) assert.equal(new Set(L.map((l) => JSON.stringify(l[k] || C[k]))).size, 4, k + ': cada lugar tem a sua cor');
  const cena = readFileSync(new URL('../cena.js', import.meta.url), 'utf8'); assert.equal((cena.match(/\btema\.(ciscos|respingo|cacos)\[/g) || []).length, 0, 'a cena usa a cor do cenário, e não a do lugar'); assert.ok((cena.match(/ondeEla\.(ciscos|respingo)\[/g) || []).length >= 4);
});
test('WebGL 1 (a TV de 2021 sem o 3D novo): a troca de lugar desenha, com o chão misturado e a curva', async () => {
  const p = await abrir({ nivel: 3, sem: ['webgl2'] }), F = await p.evaluate(() => { Descida.J.d.semObstaculos = true; return T.fronteira(400); });
  const um = await p.evaluate(() => { const gl = document.getElementById('mundo').getContext('webgl'); return !!gl && !(typeof WebGL2RenderingContext !== 'undefined' && gl instanceof WebGL2RenderingContext); }); assert.ok(um, 'tinha de estar no WebGL 1');
  const ve = async (t, x) => { await p.evaluate(async ([t, x]) => { T.poe(t, x); await T.quadros(4); }, [t, x]); return (await cores(p, [AOLADO]))[0]; };
  const chapada = await ve(0, F + 30), mata = await ve(14, (await p.evaluate(() => T.fronteira(400))) + 30), reto = await p.evaluate(async () => { Descida.curvar(1); Descida.pinta(0); await T.quadros(4); const r = Descida.semCurva(); Descida.curvar(null); return r; });
  assert.ok(claro(chapada) > 20 && claro(mata) > 20, `o chão aparece nos dois lugares: ${chapada.map(Math.round)} e ${mata.map(Math.round)}`); assert.ok(longe(chapada, mata) > 8, 'o chão da mata é outro: ' + longe(chapada, mata).toFixed(1)); assert.deepEqual(reto, []);
  await p.evaluate(async (F) => { T.poe(14, F - 12); await T.quadros(4); }, F); assert.equal(await p.evaluate(() => Descida.enfeites().lugar.agora), 'chapada'); await p.context().close();
});

// Medido na versão anterior aos lugares (commit 7437396), com o jogo parado, sem obstáculos, no nível 4: [desenhos, triângulos] a 200, 420 e 700 m.
// Os triângulos têm folga de 3 %: na neve, o teleférico e os bichos andam com o relógio, e a conta muda um pouco de uma vez para a outra (medido: menos de 1 %).
const ANTES = { sitio: [[21, 97418], [20, 91856], [21, 96407]], neve: [[24, 78335], [24, 77481], [24, 81152]], skate: [[23, 112033], [23, 107874], [23, 113616]] };
test('guarda: os outros três cenários não têm lugares (os mesmos desenhos e triângulos de antes, nada da mata baixado)', async () => {
  for (const cenario of OUTROS) {
    const pedidos = [], p = await abrir({ cenario, pedidos }), r = [];
    for (const x of [200, 420, 700]) r.push(await p.evaluate(async (x) => { const d = Descida.J.d; d.semObstaculos = true; d.t = 30; d.dist = x; Descida.pinta(0); await T.quadros(4); return [Descida.desenhos(), Descida.triangulos()]; }, x));
    const e = await p.evaluate(() => Descida.enfeites()); assert.equal(e.lugar, null, cenario + ' não tem lugares'); assert.deepEqual(r.map((x) => x[0]), ANTES[cenario].map((x) => x[0]), cenario + ' mudou de número de desenhos'); r.forEach((x, k) => assert.ok(Math.abs(x[1] / ANTES[cenario][k][1] - 1) < 0.03, cenario + ' mudou de triângulos: ' + JSON.stringify(r))); assert.equal(await p.evaluate(() => Descida.curva() - Descida.curvaEm(700)), 0, cenario + ': a curva é a de sempre');
    assert.deepEqual(pedidos.filter((u) => /floresta|roca|praia|\/bicicleta\//.test(u)), [], cenario + ' baixou coisa da bicicleta'); await p.context().close();
  }
});
test('os lugares da bicicleta são baixados com ela', async () => {
  const pedidos = [], p = await abrir({ pedidos }); for (const l of TEMAS.bicicleta.lugares) for (const k of ['chao', 'perto']) assert.equal(pedidos.filter((u) => u.endsWith('/bicicleta/' + l[k])).length, 1, l[k] + ' é baixada uma vez'); await p.context().close();
});
test('nenhum erro de página nos lugares', () => assert.deepEqual(ERROS, []));
