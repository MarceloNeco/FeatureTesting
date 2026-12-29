/* A rua da ladeira de skate: sobrados dos dois lados, bandeirinhas, postes e a pintura de festa no asfalto. Ficha: FICHA-CAMADA-9.md (RN-94).
   Tudo repetido num desenho só por tipo; o que fica onde sai sempre do mesmo sorteio, para a rua ser a mesma a cada descida. */
const TAU = Math.PI * 2, CASA = 6.6, FESTA = 16, TONS = ['#ffd9a0', '#ffb3b8', '#a8dcf2', '#c9eeb0', '#fff0a8', '#d9c2f5', '#ffc79a', '#b5ead7'], TINTAS = ['#ff4f9a', '#19b7b0', '#ffd23a', '#ff8a1f', '#7a5cf0', '#ffffff'];
export function fazerRua({ THREE, ladeira, varios, poe, G, altura, sorteio }) {
  const cor = new THREE.Color(), lista = [];
  const casas = G.casa ? varios(G.casa, 44, { sombra: false }) : null, postes = G.poste ? varios(G.poste, 12, { sombra: false }) : null; for (const m of [casas, postes]) if (m) lista.push(m);
  // um cordão de bandeirinhas de lado a lado, com barriga no meio
  const N = 26, pos = [], cores = [], idx = []; for (let i = 0; i < N; i++) { const u = (i + 0.5) / N * 2 - 1, y = u * u * 0.9, w = 0.5 / N, k = pos.length / 3, c = cor.set(TINTAS[i % 5]); pos.push(u - w, y, 0, u + w, y, 0, u, y - 0.075, 0); for (let j = 0; j < 3; j++) cores.push(c.r, c.g, c.b); idx.push(k, k + 1, k + 2); }
  for (let i = 0; i < N; i++) { const u0 = i / N * 2 - 1, u1 = (i + 1) / N * 2 - 1, k = pos.length / 3; pos.push(u0, u0 * u0 * 0.9 + 0.004, 0, u1, u1 * u1 * 0.9 + 0.004, 0, u1, u1 * u1 * 0.9 - 0.004, 0, u0, u0 * u0 * 0.9 - 0.004, 0); for (let j = 0; j < 4; j++) cores.push(0.9, 0.9, 0.9); idx.push(k, k + 1, k + 2, k, k + 2, k + 3); }
  const gb = new THREE.BufferGeometry(); gb.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); gb.setAttribute('color', new THREE.Float32BufferAttribute(cores, 3)); gb.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => (i % 3 === 2 ? 1 : 0)), 3)); gb.setIndex(idx);
  const bandeiras = varios(gb, 16, { sombra: false, recebe: false, material: new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }) }); lista.push(bandeiras);
  // a pintura no asfalto: faixa amarela no meio, flores e estrelas de festa. As três formas moram numa imagem só, desenhada aqui.
  const tela = document.createElement('canvas'); tela.width = 384; tela.height = 128; const x = tela.getContext('2d'); x.fillStyle = '#fff';
  x.fillRect(48, 6, 32, 116);                                               // 0: um traço da faixa
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; x.beginPath(); x.arc(192 + Math.cos(a) * 30, 64 + Math.sin(a) * 30, 22, 0, TAU); x.fill(); } x.globalCompositeOperation = 'destination-out'; x.beginPath(); x.arc(192, 64, 15, 0, TAU); x.fill(); x.globalCompositeOperation = 'source-over'; x.globalAlpha = 0.55; x.beginPath(); x.arc(192, 64, 15, 0, TAU); x.fill(); x.globalAlpha = 1;   // 1: flor
  x.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU - Math.PI / 2, r = i % 2 ? 26 : 60; x.lineTo(320 + Math.cos(a) * r, 66 + Math.sin(a) * r); } x.fill();   // 2: estrela
  { const d = x.getImageData(0, 0, 384, 128); for (let i = 3; i < d.data.length; i += 4) d.data[i] *= 0.62 + 0.38 * Math.random(); x.putImageData(d, 0, 0); }   // tinta gasta
  const mapa = new THREE.CanvasTexture(tela); mapa.anisotropy = 4;
  const gp = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)), QUAL = new Float32Array(90); gp.setAttribute('aQual', new THREE.InstancedBufferAttribute(QUAL, 1));
  const mp = new THREE.MeshLambertMaterial({ map: mapa, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  mp.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aQual;').replace('#include <uv_vertex>', '#include <uv_vertex>\nvMapUv = vec2((uv.x + aQual) / 3., uv.y);'); };
  const pinturas = varios(gp, 90, { sombra: false, material: mp }); pinturas.renderOrder = -0.6; pinturas.setColorAt(0, cor.set('#fff')); lista.push(pinturas);
  if (casas) casas.setColorAt(0, cor.set('#fff'));
  const pinta = (qual, tom, px, z, larg, comp, giro) => { if (pinturas.count >= 90) return; QUAL[pinturas.count] = qual; pinturas.setColorAt(pinturas.count, cor.set(tom)); poe(pinturas, px, 0.012, z, giro, larg, 1, comp); };
  return {
    lista,
    /** Para o teste: quantas casas (e de que lado), cordões de bandeirinhas e pinturas estão na cena. */
    conta() { let esquerda = 0, direita = 0; const m = new THREE.Matrix4(); if (casas) for (let i = 0; i < casas.count; i++) { casas.getMatrixAt(i, m); if (m.elements[12] < 0) esquerda++; else direita++; } return { casas: esquerda + direita, esquerda, direita, bandeiras: bandeiras.count, pinturas: pinturas.count }; },
    /** Põe a rua em volta de quem desce: dist é quanto já desceu, larg a largura da pista. */
    atualizar(d, larg, tempo, ralo) {
      const L = larg / 2, longe = ralo ? 55 : 100;
      if (casas) for (let i = Math.floor((d.dist - 8) / CASA); i * CASA - d.dist < longe; i++) for (const l of [-1, 1]) {
        const s = i * CASA, px = l * (L + 4.9 + 0.35 * sorteio(i, l + 40)), alto = 0.85 + 0.4 * sorteio(i, l + 42); casas.setColorAt(casas.count, cor.set(TONS[Math.floor(sorteio(i, l + 44) * TONS.length)]));
        poe(casas, px, altura(px, s, larg) - 0.02, d.dist - s, l > 0 ? -Math.PI / 2 : Math.PI / 2, 1, alto, 1);
      }
      for (let i = Math.floor((d.dist - 4) / FESTA); i * FESTA - d.dist < longe; i++) {
        const s = i * FESTA + 5, z = d.dist - s, meia = L + 4.6; poe(bandeiras, 0, 6.3 + 0.5 * sorteio(i, 50) + 0.05 * Math.sin(tempo * 1.7 + i), z, 0.1 * Math.sin(tempo * 1.3 + i * 2), meia, meia * 0.45 + 0.1 * Math.sin(tempo * 2.1 + i), 1);
        if (postes && i % 2 === 0) { const l = i % 4 ? 1 : -1, px = l * (L + 2.2); poe(postes, px, altura(px, s, larg), z - 1, l > 0 ? Math.PI : 0); }
      }
      for (let i = Math.floor((d.dist - 3) / 4); i * 4 - d.dist < (ralo ? 40 : 70); i++) {
        const z = d.dist - i * 4; pinta(0, '#ffd21f', 0, z, 0.42, 2.1, 0);
        if (i % 3 === 0) { const l = sorteio(i, 60) < 0.5 ? -1 : 1, estrela = sorteio(i, 61) < 0.4; pinta(estrela ? 2 : 1, TINTAS[Math.floor(sorteio(i, 62) * TINTAS.length)], l * (0.25 + 0.5 * sorteio(i, 63)) * L, z - 2, estrela ? 2 : 2.3, estrela ? 2 : 2.3, sorteio(i, 64) * TAU); }
      }
      gp.attributes.aQual.needsUpdate = true; for (const m of [casas, pinturas]) if (m && m.instanceColor) m.instanceColor.needsUpdate = true;
    }
  };
}
