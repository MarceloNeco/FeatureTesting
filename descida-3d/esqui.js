/* A pose da menina de esqui, as marcas que o esqui deixa e o teleférico do lado da pista. Ficha: FICHA-CAMADA-5.md. */
const FORA = 12.5, LIVRE = 4.8;                                           // do lado da pista até o meio do teleférico, e o espaço vazio para cada lado dele
const rumo = (dy, dz) => Math.atan2(dz, dy);
/** O: ossos por nome; em: onde cada osso nasce, parado. As pernas dobram sozinhas para o pé ficar no chão. */
export function poseDeEsqui(O, ossos) {
  const em = Object.fromEntries(ossos.map((b) => [b.nome, b.em])), quadril = em.quadril, gira = (n, x, y, z) => O[n].rotation.set(x, y, z);
  function perna(l, desce, tras, sobe, frente) {
    const q = em['coxa' + l], j = em['canela' + l], p = em['pe' + l], A = Math.hypot(j[1] - q[1], j[2] - q[2]), B = Math.hypot(p[1] - j[1], p[2] - j[2]);
    const y = p[1] + sobe - (q[1] - desce), z = p[2] - frente - (q[2] + tras), D = Math.min(A + B - 0.002, Math.max(0.12, Math.hypot(y, z))), base = rumo(y, z);
    const dobra = Math.acos(Math.max(-1, Math.min(1, (A * A + D * D - B * B) / (2 * A * D)))), coxa = base + dobra * (Math.sin(base + dobra) < Math.sin(base - dobra) ? 1 : -1), jy = Math.cos(coxa) * A, jz = Math.sin(coxa) * A;
    const a = coxa - rumo(j[1] - q[1], j[2] - q[2]), b = rumo(Math.cos(base) * D - jy, Math.sin(base) * D - jz) - rumo(p[1] - j[1], p[2] - j[2]);
    gira('coxa' + l, a, 0, 0); gira('canela' + l, b - a, 0, 0); gira('pe' + l, -b, 0, 0);
  }
  return function posar(S, t, vel, tomba = 0) {
    const c = S.curva, b = S.baixo, a = S.ar, w = S.tonto, bal = Math.sin(t * 22) * w, treme = Math.min(1, vel / 14) * (1 - a) * 0.012 * Math.sin(t * 27), desce = 0.3 * b + (0.07 - 0.03 * b) * Math.min(1, Math.abs(tomba) * 3) + treme - 0.02 * a, tras = 0.1 * b;
    O.quadril.position.set(quadril[0], quadril[1] - desce, quadril[2] + tras); gira('quadril', 0, 0, 0);
    gira('barriga', -0.12 - 0.62 * b + 0.05 * a, c * 0.1, c * 0.1 + bal * 0.2); gira('peito', -0.1 - 0.52 * b + 0.12 * a, c * 0.14, c * 0.12 + bal * 0.2); gira('cabeca', 0.16 + 0.98 * b - 0.05 * a, -c * 0.12, c * 0.12 - bal * 0.3);
    const abre = 1.25 * a + 0.9 * w, sac = Math.sin(t * 19) * 0.5 * w, ginga = 0.05 * Math.sin(t * 5.5);
    gira('bracoE', -0.2 - 0.25 * b + ginga, 0, -abre - sac + 0.3 * b - Math.max(0, c) * 0.45); gira('bracoD', -0.2 - 0.25 * b - ginga, 0, abre - sac - 0.3 * b - Math.min(0, c) * 0.45);
    gira('maoE', 1.1 * b + 0.2 * a, 0, 0); gira('maoD', 1.1 * b + 0.2 * a, 0, 0);   // agachada, os bastões vão para trás
    // o corpo tomba para o lado da curva: a perna de dentro encolhe e a de fora estica, para os dois esquis ficarem no chão
    const lado = Math.tan(tomba);
    // na curva, o esqui de fora empurra e o de dentro passa um pouco à frente; no ar, as pernas encolhem
    perna('E', desce, tras, 0.1 * a - em.peE[0] * lado, Math.max(0, -c) * 0.13 + 0.03 * a); perna('D', desce, tras, 0.13 * a - em.peD[0] * lado, Math.max(0, c) * 0.13 - 0.03 * a);
  };
}
/** Duas marcas azuladas no chão, atrás dos esquis. */
export function marcas({ THREE, ladeira }) {
  const N = 44, pos = new Float32Array(N * 4 * 3 * 2), cor = new Float32Array(N * 4 * 4 * 2), idx = [], fila = []; for (let k = 0; k < 2; k++) for (let i = 0; i < N - 1; i++) { const q = (k * N + i) * 2; idx.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos.subarray(0, N * 2 * 2 * 3), 3)); g.setAttribute('color', new THREE.BufferAttribute(cor.subarray(0, N * 2 * 2 * 4), 4)); g.setIndex(idx);
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })); m.frustumCulled = false; ladeira.add(m); let vista = null;
  return (d) => {
    if (vista !== d) { vista = d; fila.length = 0; }
    if (!fila.length || d.dist - fila[0].s > 0.16) fila.unshift({ s: d.dist, x: d.x, chao: d.y < 0.05 }); if (fila.length > N) fila.pop();
    for (let k = 0; k < 2; k++) for (let i = 0; i < N; i++) { const f = fila[Math.min(i, fila.length - 1)], x = (i ? f.x : d.x) + (k ? 0.15 : -0.15), z = d.dist - f.s + 0.1, q = (k * N + i) * 2, a = f.chao ? 0.62 * (1 - i / N) : 0; for (const l of [0, 1]) { g.attributes.position.setXYZ(q + l, x + (l ? 0.055 : -0.055), 0.012, z); g.attributes.color.setXYZW(q + l, 0.3, 0.5, 0.78, a); } }
    g.attributes.position.needsUpdate = g.attributes.color.needsUpdate = true;
  };
}
/** Árvore que cairia no caminho das cadeirinhas vai para depois dele. */
export const foraDoCabo = (x, larg) => { const perto = -x - larg / 2 - (FORA - LIVRE); return x < 0 && perto > 0 && perto < LIVRE * 2 ? x - LIVRE * 2 : x; };
/** Teleférico à esquerda: postes, cabos e cadeirinhas que sobem de um lado e descem do outro. O cabo tem um ponto a cada 5 m para entortar com a pista (FICHA-CAMADA-14.md). */
export function teleferico({ THREE, ladeira, varios, poe, G, altura }) {
  const ALTO = 8.6, POSTES = 26, CADEIRAS = 11, postes = varios(G.poste, 7, { sombra: false }), cadeiras = varios(G.cadeira, 26, { sombra: false });
  const cabos = new THREE.InstancedMesh(new THREE.BoxGeometry(0.05, 0.05, 150, 1, 1, 30), new THREE.MeshBasicMaterial({ color: '#46516a' }), 2); cabos.frustumCulled = false; ladeira.add(cabos); const M = new THREE.Matrix4();
  return { lista: [postes, cadeiras], atualizar(d, larg, tempo) {
    const x = -(larg / 2 + FORA); for (let i = Math.floor((d.dist - 8) / POSTES); i * POSTES - d.dist < 112; i++) { const s = i * POSTES + 9, y = altura(x, s, larg); poe(postes, x, y, d.dist - s, 0, 1, (ALTO - y) / 7.2, 1); }
    for (const l of [-1, 1]) { cabos.setMatrixAt((l + 1) / 2, M.makeTranslation(x + l * 1.35, ALTO, -65)); const anda = d.dist + l * tempo * 2.2; for (let i = Math.floor((anda - 6) / CADEIRAS); i * CADEIRAS - anda < 100; i++) poe(cadeiras, x + l * 1.35, ALTO - 0.05, anda - i * CADEIRAS, l > 0 ? 0 : Math.PI); } cabos.instanceMatrix.needsUpdate = true;
  } };
}
