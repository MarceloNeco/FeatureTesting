import test from 'node:test';
import assert from 'node:assert/strict';
import { PADRAO, FAIXAS, RAIO, criarDescida, passo, fileira, medidor, escolherModo } from '../regras.js';

const extremos = () => {
  let l = [{ ...PADRAO }];
  for (const k of ['vel', 'largura', 'espaco', 'lateral']) l = l.flatMap((a) => [FAIXAS[k][0], FAIXAS[k][1], PADRAO[k]].map((v) => ({ ...a, [k]: v })));
  return l;
};
test('CA-2: toda fileira tem passagem alcançável, em todos os ajustes extremos', () => {
  for (const aj of extremos()) {
    const d = criarDescida(aj, 7); let antes = null;
    for (let i = 0; i < 300; i++) {
      const f = fileira(d, aj, i);
      assert.ok(f.itens.length >= 1);
      assert.ok(Math.abs(f.passagem) <= aj.largura / 2 - RAIO.boneco + 1e-9);
      for (const o of f.itens) assert.ok(Math.abs(o.x - f.passagem) >= RAIO.boneco + RAIO[o.tipo] + 0.3, JSON.stringify([aj, i, f]));
      if (antes != null) assert.ok(Math.abs(f.passagem - antes) <= aj.lateral * (aj.espaco / aj.vel) * 0.6 + 1e-9);
      antes = f.passagem;
    }
  }
});
test('CA-2: um piloto que só mira a passagem desce 60 s sem bater', () => {
  for (const aj of extremos()) {
    const d = criarDescida(aj, 3); let bateu = 0;
    for (let i = 0; i < 60 * 60; i++) {
      let n = 0; while (fileira(d, aj, n).z < d.dist - 1.2) n++;
      const alvo = fileira(d, aj, n).passagem;
      if (passo(d, aj, Math.max(-1, Math.min(1, (alvo - d.x - d.vx * 0.12) * 2)), 1 / 60).includes('bateu')) bateu++;
    }
    assert.equal(bateu, 0, JSON.stringify(aj));
  }
});
test('CA-3: parado no meio, bate', () => {
  for (const s of [1, 2, 3, 4, 5]) { const d = criarDescida(PADRAO, s); for (let i = 0; i < 3600; i++) passo(d, PADRAO, 0, 1 / 60); assert.ok(d.batidas > 0); }
});
test('CA-4: inclinar para a direita leva para a direita, e a borda segura', () => {
  const d = criarDescida(PADRAO, 1); d.semObstaculos = true;
  for (let i = 0; i < 30; i++) passo(d, PADRAO, 1, 1 / 60); assert.ok(d.x > 0.5);
  for (let i = 0; i < 600; i++) passo(d, PADRAO, 1, 1 / 60);
  assert.ok(d.x <= PADRAO.largura / 2 - RAIO.boneco + 1e-9); assert.ok(d.vel < PADRAO.vel * 0.75);
  for (let i = 0; i < 60; i++) passo(d, PADRAO, -1, 1 / 60); assert.ok(d.x < 3);
});
test('CA-5: bater freia, a velocidade volta e não bate de novo em 1,2 s', () => {
  const aj = { ...PADRAO }, d = criarDescida(aj, 1); let t = 0; const batidas = [];
  for (let i = 0; i < 7200; i++) { t += 1 / 60; if (passo(d, aj, 0, 1 / 60).includes('bateu')) { batidas.push(t); assert.ok(d.vel <= aj.vel * 0.36); } }
  assert.ok(batidas.length > 1); for (let i = 1; i < batidas.length; i++) assert.ok(batidas[i] - batidas[i - 1] >= 1.2 - 1e-6);
  d.semObstaculos = true; for (let i = 0; i < 300; i++) passo(d, aj, 0, 1 / 60); assert.ok(d.vel > aj.vel * 0.95);
});
test('CA-6: quadro muito lento na velocidade máxima não atravessa obstáculo', () => {
  const aj = { ...PADRAO, vel: FAIXAS.vel[1] };
  for (let s = 1; s < 40; s++) {
    const d = criarDescida(aj, s), f = fileira(d, aj, 0), o = f.itens[0];
    d.x = o.x; d.vel = aj.vel; d.dist = f.z - 10 + s * 0.03; let bateu = false;
    for (let i = 0; i < 6; i++) if (passo(d, aj, 0, 0.25).includes('bateu')) bateu = true;
    assert.ok(bateu, 'semente ' + s);
  }
});
test('medidor: conta quadros por segundo e engasgos', () => {
  const m = medidor(); for (let i = 0; i <= 300; i++) m.quadro(i * 1000 / 30);
  const r = m.resumo(); assert.ok(Math.abs(r.quadros - 30) < 0.2); assert.equal(r.engasgos, 0);
  m.zerar(); m.quadro(0); m.quadro(33); m.quadro(133); assert.equal(m.resumo().engasgos, 50);
});
test('CA-10: escolhe o melhor jeito de ler', () => {
  const r = (junto, junto15, separada) => ({ junto, junto15, separada }), v = (quadros, leituras) => ({ quadros, leituras });
  assert.equal(escolherModo(r(v(18, 19), v(31, 14), v(55, 18))), 'separada');
  assert.equal(escolherModo(r(v(45, 28), v(50, 15), v(55, 12))), 'junto');
  assert.equal(escolherModo(r(v(18, 19), v(22, 14), v(26, 10))), 'separada');
  assert.equal(escolherModo(r(v(18, 19), v(32, 14), null)), 'junto15');
  assert.equal(escolherModo({ ...r(v(18, 19), v(22, 14), v(24, 18)), separadaCPU: v(58, 13) }), 'separadaCPU');
  assert.equal(escolherModo(r(v(18, 19), v(32, 14), v(60, 3))), 'junto15');   // leitura lenta demais não serve de controle
});
