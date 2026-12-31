// A menina na bicicleta: em cada pose, rodas, mãos e pés no lugar e nada solto ou atravessado (FICHA-CAMADA-11.md, RN-118, CA-171 e CA-172).
// O jogo fica parado e cada pose é posta à mão; o Descida.assento() devolve onde está cada osso e cada ponto dela, e as contas são feitas aqui.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync, statSync } from 'node:fs';
import { VAO } from '../regras.js'; import { servir, chromium } from './util.js';
const pasta = new URL('../bicicleta/', import.meta.url).pathname, RAIO_DA_RODA = 0.266;
const DELA = ['quadril', 'barriga', 'peito', 'cabeca', 'rabo1', 'rabo2', 'bracoE', 'maoE', 'bracoD', 'maoD', 'coxaE', 'canelaE', 'coxaD', 'canelaD', 'peE', 'peD'];   // os nomes que o jogo já usa
const DA_BICICLETA = ['quadro', 'garfo', 'rodaF', 'rodaT', 'luvaE', 'luvaD', 'punhoE', 'punhoD', 'pedalE', 'pedalD', 'selim'];   // punho, pedal e selim: só o lugar de cada um

/** O modelo parado, lido do pacote: onde está cada ponto, de que osso ele é (o de mais peso) e com que peso. */
function modelo() {
  const bin = readFileSync(pasta + 'modelos.bin'), tam = bin.readUInt32LE(0), m = JSON.parse(bin.subarray(4, 4 + tam)).menina, base = 4 + tam;
  const pos = Array.from({ length: m.n }, (_, i) => [0, 1, 2].map((j) => bin.readInt16LE(base + m.pos + i * 6 + j * 2) / 32767 * m.escala)), N = Object.fromEntries(m.ossos.map((b, i) => [b.nome, i]));
  return { pos, N, ossos: m.ossos, triangulos: m.i / 3, dono: pos.map((_, i) => bin[base + m.oss + i * 4]), peso: pos.map((_, i) => bin[base + m.pes + i * 4] / 255), em: (n) => m.ossos[N[n]].em };
}
// ---------- contas ----------
const menos = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mais = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], ponto = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], tam = (a) => Math.hypot(a[0], a[1], a[2]);
const vezes = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], entre = (v, a, b) => Math.max(a, Math.min(b, v));
const leva = (M, v) => [M[0] * v[0] + M[4] * v[1] + M[8] * v[2] + M[12], M[1] * v[0] + M[5] * v[1] + M[9] * v[2] + M[13], M[2] * v[0] + M[6] * v[1] + M[10] * v[2] + M[14]], lugar = (M) => [M[12], M[13], M[14]], eixo = (M, k) => [M[k * 4], M[k * 4 + 1], M[k * 4 + 2]];
/** Do mundo para dentro de um osso que só gira e anda (sem escala). */
const traz = (M, v) => { const d = menos(v, lugar(M)); return [ponto(d, eixo(M, 0)), ponto(d, eixo(M, 1)), ponto(d, eixo(M, 2))]; };
const doPontoAoTrecho = (p, a, b) => { const d = menos(b, a), t = entre(ponto(menos(p, a), d) / Math.max(1e-9, ponto(d, d)), 0, 1); return tam(menos(p, mais(a, d, t))); };
function entreTrechos(a, b, c, d) {                                        // a menor distância entre o trecho a-b e o trecho c-d
  const u = menos(b, a), v = menos(d, c), w = menos(a, c), A = ponto(u, u), B = ponto(u, v), C = ponto(v, v), D = ponto(u, w), E = ponto(v, w), den = A * C - B * B; let s = den > 1e-9 ? entre((B * E - C * D) / den, 0, 1) : 0, t = C > 1e-9 ? entre((B * s + E) / C, 0, 1) : 0; s = A > 1e-9 ? entre((B * t - D) / A, 0, 1) : 0;
  return Math.min(tam(menos(mais(a, u, s), mais(c, v, t))), doPontoAoTrecho(a, c, d), doPontoAoTrecho(b, c, d), doPontoAoTrecho(c, a, b), doPontoAoTrecho(d, a, b));
}
/** Tudo o que se mede numa pose. r: o que o jogo devolveu (ossos: nome -> matriz na ladeira; pontos: x, y, z de cada ponto, na ladeira). */
function medir(mo, r) {
  assert.ok(r.ossos && r.pontos, 'o jogo não devolveu os ossos e os pontos da bicicleta'); const O = r.ossos, P = (i) => [r.pontos[i * 3], r.pontos[i * 3 + 1], r.pontos[i * 3 + 2]], em = mo.em, onde = (n) => lugar(O[n]), todos = mo.pos.map((_, i) => i), de = (...nomes) => todos.filter((i) => nomes.some((n) => mo.dono[i] === mo.N[n]));
  // quanto os pontos de um osso saíram do lugar em que o outro osso (guidão ou quadro) os levaria, se estivessem colados nele
  const solto = (osso, preso) => Math.max(...de(osso).filter((i) => mo.peso[i] > 0.9).map((i) => tam(menos(P(i), leva(O[preso], menos(mo.pos[i], em(preso)))))));
  const baixo = (osso) => Math.min(...de(osso).map((i) => P(i)[1])), tudo = todos.map((i) => P(i)[1]);
  // o corpo em trechos redondos (um pouco mais finos que ela), para ver o que atravessa o quê
  const cabeca = leva(O.cabeca, [0, 0.205, -0.04]), T = (nome, a, b, raio) => ({ nome, a, b, raio }), corpo = [T('bacia', onde('quadril'), onde('barriga'), 0.085), T('barriga', onde('barriga'), onde('peito'), 0.09), T('peito', onde('peito'), onde('cabeca'), 0.08), T('cabeça', cabeca, cabeca, 0.14)], membros = [];
  for (const l of ['E', 'D']) { const q = onde('coxa' + l), j = onde('canela' + l); membros.push(T('coxa' + l, mais(q, menos(j, q), 0.5), j, 0.05), T('canela' + l, j, onde('pe' + l), 0.035), T('braço' + l, mais(onde('braco' + l), menos(onde('mao' + l), onde('braco' + l)), 0.5), onde('mao' + l), 0.035), T('antebraço' + l, onde('mao' + l), mais(onde('mao' + l), menos(onde('luva' + l), onde('mao' + l)), 0.75), 0.028)); }
  let atravessa = 0, onde_ = '';
  for (const i of de('quadro', 'garfo', 'rodaF', 'rodaT')) for (const c of [...corpo, ...membros]) { const f = c.raio - doPontoAoTrecho(P(i), c.a, c.b); if (f > atravessa) { atravessa = f; onde_ = 'a bicicleta entra ' + (f * 100).toFixed(1) + ' cm em ' + c.nome; } }
  // membro com tronco (menos onde um nasce do outro), braço com perna, e uma canela e um antebraço com o do outro lado
  const perna = (m) => /coxa|canela/.test(m.nome), acha = (n) => membros.find((m) => m.nome === n), pares = [[acha('canelaE'), acha('canelaD')], [acha('antebraçoE'), acha('antebraçoD')]];
  for (const m of membros) { for (const c of corpo) if (!(m.nome.startsWith('braço') && c.nome === 'peito') && !(m.nome.startsWith('coxa') && c.nome === 'bacia')) pares.push([m, c]); for (const n of membros) if (!perna(m) && perna(n)) pares.push([m, n]); }
  for (const [m, c] of pares) { const f = m.raio + c.raio - entreTrechos(m.a, m.b, c.a, c.b); if (f > atravessa) { atravessa = f; onde_ = m.nome + ' entra ' + (f * 100).toFixed(1) + ' cm em ' + c.nome; } }
  const sobe = eixo(O.quadro, 1), espinha = menos(onde('cabeca'), onde('quadril')), guidao = [onde('punhoE'), onde('punhoD')];
  return { rodas: [baixo('rodaF'), baixo('rodaT')], maos: [solto('luvaE', 'garfo'), solto('luvaD', 'garfo')], pes: [solto('peE', 'quadro'), solto('peD', 'quadro')], topo: Math.max(...tudo), atravessa, onde: onde_,
    selim: traz(O.quadro, onde('quadril'))[1] - (em('quadril')[1] - em('quadro')[1]),                      // quanto o quadril subiu do selim
    tombaBici: Math.atan2(sobe[0], sobe[1]), tombaEla: Math.atan2(sobe[0], sobe[1]) + Math.atan2(ponto(espinha, eixo(O.quadro, 0)), ponto(espinha, eixo(O.quadro, 1))),   // ela: o que a bicicleta deitou mais o que o tronco deitou em cima dela
     deitada: Math.atan2(espinha[1], Math.hypot(espinha[0], espinha[2])), peitoNoGuidao: entreTrechos(onde('peito'), onde('cabeca'), ...guidao),
    roda: (n, pai) => traz(O[pai], mais(lugar(O[pai]), eixo(O[n], 1))) };                                  // para onde aponta um raio da roda, visto do quadro ou do garfo
}

test('RN-118: o pacote tem a menina e a bicicleta num modelo só, leve, com os ossos das poses e as rodas separadas', () => {
  const mo = modelo(); for (const n of [...DELA, ...DA_BICICLETA]) assert.ok(n in mo.N, 'falta o osso ' + n); assert.ok(!('skate' in mo.N), 'ainda é a menina do skate');
  assert.ok(mo.triangulos <= 13000, mo.triangulos + ' triângulos'); assert.ok(mo.pos.length < 65536);
  for (const n of ['rodaF', 'rodaT']) { const quais = mo.pos.map((_, i) => i).filter((i) => mo.dono[i] === mo.N[n]), l = quais.map((i) => mo.pos[i]), c = mo.em(n), raios = l.map((p) => Math.hypot(p[1] - c[1], p[2] - c[2])); assert.ok(l.length >= 60, n + ' com ' + l.length + ' pontos');
    assert.ok(Math.abs(Math.max(...raios) - RAIO_DA_RODA) < 0.01, n + ': raio ' + Math.max(...raios)); assert.ok(Math.abs(c[1] - RAIO_DA_RODA) < 0.01 && Math.abs(c[0]) < 1e-3, n + ' fora do chão ou do meio: ' + c);
    for (const i of quais) assert.equal(mo.peso[i], 1, 'ponto da roda preso a mais de um osso'); }
  assert.ok(mo.em('rodaF')[2] < -0.3 && mo.em('rodaT')[2] > 0.3, 'a roda da frente não está na frente');
  const t = statSync(pasta + 'menina-cor.webp').size + statSync(pasta + 'menina-relevo.webp').size; assert.ok(t < 470 * 1024, 'as duas imagens dela pesam ' + Math.round(t / 1024) + ' KB');
});

let S, B; const ERROS = [];
test.before(async () => { S = await servir(); B = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] }); }); test.after(async () => { await B.close(); S.close(); });
async function abrir(viewport = { width: 360, height: 740 }) {
  const c = await B.newContext({ viewport, deviceScaleFactor: 1 }), p = await c.newPage(); p.setDefaultTimeout(60000); p.on('pageerror', (e) => ERROS.push(String(e))); await p.route('**/kids/**', (r) => r.abort());
  await p.goto(`http://localhost:${S.address().port}/FeatureTesting/descida-3d/?bicicleta&nivel=4`); await p.click('#cenarios [data-cenario=bicicleta]'); await p.click('#btDedo');
  await p.waitForFunction(() => Descida.J.rodando && !(Descida.J.contagem > 0) && Descida.J.d.dist > 1, null, { timeout: 90000 }); await p.evaluate(() => { Descida.J.rodando = false; }); return p;
}
/** Põe a pose e deixa o corpo chegar nela (2 segundos de desenho, de 0,05 em 0,05). lado: -1 a 1; ar; baixa; tonta; levou e joga: há quantos segundos. */
const pose = (p, o = {}, passos = 40) => p.evaluate(([o, passos]) => {
  const d = Descida.J.d, L = Descida.aj.lateral; Object.assign(d, { x: 0, y: o.y || 0, vx: (o.lado || 0) * L, vy: o.vy || 0, noAr: !!o.ar, agachado: !!o.baixa, batidas: o.tonta ? 1 : 0, livreAte: o.tonta ? d.t + 1 : 0, jogouEm: o.joga == null ? -9 : d.t - o.joga, jogouLado: o.mao || 1, levouEm: o.levou == null ? undefined : d.t - o.levou, semObstaculos: true }); if (o.dist != null) d.dist = o.dist;
  for (let i = 0; i < passos; i++) Descida.pinta(0.05); Descida.pinta(0); return { ...Descida.naTela(), ...Descida.assento() };
}, [o, passos]);
const POSES = { reta: {}, 'curva para a esquerda': { lado: -1 }, 'curva para a direita': { lado: 1 }, pulo: { ar: true, y: 1.1, vy: 1.5 }, 'caindo do pulo': { ar: true, y: 0.7, vy: -4 }, agachada: { baixa: true }, 'agachada na curva': { baixa: true, lado: 1 }, tonta: { tonta: true } };
/** O que vale em toda pose: mãos no guidão, pés nos pedais, nada atravessado, inteira na tela. */
function sempre(nome, r, m, maos = [0, 1]) {
  assert.ok(r.esquerda > -1 && r.direita < 1 && r.baixo > -1 && r.cima < 1, nome + ': sai da tela ' + JSON.stringify([r.esquerda, r.direita, r.baixo, r.cima]));
  for (const k of maos) assert.ok(m.maos[k] < 0.012, `${nome}: mão ${'ED'[k]} a ${(m.maos[k] * 100).toFixed(1)} cm do punho do guidão`); m.pes.forEach((v, k) => assert.ok(v < 0.012, `${nome}: pé ${'ED'[k]} a ${(v * 100).toFixed(1)} cm do pedal`));
  assert.ok(m.atravessa < 0.02, nome + ': ' + m.onde);
}
test('CA-171: em cada pose as rodas estão no chão ou no ar com ela, as mãos no guidão, os pés nos pedais e nada atravessado', async () => {
  const mo = modelo(), p = await abrir(), M = {};
  for (const nome in POSES) { const o = POSES[nome], r = await pose(p, o), m = M[nome] = medir(mo, r); sempre(nome, r, m);
    if (o.ar) { for (const y of m.rodas) assert.ok(y > o.y - 0.25 && y < o.y + 0.25, `${nome}: roda a ${y.toFixed(2)} m com ela a ${o.y}`); assert.ok(m.selim > 0.05 && m.selim < 0.25, `${nome}: o quadril subiu ${m.selim.toFixed(3)} do selim`); }
    else { for (const y of m.rodas) assert.ok(y > -0.03 && y < 0.05, `${nome}: roda a ${y.toFixed(3)} m do chão`); if (!o.baixa) assert.ok(Math.abs(m.selim) < 0.04, `${nome}: o quadril a ${m.selim.toFixed(3)} do selim`); } }
  // na curva ela inclina junto com a bicicleta, para o lado da curva
  for (const [nome, s] of [['curva para a esquerda', -1], ['curva para a direita', 1]]) { const m = M[nome]; assert.ok(m.tombaBici * s > 0.12, `${nome}: a bicicleta inclinou ${m.tombaBici.toFixed(2)}`); assert.ok(m.tombaEla * s > 0.1 && Math.abs(m.tombaEla - m.tombaBici) < 0.25, `${nome}: ela ${m.tombaEla.toFixed(2)}, a bicicleta ${m.tombaBici.toFixed(2)}`); }
  assert.ok(Math.abs(M.reta.tombaBici) < 0.02 && Math.abs(M.reta.tombaEla) < 0.05, 'na reta ela anda torta');
  await p.context().close();
});
test('CA-172: agachada, com o peito no guidão, ela e a bicicleta passam abaixo do vão do cipó', async () => {
  const mo = modelo(), p = await abrir();
  for (const nome of ['agachada', 'agachada na curva']) { const m = medir(mo, await pose(p, POSES[nome])); assert.ok(m.topo < VAO, `${nome}: o ponto mais alto está a ${m.topo.toFixed(3)} m e o vão é de ${VAO}`); assert.ok(m.deitada < 0.5, nome + ': o tronco não deitou: ' + m.deitada.toFixed(2)); assert.ok(m.peitoNoGuidao < 0.22, nome + ': o peito ficou a ' + m.peitoNoGuidao.toFixed(2) + ' m do guidão'); }
  const emPe = medir(mo, await pose(p)); assert.ok(emPe.topo > VAO + 0.15, 'sentada ela já passava: ' + emPe.topo); console.log('agachada, o ponto mais alto:', medir(mo, await pose(p, POSES.agachada)).topo.toFixed(3), 'm; sentada:', emPe.topo.toFixed(3), 'm');
  // a tecla de verdade leva à mesma pose
  await p.evaluate(() => { Descida.J.d.semObstaculos = true; Descida.J.rodando = true; }); await p.keyboard.down('ArrowDown'); await p.waitForTimeout(900); const r = await p.evaluate(() => ({ ...Descida.naTela(), ...Descida.assento() })); await p.keyboard.up('ArrowDown');
  const m = medir(mo, r); sempre('agachada pela tecla', r, m); assert.ok(m.topo < VAO, 'pela tecla, o ponto mais alto está a ' + m.topo.toFixed(3)); await p.context().close();
});
test('RN-118: as rodas giram com a distância, para a frente, e a de trás junto com a da frente', async () => {
  const mo = modelo(), p = await abrir(), quarto = Math.PI / 2 * RAIO_DA_RODA, a = medir(mo, await pose(p, { dist: 300 }, 2)), b = medir(mo, await pose(p, { dist: 300 + quarto }, 2));
  for (const [n, pai] of [['rodaF', 'garfo'], ['rodaT', 'quadro']]) { const u = a.roda(n, pai), v = b.roda(n, pai), giro = Math.atan2(vezes(u, v)[0], ponto(u, v)); assert.ok(Math.abs(giro + Math.PI / 2) < 0.2, `${n}: um quarto de volta de chão girou ${giro.toFixed(2)} (o de cima da roda tem de ir para a frente)`); }
  await p.context().close();
});
test('RN-118 e RN-120: quem leva a bola de lama bambeia na bicicleta e segue, sem largar o guidão nem os pedais', async () => {
  const mo = modelo(), p = await abrir(); let maior = 0;
  for (const levou of [0.08, 0.16, 0.26, 0.4, 0.55, 0.8]) { const r = await pose(p, { levou }, 1), m = medir(mo, r); sempre('levou lama há ' + levou + ' s', r, m); for (const y of m.rodas) assert.ok(y > -0.04 && y < 0.07, 'levou lama: roda a ' + y.toFixed(3) + ' m do chão'); maior = Math.max(maior, Math.abs(m.tombaBici)); }
  assert.ok(maior > 0.06, 'a bicicleta não bambeou: ' + maior.toFixed(3)); const depois = medir(mo, await pose(p, { levou: 1.2 })); assert.ok(Math.abs(depois.tombaBici) < 0.02, 'não parou de bambear');
  await p.context().close();
});
test('RN-118: para jogar a bola de lama, uma mão sai do guidão e volta; a outra e os pés ficam', async () => {
  const mo = modelo(), p = await abrir();
  for (const [mao, k] of [[1, 1], [-1, 0]]) { let longe = 0; for (const joga of [0.08, 0.16, 0.24, 0.34]) { const r = await pose(p, { joga, mao }, 1), m = medir(mo, r); sempre('jogando há ' + joga + ' s', r, m, [1 - k]); longe = Math.max(longe, m.maos[k]); } assert.ok(longe > 0.15, 'a mão que joga não saiu do guidão: ' + longe.toFixed(2)); }
  const r = await pose(p, { joga: 0.6 }, 1); sempre('depois de jogar', r, medir(mo, r)); await p.context().close();
});
test('CA-171: deitada na tela larga ela também aparece inteira, com as imagens dela no tamanho certo', async () => {
  const mo = modelo(), p = await abrir({ width: 740, height: 360 }); for (const nome of ['reta', 'pulo', 'agachada']) { const r = await pose(p, POSES[nome]); sempre(nome + ' (tela deitada)', r, medir(mo, r)); }
  const l = await p.evaluate(() => Promise.all(['menina-cor.webp', 'menina-relevo.webp'].map(async (n) => { const i = new Image(); i.src = 'bicicleta/' + n; await i.decode(); return [i.naturalWidth, i.naturalHeight]; }))); assert.deepEqual(l, [[1024, 1024], [1024, 1024]]); await p.context().close();
});
test('RN-118: o guidão vira para dentro da curva, com a roda da frente e as mãos junto; na reta fica no meio', async () => {
  const mo = modelo(), p = await abrir(), vira = async (o) => { const r = await pose(p, o), m = medir(mo, r), z = eixo(r.ossos.garfo, 2), f = [-ponto(z, eixo(r.ossos.quadro, 0)), -ponto(z, eixo(r.ossos.quadro, 2))]; return { m, r, giro: Math.atan2(f[0], -f[1]) }; };   // para que lado aponta a roda da frente, vista do quadro: positivo = para a direita dela
  const reta = await vira({}), esq = await vira({ lado: -1 }), dir = await vira({ lado: 1 });
  assert.ok(Math.abs(reta.giro) < 0.02, 'na reta o guidão está virado ' + reta.giro.toFixed(3));
  assert.ok(esq.giro < -0.08 && esq.giro > -0.4, 'na curva para a esquerda a roda da frente aponta ' + esq.giro.toFixed(3)); assert.ok(dir.giro > 0.08 && dir.giro < 0.4, 'na curva para a direita a roda da frente aponta ' + dir.giro.toFixed(3));
  sempre('curva para a esquerda, guidão virado', esq.r, esq.m); sempre('curva para a direita, guidão virado', dir.r, dir.m); await p.context().close();
});
test('nenhum erro de página na bicicleta', () => assert.deepEqual(ERROS, []));
