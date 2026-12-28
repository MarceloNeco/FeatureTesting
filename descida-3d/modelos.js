/* Lê o arquivo de modelos feito pelo estudio/ (cabeçalho em texto, depois os números apertados) e devolve geometrias prontas. */
import * as THREE from '../../motor-pixel/1.0/libs/three.module.js';
export async function abrirModelos(url) {
  const resp = await fetch(url).catch(() => ({ ok: false })); if (!resp.ok) throw new Error('o cenário não chegou');
  const b = await resp.arrayBuffer(), n = new Uint32Array(b, 0, 1)[0], cab = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), base = 4 + n, r = {};
  for (const nome in cab) {
    const m = cab[nome], g = new THREE.BufferGeometry(), P = new Int16Array(b, base + m.pos, m.n * 3), N = new Int8Array(b, base + m.nor, m.n * 3), C = new Uint8Array(b, base + m.cor, m.n * 3), pos = new Float32Array(m.n * 3), cor = new Float32Array(m.n * 3), nor = new Int8Array(m.n * 4);
    for (let i = 0; i < m.n; i++) for (let j = 0; j < 3; j++) { pos[i * 3 + j] = P[i * 3 + j] / 32767 * m.escala; cor[i * 3 + j] = (C[i * 3 + j] / 255) ** 2; nor[i * 4 + j] = N[i * 3 + j]; }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(cor, 3));
    g.setAttribute('normal', new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(nor, 4), 3, 0, true));
    g.setIndex(new THREE.BufferAttribute(new Uint16Array(b, base + m.idx, m.i), 1));
    if (m.uv != null) g.setAttribute('uv', new THREE.BufferAttribute(new Uint16Array(b, base + m.uv, m.n * 2), 2, true));
    if (m.ossos) { g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint8Array(b, base + m.oss, m.n * 4), 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(new Uint8Array(b, base + m.pes, m.n * 4), 4, true)); g.userData.ossos = m.ossos; }
    r[nome] = g;
  }
  return r;
}
