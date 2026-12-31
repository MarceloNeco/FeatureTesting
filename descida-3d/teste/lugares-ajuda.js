// O que os testes dos lugares da bicicleta usam (bicicleta-lugares, bicicleta-trocas e bicicleta-quatro-lugares): abrir o jogo parado, pôr a descida num ponto, medir cores,
// e o que tem de valer em toda troca de lugar. k é o número da troca: 0 = chapada > mata, 1 = mata > roça, 2 = roça > praia.
// O jogo fica parado e o teste põe a descida em cada ponto (tempo e metros). O que a cena conta vem em Descida.enfeites(): "lugar" (onde ela está, as fronteiras, o ar) e
// "beira" (cada coisa da beira e cada obstáculo na tela: [peça, lugar, metros desde o começo, lado, desenho, x na tela, y na tela]; a tela vai de -1 a 1).
import test from 'node:test'; import assert from 'node:assert/strict'; import { TEMAS } from '../temas.js'; import { servir, chromium } from './util.js';
const LISTA = TEMAS.bicicleta.lugares, dois = (k) => { assert.ok(LISTA[k + 1], 'falta o lugar número ' + (k + 2) + ' na lista'); return [LISTA[k].nome, LISTA[k + 1].nome]; };
export const W = 360, H = 740, VISAO = 110, OUTROS = ['sitio', 'neve', 'skate'];
let S, B, lousa; export const ERROS = [];
test.before(async () => { S = await servir(); B = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] }); lousa = await (await B.newContext()).newPage(); }); test.after(async () => { await B.close(); S.close(); });

/** O que o teste usa dentro da página: parar o jogo, pôr a descida num ponto e desenhar, esperar a tela, marcar a fronteira. */
const AJUDA = () => { window.T = {
  para() { const d = Descida.J.d; Descida.J.rodando = false; d.x = 0; d.vx = 0; d.y = 0; d.vy = 0; d.noAr = false; d.livreAte = 1e9; return d; },
  poe(t, dist, dt = 0) { const d = Descida.J.d; d.t = t; d.dist = dist; Descida.pinta(dt); return Descida.enfeites(); },
  quadros: (n = 3) => new Promise((ok) => { const q = () => (n-- ? requestAnimationFrame(q) : ok()); q(); }),
  // volta ao começo (o tempo anda para trás: descida nova) e chega perto da hora da troca número k (0 = a primeira) com a menina em "de": a fronteira é marcada lá na frente
  hora: (k = 0) => 15 * k + 14, qual: (L, k = 0) => L.fronteiras.find((f) => f.de === L.lista[k]),
  fronteira(de, k = 0) { T.poe(0, de); return T.qual(T.poe(T.hora(k), de).lugar, k).em; }
}; };
export async function abrir({ nivel = 4, cenario = 'bicicleta', viewport = { width: W, height: H }, sem = null, pedidos = null, semMarcos = false } = {}) {
  for (const c of B.contexts()) if (c !== lousa.context()) await c.close();   // o teste que falhou no meio deixou o jogo aberto, e ele come a máquina dos outros
  const c = await B.newContext({ viewport, deviceScaleFactor: 1 }), p = await c.newPage(); p.setDefaultTimeout(60000); p.on('pageerror', (e) => ERROS.push(String(e))); p.on('console', (m) => { if (/Shader Error/.test(m.text())) ERROS.push(m.text().slice(0, 300)); }); if (pedidos) p.on('request', (r) => pedidos.push(r.url()));
  if (sem) await p.addInitScript((quais) => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (q, ...o) { return quais.includes(q) ? null : g.call(this, q, ...o); }; }, sem);
  if (semMarcos) await p.route('**/descida-3d/temas.js*', async (r) => { const resposta = await r.fetch(), antes = await resposta.text(), depois = antes.replace(/\bmarcos: \[\{/g, 'marcosDeFora: [{'); assert.notEqual(depois, antes, 'não achei os marcos para tirar'); await r.fulfill({ response: resposta, body: depois }); });
  await p.route('**/kids/**', (r) => r.abort()); await p.goto(`http://localhost:${S.address().port}/FeatureTesting/descida-3d/?bicicleta&nivel=${nivel}`); await p.click(`#cenarios [data-cenario=${cenario}]`); await p.click('#btDedo');
  await p.waitForFunction(() => Descida.J.rodando && !(Descida.J.contagem > 0) && Descida.J.d.dist > 1); await p.addStyleTag({ content: '#hud,#barra,#btJoga,#aviso,#placa,#dica,#teclas,#placarOutro{visibility:hidden!important}' }); await p.evaluate(AJUDA); await p.evaluate((n) => { T.para(); Descida.nitidez(n); }, nivel); return p;
}
/** A cor média [r, g, b] de cada pedaço da tela; cada pedaço é [x0, y0, x1, y1], em partes da tela. */
export async function cores(p, pedacos) {
  const png = (await p.screenshot()).toString('base64'), { width, height } = p.viewportSize();
  return lousa.evaluate(async ([png, w, h, pedacos]) => { const i = new Image(); i.src = 'data:image/png;base64,' + png; await i.decode(); const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.drawImage(i, 0, 0, w, h);
    return pedacos.map(([x0, y0, x1, y1]) => { const X = Math.round(x0 * w), Y = Math.round(y0 * h), d = g.getImageData(X, Y, Math.max(1, Math.round((x1 - x0) * w)), Math.max(1, Math.round((y1 - y0) * h))).data, s = [0, 0, 0]; for (let k = 0; k < d.length; k += 4) for (let j = 0; j < 3; j++) s[j] += d[k + j]; return s.map((v) => v / (d.length / 4)); }); }, [png, width, height, pedacos]);
}
/** Roda uma função na página de rascunho (medir uma foto). */
export const naLousa = (...a) => lousa.evaluate(...a);
export const claro = (c) => c[0] * 0.3 + c[1] * 0.6 + c[2] * 0.1, longe = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

/** CA-174, quadro a quadro, com as sombras ligadas: na troca nada aparece, some ou muda de desenho a menos de 40 m dela, e o ar não dá salto. */
export async function quadroAQuadro(k) {
  const [A, B] = dois(k);
  const p = await abrir({ nivel: 1 });
  const r = await p.evaluate((k) => {
    const d = T.para(), DT = 0.05, ruins = [], r = { quadros: 0, ruins, salto: 0, saltoCurva: 0, recuo: 0, lugares: {}, faixa: 0 }, plano = (a) => [].concat(...a.bruma, ...a.neblina, ...a.luz, ...a.sol), casa = (a, b) => a[0] === b[0] && Math.abs(a[2] - b[2]) < 0.02 && Math.abs(a[3] - b[3]) < 0.02; let antes = null, ar0 = null;
    T.poe(0, 20); const h = 15 * k, F = (L) => T.qual(L, k); let em = null; if (k) T.poe(h + 1, 20); d.vel = 13; const ares = [], curvas = [], misturas = [], faltas = [];
    for (d.t = h + 3; d.t < h + 28 && (em === null || d.dist < em + 131); d.t += DT) {
      const de = d.dist; d.dist += d.vel * DT; Descida.pinta(DT); const e = Descida.enfeites(), B = e.beira, L = e.lugar; r.quadros++; if (!ar0) ar0 = plano(L.ar);
      ares.push(plano(L.ar)); curvas.push(L.curva); misturas.push(Math.min(1, L.mistura - k)); if (F(L)) em = F(L).em; faltas.push(em === null ? null : em - d.dist); r.faixa = L.faixa; for (const b of B) r.lugares[b[1]] = (r.lugares[b[1]] || 0) + 1;
      if (antes) {
        for (const b of B) { const a = antes.find((x) => casa(x, b)), em = b[2] - d.dist; if (!a) { if (em > -0.5 && em < 40) ruins.push(`apareceu ${b[0]} (${b[1]}) a ${em.toFixed(1)} m, aos ${d.t.toFixed(2)} s`); } else if (a[1] !== b[1] || a[4] !== b[4]) ruins.push(`mudou ${b[0]}: de ${a[1]}/${a[4]} para ${b[1]}/${b[4]} a ${em.toFixed(1)} m`); }
        for (const a of antes) { const em = a[2] - de; if (em > -0.5 && em < 40 && !B.find((x) => casa(x, a))) ruins.push(`sumiu ${a[0]} (${a[1]}) a ${em.toFixed(1)} m, aos ${d.t.toFixed(2)} s`); }
      }
      for (const b of B) { let de = L.lista[k]; for (const f of L.fronteiras) if (b[2] > f.em) de = f.para; if (b[1] !== de && !L.fronteiras.some((f) => Math.abs(b[2] - f.em) <= 0.01)) ruins.push(`${b[0]} a ${(b[2] - d.dist).toFixed(1)} m dela é de ${b[1]}, e devia ser de ${de}`); }
      antes = B;
    }
    // o ar (névoa, luz do céu, sol): quanto muda de um quadro para o outro, em partes da mudança inteira de um lugar para o outro
    const fim = ares[ares.length - 1], tudo = fim.map((v, i) => Math.abs(v - ar0[i])); r.mudou = Math.max(...tudo.map((v, i) => v / Math.max(1e-6, Math.abs(ar0[i]) + Math.abs(fim[i]))));
    for (let k = 1; k < ares.length; k++) { for (let i = 0; i < fim.length; i++) if (tudo[i] > 1e-6) r.salto = Math.max(r.salto, Math.abs(ares[k][i] - ares[k - 1][i]) / tudo[i]); r.saltoCurva = Math.max(r.saltoCurva, Math.abs(curvas[k] - curvas[k - 1])); r.salto = Math.max(r.salto, Math.abs(misturas[k] - misturas[k - 1])); r.recuo = Math.max(r.recuo, misturas[k - 1] - misturas[k]); }
    r.cedo = Math.max(...misturas.filter((m, k) => faltas[k] === null || faltas[k] > 61)); r.tarde = Math.min(...misturas.filter((m, k) => faltas[k] !== null && faltas[k] < -11)); r.meio = misturas.filter((m) => m > 0.02 && m < 0.98).length; r.curvas = [curvas[0], curvas[curvas.length - 1]]; r.passou = faltas[faltas.length - 1]; return r;
  }, k);
  await p.context().close(); assert.ok(r.quadros > 400 && r.passou < -VISAO - 20, 'a descida de teste passa da fronteira e segue até o que entra depois: ' + r.passou);
  assert.deepEqual(r.ruins.slice(0, 8), [], r.ruins.length + ' coisas apareceram, sumiram ou mudaram perto dela'); assert.ok(r.lugares[A] > 1000 && r.lugares[B] > 1000, 'há coisas dos dois lugares na tela: ' + JSON.stringify(r.lugares));
  assert.ok(r.mudou > 0.05, 'a névoa e a luz do lugar novo são outras: ' + r.mudou); assert.ok(r.salto <= 0.05, 'a névoa, a luz ou o fundo deram salto de um quadro para o outro: ' + r.salto.toFixed(3)); assert.ok(r.recuo <= 1e-9, 'o ar não volta atrás');
  assert.ok(r.cedo === 0 && r.tarde === 1 && r.meio >= 60, `o ar passa aos poucos enquanto ela chega: ${r.cedo} a mais de 61 m, ${r.tarde} depois de 11 m, ${r.meio} quadros no meio`);
  assert.ok(r.faixa >= 4, 'a mistura dos dois chãos ocupa pelo menos 4 m: ' + r.faixa); assert.deepEqual(r.curvas, [LISTA[k].curva, LISTA[k + 1].curva]); assert.ok(r.saltoCurva <= 0.02, 'a força da curva deu salto: ' + r.saltoCurva);
}

// O chão, medido na tela: o mesmo ponto da tela, com a fronteira e sem ela (na mesma distância, as nuvens e o desenho do chão são os mesmos), dividido por um pedaço de chão ao lado da menina, que ainda é chapada.
// MAISPERTO: uma tira de chão mais perto dela, onde um metro de chão ocupa várias linhas da tela: é ali que a emenda dura aparece (longe, um metro some dentro de uma linha).
export const LONGE = [0.42, 0.462, 0.58, 0.474], MAISPERTO = [0.1, 0.5, 0.38, 0.504], AOLADO = [0.05, 0.66, 0.3, 0.74], ALTO = [0, 0.02, 1, 0.2], HORIZONTE = [0, 0.18, 1, 0.26], TELA = [0, 0, 1, 1];
/** CA-174, na tela: o chão dos dois lugares se mistura sem emenda dura, e o fundo e a névoa não dão salto. */
export async function chaoNaTela(k) {
  const [A, B] = dois(k);
  let p = await abrir(); await p.evaluate(() => { Descida.J.d.semObstaculos = true; }); const F = await p.evaluate((k) => T.fronteira(400, k), k), q = [], q2 = [];
  for (let falta = 44; falta >= 6; falta--) {
    await p.evaluate(async ([k, x]) => { T.poe(0, x); if (k) T.poe(15 * k + 1, x); await T.quadros(); }, [k, F - falta]); const sem = await cores(p, [LONGE, AOLADO, MAISPERTO]);
    await p.evaluate(async ([de, x, k]) => { T.fronteira(de, k); T.poe(T.hora(k), x); await T.quadros(); }, [400, F - falta, k]); const com = await cores(p, [LONGE, AOLADO, MAISPERTO]);
    q.push((claro(com[0]) / claro(sem[0])) / (claro(com[1]) / claro(sem[1]))); q2.push((claro(com[2]) / claro(sem[2])) / (claro(com[1]) / claro(sem[1])));
  }
  assert.equal(await p.evaluate((k) => T.fronteira(400, k), k), F, 'a fronteira nasce sempre no mesmo lugar: a medida vale');
  const antes = (q[0] + q[1] + q[2]) / 3, fim = (q[q.length - 1] + q[q.length - 2] + q[q.length - 3]) / 3, tudo = fim - antes, passos = q.slice(1).map((v, k) => (v - q[k]) / tudo);
  assert.ok(Math.abs(antes - 1) < 0.03, 'longe da fronteira, o chão é o do lugar de cá: ' + antes.toFixed(3)); assert.ok(Math.abs(tudo) >= 0.06, 'o chão do lugar novo tem de ser diferente para a medida valer: ' + tudo.toFixed(3));
  console.log('o chão na fronteira, de metro em metro (0 = ' + A + ', 1 = ' + B + '):', q.map((v) => ((v - antes) / tudo).toFixed(2)).join(' '));
  assert.ok(Math.max(...passos) <= 0.35, 'emenda dura: num metro o chão mudou ' + Math.round(100 * Math.max(...passos)) + ' % do que muda de um lugar para o outro'); assert.ok(passos.filter((v) => v >= 0.04).length >= 4, 'a mistura ocupa menos de 4 m: ' + passos.map((v) => v.toFixed(2)));
  assert.ok(Math.min(...passos) > -0.12 && q.every((v) => (v - antes) / tudo > -0.15 && (v - antes) / tudo < 1.15), 'buraco ou risco no meio da mistura: ' + q.map((v) => ((v - antes) / tudo).toFixed(2)));
  const a2 = (q2[0] + q2[1] + q2[2]) / 3, t2 = (q2[q2.length - 1] + q2[q2.length - 2]) / 2 - a2, p2 = q2.slice(1).map((v, k) => (v - q2[k]) / t2); console.log('o mesmo, mais perto dela:', q2.map((v) => ((v - a2) / t2).toFixed(2)).join(' '));
  assert.ok(Math.abs(t2) >= 0.06, 'mais perto dela o chão do lugar novo também é outro: ' + t2.toFixed(3)); assert.ok(Math.max(...p2) <= 0.45, 'emenda dura perto dela: num metro o chão mudou ' + Math.round(100 * Math.max(...p2)) + ' % do que muda de um lugar para o outro'); assert.ok(p2.filter((v) => v >= 0.04).length >= 4, 'perto dela a mistura ocupa menos de 4 m: ' + p2.map((v) => v.toFixed(2)));
  // o fundo e a névoa: o alto da tela (céu, fundo e copas ao longe) e a tela inteira, de 2 em 2 m, desde antes de o ar começar a mudar até depois da fronteira.
  // O alto muda aos poucos (medido: no máximo 5 % da mudança inteira a cada 2 m); na tela inteira entram as árvores que passam perto, por isso o limite é mais largo.
  // A porteira da roça passa por cima da câmera e cobre o céu de verdade (não é salto do ar): esta medida é feita sem ela, que tem o teste dela (CA-187 e o quadro a quadro).
  // Da roça para a praia o céu é o mesmo e o que muda é a faixa do horizonte (medido: 60 a 90 de diferença ali, de 2 a 12 acima): é ela que se olha.
  if (LISTA[k + 1].marcos) { p = await abrir({ semMarcos: true }); await p.evaluate(() => { Descida.J.d.semObstaculos = true; }); assert.equal(await p.evaluate((k) => T.fronteira(400, k), k), F, 'a fronteira é a mesma sem a porteira'); }
  // Os limites largos, com o motivo medido: na saída da mata as copas passam perto da câmera (até 11 % num passo; o ar sozinho dá 5); na entrada da praia o chão fica vermelho em 8 m,
  // e 2 m dessa mistura são até 37 % do chão, que é quase toda a tela em pé. Um salto de verdade do fundo é pego aqui; o da névoa, que nestes lugares quase não se vê, é pego no quadro a quadro (erros plantados em 31/Dez/2026).
  const CEU = k === 2 ? HORIZONTE : ALTO, alto = [], tela = []; for (let falta = 70; falta >= -20; falta -= 2) { await p.evaluate(async ([k, x]) => { T.poe(T.hora(k), x); await T.quadros(); }, [k, F - falta]); const c = await cores(p, [CEU, TELA]); alto.push(c[0]); tela.push(c[1]); }
  for (const [nome, l, limite] of [[k === 2 ? 'o horizonte' : 'o alto da tela', alto, k === 1 ? 0.2 : 0.1], ['a tela inteira', tela, k === 2 ? 0.35 : 0.2]]) { const saltos = l.slice(1).map((c, k) => longe(c, l[k])), inteiro = longe(l[0], l[l.length - 1]), maior = Math.max(...saltos);
    assert.ok(inteiro >= 20, nome + ' no lugar novo tem de ser diferente para a medida valer: ' + inteiro.toFixed(1)); assert.ok(maior <= inteiro * limite, `o fundo ou a névoa deram salto (${nome}): ${maior.toFixed(1)} de ${inteiro.toFixed(1)} num passo de 2 m (${saltos.map((v) => v.toFixed(1))})`); }
  await p.context().close();
}

/** CA-183: a força da curva passa aos poucos da de um lugar para a do outro, e nada fica reto antes, na travessia e depois. */
export async function nadaReto(k) {
  dois(k);
  const FALTAS = [90, 20, -40, -190], p = await abrir(), F = await p.evaluate(([FALTAS, k]) => { for (let de = 300; de < 640; de += 10) { const F = T.fronteira(de, k); if (FALTAS.every((x) => Math.abs(Descida.curvaEm(F - x)) > 0.3)) return F; } return 0; }, [FALTAS, k]); assert.ok(F, 'não achei um trecho com curva para o teste');
  const ve = (falta) => p.evaluate(async ([x, falta, k]) => { T.poe(T.hora(k), x); Descida.curvar(null); Descida.pinta(0); const livre = Descida.curva(), devia = Descida.curvaEm(x), fator = Descida.enfeites().lugar.curva; Descida.curvar(1); Descida.pinta(0); await T.quadros(4); const r = { falta, livre, devia, fator, forcada: Descida.curva(), reto: Descida.semCurva() }; Descida.curvar(null); return r; }, [F - falta, falta, k]);
  const antes = await ve(FALTAS[0]), travessia = await ve(FALTAS[1]), depois = await ve(FALTAS[2]), fundo = await ve(FALTAS[3]);
  for (const r of [antes, travessia, depois, fundo]) { assert.deepEqual(r.reto, [], 'ficou reto a ' + r.falta + ' m da fronteira'); assert.ok(Math.abs(r.devia) > 0.2, 'o ponto do teste tem de ter curva: ' + r.devia); assert.ok(Math.abs(r.livre - r.fator * r.devia) < 1e-6, 'a curva do desenho é a da pista vezes a força do lugar'); assert.ok(Math.abs(r.forcada - r.fator) < 1e-6); }
  const de = LISTA[k].curva, para = LISTA[k + 1].curva, meio = (travessia.fator - de) / ((para - de) || 1); assert.equal(antes.fator, de); assert.equal(depois.fator, para); assert.equal(fundo.fator, para); if (de !== para) assert.ok(meio > 0.1 && meio < 0.9, 'na travessia a força está no meio do caminho: ' + travessia.fator);
  const passo = await p.evaluate(([F, k]) => { let maior = 0, antes = null; for (let x = F - 70; x < F + 20; x += 0.5) { T.poe(T.hora(k), x); const c = Descida.enfeites().lugar.curva; if (antes !== null) maior = Math.max(maior, Math.abs(c - antes)); antes = c; } return maior; }, [F, k]);
  assert.ok((passo > 0 || de === para) && passo <= 0.01, 'a força da curva entra aos poucos: ' + passo); await p.context().close();
}

/** CA-177, com as sombras ligadas: até 40 desenhos e 300 mil triângulos com os dois lugares na tela. Cada partida põe os obstáculos em outros lugares, e a conta muda com eles:
    por isso são oito partidas, da hora em que o lugar novo aparece até ela entrar; na primeira, a medida segue até o fundo do lugar novo. */
export async function conta(k, partidas = 8) {
  const [A, B] = dois(k), p = await abrir({ nivel: 1, viewport: { width: 180, height: 370 } }), l = await p.evaluate(async ([k, partidas]) => {
    const R = await import(new URL('regras.js', location.href).href), l = []; for (let i = 0; i < partidas; i++) { Descida.J.d = R.criarDescida(Descida.aj, 100 + i, true); T.para(); const F = T.fronteira(240 + 37 * i, k);
      for (let falta = 104; falta >= (i ? -16 : -150); falta -= 8) { const e = T.poe(T.hora(k), F - falta), tem = {}; await T.quadros(2); for (const b of e.beira) (tem[b[0]] = tem[b[0]] || new Set()).add(b[4]); l.push([falta, Descida.desenhos(), Descida.triangulos(), e.sombra, new Set(e.beira.map((b) => b[1])).size, i, Object.keys(tem).filter((q) => tem[q].size > 1)]); } } return l; }, [k, partidas]);
  const pior = (q) => l.reduce((a, b) => (b[q] > a[q] ? b : a)), d = pior(1), t = pior(2), um = l.filter((x) => !x[5]), fundo = um[um.length - 1]; assert.ok(l.every((x) => x[3]), 'as sombras ficaram ligadas'); assert.ok(l.filter((x) => x[4] === 2).length >= 10 * partidas, 'a medida pega os dois lugares na tela');
  console.log(`na troca ${A} > ${B}, em ${partidas} partidas: até ${d[1]} desenhos (a ${d[0]} m da fronteira, com os dois desenhos de ${d[6].join(', ')}) e ${t[2]} triângulos (a ${t[0]} m); no fundo do lugar novo ${fundo[1]} e ${fundo[2]}`);
  assert.ok(d[1] <= 40, 'desenhos: ' + l.filter((x) => x[1] > 40).map((x) => `partida ${x[5]}, a ${x[0]} m: ${x[1]}`)); assert.ok(t[2] <= 300000, 'triângulos: ' + t[2]); await p.context().close();
}
