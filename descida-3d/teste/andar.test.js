// Dar um passo para o lado também move a menina (FICHA-CAMADA-12.md, parte A, RN-130 a 133). Sem navegador: uma pessoa de números na frente da câmera.
import test from 'node:test';
import assert from 'node:assert/strict';
import { filma, vaivem } from './pessoa.js';
const lisa = (x) => { const u = Math.max(0, Math.min(1, x)); return u * u * (3 - 2 * u); };
// a criança fica mais perto e a câmera mais baixa, para ela caber inteira na imagem também no tablet deitado
const PESSOAS = [['criança de 1,20 m', { altura: 1.2, cam: 0.6, z: 1.8 }], ['adulto de 1,75 m', { altura: 1.75, cam: 0.9, z: 2.4 }]], TELAS = [['celular em pé', [480, 640]], ['tablet deitado', [640, 480]]];
const maior = (f, de, ate, o = 'dir') => Math.max(...f.filter((q) => q.t >= de && q.t <= ate).map((q) => Math.abs(q[o])));

test('CA-190: um passo de 0,3 m, de tronco reto, leva a direção para aquele lado em até 0,3 s', () => {
  for (const [quem, P] of PESSOAS) for (const [onde, tela] of TELAS) for (const lado of [1, -1]) for (const semente of [1, 2, 3]) {
    const f = filma({ ...P, tela, porSegundo: 11, dur: 5, semente, move: (t) => ({ z: P.z, x: lado * 0.3 * lisa((t - 3) / 0.4) }) }), nome = `${quem}, ${onde}, ${lado > 0 ? 'direita' : 'esquerda'}, sorteio ${semente}`;
    assert.ok(maior(f, 1.5, 2.9) < 0.05, `${nome}: parada, a direção chegou a ${maior(f, 1.5, 2.9).toFixed(2)}`);
    const forte = f.find((q) => q.t >= 3 && q.dir * lado >= 0.5); assert.ok(forte && forte.t <= 3.4 + 0.3, `${nome}: ${forte ? 'só em ' + (forte.t - 3.4).toFixed(2) + ' s depois do passo' : 'a direção nunca chegou à metade'}`);
    assert.ok(f.every((q) => q.dir * lado > -0.05), `${nome}: foi para o lado errado`);
  }
});

test('CA-191: parada, com o tremor da leitura e um balanço de 3 cm, a direção fica em 0', () => {
  for (const [quem, P] of PESSOAS) for (const [onde, tela] of TELAS) for (const porSegundo of [11, 20]) {
    const f = filma({ ...P, tela, porSegundo, dur: 12, move: (t) => ({ z: P.z, x: 0.03 * Math.sin(t * Math.PI) }) });
    assert.equal(maior(f, 1.5, 12), 0, `${quem}, ${onde}, ${porSegundo} leituras/s`);
  }
});

test('CA-192: quem só inclina joga igual a antes', () => {
  for (const [quem, P] of PESSOAS) for (const [graus, antes] of [[5, 2 / 7], [8, 5 / 7], [12, 1]]) for (const lado of [1, -1]) {
    const f = filma({ ...P, porSegundo: 11, dur: 6, move: (t) => ({ z: P.z, lado: lado * graus * lisa((t - 3) / 0.4) }) }), fim = f.filter((q) => q.t > 4.5), media = fim.reduce((a, q) => a + q.dir, 0) / fim.length;
    assert.ok(Math.abs(media - lado * antes) <= 0.1, `${quem}, ${graus} graus para ${lado > 0 ? 'a direita' : 'a esquerda'}: ${media.toFixed(2)}, era ${(lado * antes).toFixed(2)}`);
  }
});

test('CA-193: quem deu um passo e ficou lá vira o centro: em 10 s a direção volta a 0', () => {
  for (const [quem, P] of PESSOAS) for (const lado of [1, -1]) {
    const f = filma({ ...P, porSegundo: 11, dur: 15, move: (t) => ({ z: P.z, x: lado * 0.3 * lisa((t - 3) / 0.4) }) });
    assert.ok(maior(f, 3.4, 4) >= 0.5, `${quem}: o passo não contou`); assert.equal(maior(f, 13.4, 15), 0, `${quem}: 10 s depois a direção ainda é ${maior(f, 13.4, 15).toFixed(2)}`);
  }
});

test('CA-193: passo e inclinação se somam sem passar do total (RN-131)', () => {
  const f = filma({ porSegundo: 11, dur: 5, move: (t) => ({ x: 0.3 * lisa((t - 3) / 0.4), lado: 12 * lisa((t - 3) / 0.4) }) }); assert.ok(f.every((q) => Math.abs(q.dir) <= 1)); assert.equal(maior(f, 3.5, 3.8), 1);
});

// Mede a parte do passo (passo), separada da inclinação: fora do centro, dobrar o corpo para a frente já parecia inclinação antes desta ficha, pela perspectiva.
test('CA-194: chegar perto, ir para longe, pular, agachar e dobrar o corpo não viram passo', () => {
  const gestos = { 'chega 0,6 m para perto': (t, z) => ({ z: z - 0.6 * lisa((t - 3) / 1) }), 'vai 0,6 m para longe': (t, z) => ({ z: z + 0.6 * lisa((t - 3) / 1) }), pula: (t) => ({ sobe: 0.25 * vaivem(t, 3, 0.2, 0.05) }), agacha: (t) => ({ baixa: 0.35 * vaivem(t, 3, 0.3, 0.6) }), 'dobra 30 graus para a frente': (t) => ({ dobra: 30 * vaivem(t, 3, 0.4, 0.8) }) };
  for (const [quem, P] of PESSOAS) for (const [nome, gesto] of Object.entries(gestos)) for (const fora of [0.3, -0.3]) {
    const f = filma({ ...P, porSegundo: 11, dur: 7, move: (t) => ({ z: P.z, x: fora, ...gesto(t, P.z) }) });
    assert.ok(maior(f, 1.5, 7, 'passo') <= 0.25, `${quem}, ${fora} m fora do centro, ${nome}: o passo chegou a ${maior(f, 1.5, 7, 'passo').toFixed(2)}`);
  }
});

test('RN-132: quem saiu da câmera por mais de 1 s recomeça com o centro onde reaparecer', () => {
  const f = filma({ porSegundo: 11, dur: 9, some: (t) => t > 3 && t < 5, move: (t) => ({ x: t > 4 ? 0.4 : 0 }) }); assert.equal(maior(f, 5.3, 9), 0, 'voltou em outro lugar e a direção foi a ' + maior(f, 5.3, 9).toFixed(2));
});

test('RN-130: a força acompanha o tamanho do passo (até 0,2 tronco nada, com 0,7 tronco tudo)', () => {
  const P = PESSOAS[1][1], tronco = 0.5 * P.altura / 1.7, forca = (troncos) => { const f = filma({ ...P, porSegundo: 20, ruido: 0.001, dur: 4, move: (t) => ({ z: P.z, x: troncos * tronco * lisa((t - 3) / 0.3) }) }); return maior(f, 3.3, 3.5, 'passo'); };
  assert.equal(forca(0.15), 0); const pouco = forca(0.35), meio = forca(0.45); assert.ok(pouco > 0.1 && pouco < 0.4, 'passo de 0,35 tronco: ' + pouco.toFixed(2)); assert.ok(meio > 0.35 && meio < 0.6, 'passo de 0,45 tronco: ' + meio.toFixed(2)); assert.ok(forca(0.75) > 0.9, 'passo de 0,75 tronco: ' + forca(0.75).toFixed(2));
});

// Achados da revisão independente da 0.11.4.
test('RN-130: uma leitura perdida não derruba o passo que a pessoa está segurando, como não derruba a inclinação; sem leitura por mais tempo, o passo solta', () => {
  const P = PESSOAS[1][1], passo = (some) => filma({ ...P, porSegundo: 11, dur: 6, some, move: (t) => ({ z: P.z, x: 0.4 * lisa((t - 3) / 0.4) }) });
  const uma = passo((t) => Math.abs(t - 4) < 0.04), na = uma.find((q) => Math.abs(q.t - 4) < 0.04); assert.ok(na.dir >= 0.5, 'na leitura perdida a direção caiu para ' + na.dir.toFixed(2));
  const longa = passo((t) => t > 3.95 && t < 4.75), fim = longa.filter((q) => q.t > 4.5 && q.t < 4.75); assert.ok(fim.length && fim.every((q) => q.dir === 0), 'sem ver a pessoa por mais de 0,4 s o passo continuou valendo');
});

test('CA-193: em aparelho lento (2 leituras por segundo) o centro acompanha no mesmo tempo', () => {
  for (const [quem, P] of PESSOAS) for (const porSegundo of [2, 3]) {
    const f = filma({ ...P, porSegundo, dur: 15, move: (t) => ({ z: P.z, x: 0.3 * lisa((t - 3) / 0.4) }) }); assert.equal(maior(f, 13.4, 15), 0, `${quem}, ${porSegundo} leituras/s: 10 s depois a direção ainda é ${maior(f, 13.4, 15).toFixed(2)}`);
  }
});
