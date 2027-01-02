/* Slide: o chão molhado da trilha de bicicleta (FICHA-CAMADA-11.md, RN-132, RN-133 e RN-135): as poças e a marca do pneu, num desenho só. Só desenho: a regra do jogo não sabe de nada disto. */
import { fileira, primeiraDesde } from './regras.js';
const PASSO = 11, PERTO = 2.5, ESTICA = 1.25, LONGE = 72, ATRAS = 6, POCAS = 10, ARO = 8, N = 58, CADA = 0.16, SOME = 9, RODA = 0.45, FINA = 0.035, PULO = 3, TAU = Math.PI * 2;   // m entre duas poças; m livres em volta de uma fileira de obstáculos; a poça é mais comprida que larga; até onde se desenha, à frente e atrás; quantas cabem no desenho; pontos da beira de cada uma; pontos da marca, de quanto em quanto, e em quantos metros ela some; a roda de trás fica este tanto atrás dela; meia largura da marca; pulo de distância que é descida nova
const sorte = (i, k) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };   // o mesmo sorteio do desenho (cena.js): só depende do número
/** A poça de número j: onde fica (s = metros desde o começo), de que lado e o raio. Sai só da distância e das fileiras da descida: em todo aparelho é a mesma. null = sem poça ali.
    Cada uma mora no seu pedaço de PASSO metros, de 2 a 9 m dentro dele: duas nunca ficam a menos de 4 m. A que encostaria numa fileira (ou no corpo da rampa, que vem 3 m antes dela) não existe. */
export function pocaDe(j, d, aj) {
  const r = 0.32 + 0.3 * sorte(j, 33), x = (sorte(j, 32) - 0.5) * (aj.largura - 2 * r - 0.8), s = j * PASSO + 2 + 7 * sorte(j, 31), livre = PERTO + r * ESTICA + 0.05; if (s < 14) return null;
  for (let i = primeiraDesde(d, aj, s - livre), f = fileira(d, aj, i); f.z - (f.tipo === 'rampa' ? 3 : 0) < s + livre; f = fileira(d, aj, ++i)) if (s > f.z - (f.tipo === 'rampa' ? 3 : 0) - livre && s < f.z + livre) return null;
  return { j, s, x, r };
}
export function chaoMolhado({ THREE, ladeira }) {
  const V = N * 2 + POCAS * (1 + ARO * 2), pos = new Float32Array(V * 3), cor = new Float32Array(V * 4), idx = [], P0 = N * 2, fila = [], naTela = [], cruzadas = new Set(), tinta = new THREE.Color(), CEU = new THREE.Color('#d8ecff');
  for (let i = 0; i < N - 1; i++) { const q = i * 2; idx.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); }
  for (let k = 0; k < POCAS; k++) { const c = P0 + k * (1 + ARO * 2); for (let a = 0; a < ARO; a++) { const b = (a + 1) % ARO, d1 = c + 1 + a, d2 = c + 1 + b, f1 = c + 1 + ARO + a, f2 = c + 1 + ARO + b; idx.push(c, d2, d1, d1, d2, f1, d2, f2, f1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(cor, 4)); g.setIndex(idx);
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, forceSinglePass: true })); m.frustumCulled = false; ladeira.add(m);
  let vista = null, antes = -1e9, espirros = 0;
  return {
    /** Um quadro. some: não desenha (aparelho lento, ou o teste comparando a tela). corDe(s): a cor da poça e a da marca no lugar que fica a s metros do começo. aoEspirrar(x, z): a roda passou numa poça. */
    atualizar(d, aj, { some, corDe, aoEspirrar }) {
      if (vista !== d || Math.abs(d.dist - antes) > PULO) { vista = d; fila.length = 0; cruzadas.clear(); antes = d.dist; }
      m.visible = !some; naTela.length = 0; if (some) { antes = d.dist; return; }
      // a marca: por onde a roda de trás passou
      if (!fila.length || d.dist - RODA - fila[0].s > CADA) fila.unshift({ s: d.dist - RODA, x: d.x, chao: !d.noAr && !(d.y > 0.05) }); while (fila.length > N || (fila.length > 2 && d.dist - RODA - fila[fila.length - 2].s > SOME)) fila.pop();   // some pela distância, e não pelos quadros: no aparelho lento a marca tem o mesmo comprimento
      const marca = corDe(d.dist)[1];
      for (let i = 0; i < N; i++) { const f = fila[Math.min(i, fila.length - 1)], a = f.chao && i < fila.length ? 0.55 * Math.max(0, 1 - (d.dist - RODA - f.s) / SOME) : 0, z = d.dist - f.s, q = i * 2; f.a = a; for (const l of [0, 1]) { g.attributes.position.setXYZ(q + l, f.x + (l ? FINA : -FINA), 0.013, z); g.attributes.color.setXYZW(q + l, marca.r, marca.g, marca.b, a); } }
      // as poças: as que estão perto, e a roda que passa por cima
      let k = 0;
      for (let j = Math.floor((d.dist - ATRAS) / PASSO) - 1; j * PASSO < d.dist + LONGE && k < POCAS; j++) {
        const p = j >= 0 ? pocaDe(j, d, aj) : null; if (!p || p.s < d.dist - ATRAS || p.s > d.dist + LONGE) continue;
        const c = P0 + k * (1 + ARO * 2), z = d.dist - p.s, agua = corDe(p.s)[0]; tinta.copy(agua).lerp(CEU, 0.2);   // o meio da poça pega um pouco do céu
        g.attributes.position.setXYZ(c, p.x, 0.016, z); g.attributes.color.setXYZW(c, tinta.r, tinta.g, tinta.b, 0.9);
        for (let a = 0; a < ARO; a++) { const raio = p.r * (0.78 + 0.22 * sorte(j, 40 + a)), u = a * TAU / ARO, cx = Math.cos(u) * raio, cz = Math.sin(u) * raio * ESTICA;
          g.attributes.position.setXYZ(c + 1 + a, p.x + cx * 0.72, 0.016, z + cz * 0.72); g.attributes.color.setXYZW(c + 1 + a, agua.r, agua.g, agua.b, 0.86); g.attributes.position.setXYZ(c + 1 + ARO + a, p.x + cx, 0.016, z + cz); g.attributes.color.setXYZW(c + 1 + ARO + a, agua.r, agua.g, agua.b, 0); }
        naTela.push(p); k++;
        if (!cruzadas.has(j) && antes < p.s && d.dist >= p.s && d.dist - antes < PULO) { cruzadas.add(j); if (!d.noAr && !(d.y > 0.05) && Math.abs(d.x - p.x) < p.r + 0.05) { espirros++; aoEspirrar(p.x, z); } }
      }
      for (; k < POCAS; k++) { const c = P0 + k * (1 + ARO * 2); for (let a = 0; a <= ARO * 2; a++) g.attributes.color.setW(c + a, 0); }
      if (cruzadas.size > 40) cruzadas.clear(); antes = d.dist;
      g.attributes.position.needsUpdate = g.attributes.color.needsUpdate = true;
    },
    espirros: () => espirros,
    /** Para os testes: as poças desenhadas [x, metros desde o começo, raio] e os pontos da marca [x, metros desde o começo, força de 0 a 1]. */
    pocas: () => (m.visible ? naTela.map((p) => [p.x, p.s, p.r]) : []), marca: () => (m.visible ? fila.map((f) => [f.x, f.s, (f.a || 0) / 0.55]) : [])
  };
}
