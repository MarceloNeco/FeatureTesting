// A bicicleta, fatia 4 (FICHA-CAMADA-11.md, RN-132 a RN-135): as poças, a marca do pneu e as folhas da mata. O jogo fica parado e o teste põe a descida em cada ponto.
// Descida.enfeites() conta o que foi desenhado: pocas = [x, metros desde o começo, raio, x na tela, y na tela]; marca = [x, metros desde o começo, força, x na tela, y na tela] (a tela vai de -1 a 1);
// espirros = quantas vezes a roda espirrou; cai = a cor do que cai do céu. d.semPocas = true tira as poças e a marca (só para os testes compararem a tela).
import test from 'node:test'; import assert from 'node:assert/strict'; import { TEMAS } from '../temas.js'; import { abrir, cores, longe, ERROS, W, H } from './lugares-ajuda.js';
const LISTA = TEMAS.bicicleta.lugares, NIVEL = 3;
/** Põe a menina no lugar número k (pelo tempo, sem fronteira na tela), na distância x. */
const noLugar = (p, k, x) => p.evaluate(([k, x]) => { Descida.curvar(0); T.poe(0, x); return T.poe(15 * k + 1, x); }, [k, x]);   // sem a curva do desenho: o lugar na tela é o da conta
const ponto = (xT, yT, r = 0.006) => [(xT + 1) / 2 - r, (1 - yT) / 2 - r * W / H, (xT + 1) / 2 + r, (1 - yT) / 2 + r * W / H];

test('CA-195: em cada lugar há poças na pista à frente, dentro dela, longe dos obstáculos, e elas aparecem na tela', async () => {
  const p = await abrir({ nivel: NIVEL });
  for (let k = 0; k < LISTA.length; k++) {
    const x0 = 260 + 90 * k, e = await noLugar(p, k, x0), nome = LISTA[k].nome; assert.equal(e.lugar.agora, nome, 'o teste está no lugar certo');
    const perto = e.pocas.filter((q) => q[1] >= x0 && q[1] < x0 + 60); assert.ok(perto.length >= 2 && perto.length <= 7, `${nome}: ${perto.length} poças nos 60 m à frente`);
    const filas = await p.evaluate((x0) => { const l = []; for (let i = 0; ; i++) { const f = Descida.fileira(i); if (f.z > x0 + 130) break; if (f.z > x0 - 20) l.push(f.z); } return l; }, x0), largura = await p.evaluate(() => Descida.aj.largura);
    for (const q of e.pocas) { assert.ok(q[2] >= 0.25 && q[2] <= 0.8, nome + ': raio ' + q[2]); assert.ok(Math.abs(q[0]) + q[2] <= largura / 2, `${nome}: poça fora da pista (x ${q[0].toFixed(2)}, raio ${q[2].toFixed(2)})`); for (const z of filas) assert.ok(Math.abs(q[1] - z) >= 2.5, `${nome}: poça a ${Math.abs(q[1] - z).toFixed(1)} m de uma fileira de obstáculos`); }
    const uma = e.pocas.filter((q) => q[1] > x0 + 4 && q[1] < x0 + 22 && Math.abs(q[3]) < 0.85 && Math.abs(q[4]) < 0.85).sort((a, b) => Math.abs(a[0]) - Math.abs(b[0]))[0]; assert.ok(uma, nome + ': nenhuma poça perto para olhar na tela');
    await p.evaluate(() => T.quadros(3)); const com = await cores(p, [ponto(uma[3], uma[4])]); await p.evaluate(async () => { Descida.J.d.semPocas = true; Descida.pinta(0); await T.quadros(3); }); const sem = await cores(p, [ponto(uma[3], uma[4])]); await p.evaluate(() => { Descida.J.d.semPocas = false; Descida.pinta(0); });
    assert.ok(longe(com[0], sem[0]) >= 14, `${nome}: a poça não aparece na tela (a cor do chão ali é ${sem[0].map(Math.round)} e com a poça ${com[0].map(Math.round)})`);
  }
  await p.context().close();
});
test('CA-195: as poças são as mesmas em dois aparelhos, e os outros cenários não têm poça nem marca de pneu', async () => {
  const ve = async (p) => p.evaluate(async () => { const R = await import(new URL('regras.js', location.href).href); Descida.J.d = R.criarDescida(Descida.aj, 321, true); T.para(); T.poe(0, 400); return T.poe(16, 400).pocas.map((q) => q.slice(0, 3)); });
  const a = await abrir({ nivel: NIVEL }), um = await ve(a); await a.context().close(); const b = await abrir({ nivel: 1 }), outro = await ve(b); await b.context().close(); assert.ok(um.length >= 2); assert.deepEqual(outro, um);
  for (const cenario of ['sitio', 'skate']) { const p = await abrir({ nivel: NIVEL, cenario }), e = await p.evaluate(() => T.poe(3, 300)); assert.deepEqual(e.pocas, [], cenario); assert.equal(e.marca, null, cenario); await p.context().close(); }
});
test('CA-196: a roda que passa na poça espirra e faz som; pulando por cima, nada; e a descida não muda', async () => {
  const p = await abrir({ nivel: NIVEL }), e = await noLugar(p, 0, 300), P = e.pocas.find((q) => q[1] > 306); assert.ok(P, 'uma poça à frente');
  const passa = (noAr) => p.evaluate(([P, noAr]) => { const d = Descida.J.d, conta = () => Descida.enfeites().espirros, so = (d) => JSON.stringify(Object.entries(d).filter(([k, v]) => typeof v !== 'object' && typeof v !== 'function' && k !== 'dist')); d.x = P[0]; d.noAr = noAr; d.y = noAr ? 0.7 : 0; d.vel = 13; let mudou = 0; const antes = conta();
    for (d.dist = P[1] - 3; d.dist < P[1] + 3; d.dist += 0.15) { const a = so(d), em = d.dist; Descida.pinta(0.012); if (so(d) !== a || d.dist !== em) mudou++; } return [conta() - antes, mudou]; }, [P, noAr]);
  assert.deepEqual(await passa(true), [0, 0], 'pulando por cima não espirra'); const [n, mudou] = await passa(false); assert.ok(n >= 1, 'a roda passou na poça e não espirrou'); assert.equal(mudou, 0, 'desenhar a poça mexeu na descida');
  assert.deepEqual(await p.evaluate((P) => { const d = Descida.J.d; d.x = P[0] + (P[0] > 0 ? -1 : 1) * (P[2] + 0.9); d.noAr = false; d.y = 0; const antes = Descida.enfeites().espirros; for (d.dist = P[1] - 3; d.dist < P[1] + 3; d.dist += 0.15) Descida.pinta(0.012); return Descida.enfeites().espirros - antes; }, P), 0, 'passando ao lado não espirra');
  // o som: com o jogo andando, sem obstáculos, em cima da linha de uma poça
  await p.evaluate(() => { const d = Descida.J.d; d.semObstaculos = true; d.t = 2; d.dist = 300; Descida.pinta(0); const P = Descida.enfeites().pocas.find((q) => q[1] > 312); d.x = P[0]; d.vx = 0; window.OUVI = []; Descida.escuta((x) => OUVI.push(x)); Descida.J.rodando = true; });
  await p.waitForFunction(() => OUVI.includes('lama'), null, { timeout: 15000 }).catch(() => assert.fail('a roda passou na poça com o jogo andando e não tocou lama')); await p.context().close();
});
test('CA-197: a roda de trás deixa a marca por onde passou, que some aos poucos e para no pulo', async () => {
  const p = await abrir({ nivel: NIVEL }), r = await p.evaluate(() => { Descida.curvar(0); const d = T.para(), por = []; d.vel = 13; d.dist = 300; const anda = (n, noAr) => { for (let i = 0; i < n; i++) { d.dist += 0.25; d.x = 1.5 * Math.sin(d.dist / 5); d.noAr = noAr; d.y = noAr ? 0.6 : 0; por.push([d.dist, d.x]); Descida.pinta(0.018); } };
    anda(60, false); const antes = Descida.enfeites().marca, a = d.dist; anda(12, true); const b = d.dist; anda(14, false); return { antes, por, depois: Descida.enfeites().marca, ar: [a, b], fim: d.dist }; });
  const xEm = (s) => { const i = r.por.findIndex((q) => q[0] >= s); if (i <= 0) return null; const [s0, x0] = r.por[i - 1], [s1, x1] = r.por[i]; return x0 + (x1 - x0) * (s - s0) / (s1 - s0); }, forte = (m) => m.filter((q) => q[2] > 0.03).sort((a, b) => a[1] - b[1]);
  assert.ok(Array.isArray(r.antes), 'a bicicleta tem marca de pneu'); const m = forte(r.antes); assert.ok(m.length >= 12, 'a marca tem ' + m.length + ' pontos'); assert.ok(m[m.length - 1][1] - m[0][1] >= 6, 'a marca tem ' + (m[m.length - 1][1] - m[0][1]).toFixed(1) + ' m');
  for (let i = 1; i < m.length; i++) assert.ok(m[i][1] - m[i - 1][1] <= 0.7, 'buraco na marca de ' + (m[i][1] - m[i - 1][1]).toFixed(2) + ' m'); assert.ok(m[0][2] < m[m.length - 1][2], 'a marca some aos poucos para trás: ' + m[0][2] + ' e ' + m[m.length - 1][2]);
  for (const q of m) { let perto = 9; for (let f = 0; f <= 1.2; f += 0.05) { const x = xEm(q[1] + f); if (x !== null) perto = Math.min(perto, Math.abs(x - q[0])); } assert.ok(perto <= 0.08, `a marca a ${q[1].toFixed(1)} m está a ${perto.toFixed(2)} m de onde ela passou`); assert.ok(q[1] <= 315 + 0.2, 'a marca fica atrás dela'); }
  const d = forte(r.depois), noAr = d.filter((q) => q[1] > r.ar[0] + 0.5 && q[1] < r.ar[1] - 1.5), pouso = d.filter((q) => q[1] > r.ar[1] + 0.3); assert.deepEqual(noAr.map((q) => q[1].toFixed(1)), [], 'marca desenhada onde ela estava no ar'); assert.ok(pouso.length >= 4, 'a marca recomeça no pouso: ' + pouso.length);
  // na tela: um ponto forte da marca, com e sem ela
  const alvo = d.filter((q) => q[2] > 0.3 && Math.abs(q[3]) < 0.9 && Math.abs(q[4]) < 0.96 && q[1] < r.fim - 1.6).pop(); assert.ok(alvo, 'um ponto da marca dentro da tela'); await p.evaluate(() => T.quadros(3)); const com = await cores(p, [ponto(alvo[3], alvo[4], 0.004)]);
  await p.evaluate(async () => { Descida.J.d.semPocas = true; Descida.pinta(0); await T.quadros(3); }); const sem = await cores(p, [ponto(alvo[3], alvo[4], 0.004)]); assert.ok(longe(com[0], sem[0]) >= 8, `a marca não aparece na tela (${sem[0].map(Math.round)} e ${com[0].map(Math.round)})`); await p.context().close();
});
test('CA-198: o que cai do céu tem a cor do lugar e troca aos poucos', async () => {
  const p = await abrir(), cor = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), chapada = TEMAS.bicicleta.cai.cor, mata = LISTA[1].cai; assert.match(mata || '', /^#[0-9a-f]{6}$/, 'a mata diz a cor das folhas'); assert.notEqual(mata, chapada); assert.ok(cor(mata)[1] > cor(mata)[0] && cor(mata)[1] > cor(mata)[2], 'folha verde: ' + mata);
  assert.equal((await noLugar(p, 0, 300)).cai, chapada); assert.equal((await noLugar(p, 1, 300)).cai, mata);
  const l = await p.evaluate(() => { const F = T.fronteira(400, 0), l = []; for (let x = F - 75; x < F + 25; x += 0.5) l.push(T.poe(T.hora(0), x).cai); return l; }), c = l.map(cor); assert.equal(l[0], chapada); assert.equal(l[l.length - 1], mata);
  let salto = 0; for (let i = 1; i < c.length; i++) salto = Math.max(salto, ...c[i].map((v, j) => Math.abs(v - c[i - 1][j]))); assert.ok(salto <= 10, 'a cor do que cai deu um salto de ' + salto); assert.ok(new Set(l).size >= 12, 'a troca passa por cores do meio: ' + new Set(l).size); await p.context().close();
});
test('CA-199: poças e marca são um desenho só, e no aparelho mais lento não são desenhadas', async () => {
  const p = await abrir({ nivel: NIVEL }), conta = (sem) => p.evaluate(async (sem) => { Descida.J.d.semPocas = sem; T.poe(3, 300); await T.quadros(3); return Descida.desenhos(); }, sem), com = await conta(false), sem = await conta(true); assert.equal(com - sem, 1, `com poças e marca ${com} desenhos, sem elas ${sem}`);
  const e = await p.evaluate(async () => { Descida.J.d.semPocas = false; Descida.nitidez(4); const e = T.poe(3, 300); await T.quadros(3); return [e.pocas.length, (e.marca || []).filter((q) => q[2] > 0).length, Descida.desenhos()]; }); assert.deepEqual(e.slice(0, 2), [0, 0], 'no último nível não há poça nem marca'); assert.equal(e[2] <= sem, true, 'no último nível não há desenho a mais: ' + e[2]); await p.context().close();
});
test('CA-200: nos ajustes de fábrica e nos extremos, nenhuma poça fica colada em outra, numa fileira ou numa rampa, e todas cabem na pista', async () => {
  const R = await import('../regras.js'), { pocaDe } = await import('../trilha.js'); let vistas = 0, rampas = 0;
  for (const aj of [R.PADRAO, { ...R.PADRAO, espaco: 14 }, { ...R.PADRAO, espaco: 40 }, { ...R.PADRAO, largura: 6 }, { ...R.PADRAO, largura: 16 }]) for (const semente of [1, 7, 321, 4242]) {
    const d = R.criarDescida(aj, semente, true), l = []; for (let j = 0; j < 100; j++) { const p = pocaDe(j, d, aj); if (p) l.push(p); } assert.ok(l.length >= 40, 'poucas poças: ' + l.length); vistas += l.length;
    const filas = []; for (let i = 0; ; i++) { const f = R.fileira(d, aj, i); if (f.z > 1200) break; filas.push(f); }
    for (let k = 1; k < l.length; k++) assert.ok(l[k].s - l[k - 1].s >= 4, `poças a ${(l[k].s - l[k - 1].s).toFixed(1)} m uma da outra (aos ${l[k].s.toFixed(0)} m, espaço ${aj.espaco}, largura ${aj.largura}, semente ${semente})`);
    for (const p of l) { const alcance = p.r * 1.25; assert.ok(Math.abs(p.x) + p.r <= aj.largura / 2, 'poça fora da pista'); assert.ok(p.r >= 0.25 && p.r <= 0.8);
      for (const f of filas) { const de = f.z - (f.tipo === 'rampa' ? 3 : 0); if (f.tipo === 'rampa') rampas++; assert.ok(p.s + alcance <= de - 2.5 || p.s - alcance >= f.z + 2.5, `poça aos ${p.s.toFixed(1)} m (alcance ${alcance.toFixed(2)}) encosta na fileira de ${f.tipo} que vai de ${de.toFixed(1)} a ${f.z.toFixed(1)} m (espaço ${aj.espaco}, semente ${semente})`); } }
  }
  assert.ok(vistas > 1000 && rampas > 100, 'a medida viu poças e rampas: ' + vistas + ' e ' + rampas);
});
test('CA-201: a marca tem o mesmo comprimento no aparelho lento e no rápido', async () => {
  const p = await abrir({ nivel: NIVEL });
  for (const [quadros, passo] of [[10, 1.4], [60, 0.233]]) {
    const r = await p.evaluate(([passo]) => { Descida.curvar(0); const d = T.para(); d.vel = 14; d.dist = 300; Descida.pinta(0); for (let s = 0; s < 60; s += passo) { d.dist += passo; d.x = 1.2 * Math.sin(d.dist / 6); Descida.pinta(passo / 14); } return { marca: Descida.enfeites().marca, fim: d.dist }; }, [passo]);
    const m = r.marca.filter((q) => q[2] > 0.03).sort((a, b) => a[1] - b[1]), comprida = m[m.length - 1][1] - m[0][1], la = m.filter((q) => q[1] <= r.fim - 6).pop(); assert.ok(comprida >= 6 && comprida <= 10, `a ${quadros} quadros por segundo a marca tem ${comprida.toFixed(1)} m`);
    assert.ok(la && la[2] < 0.5, `a ${quadros} quadros por segundo, a 6 m atrás dela a marca ainda tem ${la ? la[2].toFixed(2) : 'nada'} da força`);
  }
  await p.context().close();
});
test('nenhum erro de página nas poças e na marca', () => assert.deepEqual(ERROS, []));
