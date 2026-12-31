// Os lugares da descida de bicicleta trocam no caminho (FICHA-CAMADA-11.md, fatia 2: RN-125 a RN-127; CA-173, CA-174, CA-183, CA-184 e o CA-177 na troca).
// O jogo fica parado e o teste põe a descida em cada ponto (tempo e metros). O que a cena conta vem em Descida.enfeites(): "lugar" (onde ela está, as fronteiras, o ar) e
// "beira" (cada coisa da beira e cada obstáculo na tela: [peça, lugar, metros desde o começo, lado, desenho, x na tela, y na tela]; a tela vai de -1 a 1). As peças da mata têm o teste delas em bicicleta-floresta.test.js.
import test from 'node:test'; import assert from 'node:assert/strict'; import { existsSync, readFileSync } from 'node:fs';
import { TEMAS } from '../temas.js'; import { servir, chromium } from './util.js';
const W = 360, H = 740, VISAO = 110, OUTROS = ['sitio', 'neve', 'skate'];
let S, B, lousa; const ERROS = [];
test.before(async () => { S = await servir(); B = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] }); lousa = await (await B.newContext()).newPage(); }); test.after(async () => { await B.close(); S.close(); });

/** O que o teste usa dentro da página: parar o jogo, pôr a descida num ponto e desenhar, esperar a tela, marcar a fronteira. */
const AJUDA = () => { window.T = {
  para() { const d = Descida.J.d; Descida.J.rodando = false; d.x = 0; d.vx = 0; d.y = 0; d.vy = 0; d.noAr = false; d.livreAte = 1e9; return d; },
  poe(t, dist, dt = 0) { const d = Descida.J.d; d.t = t; d.dist = dist; Descida.pinta(dt); return Descida.enfeites(); },
  quadros: (n = 3) => new Promise((ok) => { const q = () => (n-- ? requestAnimationFrame(q) : ok()); q(); }),
  // volta ao começo (o tempo anda para trás: descida nova) e chega perto da hora da troca com a menina em "de": a fronteira é marcada lá na frente
  fronteira(de) { T.poe(0, de); return T.poe(14, de).lugar.fronteiras[0].em; }
}; };
async function abrir({ nivel = 4, cenario = 'bicicleta', viewport = { width: W, height: H }, sem = null, pedidos = null } = {}) {
  const c = await B.newContext({ viewport, deviceScaleFactor: 1 }), p = await c.newPage(); p.setDefaultTimeout(60000); p.on('pageerror', (e) => ERROS.push(String(e))); p.on('console', (m) => { if (/Shader Error/.test(m.text())) ERROS.push(m.text().slice(0, 300)); }); if (pedidos) p.on('request', (r) => pedidos.push(r.url()));
  if (sem) await p.addInitScript((quais) => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (q, ...o) { return quais.includes(q) ? null : g.call(this, q, ...o); }; }, sem);
  await p.route('**/kids/**', (r) => r.abort()); await p.goto(`http://localhost:${S.address().port}/FeatureTesting/descida-3d/?bicicleta&nivel=${nivel}`); await p.click(`#cenarios [data-cenario=${cenario}]`); await p.click('#btDedo');
  await p.waitForFunction(() => Descida.J.rodando && !(Descida.J.contagem > 0) && Descida.J.d.dist > 1); await p.addStyleTag({ content: '#hud,#barra,#btJoga,#aviso,#placa,#dica,#teclas,#placarOutro{visibility:hidden!important}' }); await p.evaluate(AJUDA); await p.evaluate((n) => { T.para(); Descida.nitidez(n); }, nivel); return p;
}
/** A cor média [r, g, b] de cada pedaço da tela; cada pedaço é [x0, y0, x1, y1], em partes da tela. */
async function cores(p, pedacos) {
  const png = (await p.screenshot()).toString('base64'), { width, height } = p.viewportSize();
  return lousa.evaluate(async ([png, w, h, pedacos]) => { const i = new Image(); i.src = 'data:image/png;base64,' + png; await i.decode(); const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.drawImage(i, 0, 0, w, h);
    return pedacos.map(([x0, y0, x1, y1]) => { const X = Math.round(x0 * w), Y = Math.round(y0 * h), d = g.getImageData(X, Y, Math.max(1, Math.round((x1 - x0) * w)), Math.max(1, Math.round((y1 - y0) * h))).data, s = [0, 0, 0]; for (let k = 0; k < d.length; k += 4) for (let j = 0; j < 3; j++) s[j] += d[k + j]; return s.map((v) => v / (d.length / 4)); }); }, [png, width, height, pedacos]);
}
const claro = (c) => c[0] * 0.3 + c[1] * 0.6 + c[2] * 0.1, longe = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

test('RN-125: a lista de lugares fica no tema; só a bicicleta tem lugares', () => {
  const L = TEMAS.bicicleta.lugares; assert.ok(Array.isArray(L) && L.length >= 2, 'falta a lista de lugares da bicicleta'); assert.deepEqual(L.slice(0, 2).map((l) => l.nome), ['chapada', 'floresta']); for (const l of L) assert.ok(['chapada', 'floresta', 'roca', 'praia'].includes(l.nome), 'nome de lugar fora da ficha: ' + l.nome);
  assert.equal(L[0].dura, 15, 'a chapada dura 15 segundos'); for (const l of L) { for (const k of ['chao', 'perto']) assert.ok(l[k] && existsSync(new URL('../bicicleta/' + l[k], import.meta.url)), `${l.nome}: falta a imagem "${k}"`); assert.ok(l.curva > 0, l.nome + ': falta a força da curva'); }
  assert.ok(Math.abs(L[1].curva / L[0].curva - 1.5) < 1e-9, 'RN-127: a curva da mata é uma vez e meia a da chapada'); assert.notEqual(L[1].chao, L[0].chao); assert.notEqual(L[1].perto, L[0].perto); assert.ok(L[1].sufixo, 'a mata diz o sufixo das peças dela');
  for (const k of OUTROS) assert.equal(TEMAS[k].lugares, undefined, k + ' não tem lugares');
});

/** Uma descida inteira com as regras de verdade, um passo de cada vez (sem esperar o relógio). bate: de quantos em quantos segundos ela bate (0 = nunca). */
const descer = (p, bate) => p.evaluate(async (bate) => {
  const R = await import(new URL('regras.js', location.href).href), aj = Descida.aj, d = Descida.J.d = R.criarDescida(aj, 7, true), r = { visto: [], fronteira: null, moveu: 0, voltou: false, batidas: 0 }; Descida.J.rodando = false; d.livreAte = 1e9; let bati = 0, antes = '';
  while (d.t < 59.9) {
    R.passo(d, aj, 0, 0.05, {}); if (bate && d.t - bati >= bate) { bati = d.t; d.vel = aj.vel * 0.35; r.batidas++; } Descida.pinta(0.05); const L = Descida.enfeites().lugar, f = L.fronteiras[0];
    if (L.agora !== antes) { r.visto.push([L.agora, +d.t.toFixed(2), Math.round(d.dist)]); if (antes === 'floresta') r.voltou = true; antes = L.agora; }
    if (f && !r.fronteira) r.fronteira = { em: f.em, t: d.t, falta: f.em - d.dist, de: f.de, para: f.para }; if (f && r.fronteira) r.moveu = Math.max(r.moveu, Math.abs(f.em - r.fronteira.em));
  }
  r.fim = Descida.enfeites().lugar.agora; r.lista = Descida.enfeites().lugar.lista; r.metros = Math.round(d.dist); return r;
}, bate);
test('CA-173 e RN-126: numa descida sem batida ela sai da chapada entre 12 e 18 s e termina na mata; com muitas batidas chega mais tarde, mas chega', async () => {
  const p = await abrir(), limpa = await descer(p, 0), batida = await descer(p, 1.2); await p.context().close();
  assert.deepEqual(limpa.lista.slice(0, 2), ['chapada', 'floresta']); assert.deepEqual(limpa.visto.map((v) => v[0]), ['chapada', 'floresta'], 'os lugares por que ela passou: ' + JSON.stringify(limpa.visto));
  const troca = limpa.visto[1][1]; assert.ok(troca >= 12 && troca <= 18, 'sem batida, a troca foi aos ' + troca + ' s'); assert.equal(limpa.fim, 'floresta'); assert.ok(!limpa.voltou);
  assert.deepEqual([limpa.fronteira.de, limpa.fronteira.para], ['chapada', 'floresta']); assert.ok(limpa.fronteira.falta > VISAO, 'a fronteira é marcada além do que a tela desenha: nasceu a ' + limpa.fronteira.falta.toFixed(0) + ' m'); assert.equal(limpa.moveu, 0, 'a fronteira não sai do lugar');
  assert.ok(batida.batidas > 30, 'a descida de teste bate muito: ' + batida.batidas); assert.deepEqual(batida.visto.map((v) => v[0]), ['chapada', 'floresta'], JSON.stringify(batida.visto)); assert.equal(batida.fim, 'floresta'); assert.equal(batida.moveu, 0); assert.ok(batida.visto[1][1] > troca, 'quem bate muito chega mais tarde');
  console.log(`troca de lugar: sem batida aos ${troca} s (${limpa.visto[1][2]} m; fronteira marcada aos ${limpa.fronteira.t.toFixed(1)} s, ${limpa.fronteira.falta.toFixed(0)} m à frente); com ${batida.batidas} batidas aos ${batida.visto[1][1]} s`);
});

test('RN-126: o tempo que pula e a descida nova (o teste mexe no tempo e nos metros à mão)', async () => {
  const p = await abrir(), lugares = (e) => [...new Set(e.beira.map((b) => b[1]))].sort().join();
  const r = await p.evaluate(() => {
    const r = {}, ve = (e) => ({ agora: e.lugar.agora, n: e.lugar.fronteiras.length, em: e.lugar.fronteiras[0] ? e.lugar.fronteiras[0].em : null, beira: e.beira, mistura: e.lugar.mistura });
    r.comeco = ve(T.poe(0, 300)); r.pulou = ve(T.poe(40, 300)); r.voltou = ve(T.poe(2, 300)); r.marcou = ve(T.poe(14, 300)); r.depois = ve(T.poe(20, 350)); r.antes = ve(T.poe(21, r.marcou.em - 1)); r.passou = ve(T.poe(21, r.marcou.em + 1)); r.longe = ve(T.poe(30, r.marcou.em + 200)); return r;
  });
  assert.deepEqual([r.comeco.agora, r.comeco.n, lugares(r.comeco)], ['chapada', 0, 'chapada'], 'no começo é tudo chapada');
  assert.equal(r.pulou.agora, 'floresta', 'o tempo pulou para depois da troca sem fronteira marcada: o lugar é o que o tempo diz'); assert.equal(lugares(r.pulou), 'floresta'); assert.equal(r.pulou.mistura, 1);
  assert.deepEqual([r.voltou.agora, r.voltou.n, lugares(r.voltou), r.voltou.mistura], ['chapada', 0, 'chapada', 0], 'o tempo voltou: é descida nova, começa de novo na chapada');
  assert.equal(r.marcou.agora, 'chapada'); assert.ok(r.marcou.em - 300 > VISAO, 'a fronteira nasce além do que a tela desenha: ' + (r.marcou.em - 300)); assert.equal(lugares(r.marcou), 'chapada', 'ao marcar a fronteira nada muda na tela');
  assert.equal(r.depois.em, r.marcou.em, 'depois de marcada, a fronteira não sai do lugar'); assert.equal(r.antes.agora, 'chapada'); assert.equal(r.passou.agora, 'floresta'); assert.equal(r.passou.em, r.marcou.em); assert.deepEqual([r.longe.agora, lugares(r.longe), r.longe.mistura], ['floresta', 'floresta', 1]);
  // a partida seguinte começa de novo na chapada, tenha o jogo reaberto o cenário ou não
  await p.evaluate(() => { T.poe(30, 900); Descida.J.rodando = true; document.getElementById('sair').click(); }); await p.click('#btDedo'); await p.waitForFunction(() => Descida.J.rodando && !(Descida.J.contagem > 0) && Descida.J.d.dist > 1);
  const nova = await p.evaluate(() => { const L = Descida.enfeites().lugar; return [L.agora, L.fronteiras.length]; }); assert.deepEqual(nova, ['chapada', 0], 'a partida seguinte'); await p.context().close();
});

test('CA-174 (quadro a quadro, com as sombras ligadas): na troca nada aparece, some ou muda de desenho a menos de 40 m dela, e o ar não dá salto', async () => {
  const p = await abrir({ nivel: 1 });
  const r = await p.evaluate(() => {
    const d = T.para(), DT = 0.05, ruins = [], r = { quadros: 0, ruins, salto: 0, saltoCurva: 0, recuo: 0, lugares: {}, faixa: 0 }, plano = (a) => [].concat(...a.bruma, ...a.neblina, ...a.luz, ...a.sol), casa = (a, b) => a[0] === b[0] && Math.abs(a[2] - b[2]) < 0.02 && Math.abs(a[3] - b[3]) < 0.02; let antes = null, ar0 = null;
    T.poe(0, 20); d.vel = 13; const ares = [], curvas = [], misturas = [], faltas = [];
    for (d.t = 3; d.t < 28; d.t += DT) {
      const de = d.dist; d.dist += d.vel * DT; Descida.pinta(DT); const e = Descida.enfeites(), B = e.beira, L = e.lugar; r.quadros++; if (!ar0) ar0 = plano(L.ar);
      ares.push(plano(L.ar)); curvas.push(L.curva); misturas.push(L.mistura); faltas.push(L.fronteiras[0] ? L.fronteiras[0].em - d.dist : null); r.faixa = L.faixa; for (const b of B) r.lugares[b[1]] = (r.lugares[b[1]] || 0) + 1;
      if (antes) {
        for (const b of B) { const a = antes.find((x) => casa(x, b)), em = b[2] - d.dist; if (!a) { if (em > -0.5 && em < 40) ruins.push(`apareceu ${b[0]} (${b[1]}) a ${em.toFixed(1)} m, aos ${d.t.toFixed(2)} s`); } else if (a[1] !== b[1] || a[4] !== b[4]) ruins.push(`mudou ${b[0]}: de ${a[1]}/${a[4]} para ${b[1]}/${b[4]} a ${em.toFixed(1)} m`); }
        for (const a of antes) { const em = a[2] - de; if (em > -0.5 && em < 40 && !B.find((x) => casa(x, a))) ruins.push(`sumiu ${a[0]} (${a[1]}) a ${em.toFixed(1)} m, aos ${d.t.toFixed(2)} s`); }
      }
      if (L.fronteiras[0]) for (const b of B) if (Math.abs(b[2] - L.fronteiras[0].em) > 0.01 && (b[2] > L.fronteiras[0].em ? 'floresta' : 'chapada') !== b[1]) ruins.push(`${b[0]} a ${(b[2] - L.fronteiras[0].em).toFixed(1)} m da fronteira é de ${b[1]}`);
      antes = B;
    }
    // o ar (névoa, luz do céu, sol): quanto muda de um quadro para o outro, em partes da mudança inteira da chapada para a mata
    const fim = ares[ares.length - 1], tudo = fim.map((v, i) => Math.abs(v - ar0[i])); r.mudou = Math.max(...tudo.map((v, i) => v / Math.max(1e-6, Math.abs(ar0[i]) + Math.abs(fim[i]))));
    for (let k = 1; k < ares.length; k++) { for (let i = 0; i < fim.length; i++) if (tudo[i] > 1e-6) r.salto = Math.max(r.salto, Math.abs(ares[k][i] - ares[k - 1][i]) / tudo[i]); r.saltoCurva = Math.max(r.saltoCurva, Math.abs(curvas[k] - curvas[k - 1])); r.salto = Math.max(r.salto, Math.abs(misturas[k] - misturas[k - 1])); r.recuo = Math.max(r.recuo, misturas[k - 1] - misturas[k]); }
    r.cedo = Math.max(...misturas.filter((m, k) => faltas[k] === null || faltas[k] > 61)); r.tarde = Math.min(...misturas.filter((m, k) => faltas[k] !== null && faltas[k] < -11)); r.meio = misturas.filter((m) => m > 0.02 && m < 0.98).length; r.curvas = [curvas[0], curvas[curvas.length - 1]]; r.passou = faltas[faltas.length - 1]; return r;
  });
  await p.context().close(); assert.ok(r.quadros > 400 && r.passou < -VISAO - 20, 'a descida de teste passa da fronteira e segue até o que entra depois: ' + r.passou);
  assert.deepEqual(r.ruins.slice(0, 8), [], r.ruins.length + ' coisas apareceram, sumiram ou mudaram perto dela'); assert.ok(r.lugares.chapada > 1000 && r.lugares.floresta > 1000, 'há coisas da chapada e da mata na tela: ' + JSON.stringify(r.lugares));
  assert.ok(r.mudou > 0.05, 'a névoa e a luz da mata são outras: ' + r.mudou); assert.ok(r.salto <= 0.05, 'a névoa, a luz ou o fundo deram salto de um quadro para o outro: ' + r.salto.toFixed(3)); assert.ok(r.recuo <= 1e-9, 'o ar não volta atrás');
  assert.ok(r.cedo === 0 && r.tarde === 1 && r.meio >= 60, `o ar passa aos poucos enquanto ela chega: ${r.cedo} a mais de 61 m, ${r.tarde} depois de 11 m, ${r.meio} quadros no meio`);
  assert.ok(r.faixa >= 4, 'a mistura dos dois chãos ocupa pelo menos 4 m: ' + r.faixa); assert.deepEqual(r.curvas, [1, 1.5]); assert.ok(r.saltoCurva <= 0.02, 'a força da curva deu salto: ' + r.saltoCurva);
});

// O chão, medido na tela: o mesmo ponto da tela, com a fronteira e sem ela (na mesma distância, as nuvens e o desenho do chão são os mesmos), dividido por um pedaço de chão ao lado da menina, que ainda é chapada.
// MAISPERTO: uma tira de chão mais perto dela, onde um metro de chão ocupa várias linhas da tela: é ali que a emenda dura aparece (longe, um metro some dentro de uma linha).
const LONGE = [0.42, 0.462, 0.58, 0.474], MAISPERTO = [0.1, 0.5, 0.38, 0.504], AOLADO = [0.05, 0.66, 0.3, 0.74], ALTO = [0, 0.02, 1, 0.2], TELA = [0, 0, 1, 1];
test('CA-174 (na tela): o chão dos dois lugares se mistura sem emenda dura, e o fundo e a névoa não dão salto', async () => {
  const p = await abrir(); await p.evaluate(() => { Descida.J.d.semObstaculos = true; }); const F = await p.evaluate(() => T.fronteira(400)), q = [], q2 = [];
  for (let falta = 44; falta >= 6; falta--) {
    await p.evaluate(async (x) => { T.poe(0, x); await T.quadros(); }, F - falta); const sem = await cores(p, [LONGE, AOLADO, MAISPERTO]);
    await p.evaluate(async ([de, x]) => { T.fronteira(de); T.poe(14, x); await T.quadros(); }, [400, F - falta]); const com = await cores(p, [LONGE, AOLADO, MAISPERTO]);
    q.push((claro(com[0]) / claro(sem[0])) / (claro(com[1]) / claro(sem[1]))); q2.push((claro(com[2]) / claro(sem[2])) / (claro(com[1]) / claro(sem[1])));
  }
  assert.equal(await p.evaluate(() => T.fronteira(400)), F, 'a fronteira nasce sempre no mesmo lugar: a medida vale');
  const antes = (q[0] + q[1] + q[2]) / 3, fim = (q[q.length - 1] + q[q.length - 2] + q[q.length - 3]) / 3, tudo = fim - antes, passos = q.slice(1).map((v, k) => (v - q[k]) / tudo);
  assert.ok(Math.abs(antes - 1) < 0.03, 'longe da fronteira, o chão é o da chapada: ' + antes.toFixed(3)); assert.ok(Math.abs(tudo) >= 0.06, 'o chão da mata tem de ser diferente do da chapada para a medida valer: ' + tudo.toFixed(3));
  console.log('o chão na fronteira, de metro em metro (0 = chapada, 1 = mata):', q.map((v) => ((v - antes) / tudo).toFixed(2)).join(' '));
  assert.ok(Math.max(...passos) <= 0.35, 'emenda dura: num metro o chão mudou ' + Math.round(100 * Math.max(...passos)) + ' % do que muda de um lugar para o outro'); assert.ok(passos.filter((v) => v >= 0.04).length >= 4, 'a mistura ocupa menos de 4 m: ' + passos.map((v) => v.toFixed(2)));
  assert.ok(Math.min(...passos) > -0.12 && q.every((v) => (v - antes) / tudo > -0.15 && (v - antes) / tudo < 1.15), 'buraco ou risco no meio da mistura: ' + q.map((v) => ((v - antes) / tudo).toFixed(2)));
  const a2 = (q2[0] + q2[1] + q2[2]) / 3, t2 = (q2[q2.length - 1] + q2[q2.length - 2]) / 2 - a2, p2 = q2.slice(1).map((v, k) => (v - q2[k]) / t2); console.log('o mesmo, mais perto dela:', q2.map((v) => ((v - a2) / t2).toFixed(2)).join(' '));
  assert.ok(Math.abs(t2) >= 0.06, 'mais perto dela o chão da mata também é outro: ' + t2.toFixed(3)); assert.ok(Math.max(...p2) <= 0.45, 'emenda dura perto dela: num metro o chão mudou ' + Math.round(100 * Math.max(...p2)) + ' % do que muda de um lugar para o outro'); assert.ok(p2.filter((v) => v >= 0.04).length >= 4, 'perto dela a mistura ocupa menos de 4 m: ' + p2.map((v) => v.toFixed(2)));
  // o fundo e a névoa: o alto da tela (céu, fundo e copas ao longe) e a tela inteira, de 2 em 2 m, desde antes de o ar começar a mudar até depois da fronteira.
  // O alto muda aos poucos (medido: no máximo 5 % da mudança inteira a cada 2 m); na tela inteira entram as árvores que passam perto, por isso o limite é mais largo.
  const alto = [], tela = []; for (let falta = 70; falta >= -20; falta -= 2) { await p.evaluate(async (x) => { T.poe(14, x); await T.quadros(); }, F - falta); const c = await cores(p, [ALTO, TELA]); alto.push(c[0]); tela.push(c[1]); }
  for (const [nome, l, limite] of [['o alto da tela', alto, 0.1], ['a tela inteira', tela, 0.2]]) { const saltos = l.slice(1).map((c, k) => longe(c, l[k])), inteiro = longe(l[0], l[l.length - 1]), maior = Math.max(...saltos);
    assert.ok(inteiro >= 20, nome + ' na mata tem de ser diferente da chapada para a medida valer: ' + inteiro.toFixed(1)); assert.ok(maior <= inteiro * limite, `o fundo ou a névoa deram salto (${nome}): ${maior.toFixed(1)} de ${inteiro.toFixed(1)} num passo de 2 m (${saltos.map((v) => v.toFixed(1))})`); }
  await p.context().close();
});

test('CA-183: na mata a curva do desenho é uma vez e meia a da chapada, passa aos poucos, e nada fica reto na chapada, na travessia e na mata', async () => {
  const FALTAS = [90, 20, -40, -190], p = await abrir(), F = await p.evaluate((FALTAS) => { for (let de = 300; de < 640; de += 10) { const F = T.fronteira(de); if (FALTAS.every((x) => Math.abs(Descida.curvaEm(F - x)) > 0.3)) return F; } return 0; }, FALTAS); assert.ok(F, 'não achei um trecho com curva para o teste');
  const ve = (falta) => p.evaluate(async ([x, falta]) => { T.poe(14, x); Descida.curvar(null); Descida.pinta(0); const livre = Descida.curva(), devia = Descida.curvaEm(x), fator = Descida.enfeites().lugar.curva; Descida.curvar(1); Descida.pinta(0); await T.quadros(4); const r = { falta, livre, devia, fator, forcada: Descida.curva(), reto: Descida.semCurva() }; Descida.curvar(null); return r; }, [F - falta, falta]);
  const chapada = await ve(FALTAS[0]), travessia = await ve(FALTAS[1]), mata = await ve(FALTAS[2]), fundo = await ve(FALTAS[3]);
  for (const r of [chapada, travessia, mata, fundo]) { assert.deepEqual(r.reto, [], 'ficou reto a ' + r.falta + ' m da fronteira'); assert.ok(Math.abs(r.devia) > 0.2, 'o ponto do teste tem de ter curva: ' + r.devia); assert.ok(Math.abs(r.livre - r.fator * r.devia) < 1e-6, 'a curva do desenho é a da pista vezes a força do lugar'); assert.ok(Math.abs(r.forcada - r.fator) < 1e-6); }
  assert.equal(chapada.fator, 1); assert.equal(mata.fator, 1.5); assert.equal(fundo.fator, 1.5); assert.ok(travessia.fator > 1.05 && travessia.fator < 1.45, 'na travessia a força está no meio do caminho: ' + travessia.fator);
  const passo = await p.evaluate((F) => { let maior = 0, antes = null; for (let x = F - 70; x < F + 20; x += 0.5) { T.poe(14, x); const c = Descida.enfeites().lugar.curva; if (antes !== null) maior = Math.max(maior, Math.abs(c - antes)); antes = c; } return maior; }, F);
  assert.ok(passo > 0 && passo <= 0.01, 'a força da curva entra aos poucos: ' + passo); await p.context().close();
});

// As peças que têm os dois desenhos na tela ao mesmo tempo custam um desenho a mais cada uma: a conta delas não depende de onde os obstáculos caíram nesta partida.
const DOIS_DESENHOS = 5;
test('CA-177 (na troca, com as sombras ligadas): até 40 desenhos e 300 mil triângulos com os dois lugares na tela', async () => {
  const p = await abrir({ nivel: 1 }), l = [];
  for (const de of [240, 460]) { const F = await p.evaluate((de) => T.fronteira(de), de);
    for (let falta = 108; falta >= -150; falta -= 6) l.push([falta, ...await p.evaluate(async (x) => { const e = T.poe(14, x), tem = {}; await T.quadros(3); for (const b of e.beira) (tem[b[0]] = tem[b[0]] || new Set()).add(b[4]); return [Descida.desenhos(), Descida.triangulos(), e.sombra, new Set(e.beira.map((b) => b[1])).size, Object.keys(tem).filter((k) => tem[k].size > 1)]; }, F - falta)]); }
  const pior = (k) => l.reduce((a, b) => (b[k] > a[k] ? b : a)), dobradas = l.reduce((a, b) => (b[5].length > a[5].length ? b : a)); assert.ok(l.every((x) => x[3]), 'as sombras ficaram ligadas'); assert.ok(l.filter((x) => x[4] === 2).length >= 20, 'a medida pega os dois lugares na tela');
  console.log(`na troca: até ${pior(1)[1]} desenhos (a ${pior(1)[0]} m da fronteira) e ${pior(2)[2]} triângulos (a ${pior(2)[0]} m); na chapada ${l[0][1]} e ${l[0][2]}; no fundo da mata ${l[l.length - 1][1]} e ${l[l.length - 1][2]}; peças com os dois desenhos na tela: ${dobradas[5].join(', ')}`);
  assert.ok(pior(1)[1] <= 40, 'desenhos: ' + l.map((x) => x[0] + ':' + x[1])); assert.ok(pior(2)[2] <= 300000, 'triângulos: ' + l.map((x) => x[0] + ':' + x[2]));
  assert.ok(dobradas[5].length <= DOIS_DESENHOS, `peças com os dois desenhos na tela ao mesmo tempo, a ${dobradas[0]} m da fronteira: ${dobradas[5]}`); await p.context().close();
});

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
  const png = (await p.screenshot()).toString('base64'), saltos = await lousa.evaluate(async (png) => { const i = new Image(); i.src = 'data:image/png;base64,' + png; await i.decode(); const c = document.createElement('canvas'); c.width = 960; c.height = 540; const g = c.getContext('2d'); g.drawImage(i, 0, 0); const W = 115, d = g.getImageData(325, 140, W, 72).data, l = (k) => d[k * 4] * 0.3 + d[k * 4 + 1] * 0.6 + d[k * 4 + 2] * 0.1; let n = 0; for (let k = 0; k < W * 72 - 1; k++) if (k % W < W - 1 && Math.abs(l(k) - l(k + 1)) > 60) n++; return n; }, png);
  console.log('pontos em que o claro vira escuro de repente:', saltos); assert.ok(saltos <= 120, 'recortes claros com buracos escuros no fundo da mata: ' + saltos); await p.context().close();
});
test('RN-126: a poeira, o respingo e os cacos são da cor do lugar onde ela está', () => {
  const [A, B] = TEMAS.bicicleta.lugares, C = TEMAS.bicicleta; for (const k of ['ciscos', 'respingo']) assert.notDeepEqual(B[k], A[k] || C[k], k + ' da mata');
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
    assert.deepEqual(pedidos.filter((u) => /floresta|\/bicicleta\//.test(u)), [], cenario + ' baixou coisa da bicicleta'); await p.context().close();
  }
});
test('os lugares da bicicleta são baixados com ela', async () => {
  const pedidos = [], p = await abrir({ pedidos }); for (const l of TEMAS.bicicleta.lugares) for (const k of ['chao', 'perto']) assert.equal(pedidos.filter((u) => u.endsWith('/bicicleta/' + l[k])).length, 1, l[k] + ' é baixada uma vez'); await p.context().close();
});
test('nenhum erro de página nos lugares', () => assert.deepEqual(ERROS, []));
