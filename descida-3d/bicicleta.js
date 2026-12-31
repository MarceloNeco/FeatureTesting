/* A pose da menina na bicicleta de trilha: sentada, de mãos no guidão e pés nos pedais. Ficha: FICHA-CAMADA-11.md (RN-118).
   A bicicleta é do mesmo modelo que ela (estudio/ciclista-jogo.py): o osso quadro é a raiz (quadro, selim, pedivela e pedais), o garfo vira com o guidão e cada roda gira no seu osso.
   As mãos e os pés não saem do lugar: quem se mexe é o quadril e o tronco, e os braços e as pernas dobram sozinhos para alcançar os punhos e os pedais. */
const macio = (x) => { const t = Math.max(0, Math.min(1, x)); return t * t * (3 - 2 * t); }, TAU = Math.PI * 2;
export function poseDeBicicleta(O, ossos, THREE) {
  const V = (a) => new THREE.Vector3(a[0], a[1], a[2]), Q = () => new THREE.Quaternion(), em = {}; for (const b of ossos) em[b.nome] = V(b.em);
  const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1), RAIO = em.rodaF.y, eixoG = em.guidao.clone().sub(em.garfo).normalize();   // o garfo vira em volta da caixa de direção
  const q1 = Q(), q2 = Q(), m = new THREE.Matrix4(), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), t1 = new THREE.Vector3(), B0 = new THREE.Matrix4(), B1 = new THREE.Matrix4();
  const base = (dir, polo, sai) => { a.copy(dir).normalize(); b.copy(polo).addScaledVector(a, -polo.dot(a)).normalize(); c.crossVectors(a, b); return sai.makeBasis(a, b, c); };
  /** Giro que leva (dir0, polo0) a (dir1, polo1). */
  const giro = (dir0, polo0, dir1, polo1, sai) => { base(dir0, polo0, B0); base(dir1, polo1, B1); m.multiplyMatrices(B1, B0.transpose()); return sai.setFromRotationMatrix(m); };
  // um membro de dois ossos (coxa e canela, braço e antebraço) e a ponta que fica presa (o tênis no pedal, a luva no punho)
  const membro = (n1, n2, n3, pai) => { const q = em[n1], j = em[n2], p = em[n3], u = p.clone().sub(q).normalize(), polo = j.clone().sub(q); polo.addScaledVector(u, -polo.dot(u)).normalize();
    return { n1, n2, n3, lado: q.x < 0 ? -1 : 1, nasce: q.clone().sub(em[pai]), A: j.distanceTo(q), B: p.distanceTo(j), polo, d1: j.clone().sub(q), d2: p.clone().sub(j), Rc: Q(), Rk: Q(), h: new THREE.Vector3(), jn: new THREE.Vector3(), u: new THREE.Vector3(), n: new THREE.Vector3(), alvo: new THREE.Vector3() }; };
  const pernas = [membro('coxaE', 'canelaE', 'peE', 'quadril'), membro('coxaD', 'canelaD', 'peD', 'quadril')], bracos = [membro('bracoE', 'maoE', 'luvaE', 'peito'), membro('bracoD', 'maoD', 'luvaD', 'peito')];
  /** Dobra o membro k, que nasce em k.h e tem de chegar em k.alvo com o joelho (ou o cotovelo) para o lado de k.n. pai: o giro de quem o carrega; fim: o giro em que a ponta fica. */
  function dobra(k, pai, fim) {
    k.u.copy(k.alvo).sub(k.h); const D = Math.min(k.A + k.B - 0.002, Math.max(0.09, k.u.length())); k.u.normalize();
    const x = (k.A * k.A - k.B * k.B + D * D) / (2 * D), alt = Math.sqrt(Math.max(0, k.A * k.A - x * x)); k.n.addScaledVector(k.u, -k.n.dot(k.u)).normalize(); k.jn.copy(k.h).addScaledVector(k.u, x).addScaledVector(k.n, alt);
    giro(k.d1, k.polo, t1.copy(k.jn).sub(k.h), k.n, k.Rc); giro(k.d2, k.polo, t1.copy(k.h).addScaledVector(k.u, D).sub(k.jn), k.n, k.Rk);
    O[k.n1].quaternion.copy(q2.copy(pai).invert()).multiply(k.Rc); O[k.n2].quaternion.copy(q2.copy(k.Rc).invert()).multiply(k.Rk); O[k.n3].quaternion.copy(q2.copy(k.Rk).invert()).multiply(fim);
  }
  const eixos = (q, e1, a1, e2, a2, e3, a3) => { q.setFromAxisAngle(e1, a1); if (e2) q.premultiply(q1.setFromAxisAngle(e2, a2)); if (e3) q.premultiply(q1.setFromAxisAngle(e3, a3)); return q; };
  const Qq = O.quadril.quaternion, Qb = Q(), Qp = Q(), Qc = Q(), Qg = O.garfo.quaternion, Qn = Q(), UM = Q(), Pq = new THREE.Vector3(), Pb = new THREE.Vector3(), Pp = new THREE.Vector3(), livre = new THREE.Vector3();
  const dBar = em.barriga.clone().sub(em.quadril), dPei = em.peito.clone().sub(em.barriga), dNuca = em.nuca.clone().sub(em.cabeca);
  /** S: quanto de curva (-1 a 1), agachada, no ar e tonta (0 a 1). d: a descida (distância, quando jogou, quando levou a bola de lama). */
  return function posar(S, t, vel, tomba, d) {
    const cv = S.curva, bx = S.baixo, ar = S.ar, w = S.tonto, anda = Math.min(1, vel / 14), bal = Math.sin(t * 22) * w, k = d && d.levouEm !== undefined ? t - d.levouEm : -1, lama = k >= 0 && k < 1 ? Math.min(1, Math.sin(k * Math.PI) * 1.6) : 0, sacode = Math.sin(k * 30 + 1) * lama;
    const u = d && d.jogouEm !== undefined ? (t - d.jogouEm) / 0.42 : -1, joga = u >= 0 && u < 1 ? macio(u / 0.16) * (1 - macio((u - 0.7) / 0.3)) : 0, mao = d && d.jogouLado < 0 ? -1 : 1, arma = macio(u / 0.25), solta = macio((u - 0.25) / 0.3);
    // as rodas giram com o chão que passou; o guidão vira para dentro da curva, e bambeia quando ela está tonta ou levou a bola de lama
    const volta = -((d && d.dist || 0) / RAIO % TAU); O.rodaF.rotation.x = volta; O.rodaT.rotation.x = volta;
    // agachada, os braços estão dobrados em cima do guidão: vira menos
    const vira = Math.max(-0.32, Math.min(0.32, -cv * 0.24 + Math.sin(t * 17) * 0.2 * w + sacode * 0.26)) * (1 - 0.6 * bx); Qg.setFromAxisAngle(eixoG, vira);
    // o quadril: no selim; no pulo sobe e vai para cima dos pedais; agachada sai um pouco do selim e vai para a frente, para o tronco deitar
    Pq.copy(em.quadril); Pq.y += 0.08 * ar + 0.023 * bx + anda * (1 - ar) * 0.004 * Math.sin(t * 31); Pq.z -= 0.08 * ar + 0.07 * bx; O.quadril.position.copy(Pq).sub(em.quadro);
    const pulsa = 0.02 * Math.sin(t * 7) * anda * (1 - bx), deita = 0.22 * ar + 0.85 * bx;
    const mole = 1 - 0.8 * bx;                                               // agachada, o tronco está apoiado no guidão: quase não balança
    eixos(Qq, X, -deita, Z, (-cv * 0.03 + bal * 0.03 + sacode * 0.04) * mole); eixos(O.barriga.quaternion, X, -pulsa, Y, -cv * 0.06 * mole + mao * (0.3 * solta - 0.2 * arma) * joga * mole, Z, (bal * 0.06 + sacode * 0.07) * mole); eixos(O.peito.quaternion, X, -0.33 * bx, Y, -cv * 0.06 * mole + mao * (0.35 * solta - 0.25 * arma) * joga * mole);
    Qb.copy(Qq).multiply(O.barriga.quaternion); Qp.copy(Qb).multiply(O.peito.quaternion); Pb.copy(dBar).applyQuaternion(Qq).add(Pq); Pp.copy(dPei).applyQuaternion(Qb).add(Pb);
    // a cabeça olha para a frente e fica de pé enquanto a bicicleta deita; agachada, o queixo vai ao peito e o capacete passa por baixo do cipó
    eixos(Qc, X, -Math.PI / 2 * bx + 0.1 * ar, Y, -cv * 0.25 * (1 - bx), Z, (-tomba * 0.5 - bal * 0.25 - sacode * 0.2) * (1 - bx)); O.cabeca.quaternion.copy(q2.copy(Qp).invert()).multiply(Qc);
    // a trança não vira com a cabeça: fica para trás e, com a cabeça baixa, cai para o lado
    eixos(Qn, X, 0.3 + 0.6 * bx, Y, 1.1 * bx); O.nuca.quaternion.copy(q2.copy(Qc).invert()).multiply(Qn); O.nuca.position.copy(dNuca); O.nuca.position.z -= 0.06 * bx;
    for (const p of pernas) { p.h.copy(p.nasce).applyQuaternion(Qq).add(Pq); p.alvo.copy(em[p.n3]); p.n.copy(p.polo); p.n.x += p.lado * 0.5 * bx; dobra(p, Qq, UM); }
    for (const p of bracos) {
      p.h.copy(p.nasce).applyQuaternion(Qp).add(Pp); p.alvo.copy(em[p.n3]).sub(em.garfo).applyQuaternion(Qg).add(em.garfo); p.n.copy(p.polo); p.n.x += p.lado * 0.6 * bx; p.n.y += 0.25 * bx;
      const j = p.lado === mao ? joga : 0; if (j) { livre.set(mao * (0.22 - 0.12 * solta), (0.2 - 0.04 * solta) * (1 - bx) - 0.07 * bx, 0.22 - 0.56 * solta).add(p.h); p.alvo.lerp(livre, j); p.n.x += mao * 0.5 * j; p.n.y -= 0.5 * j; }   // para jogar, a mão sai do punho, arma atrás do ombro, solta à frente e volta
      dobra(p, Qp, Qg); if (j) O[p.n3].quaternion.slerp(UM, j);
    }
  };
}
/** Para o teste: onde está cada osso (matriz, na ladeira) e cada ponto do modelo (x, y, z, na ladeira), na pose do quadro que acabou de ser desenhado. */
export function medirBicicleta(menina, O, ladeira, THREE) {
  ladeira.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(ladeira.matrixWorld).invert(), m = new THREE.Matrix4(), p = new THREE.Vector3(), ossos = {}, n = menina.geometry.attributes.position.count, pontos = new Array(n * 3);
  for (const nome in O) ossos[nome] = m.multiplyMatrices(inv, O[nome].matrixWorld).toArray();
  for (let i = 0; i < n; i++) { menina.localToWorld(menina.getVertexPosition(i, p)).applyMatrix4(inv); pontos[i * 3] = +p.x.toFixed(4); pontos[i * 3 + 1] = +p.y.toFixed(4); pontos[i * 3 + 2] = +p.z.toFixed(4); }
  return { ossos, pontos };
}
