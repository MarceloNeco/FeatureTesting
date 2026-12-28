/* Descida 3D: o desenho da caixa cinza (só formas simples), sobre a cena pronta do Motor PIXEL.
   A pista inteira mora no grupo "ladeira", inclinado; dentro dele, descer é ir para -z. */
import { Motor } from '../../motor-pixel/1.0/motor.js';
import { RAIO, RAMPA, fileira, primeiraDesde } from './regras.js';
const VISAO = 110, LADEIRA = 13 * Math.PI / 180, NITIDEZ = [2, 1.5, 1, 0.75], FUNDO = '#c9ced6';

export async function criarMundo(tela) {
  const { cena3d } = await Motor.usar('cena3d');
  const c = cena3d.criarCena(tela, { fundo: FUNDO, neblina: [45, VISAO], sombra: false }), { THREE, scene, camera, renderer } = c;
  camera.near = 0.2; camera.far = 160;
  const ladeira = new THREE.Group(); ladeira.rotation.x = -LADEIRA; scene.add(ladeira);
  const cor = (hex) => new THREE.MeshLambertMaterial({ color: hex });
  const caixa = new THREE.BoxGeometry(1, 1, 1), M = new THREE.Matrix4(), sumir = new THREE.Matrix4().makeScale(0, 0, 0);
  const chao = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), cor('#9aa1ab')); chao.rotation.x = -Math.PI / 2; chao.position.z = -60; ladeira.add(chao);
  const pista = new THREE.Mesh(new THREE.PlaneGeometry(1, 200), cor('#e6e9ee')); pista.rotation.x = -Math.PI / 2; pista.position.set(0, 0.02, -60); ladeira.add(pista);
  const varios = (geo, mat, n) => { const m = new THREE.InstancedMesh(geo, mat, n); m.frustumCulled = false; ladeira.add(m); return m; };
  const riscos = varios(caixa, cor('#c3c9d2'), 32), postes = varios(caixa, cor('#5f6773'), 64);
  const cones = varios(new THREE.ConeGeometry(RAIO.cone, 1.3, 10).translate(0, 0.65, 0), cor('#e07a2f'), 60);
  const cubos = varios(new THREE.BoxGeometry(RAIO.cubo * 1.8, 1.2, RAIO.cubo * 1.6).translate(0, 0.6, 0), cor('#4d5562'), 120);

  const estrelas = varios(new THREE.OctahedronGeometry(0.42).translate(0, 0.9, 0), cor('#ffc400'), 30);
  const troncos = varios(new THREE.BoxGeometry(1, 0.45, 0.5).translate(0, 0.225, 0), cor('#c0392b'), 6);
  const galhos = varios(caixa, cor('#7a4fd0'), 18), rampas = varios(new THREE.BoxGeometry(RAMPA.meia * 2, 0.08, Math.hypot(RAMPA.comprida, RAMPA.alta)), cor('#2fa36b'), 6);
  const SUBIDA = new THREE.Matrix4().makeRotationX(Math.atan2(RAMPA.alta, RAMPA.comprida));

  // boneco de blocos: em pé numa prancha ou sentado num papelão
  const boneco = new THREE.Group(), corpo = new THREE.Group(); ladeira.add(boneco);
  const bloco = (pai, hex, w, h, d, x, y, z) => { const m = new THREE.Mesh(caixa, cor(hex)); m.scale.set(w, h, d); m.position.set(x, y, z); pai.add(m); return m; };
  const sombra = new THREE.Mesh(new THREE.CircleGeometry(0.6, 16), new THREE.MeshBasicMaterial({ color: '#6d7480', transparent: true, opacity: 0.55 })); sombra.rotation.x = -Math.PI / 2; sombra.position.y = 0.04; boneco.add(sombra);
  boneco.add(corpo);
  const base = bloco(corpo, '#a9793f', 1, 1, 1, 0, 0.1, 0), tronco = new THREE.Group(); corpo.add(tronco);
  const pernaE = bloco(corpo, '#39404b', 1, 1, 1, 0, 0, 0), pernaD = bloco(corpo, '#39404b', 1, 1, 1, 0, 0, 0);
  bloco(tronco, '#2f6fd0', 0.5, 0.62, 0.28, 0, 0.33, 0); bloco(tronco, '#e2b48c', 0.28, 0.3, 0.28, 0, 0.82, 0);
  bloco(tronco, '#2f6fd0', 0.6, 0.13, 0.14, -0.5, 0.5, 0); bloco(tronco, '#2f6fd0', 0.6, 0.13, 0.14, 0.5, 0.5, 0);
  function vestir(tipo) {
    const s = tipo === 'sentado';
    base.scale.set(s ? 0.9 : 0.42, 0.06, s ? 1.1 : 1.7); tronco.position.y = s ? 0.24 : 0.95;
    for (const [p, l] of [[pernaE, -1], [pernaD, 1]]) { if (s) { p.scale.set(0.18, 0.18, 0.8); p.position.set(l * 0.17, 0.24, -0.42); } else { p.scale.set(0.18, 0.82, 0.2); p.position.set(l * 0.16, 0.54, 0); } }
  }

  const VAO = 1.02;                                                       // altura livre debaixo do galho: só agachado cabe, em pé ou sentado
  let nivel = 1, aspecto = 0, camX = 0, camY = 0, baixo = 0, atras = -Infinity;
  const olho = new THREE.Vector3(), alvo = new THREE.Vector3();
  const nitidez = (n) => { nivel = Math.max(0, Math.min(NITIDEZ.length - 1, n)); renderer.setPixelRatio(Math.min(devicePixelRatio || 1, NITIDEZ[nivel])); };
  nitidez(1);
  const por = (m, i, x, y, z, w, h, d) => m.setMatrixAt(i, M.makeScale(w, h, d).setPosition(x, y, z));

  function atualizar(d, aj, dir, dt) {
    vestir(aj.boneco); pista.scale.x = aj.largura;
    for (let i = 0; i < 32; i++) por(riscos, i, 0, 0.03, 8 - i * 4 + d.dist % 4, aj.largura, 0.02, 0.35);
    for (let i = 0; i < 32; i++) for (const l of [0, 1]) por(postes, i * 2 + l, (l ? 1 : -1) * (aj.largura / 2 + 0.35), 0.4, 8 - i * 4 + d.dist % 4, 0.14, 0.8, 0.14);
    riscos.instanceMatrix.needsUpdate = postes.instanceMatrix.needsUpdate = true;
    let nc = 0, nq = 0, ne = 0, nt = 0, ng = 0, nr = 0; atras = -Infinity;
    if (!d.semObstaculos) for (let i = primeiraDesde(d, aj, d.dist - 45); ; i++) {
      const f = fileira(d, aj, i), z = d.dist - f.z; if (z < -VISAO) break;
      for (const s of f.estrelas) if (!s.pega && s.z > d.dist && ne < 30) estrelas.setMatrixAt(ne++, M.makeRotationY(d.t * 3).setPosition(s.x, s.y, d.dist - s.z));
      if (z > 1.2) continue;             // já passou: sumir, senão tapa o boneco
      if (f.tipo === 'tronco' && nt < 6) por(troncos, nt++, 0, 0, z, aj.largura, 1, 1);
      if (f.tipo === 'galho' && ng < 18) { por(galhos, ng++, 0, VAO + 0.225, z, aj.largura + 0.6, 0.45, 0.4); for (const l of [-1, 1]) por(galhos, ng++, l * (aj.largura / 2 + 0.3), 0.7, z, 0.3, 1.4, 0.3); }
      if (f.tipo === 'rampa' && nr < 6) rampas.setMatrixAt(nr++, M.copy(SUBIDA).setPosition(f.passagem, RAMPA.alta / 2, z + RAMPA.comprida / 2));
      for (const o of f.itens) { atras = Math.max(atras, z); M.makeTranslation(o.x, 0, z); if (o.tipo === 'cone') { if (nc < 60) cones.setMatrixAt(nc++, M); } else if (nq < 120) cubos.setMatrixAt(nq++, M); }
    }
    while (nc < 60) cones.setMatrixAt(nc++, sumir); while (nq < 120) cubos.setMatrixAt(nq++, sumir);
    while (ne < 30) estrelas.setMatrixAt(ne++, sumir);
    while (nt < 6) troncos.setMatrixAt(nt++, sumir); while (ng < 18) galhos.setMatrixAt(ng++, sumir); while (nr < 6) rampas.setMatrixAt(nr++, sumir);
    troncos.instanceMatrix.needsUpdate = galhos.instanceMatrix.needsUpdate = rampas.instanceMatrix.needsUpdate = true;
    estrelas.instanceMatrix.needsUpdate = cones.instanceMatrix.needsUpdate = cubos.instanceMatrix.needsUpdate = true;
    // o boneco inclina para onde vai; na batida, balança
    const curva = d.vx / aj.lateral, tonto = d.t < d.livreAte && d.batidas ? Math.sin(d.t * 28) * 0.22 * (d.livreAte - d.t) : 0;
    boneco.position.set(d.x, d.y, 0); sombra.position.y = 0.04 - (d.noAr ? d.y : 0); sombra.scale.setScalar(1 - Math.min(0.5, d.y * 0.2));
    baixo += ((d.agachado ? 1 : 0) - baixo) * (1 - Math.exp(-dt / 0.05)); corpo.scale.y = 1 - 0.5 * baixo;
    corpo.rotation.set(d.noAr ? 0.12 : 0, -curva * 0.35, -curva * 0.38 + tonto); tronco.rotation.z = -dir * 0.18;
    // câmera atrás e acima, seguindo o lado com um pouco de atraso; a abertura muda com a forma da tela
    if (camera.aspect !== aspecto) { aspecto = camera.aspect; camera.fov = Math.max(50, Math.min(82, 2 * Math.atan(Math.tan(24 * Math.PI / 180) / aspecto) * 180 / Math.PI)); camera.updateProjectionMatrix(); }
    camY += (d.y * 0.6 - camY) * (1 - Math.exp(-dt / 0.12)); camX += (d.x * 0.9 - camX) * (1 - Math.exp(-dt / 0.15));
    ladeira.updateMatrixWorld();
    camera.position.copy(ladeira.localToWorld(olho.set(camX, 1.2 + aj.camera * 0.42 + camY, aj.camera)));
    camera.lookAt(ladeira.localToWorld(alvo.set(camX * 0.9, 0.6 + camY, -aj.camera * 1.2)));
  }
  const p = new THREE.Vector3(), cx = new THREE.Box3();
  return {
    atualizar, nitidez, get nivel() { return nivel; }, aCadaQuadro: c.aCadaQuadro, desenhos: () => renderer.info.render.calls,
    naTela() { const x = (v) => p.set(v, 0.8, 0).applyMatrix4(ladeira.matrixWorld).project(camera).x;       const r = { boneco: x(boneco.position.x), meio: x(0), esquerda: 9, direita: -9, baixo: 9, cima: -9, atras, vao: VAO, cabeca: (tronco.position.y + 0.97) * corpo.scale.y };
      cx.setFromObject(corpo);                                          // sem a sombra, que fica no chão
      for (const a of [cx.min.x, cx.max.x]) for (const b of [cx.min.y, cx.max.y]) for (const c2 of [cx.min.z, cx.max.z]) { p.set(a, b, c2).project(camera); r.esquerda = Math.min(r.esquerda, p.x); r.direita = Math.max(r.direita, p.x); r.baixo = Math.min(r.baixo, p.y); r.cima = Math.max(r.cima, p.y); }
      return r; },
    destruir() { c.destruir(); scene.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); renderer.forceContextLoss(); }
  };
}
