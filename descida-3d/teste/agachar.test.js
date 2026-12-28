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
  const baixa = (t) => 0.35 * vaivem(t, 4.5, 0.4, 0.4); let f = filma({ altura: 1.7, cam: 1.25, dur: 6.5, move: (t) => ({ z: 1.05, baixa: baixa(t) }) }); assert.ok(f.some((x) => x.t > 4.5 && x.t < 5.4 && !x.vendo), 'o quadril tinha que sumir'); assert.ok(f.some((x) => x.t > 4.5 && x.t < 5 && x.agacha));
  f = filma({ dur: 7, move: (t) => ({ baixa: baixa(t) }), some: (t) => t > 4.64 && t < 5.2 }); assert.ok(f.some((x) => x.t > 4.6 && x.t < 4.9 && x.agacha)); assert.equal(f[f.length - 1].agacha, false);
});
const PASSOS = { atras: (t) => (t < 2 ? 1.6 : Math.min(2.6, 1.6 + (t - 2) * 0.8)), longe: (t) => (t < 2 ? 1.8 : Math.min(2.8, 1.8 + (t - 2) * 0.8)), frente: (t) => Math.max(1.7, 2.6 - Math.max(0, t - 2) * 0.6), parado: () => 2.4 };
test('CA-104: nenhuma combinação de altura e câmera fica sem agachar depois do passo', () => {
  for (const z of ['atras', 'longe', 'frente']) for (const altura of [1.75, 1.2]) for (const [cam, ang] of CAMERAS) { let v = 0; for (let s = 1; s < 7; s++) { const t0 = 5.5 + s * 0.2, f = filma({ altura, cam, ang, semente: s, porSegundo: 20, dur: t0 + 1.2, move: (t) => ({ z: PASSOS[z](t), baixa: 0.25 * altura / 1.7 * vaivem(t, t0, 0.35, 0.3) }) }); if (!f.filter((x) => x.t <= t0).pop().agacha && f.some((x) => x.t > t0 && x.agacha)) v++; } assert.ok(v >= 4, `${z} ${altura} m, câmera ${cam}: ${v} de 6`); }
});
test('CA-120: quem fica abaixado continua agachado', () => {
  let vezes = 0, ficou = 0; for (const z of [2.4, 1.5]) for (const altura of [1.7, 1.2]) for (const porSegundo of [8, 20, 30]) for (const fundo of [0.2, 0.38]) for (let s = 1; s < 5; s++) { const f = filma({ altura, semente: s, porSegundo, dur: 9.5, move: (t) => ({ z, baixa: fundo * altura / 1.7 * vaivem(t, 3, 0.4, 5) }) }); vezes++; if (f.filter((x) => x.t > 3.45 && x.t < 8.3).every((x) => x.agacha)) ficou++; assert.equal(f[f.length - 1].agacha, false, 'levantou e continuou'); }
  assert.ok(ficou / vezes >= 0.9, ficou + ' de ' + vezes);
});
test('CA-121: o pulo vale parado e depois de um passo, e agachar não vira pulo', () => {
  for (const [z, minimo] of [['parado', 0.97], ['atras', 0.9], ['longe', 0.9], ['frente', 0.9]]) for (const alto of [0.28, 0.16]) { let vezes = 0, valeu = 0, sozinho = 0; for (const altura of [1.75, 1.2]) for (const [cam, ang] of CAMERAS) for (let s = 1; s < 4; s++) {
    const t0 = 4.8 + s * 0.3, k = altura / 1.7, u = Math.sqrt(2 * alto * k / 9.8), f = filma({ altura, cam, ang, semente: s + vezes, porSegundo: s === 1 ? 12 : 24, dur: t0 + 2.4, move: (t) => { const w = t - t0 - 0.36; return { z: PASSOS[z](t), baixa: 0.12 * k * vaivem(t, t0, 0.18, 0), sobe: w > 0 && w < 2 * u ? alto * k - 4.9 * (w - u) ** 2 : 0 }; } });
    vezes++; let antes = false, n = 0; for (const x of f) { if (x.pula && !antes) { if (x.t > t0 + 0.2 && x.t < t0 + 0.46 + 2 * u) n++; else if (x.t > 1.2) sozinho++; } antes = x.pula; } if (n === 1) valeu++;
  } assert.ok(valeu / vezes >= minimo && sozinho <= 1, `${z} ${alto}: valeu ${valeu} de ${vezes}, sozinho ${sozinho}`); }
  for (let s = 1; s < 25; s++) { const f = filma({ semente: s, altura: s % 2 ? 1.7 : 1.2, porSegundo: s % 3 ? 24 : 12, dur: 9, move: (t) => ({ baixa: 0.35 * vaivem(t, 3, 0.3, 1.5) + 0.2 * vaivem(t, 6, 0.25, 0.2) }) }); assert.equal(f.filter((x) => x.t > 1.2 && x.pula).length, 0, 'agachar virou pulo, semente ' + s); }
});
test('CA-122: leitura que some com a pessoa em pé não agacha', () => { for (let s = 1; s < 60; s++) { const f = filma({ semente: s, dur: 5, some: (t) => t > 3 && t < 3.6 }); assert.equal(f.filter((x) => x.agacha).length, 0, 'semente ' + s); } });
test('RN-81: pular levanta a menina na hora', () => { const d = criarDescida(PADRAO, 3, true); d.semObstaculos = true; passo(d, PADRAO, 0, 1 / 60, { agacha: true }); assert.equal(d.agachado, true); passo(d, PADRAO, 0, 1 / 60, { pulo: true }); assert.equal(d.agachado, false); assert.equal(d.noAr, true); });
test('CA-108: no galho, levantar um pouco antes ou abaixar um pouco depois ainda passa', () => {
  const passa = (faz) => { for (let s = 1; s < 60; s++) { const d = criarDescida(PADRAO, s, true); let i = 0; while (fileira(d, PADRAO, i).tipo !== 'galho' && i < 99) i++; const f = fileira(d, PADRAO, i); if (f.tipo !== 'galho') continue; d.vel = 14; d.dist = f.z - 14 * 1.2; d.livreAte = 0; let bateu = false; for (let k = 0; k < 120; k++) { d.x = 0; const e = passo(d, PADRAO, 0, 1 / 60, { agacha: faz((d.dist - f.z) / d.vel) }); if (e.includes('bateu')) bateu = true; } return !bateu; } throw new Error('sem galho'); };
  assert.equal(passa((t) => t > -1 && t < -0.52), true, 'levantou 0,5 s antes'); assert.equal(passa((t) => t > 0.2), true, 'abaixou 0,2 s depois'); assert.equal(passa(() => false), false); assert.equal(passa((t) => t < -1), false, 'cedo demais'); });
