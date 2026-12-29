/* A pose da menina de skate: de lado na prancha, que desce de bico. Ficha: FICHA-CAMADA-9.md.
   Os pés e a prancha não saem do lugar: quem se mexe é o quadril, e as pernas dobram sozinhas para alcançar os pés. */
export function poseDeSkate(O, ossos, THREE) {
  const V = (a) => new THREE.Vector3(a[0], a[1], a[2]), em = {}; for (const b of ossos) em[b.nome] = V(b.em);
  const CIMA = new THREE.Vector3(0, 1, 0), FRENTE = new THREE.Vector3(0, 0, -1), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), m = new THREE.Matrix4(), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  // para onde o corpo dela olha (meio de lado) e a direita dela
  const olha = em.bracoD.clone().sub(em.bracoE).cross(CIMA).normalize().negate(), direita = olha.clone().cross(CIMA).normalize();
  const base = (dir, polo, sai) => { a.copy(dir).normalize(); b.copy(polo).addScaledVector(a, -polo.dot(a)).normalize(); c.crossVectors(a, b); return sai.makeBasis(a, b, c); };
  const B0 = new THREE.Matrix4(), B1 = new THREE.Matrix4();
  /** Giro que leva (dir0, polo0) a (dir1, polo1). */
  const giro = (dir0, polo0, dir1, polo1, sai) => { base(dir0, polo0, B0); base(dir1, polo1, B1); m.multiplyMatrices(B1, B0.transpose()); return sai.setFromRotationMatrix(m); };
  const pernas = ['E', 'D'].map((l) => {
    const q = em['coxa' + l], j = em['canela' + l], p = em['pe' + l], A = j.distanceTo(q), B = p.distanceTo(j), u = p.clone().sub(q).normalize(), polo = j.clone().sub(q); polo.addScaledVector(u, -polo.dot(u)).normalize();
    return { l, q, j, p, A, B, polo, d1: j.clone().sub(q), d2: p.clone().sub(j), Rc: new THREE.Quaternion(), Rk: new THREE.Quaternion(), h: new THREE.Vector3(), jn: new THREE.Vector3(), u: new THREE.Vector3(), n: new THREE.Vector3() };
  });
  const braco = (l) => { const d = em['mao' + l].clone().sub(em['braco' + l]).normalize(); return { d, sobe: d.clone().cross(CIMA).normalize() }; }, BE = braco('E'), BD = braco('D');
  const eixos = (o, e1, a1, e2, a2, e3, a3) => { o.quaternion.setFromAxisAngle(e1, a1); if (e2) o.quaternion.premultiply(q1.setFromAxisAngle(e2, a2)); if (e3) o.quaternion.premultiply(q1.setFromAxisAngle(e3, a3)); };
  const sobe = new THREE.Vector3(), t1 = new THREE.Vector3();
  return function posar(S, t, vel, tomba) {
    const cv = S.curva, bx = S.baixo, ar = S.ar, w = S.tonto, bal = Math.sin(t * 22) * w, treme = Math.min(1, vel / 14) * (1 - ar) * 0.006 * Math.sin(t * 31);
    // o quadril desce para agachar, encolhe no ar e vai um pouco para o lado de dentro da curva
    sobe.set(-cv * 0.05, -0.27 * bx - 0.09 * ar + treme - 0.03 * Math.abs(cv), 0.05 * bx);
    O.quadril.position.copy(em.quadril).add(sobe); eixos(O.quadril, FRENTE, cv * 0.1 - bal * 0.15);
    O.skate.position.copy(em.skate).sub(em.quadril).sub(sobe).applyQuaternion(q2.copy(O.quadril.quaternion).invert()); O.skate.quaternion.copy(q2).multiply(q1.setFromAxisAngle(FRENTE, cv * 0.16));   // a prancha deita um pouco na curva
    for (const k of pernas) {
      k.h.copy(k.q).sub(em.quadril).applyQuaternion(O.quadril.quaternion).add(O.quadril.position);          // onde a coxa nasce agora
      k.u.copy(k.p).sub(k.h); const D = Math.min(k.A + k.B - 0.002, Math.max(0.14, k.u.length())); k.u.normalize();
      const x = (k.A * k.A - k.B * k.B + D * D) / (2 * D), alt = Math.sqrt(Math.max(0, k.A * k.A - x * x)); k.n.copy(k.polo).addScaledVector(k.u, -k.polo.dot(k.u)).normalize();
      k.jn.copy(k.h).addScaledVector(k.u, x).addScaledVector(k.n, alt);                                     // o joelho
      giro(k.d1, k.polo, t1.copy(k.jn).sub(k.h), k.n, k.Rc); giro(k.d2, k.polo, t1.copy(k.h).addScaledVector(k.u, D).sub(k.jn), k.n, k.Rk);
      O['coxa' + k.l].quaternion.copy(q2.copy(O.quadril.quaternion).invert()).multiply(k.Rc); O['canela' + k.l].quaternion.copy(q2.copy(k.Rc).invert()).multiply(k.Rk); O['pe' + k.l].quaternion.copy(k.Rk).invert();
    }
    // o tronco dobra para a frente dela ao agachar e pende para dentro da curva; a cabeça continua olhando ladeira abaixo
    eixos(O.barriga, direita, -0.5 * bx + 0.1 * ar - 0.06, FRENTE, cv * 0.12 + bal * 0.2); eixos(O.peito, direita, -0.5 * bx + 0.1 * ar - 0.04, FRENTE, cv * 0.12 + bal * 0.2); eixos(O.cabeca, direita, 0.62 * bx - 0.1 * ar + 0.06, FRENTE, -cv * 0.2 - bal * 0.3);
    // braços: abertos para equilibrar; na curva um sobe e o outro desce; no ar sobem; agachada, a mão da frente segura a prancha
    const ginga = 0.06 * Math.sin(t * 5.5), sac = Math.sin(t * 19) * 0.5 * w;
    eixos(O.bracoE, BE.sobe, 0.75 * ar + 0.5 * w + sac + ginga - 0.95 * bx + cv * 0.4, direita, -0.5 * bx); eixos(O.bracoD, BD.sobe, 0.75 * ar + 0.5 * w - sac - ginga + 0.25 * bx - cv * 0.4);
    eixos(O.maoE, BE.sobe, 0.2 * ar - 0.5 * bx); eixos(O.maoD, BD.sobe, 0.2 * ar + 0.3 * bx);
  };
}
