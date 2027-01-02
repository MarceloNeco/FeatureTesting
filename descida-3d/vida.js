/* O que se mexe no sítio sem ser obstáculo: garças, passarinhos da cerca, borboletas, pipas, balão e pétalas. Ficha: FICHA-CAMADA-3B.md (RN-27).
   Tudo é calculado do tempo ou da distância, sem guardar estado, e cada bando é um desenho só. */
const TAU = Math.PI * 2, BANDO = 5, ENTRE = 62;                            // passarinhos por pouso, metros entre um pouso e outro
export function fazerVida({ THREE, scene, ladeira, altura, sorteio, cai, sitio, comPipas = sitio, pouso = 0.98 }) {   // pouso: a altura de onde os passarinhos pousam (cerca ou meio-fio)
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), p = new THREE.Vector3(), e3 = new THREE.Vector3(), cor = new THREE.Color(), uT = { value: 0 };
  const geometria = (pos, cores, idx) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cores, 3)); if (idx) g.setIndex(idx); g.computeVertexNormals(); return g; };
  /** Corpo em gomos (z para a frente é -z), bico, rabo e duas asas. A asa é o que passa de "ombro" para o lado. */
  function ave({ ombro, asa, fundo, bico }) {
    const pos = [], c = [], idx = [], aneis = [[0.5, 0.01, 0], [0.3, 0.07, 0], [0.05, 0.13, 0], [-0.2, 0.11, 0.02], [-0.33, 0.085, 0.07], [-0.44, 0.03, 0.06]];
    aneis.forEach(([z, r, y], j) => { for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; pos.push(Math.cos(a) * r, y + Math.sin(a) * r, z); const t = Math.sin(a) < -0.3 ? 1.15 : 0.9; c.push(t, t, t); if (j) { const n = (j - 1) * 6, k = j * 6, u = (i + 1) % 6; idx.push(n + i, n + u, k + i, n + u, k + u, k + i); } } });
    const tri = (...v) => { const k = pos.length / 3; v.forEach(([x, y, z, t]) => { pos.push(x, y, z); c.push(...(Array.isArray(t) ? t : [t, t, t])); }); for (let i = 2; i < v.length; i++) idx.push(k, k + i - 1, k + i); };
    tri([0, 0.09, -0.42, bico], [0.025, 0.05, -0.42, bico], [0, 0.05, -0.6, bico], [-0.025, 0.05, -0.42, bico]); tri([0, 0.01, 0.4, 0.7], [0.1, 0.02, 0.72, 0.6], [-0.1, 0.02, 0.72, 0.6]);
    for (const l of [-1, 1]) tri([l * ombro, 0.05, -0.2, 0.95], [l * asa * 0.55, 0.05, -0.27, 0.85], [l * asa, 0.05, -0.05, fundo], [l * asa * 0.6, 0.05, 0.12, fundo], [l * ombro, 0.05, 0.2, 0.8]);
    return geometria(pos, c, idx);
  }
  function borboleta() { const pos = [], c = [], idx = []; for (const l of [-1, 1]) { const k = pos.length / 3; for (const [x, z, t] of [[0.02, -0.1, 0.5], [0.5, -0.42, 1], [0.56, -0.05, 1], [0.3, 0.06, 1], [0.42, 0.34, 0.9], [0.02, 0.16, 0.4]]) { pos.push(l * x, 0, z); c.push(t, t, t); } idx.push(k, k + 1, k + 2, k, k + 2, k + 3, k, k + 3, k + 4, k, k + 4, k + 5); } return geometria(pos, c, idx); }
  /** Um bando: aAsa = (batidas por segundo, atraso, abertura de 0 fechada a 1 aberta). A placa de vídeo bate as asas. */
  function bando(geo, n, pai, ombro, extra = {}) {
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, ...extra }), asa = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3); geo.setAttribute('aAsa', asa);
    mat.onBeforeCompile = (s) => { s.uniforms.uT = uT; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aAsa; uniform float uT;').replace('#include <begin_vertex>', `vec3 transformed = position; { float w = max(abs(position.x) - ${ombro.toFixed(3)}, 0.) * step(${(ombro * 0.98).toFixed(3)}, abs(position.x)), a = (sin(uT * aAsa.x * 6.283 + aAsa.y) * .85 + .15) * aAsa.z, l = sign(position.x);
      if (w > 0.) { vec3 aberta = vec3(l * (${ombro.toFixed(3)} + cos(a) * w), position.y + sin(a) * w, position.z), fechada = vec3(l * ${(ombro + 0.03).toFixed(3)}, position.y + .03 - w * .06, position.z * .5 + w * .55); transformed = mix(fechada, aberta, aAsa.z); } }`); };
    const m = new THREE.InstancedMesh(geo, mat, n); m.frustumCulled = false; m.count = 0; m.setColorAt(0, cor.set('#fff')); pai.add(m);
    return { m, zera() { m.count = 0; }, poe(x, y, z, rumo, sobe, vira, tam, bate, atraso, abre, tinta) { if (m.count >= n) return; const i = m.count++; m.setMatrixAt(i, M.compose(p.set(x, y, z), Q.setFromEuler(E.set(sobe, rumo, vira, 'YXZ')), e3.setScalar(tam))); asa.setXYZ(i, bate, atraso, abre); m.setColorAt(i, cor.set(tinta)); }, fim() { m.instanceMatrix.needsUpdate = asa.needsUpdate = m.instanceColor.needsUpdate = true; } };
  }
  const passaros = bando(ave({ ombro: 0.1, asa: 0.72, fundo: 0.55, bico: [0.25, 0.2, 0.18] }), 40, ladeira, 0.1, { emissive: '#1c1a14' }), garcas = bando(ave({ ombro: 0.1, asa: 1.15, fundo: 0.8, bico: [1, 0.6, 0.1] }), 22, scene, 0.1, { fog: false, emissive: '#a8a8a0' }), borboletas = bando(borboleta(), 14, ladeira, 0.02, { emissive: '#443020' });
  const TINTAS = ['#f2c230', '#f2c230', '#e0572e', '#5aa0dc', '#c98a4a'];

  // ---------- balão e pipas ----------
  function balao() {
    const pos = [], c = [], idx = [], perfil = [[0, 2.05], [0.75, 1.9], [1.35, 1.45], [1.6, 0.8], [1.5, 0.1], [1.05, -0.75], [0.55, -1.45], [0.38, -1.7]], N = 16, listras = ['#d8412f', '#fff1d0', '#f0a52a', '#2f8a83'].map((h) => new THREE.Color(h));
    for (let i = 0; i < N; i++) for (let j = 1; j < perfil.length; j++) { const k = pos.length / 3, t = j === 4 ? listras[1] : listras[i % 4]; for (const [q, u] of [[j - 1, i], [j - 1, i + 1], [j, i], [j, i + 1]]) { const a = u / N * TAU; pos.push(Math.cos(a) * perfil[q][0], perfil[q][1], Math.sin(a) * perfil[q][0]); c.push(t.r, t.g, t.b); } idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
    const cesto = new THREE.BoxGeometry(0.5, 0.4, 0.5).translate(0, -2.5, 0), k = pos.length / 3; pos.push(...cesto.attributes.position.array); for (let i = 0; i < 24; i++) c.push(0.3, 0.16, 0.07); idx.push(...Array.from(cesto.index.array, (i) => i + k));
    for (const a of [0.8, 2.4, 3.9, 5.5]) { const q = pos.length / 3, x = Math.cos(a), z = Math.sin(a); pos.push(x * 0.36, -1.7, z * 0.36, x * 0.33 + 0.03, -2.35, z * 0.33, x * 0.33 - 0.03, -2.35, z * 0.33); c.push(0.2, 0.12, 0.06, 0.2, 0.12, 0.06, 0.2, 0.12, 0.06); idx.push(q, q + 1, q + 2); }
    return new THREE.Mesh(geometria(pos, c, idx), new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: false, emissive: '#3a2a1c' }));
  }
  const bal = balao(); bal.frustumCulled = false; scene.add(bal);
  function pipa() {
    const pos = [], c = [], idx = [], tri = (v, h) => { const k = pos.length / 3, t = new THREE.Color(h); for (const x of v) { pos.push(...x); c.push(t.r, t.g, t.b); } idx.push(k, k + 1, k + 2); }, T = [0, 1.1, 0], D = [0.8, 0.25, 0.08], B = [0, -0.95, 0], L = [-0.8, 0.25, 0.08], O = [0, 0.25, -0.05];
    tri([T, D, O], '#e2432f'); tri([D, B, O], '#ffc933'); tri([B, L, O], '#e2432f'); tri([L, T, O], '#ffc933');
    for (let i = 0; i < 14; i++) { const y = -0.95 - i * 0.26; tri([[-0.03, y, 0], [0.03, y, 0], [0, y - 0.28, 0]], '#fff3d8'); if (i % 2) tri([[-0.2, y + 0.07, 0], [0.2, y - 0.07, 0], [0, y, 0.05]], i % 4 === 1 ? '#2f9bd8' : '#e2432f'); }
    return geometria(pos, c, idx);
  }
  const matPipa = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: false, emissive: '#503a20' }); matPipa.onBeforeCompile = (s) => { s.uniforms.uT = uT; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT; attribute float aQual;').replace('#include <begin_vertex>', 'vec3 transformed = position; { float r = max(0., -.95 - position.y); transformed.x += sin(uT * 3.2 - r * 1.9 + aQual) * r * .2; transformed.z += r * .25; }'); };
  const pipas = new THREE.InstancedMesh(pipa(), matPipa, 3); pipas.geometry.setAttribute('aQual', new THREE.InstancedBufferAttribute(new Float32Array([0, 1, 2]), 1)); pipas.frustumCulled = false; pipas.visible = comPipas; scene.add(pipas);   // aQual: o WebGL 1 não tem gl_InstanceID

  // ---------- pétalas de jacarandá ou flocos de neve: caem e voltam a cair em volta da câmera ----------
  const PETALAS = cai.n, gp = new THREE.InstancedBufferGeometry(); gp.setAttribute('position', new THREE.Float32BufferAttribute((sitio ? [-0.045, 0, 0, 0, 0, -0.075, 0.045, 0, 0, 0, 0, 0.075] : [-0.03, 0, 0, 0, 0, -0.03, 0.03, 0, 0, 0, 0, 0.03]), 3)); gp.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3)); gp.setIndex([0, 1, 2, 0, 2, 3]); gp.instanceCount = PETALAS;
  gp.setAttribute('aSorte', new THREE.InstancedBufferAttribute(Float32Array.from({ length: PETALAS * 4 }, (_, i) => sorteio(i, 21)), 4)); const uD = { value: 0 }, uL = { value: 10 }, matPetala = new THREE.MeshBasicMaterial({ color: cai.cor, side: THREE.DoubleSide });
  matPetala.onBeforeCompile = (s) => { s.uniforms.uT = uT; s.uniforms.uD = uD; s.uniforms.uL = uL; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aSorte; uniform float uT, uD, uL;').replace('#include <begin_vertex>', `vec3 transformed; { float a = uT * (1.5 + aSorte.w * 2.) + aSorte.x * 6.283, y = 5. - mod(aSorte.y * 5. + uT * (.45 + .3 * aSorte.z), 5.), z = mod(aSorte.z * 26. + uD, 26.) - 25.; vec3 q = position; q.yz = mat2(cos(a), sin(a), -sin(a), cos(a)) * q.yz; q.xy = mat2(cos(a * .7), sin(a * .7), -sin(a * .7), cos(a * .7)) * q.xy; float x = (aSorte.x - .5) * (uL + 9.) + sin(uT * 1.1 + aSorte.w * 6.) * .7; transformed = q * smoothstep(0., .4, y) * max(step(uL * .5 + .2, abs(x)), smoothstep(2.5, 2.9, y)) + vec3(x, y, z); }`); };
  const petalas = new THREE.Mesh(gp, matPetala); petalas.frustumCulled = false; ladeira.add(petalas);

  // ---------- passarinhos da cerca ----------
  const metros = (k) => 34 + k * ENTRE + sorteio(k, 31) * 18, lado = (k) => (sorteio(k, 32) < 0.5 ? -1 : 1);
  /** Onde está cada passarinho do pouso k quando ela está "em" metros antes dele. Fora da pista até passar de 2,5 m de altura. */
  function revoada(k, em, larg = 10) {
    const r = [], l = lado(k), beira = l * (larg / 2 + 1.62);
    for (let j = 0; j < BANDO; j++) {
      const s = metros(k) + j * 0.42 + sorteio(k * 9 + j, 33) * 0.2, u = Math.max(0, (17 - em - j * 0.7 - sorteio(k * 9 + j, 34) * 1.5) / 14), pousado = altura(beira, s, larg) + pouso, abre = Math.min(1, u * 9), y = pousado + u * 1.7 + u * u * 2.1, cruza = Math.max(0, u - 0.75);
      r.push({ x: beira + l * u * (0.5 + 0.7 * sorteio(j, 35)) - l * cruza * cruza * 5, y, s: s + u * (15 + 3 * sorteio(j, 36)), voando: u > 0, abre, u, l });
    }
    return r;
  }
  let ultimo = -1, leve = false;
  return {
    pipas: () => (pipas.parent && pipas.visible ? pipas.count : 0),
    /** A cor do que cai do céu: o lugar da descida pode dizer a dele (as folhas da mata). */
    cai(c) { matPetala.color.copy(c); }, caiCor: () => '#' + matPetala.color.getHexString(),
    revoada, nivel(l) { leve = l; borboletas.m.visible = !l && sitio; petalas.visible = !l; },
    /** Devolve verdadeiro no quadro em que um bando levanta voo. */
    atualizar({ d, larg, tempo, camera, giro }) {
      uT.value = tempo; uD.value = d.dist; uL.value = larg; passaros.zera(); garcas.zera(); borboletas.zera(); let levantou = false;
      for (let k = Math.max(0, Math.floor((d.dist - 60) / ENTRE) - 1); metros(k) - d.dist < 75; k++) {
        const em = metros(k) - d.dist; if (em < -32) continue; if (em < 17 && k > ultimo) { ultimo = k; levantou = em > 0; }
        revoada(k, em, larg).forEach((a, j) => { const pula = a.voando ? 0 : Math.max(0, Math.sin(tempo * 5 + j * 2.1 + k)) ** 12 * 0.05; passaros.poe(a.x, a.y + pula, d.dist - a.s, a.voando ? -a.l * 0.25 + Math.max(0, a.u - 0.75) * a.l * 0.7 : (sorteio(j, k + 37) - 0.5) * 3 + 0.3 * Math.sin(tempo * 0.7 + j), a.voando ? 0.25 : 0.15, a.voando ? -a.l * 0.2 : 0, 0.42, 5.5 + sorteio(j, 38) * 2, j * 1.7, a.abre, TINTAS[(j + k) % 5]); });
      }
      if (ultimo >= 0 && d.dist < 5) ultimo = -1;
      if (!leve) for (let i = Math.floor((d.dist - 3) / 5); i * 5 - d.dist < 26; i++) { const l = sorteio(i, 41) < 0.5 ? -1 : 1, s = i * 5 + 1.6 * Math.sin(tempo * 0.8 + i), x = l * (larg / 2 + 0.9 + 1.6 * sorteio(i, 42)) + 0.55 * Math.sin(tempo * 1.3 + i * 2); borboletas.poe(x, altura(x, s, larg) + 0.75 + 0.3 * Math.sin(tempo * 2.1 + i), d.dist - s, tempo * 0.9 + i, 0.3, 0, 0.3, 4.5, i, 1, ['#ffd23c', '#ff8a3c', '#ffffff', '#8fc4ff'][i & 3]); }
      // longe, no céu: presos à câmera, girando junto com os morros
      const C = camera.position, no = (az, dist, alto) => { const a = az - giro; return [C.x + Math.sin(a) * dist, C.y + alto, C.z - Math.cos(a) * dist]; };
      for (let b = 0; b < 3; b++) { const volta = ((tempo * (0.022 + b * 0.005) + b * 0.37) % 1) * 2.4 - 1.2, sinal = b % 2 ? -1 : 1, dist = 62 + b * 14; for (let j = 0; j < 7; j++) { const f = Math.ceil(j / 2), l = j % 2 ? -1 : 1, [x, y, z] = no(sinal * (volta - f * 0.034), dist + l * f * 1.9, 8.5 + b * 4.2 + 0.7 * Math.sin(tempo * 0.7 + b * 3 + j * 0.4) + f * 0.35); garcas.poe(x, y, z, -sinal * Math.PI / 2 - sinal * volta + giro, 0.05, 0, 1.55, 1.5 + b * 0.12, j * 0.55 + b, 1, '#ffffff'); } }
      bal.position.set(...no(-0.17 + 0.05 * Math.sin(tempo * 0.045), 118, 21.5 + 1.2 * Math.sin(tempo * 0.21))); bal.scale.setScalar(2.3); bal.rotation.y = tempo * 0.06;
      for (let i = 0; i < 3; i++) { const [x, y, z] = no([0.2, 0.31, -0.42][i] + 0.018 * Math.sin(tempo * 0.6 + i * 2), 84 + i * 6, [13.5, 17.5, 15][i] + 1.1 * Math.sin(tempo * 0.9 + i * 1.7)); pipas.setMatrixAt(i, M.compose(p.set(x, y, z), Q.setFromEuler(E.set(-0.25, 0, 0.35 * Math.sin(tempo * 0.8 + i * 2.3))), e3.setScalar(1.5))); } pipas.instanceMatrix.needsUpdate = true;
      passaros.fim(); garcas.fim(); borboletas.fim(); return levantou;
    }
  };
}
