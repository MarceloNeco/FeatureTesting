// Agachar que responde de primeira (FICHA-CAMADA-4.md, versão 0.9.1). Sem navegador: uma pessoa simulada passa pelo código real.
import test from 'node:test';
import assert from 'node:assert/strict';
import { filma, vaivem } from './pessoa.js';
import { criarDescida, passo, fileira, PADRAO } from '../regras.js';
const CAMERAS = [[0.9, 0], [0.5, 0.2], [0.1, 0.42], [1.3, -0.08]], JEITOS = { fundo: [0.38, 20, 0.4, 0.3], medio: [0.22, 15, 0.35, 0.25], raso: [0.13, 18, 0.3, 0.2], rapido: [0.15, 20, 0.22, 0.1], dobra: [0.05, 50, 0.35, 0.25] };
function mede(jeito, z) {
  const [baixa, dobra, desce, segura] = JEITOS[jeito]; let vezes = 0, valeu = 0, presa = 0; const atrasos = [];
  for (const altura of [1.75, 1.6, 1.2]) for (const [cam, ang] of CAMERAS) for (let s = 1; s < 4; s++) {
    const t0 = 4.5 + s * 0.3, f = filma({ altura, cam, ang, semente: s + vezes, porSegundo: s === 1 ? 12 : 24, dur: t0 + 2.4, move: (t) => ({ baixa: baixa * altura / 1.7 * vaivem(t, t0, desce, segura), dobra: dobra * vaivem(t, t0, desce, segura), z: z(t) }) });
    vezes++; const antes = f.filter((x) => x.t <= t0).pop().agacha, h = f.find((x) => x.t > t0 && x.t < t0 + 2 * desce + segura && x.agacha); if (antes) presa++; else if (h) { valeu++; atrasos.push(h.t - t0); }
    assert.equal(f[f.length - 1].agacha, false, 'levantou e continuou agachada');
  }
  return { valeu: valeu / vezes, presa: presa / vezes, atraso: atrasos.sort((a, b) => a - b)[Math.floor(atrasos.length * 0.9)] };
}
test('CA-103: parado, abaixar fundo, médio ou pouco vale de primeira', () => { for (const j of ['fundo', 'medio', 'raso', 'rapido']) for (const z of [() => 2.4, (t) => 2.4 + 0.12 * Math.sin(t * 1.7)]) { const r = mede(j, z); assert.ok(r.valeu >= 0.97 && r.atraso <= 0.3, j + JSON.stringify(r)); } });
test('CA-104: depois de um passo, continua valendo e ninguém fica agachado sozinho', () => { for (const j of ['fundo', 'medio', 'raso', 'rapido']) for (const z of [(t) => (t < 2 ? 1.6 : Math.min(2.6, 1.6 + (t - 2) * 0.8)), (t) => Math.max(1.7, 2.6 - Math.max(0, t - 2) * 0.6)]) { const r = mede(j, z); assert.ok(r.valeu >= 0.85 && r.presa <= 0.12, j + JSON.stringify(r)); } });
test('CA-105: só dobrar o tronco também vale', () => { const r = mede('dobra', () => 2.4); assert.ok(r.valeu >= 0.7, JSON.stringify(r)); });
test('CA-106: inclinar e balançar não agacha; o pulo continua pulando', () => {
  for (let s = 1; s < 24; s++) { const f = filma({ semente: s, altura: s % 2 ? 1.7 : 1.2, cam: CAMERAS[s % 4][0], ang: CAMERAS[s % 4][1], dur: 12, move: (t) => ({ lado: t > 2 ? 20 * Math.sin(t * 2.1 + s) : 0, z: 2.4 + 0.1 * Math.sin(t * 0.9) }) }); assert.equal(f.filter((x) => x.agacha).length, 0, 'semente ' + s); }
  for (let s = 1; s < 8; s++) { const f = filma({ semente: s, dur: 7, move: (t) => ({ baixa: 0.12 * vaivem(t, 4, 0.18, 0), sobe: 0.28 * vaivem(t, 4.36, 0.22, 0) }) }); assert.ok(f.some((x) => x.pula && !x.agacha), 'não pulou, semente ' + s); assert.equal(f.filter((x) => x.t > 5.6 && x.agacha).length, 0, 'agachada depois do pulo'); }
});
test('CA-107: quadril fora da câmera, ou leitura que some na descida', () => {
  const baixa = (t) => 0.35 * vaivem(t, 4.5, 0.4, 0.4); let f = filma({ altura: 1.7, cam: 1.25, dur: 6.5, move: (t) => ({ z: 1.35, baixa: baixa(t) }) }); assert.ok(f.some((x) => x.t > 4.5 && x.t < 5.4 && !x.vendo), 'o quadril tinha que sumir'); assert.ok(f.some((x) => x.t > 4.5 && x.t < 5 && x.agacha));
  f = filma({ dur: 7, move: (t) => ({ baixa: baixa(t) }), some: (t) => t > 4.64 && t < 5.2 }); assert.ok(f.some((x) => x.t > 4.6 && x.t < 4.9 && x.agacha)); assert.equal(f[f.length - 1].agacha, false);
});
test('CA-108: no galho, levantar um pouco antes ou abaixar um pouco depois ainda passa', () => {
  const passa = (faz) => { for (let s = 1; s < 60; s++) { const d = criarDescida(PADRAO, s, true); let i = 0; while (fileira(d, PADRAO, i).tipo !== 'galho' && i < 99) i++; const f = fileira(d, PADRAO, i); if (f.tipo !== 'galho') continue; d.vel = 14; d.dist = f.z - 14 * 1.2; d.livreAte = 0; const chega = d.t + 1.2; let bateu = false; for (let k = 0; k < 120; k++) { d.x = 0; const e = passo(d, PADRAO, 0, 1 / 60, { agacha: faz(d.t - chega) }); if (e.includes('bateu')) bateu = true; } return !bateu; } throw new Error('sem galho'); };
  assert.equal(passa((t) => t > -1 && t < -0.62), true, 'levantou 0,5 s antes'); assert.equal(passa((t) => t > 0.2), true, 'abaixou 0,2 s depois'); assert.equal(passa(() => false), false); assert.equal(passa((t) => t < -1), false, 'cedo demais'); });
