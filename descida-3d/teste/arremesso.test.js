import test from 'node:test'; import assert from 'node:assert/strict'; import { servir, chromium } from './util.js';
import * as R from '../regras.js'; const { PADRAO, criarDescida, passo, fileira } = R, DT = 1 / 60;
const comandosPuros = () => import('../comandos.js');
/** Põe a descida a em segundos da primeira fileira que serve, no lado x. */
function diante(semente, serve, em, x) { const d = criarDescida(PADRAO, semente, true); for (let i = 3; i < 200; i++) { const f = fileira(d, PADRAO, i); if (serve(f)) { d.vel = 14; d.dist = f.z - 14 * em; d.proxima = i; d.x = x(f); return { d, f, i }; } } return null; }
const joga = (d, seg, primeiro = { joga: true }) => { const ev = [...passo(d, PADRAO, 0, DT, primeiro)]; for (let t = 0; t < seg; t += DT) ev.push(...passo(d, PADRAO, 0, DT)); return ev; };

test('CA-71: o que está no caminho quebra antes de ela chegar', () => {
  for (const tipo of ['tronco', 'galho', 'cone', 'cubo']) for (let s = 1; s <= 25; s++) for (const em of [0.3, 0.8, 1.4]) {
    const reto = tipo === 'tronco' || tipo === 'galho', c = diante(s, (f) => (reto ? f.tipo === tipo : f.tipo === 'desvio' && !f.muro && f.itens.some((o) => o.tipo === tipo)), em, (f) => (reto ? 0 : f.itens.find((o) => o.tipo === tipo).x)); if (!c) continue;
    const { d, f } = c, alvo = reto ? f : f.itens.find((o) => Math.abs(o.x - d.x) < 0.01); assert.equal(d.municao, 5); let quando = null; const ev = passo(d, PADRAO, 0, DT, { joga: true }); assert.ok(ev.includes('jogou'));
    while (d.dist < f.z + 1.5) { ev.push(...passo(d, PADRAO, 0, DT)); if (alvo.quebrado && quando == null) quando = f.z - d.dist; }
    assert.ok(quando > 0.8, [tipo, s, em, quando].join()); assert.ok(!ev.includes('bateu'), [tipo, s, em].join()); assert.equal(ev.filter((e) => e === 'quebrou').length, 1); assert.equal(d.municao, 4);
    if (reto) { const g = R.proximoGesto(d, PADRAO); assert.ok(!g || g.i !== c.i); }
  }
});
test('CA-72: no paredão, abre passagem onde ela está', () => {
  let n = 0; for (let s = 1; s <= 30; s++) { const c = diante(s, (f) => f.muro && f.itens.length > 3, 1, (f) => f.itens.reduce((a, o) => (Math.abs(o.x - f.passagem) > Math.abs(a.x - f.passagem) ? o : a)).x); if (!c) continue; n++; c.d.x = Math.max(-4.5, Math.min(4.5, c.d.x)); const ev = joga(c.d, 1.3); assert.ok(!ev.includes('bateu'), 's' + s); assert.ok(c.f.itens.some((o) => !o.quebrado), 'só abre passagem'); }
  assert.ok(n > 5);
});
test('CA-73: são cinco; a rampa não gasta; os pontos contam', () => {
  const d = criarDescida(PADRAO, 3, true); d.livreAte = 1e9; let n = 0; for (let i = 0; i < 900; i++) n += passo(d, PADRAO, 0, DT, { joga: i % 60 === 59 }).filter((e) => e === 'jogou').length; assert.equal(n, 5); assert.equal(d.municao, 0);
  const c = diante(2, (f) => f.tipo === 'rampa', 0.5, (f) => f.passagem); assert.ok(!passo(c.d, PADRAO, 0, DT, { joga: true }).includes('jogou') || c.d.tiros[0].z > c.f.z + 1); assert.ok(!c.f.quebrado);
  const t = diante(1, (f) => f.tipo === 'tronco', 0.8, () => 0); joga(t.d, 0.6); assert.equal(t.d.pontos, 10);
});

const LIM = { folga: 3, cheio: 10, visivel: 0.5 };
/** Pontos do corpo com cada punho a h troncos acima (positivo) do ombro. */
const pontos = (e, d, v = 1) => { const l = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, visibility: 1 })); l[0].y = 0.22; l[11] = { x: 0.6, y: 0.3, visibility: 1 }; l[12] = { x: 0.4, y: 0.3, visibility: 1 }; l[23] = { x: 0.57, y: 0.5, visibility: 1 }; l[24] = { x: 0.43, y: 0.5, visibility: 1 }; l[15] = { x: 0.65, y: 0.3 - 0.2 * e, visibility: v }; l[16] = { x: 0.35, y: 0.3 - 0.2 * d, visibility: v }; l[13] = { x: 0.63, y: 0.3 - 0.1 * e, visibility: v }; l[14] = { x: 0.37, y: 0.3 - 0.1 * d, visibility: v }; return l; };
/** Roda uma lista de leituras (pontos do corpo) e conta os arremessos. */
async function arremessos(leituras) { const { leitorDeCorpo } = await comandosPuros(), corpo = { valido: true, dir: 0, ang: 0, ang0: 0, angCru: 0, t: 0, ultimoVisto: 0 }, f = leitorDeCorpo(corpo, LIM); let n = 0, antes = f(0).arremessos; for (const l of leituras) { corpo.t += 0.07; corpo.pontos = l; const a = f(corpo.t * 1000).arremessos; n += a - antes; antes = a; } return n; }
test('CA-74: de braços abertos feito avião, inclinar não joga', async () => {
  for (const g of [10, 14, 18, 25]) for (const sobe of [0, 0.15]) { const l = []; for (let i = 0; i < 90; i++) { const a = g * Math.sin(i / 8) * Math.PI / 180, p = pontos(sobe, sobe); for (const k of [15, 16]) p[k].x = 0.5 + (p[k].x - 0.5) * 2.2; for (const k of [0, 11, 12, 13, 14, 15, 16]) { const x = p[k].x - 0.5, y = p[k].y - 0.5; p[k].x = 0.5 + x * Math.cos(a) - y * Math.sin(a); p[k].y = 0.5 + x * Math.sin(a) + y * Math.cos(a); } l.push(p); } assert.equal(await arremessos(l), 0, g + ' graus'); }
});
test('CA-74: o punho que pisca ou sai da imagem não joga duas vezes nem engana os dois braços', async () => {
  const baixo = pontos(-0.8, -0.8), pisca = (e, d, k) => { const p = pontos(e, d); p[k].visibility = 0.2; return p; };
  assert.equal(await arremessos([baixo, ...Array.from({ length: 30 }, (_, i) => (i % 4 === 3 ? pisca(-0.8, 0.8, 16) : pontos(-0.8, 0.8))), baixo]), 1, 'pisca');
  assert.equal(await arremessos([baixo, ...Array.from({ length: 20 }, () => pisca(0.8, 0.8, 15)), baixo]), 0, 'dois braços, um punho mal visto'); assert.equal(await arremessos([baixo, ...Array.from({ length: 9 }, () => pisca(-0.8, 0.9, 16)), baixo]), 1, 'punho fora da imagem, cotovelo no alto');
});
test('CA-74: um braço que sobe joga uma vez; dois braços, pulo ou braço aberto não jogam', async () => {
  const { leitorDeCorpo } = await comandosPuros(); const rodar = (quadros) => { const corpo = { valido: true, dir: 0, ang: 0, ang0: 0, angCru: 0, t: 0, ultimoVisto: 0 }, f = leitorDeCorpo(corpo, LIM); let n = 0, antes = f(0).arremessos; for (const [e, d, pulando, v] of quadros) { corpo.t += 0.09; corpo.pontos = pontos(e, d, v); if (pulando) corpo.pontos = corpo.pontos.map((p) => (p ? { ...p, y: p.y - 0.12 } : p)); const a = f(corpo.t * 1000).arremessos; n += a - antes; antes = a; } return n; };
  assert.equal(rodar([[-0.8, -0.8], [-0.8, 0.1], [-0.8, 0.7], [-0.8, 0.8], [-0.8, 0.5], [-0.8, 0.6], [-0.8, -0.5]]), 1); assert.equal(rodar([[-0.8, -0.8], [0.7, -0.8], [-0.7, -0.8], [0.7, -0.8]]), 2);
  assert.equal(rodar([[-0.8, -0.8], [0.7, 0.7], [0.7, 0.7], [-0.8, 0.7], [-0.8, -0.8]]), 0, 'dois braços'); assert.equal(rodar([[-0.8, -0.8], [-0.8, 0.7, true], [-0.8, 0.7, true], [-0.8, -0.8]]), 0, 'pulando');
  assert.equal(rodar([[-0.8, -0.8], [0.05, 0.05], [-0.8, 0.1], [-0.8, -0.8]]), 0, 'aberto'); assert.equal(rodar([[-0.8, -0.8], [-0.8, 0.7, false, 0.2], [-0.8, -0.8]]), 0, 'mal visto');
});
test('CA-76: a inclinação em andamento chega antes; parado continua parado', async () => {
  const { leitorDeCorpo } = await comandosPuros();
  const meia = (antiga, fase) => { const corpo = { valido: true, pontos: pontos(-0.8, -0.8), ang: 0, ang0: 0, angCru: 0, dir: 0, t: 0 }, f = leitorDeCorpo(corpo, LIM); for (let t = -0.5 + fase; t < 1; t += 0.09) { const a = 14 * Math.max(0, Math.min(1, t / 0.3)); corpo.angCru = a; corpo.ang += (a - corpo.ang) * (1 - Math.exp(-0.09 / 0.08)); corpo.t = t; const cheio = antiga ? 13 : 10; corpo.dir = corpo.ang < 3 ? 0 : Math.min(1, (corpo.ang - 3) / (cheio - 3)); if ((antiga ? corpo.dir : f(t * 1000).dir) >= 0.5) return t; } return 1; };
  let ganho = 0; for (let i = 0; i < 30; i++) ganho += meia(true, i * 0.003) - meia(false, i * 0.003); assert.ok(ganho / 30 >= 0.06, Math.round(ganho / 30 * 1000) + ' ms');
  const corpo = { valido: true, pontos: pontos(-0.8, -0.8), ang: 0, ang0: 0, angCru: 0, dir: 0, t: 0 }, f = leitorDeCorpo(corpo, LIM); for (let i = 0; i < 300; i++) { corpo.t += 0.09; corpo.angCru = Math.sin(i * 2.1); corpo.ang += (corpo.angCru - corpo.ang) * 0.67; assert.equal(f(corpo.t * 1000).dir, 0); }
});

test('CA-76: parado com a leitura tremendo, a direção fica em zero; e a volta ao meio não passa para o outro lado', async () => {
  const { leitorDeCorpo } = await comandosPuros(); let r = 7; const u = () => (r = r * 48271 % 2147483647) / 2147483647, normal = () => Math.sqrt(-2 * Math.log(u())) * Math.cos(6.2832 * u());
  const novo = () => ({ valido: true, pontos: pontos(-0.8, -0.8), ang: 0, ang0: 0, angCru: 0, dir: 0, t: 0 }), le = (c, f, a, dt) => { c.t += dt; c.angCru = a; c.ang += (a - c.ang) * (1 - Math.exp(-dt / 0.08)); return f(c.t * 1000).dir; };
  for (const hz of [11, 15, 30]) for (const ruido of [0.5, 0.8]) { const c = novo(), f = leitorDeCorpo(c, LIM); let n = 0; for (let i = 0; i < 6000; i++) if (le(c, f, normal() * ruido, 1 / hz)) n++; assert.ok(n / 6000 < 0.006, `${hz}/s, ruído ${ruido}: ${(n / 60).toFixed(1)} %`); }
  for (const hz of [11, 15, 30]) for (const dura of [0.15, 0.2, 0.3]) { const c = novo(), f = leitorDeCorpo(c, LIM); for (let i = 0; i < hz; i++) le(c, f, 14, 1 / hz); for (let t = 0; t < 1; t += 1 / hz) assert.ok(le(c, f, 14 * Math.max(0, 1 - t / dura), 1 / hz) >= 0, 'passou para o outro lado'); }
});
test('CA-73: o que está fora do caminho não gasta; em cima da hora também não', () => {
  let n = 0; for (let s = 1; s <= 40; s++) { const c = diante(s, (f) => f.tipo === 'desvio' && !f.muro && f.itens.length === 1 && Math.abs(f.itens[0].x) > 1, 1, (f) => (f.itens[0].x > 0 ? -4.4 : 4.4)); if (!c) continue; n++; const { d, i } = c; if (passo(d, PADRAO, 0, DT, { joga: true }).includes('jogou')) { const q = d.tiros[0]; assert.ok(q.f !== c.f && (!q.itens.length || q.itens.some((o) => Math.abs(o.x - d.x) < 2)), 's' + s); } } assert.ok(n > 5);
  for (const vel of [8, 14, 20]) for (let em = 0.02; em < 0.4; em += 0.01) { const c = diante(2, (f) => f.tipo === 'desvio' && !f.muro && f.itens.length, 1, (f) => f.itens[0].x), { d, f } = c; d.dist = f.z - vel * em; d.vel = vel; const ev = []; for (let k = 0; d.dist < f.z + 1.5; k++) ev.push(...passo(d, PADRAO, 0, DT, { joga: k === 0 })); assert.ok(!(ev.includes('bateu') && f.itens[0].quebrado), `quebrou e bateu: ${vel} m/s, ${em.toFixed(2)} s`); }
});

let S, B; const ERROS = [];
test.before(async () => { S = await servir(); B = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] }); }); test.after(async () => { await B.close(); S.close(); });
async function abrir(viewport = { width: 360, height: 740 }) { const p = await (await B.newContext({ viewport })).newPage(); p.setDefaultTimeout(15000); p.on('pageerror', (e) => ERROS.push(String(e))); await p.route('**/kids/**', (r) => r.abort()); await p.goto(`http://localhost:${S.address().port}/FeatureTesting/descida-3d/?nivel=4`); await p.click('#btDedo'); await p.waitForFunction(() => Descida.J.rodando && !(Descida.J.contagem > 0) && Descida.J.d.dist > 1); return p; }
const perto = (p, tipo) => p.evaluate((tipo) => { const d = Descida.J.d; for (let i = 3; ; i++) { const f = Descida.fileira(i); if (f.tipo === tipo) { d.vel = 13; d.dist = f.z - 20; d.proxima = i; window.F = f; return; } } }, tipo);
test('CA-75: o botão e a tecla jogam; o número baixa, tem som e o obstáculo some', async () => {
  const p = await abrir(); await p.evaluate(() => { window.OUVI = []; Descida.escuta((x) => OUVI.push(x)); }); assert.match(await p.textContent('#btJoga'), /🍅\s*5/);
  await perto(p, 'tronco'); await p.click('#btJoga'); await p.waitForFunction(() => F.quebrado && Descida.J.d.dist > F.z + 1); assert.match(await p.textContent('#btJoga'), /🍅\s*4/); assert.equal(await p.evaluate(() => Descida.J.d.batidas), 0);
  await perto(p, 'galho'); await p.keyboard.press('x'); await p.waitForFunction(() => F.quebrado && Descida.J.d.dist > F.z + 1); assert.match(await p.textContent('#btJoga'), /🍅\s*3/);
  const o = await p.evaluate(() => OUVI); assert.equal(o.filter((x) => x === 'joga').length, 2); assert.equal(o.filter((x) => x === 'quebra').length, 2); await p.context().close();
});
test('CA-77: comandos de fora dirigem, pulam, agacham e jogam, sem câmera', async () => {
  const p = await abrir(); await p.evaluate(() => { Descida.J.d.semObstaculos = true; Descida.J.modo = 'fora'; window.C = { dir: 1, pulando: false, agachado: false, arremessos: 0, vendo: true }; Descida.usarFonte(() => C); });
  await p.waitForFunction(() => Descida.J.d.x > 1); await p.evaluate(() => { C.pulando = true; C.dir = 0; }); await p.waitForFunction(() => Descida.J.d.noAr); await p.evaluate(() => { C.pulando = false; C.agachado = true; }); await p.waitForFunction(() => Descida.J.d.agachado);
  await p.evaluate(() => { Descida.J.d.semObstaculos = false; Descida.J.d.livreAte = 1e9; C.arremessos++; }); await p.waitForFunction(() => Descida.J.d.municao === 4); await p.waitForTimeout(500); assert.equal(await p.evaluate(() => Descida.J.d.municao), 4); await p.context().close();
});
test('CA-78: deitado ela aparece inteira, há céu, e o aviso é grande', async () => {
  for (const [width, height] of [[740, 360], [1180, 820], [1440, 900]]) {
    const p = await abrir({ width, height }), r = await p.evaluate(() => { const b = getComputedStyle(document.getElementById('dica')); return { ...Descida.naTela(), fonte: parseFloat(b.fontSize) }; });
    assert.ok(r.baixo > -1 && r.cima < 0.6, JSON.stringify(r)); assert.ok(r.ceu < 0.9, 'céu ' + r.ceu); assert.ok(r.fonte >= height / 9, 'aviso ' + r.fonte); await p.context().close();
  }
});
test('CA-79: virar o celular no meio recomeça a régua do corpo', async () => {
  const p = await abrir(); const antes = await p.evaluate(() => { Descida.L.corpo.agachado = true; document.getElementById('video').dispatchEvent(new Event('resize')); return Descida.L.corpo.agachado; }); assert.equal(antes, false); await p.context().close();
});
test('nenhum erro na página durante os testes', () => assert.deepEqual(ERROS, []));
