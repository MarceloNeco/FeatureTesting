/* Descida 3D: o cenário, sobre a cena pronta do Motor PIXEL. Fichas: FICHA-CAMADA-3.md (sítio) e FICHA-CAMADA-5.md (neve); o que muda de um para o outro está em temas.js.
   A ladeira inteira mora no grupo "ladeira", inclinado; dentro dele, descer é ir para -z. A menina não sai do lugar: o mundo passa por ela.
   Os modelos vêm prontos da pasta do cenário (feitos em estudio/); aqui só se põe cada coisa no lugar. */
import { abrirCena3d } from './motor.js';
import { VAO, fileira, primeiraDesde, velocidade } from './regras.js';
import { fazerVida } from './vida.js';
import { abrirModelos } from './modelos.js';
import { ambiente, neveViva, cinema, roupa, polvilho, vidro, ouro } from './cinema.js';
import { TEMAS } from './temas.js';
import { poseDeEsqui, marcas, teleferico, foraDoCabo } from './esqui.js';
import { outraRoupa } from './roupa.js';
import { poseDeBicicleta, medirBicicleta } from './bicicleta.js';
import { chaoMolhado } from './trilha.js';
import { poseDeSkate } from './skate.js';
import { fazerRua } from './rua.js';
const VISAO = 110, LADEIRA = 13 * Math.PI / 180, NITIDEZ = [2, 1.5, 1, 0.75, 0.5], TAU = Math.PI * 2;
const P = 48;                                                             // o relevo, a cerca e a grama se repetem a cada 48 m
const TOUCEIRAS = 2600, FLORES = 220, LANCE = 2.4, CISCOS = 60;

/* As curvas (FICHA-CAMADA-14.md). O fundo já girava GIRO para cada lado a cada VOLTA metros (camadas, lá embaixo); a pista entorta junto, só no desenho.
   curvaEm devolve de -1 (toda para a esquerda) a 1 (toda para a direita); a descida começa reta. FORCA exagera a curva do chão para ela ser vista. */
const GIRO = 7 * Math.PI / 180, VOLTA = 330, FORCA = 3.6, CURVA = FORCA * 0.5 * GIRO * TAU / VOLTA;
export const curvaEm = (dist) => macio(dist / 60) * Math.cos(dist * TAU / VOLTA);

/* Os lugares da descida (FICHA-CAMADA-11.md, RN-125 e RN-126; a lista está no cenário, em temas.js). A fronteira entre dois lugares é marcada no chão quando ainda está além do que a tela
   desenha, a ALEM metros da menina, na hora em que, na velocidade da descida, ela chega lá quando o tempo do lugar acaba; depois de marcada, não sai do lugar. Duas fronteiras ficam a pelo
   menos ENTRE metros uma da outra (quem bate muito chega mais tarde, mas chega). A conta fica guardada com a descida e não com o cenário: o desenho refeito no meio da partida continua igual,
   e a descida nova (ou o tempo que volta mais de meio segundo) começa de novo no primeiro lugar. Se o tempo pula para depois da troca sem fronteira marcada, o lugar é o que o tempo diz (fronteira lá atrás).
   ATRAS: a fronteira que ficou a estes metros para trás saiu do chão desenhado. FAIXA: os metros em que os dois chãos se misturam. O ar (névoa, luz, fundo, força da curva) passa de um
   lugar para o outro desde ANTES metros antes da fronteira até PASSOU metros depois. TARDE: as peças que o lugar deixa para depois só entram a estes metros da fronteira.
   COBRE: a cortina de mata começa a estes metros da fronteira, com árvores na frente: o começo dela é uma parede lisa. */
const ALEM = VISAO + 20, ENTRE = 150, ATRAS = 16, FAIXA = 8, ANTES = 60, PASSOU = 10, TARDE = VISAO + 18, COBRE = 18, JA = -1e9, trocas = new WeakMap();
function fronteiras(lugares, d, aj) {
  let e = trocas.get(d), hora = 0; if (!e || d.t < e.t - 0.5) { e = { em: [], t: 0 }; trocas.set(d, e); } e.t = d.t;
  for (let k = 0; k < lugares.length - 1; k++) {
    hora += lugares[k].dura; if (k < e.em.length) continue;
    if (d.t + ALEM / Math.max(1, velocidade({ partida: d.partida, dist: d.dist + ALEM / 2 }, aj)) < hora) break;
    e.em.push(Math.max(d.t >= hora ? JA : d.dist + ALEM, k ? e.em[k - 1] + ENTRE : JA));
  }
  return e.em;
}

const prontos = {};                                                       // cada cenário é baixado uma vez, quando escolhido; se falhar, a próxima partida tenta de novo
function baixar(THREE, qual) {
  const AQUI = new URL(`./${qual}/`, import.meta.url).href;
  const imagem = (n) => new THREE.TextureLoader().loadAsync(AQUI + n).then((t) => { t.colorSpace = THREE.SRGBColorSpace; return t; }, () => { throw new Error('o cenário não chegou'); });
  if (!prontos[qual]) { prontos[qual] = Promise.all([abrirModelos(THREE, AQUI + 'modelos.bin'), imagem(TEMAS[qual].textura), imagem('mata.webp'), imagem('morros.webp'), imagem('nuvens.webp'), ...(TEMAS[qual].pintada ? [imagem('menina-cor.webp'), imagem('menina-relevo.webp')] : []),
    // as imagens de cada lugar, por último e só no cenário que tem lugares: [chão, fundo de perto]; null = é a do cenário, que já veio
    ...(TEMAS[qual].lugares ? [Promise.all(TEMAS[qual].lugares.map((l) => Promise.all([l.chao === TEMAS[qual].textura ? null : imagem(l.chao), l.perto === 'mata.webp' ? null : imagem(l.perto)])))] : [])]); prontos[qual].catch(() => { delete prontos[qual]; }); }
  return prontos[qual];
}
const sorteio = (i, k) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };
const macio = (x) => { const t = Math.max(0, Math.min(1, x)); return t * t * (3 - 2 * t); };
/** Altura do terreno fora da pista; s = metros ladeira abaixo. A mesma conta está no desenho da grama (RELEVO). */
const morro = (x, s, larg) => { const a = Math.abs(x) - larg / 2 - 1.3; return a <= 0 ? 0 : macio(a / 9) * (1.3 + 0.9 * Math.sin(s * TAU / 48 + (x > 0 ? 2 : 0)) + 0.5 * Math.sin(s * TAU / 24 + x * 0.3)) + a * 0.05; };
const RELEVO = `uniform float uDist, uLarg, uTempo;
varying float vNuvem;
float nuvem(float x, float s){ return smoothstep(.15, .95, sin(x * .055 + s * .021 + uTempo * .11) + .6 * sin(s * .048 - x * .03 - uTempo * .07)); }
float altura(float x, float s){ float a = abs(x) - uLarg * .5 - 1.3; return a <= 0. ? 0. : smoothstep(0., 1., a / 9.) * (1.3 + .9 * sin(s * ${TAU / 48} + (x > 0. ? 2. : 0.)) + .5 * sin(s * ${TAU / 24} + x * .3)) + a * .05; }`;

// O desenho em 3D nunca é desligado no meio de um quadro: o motor ainda desenharia uma vez em cima dele (a tela verde da TV, FICHA-CAMADA-13.md, RN-142 e 143).
const adiados = []; let ligados = 0;
function desligarOsFechados() { while (adiados.length) adiados.shift()(); }
/** Quantos desenhos em 3D estão ligados agora. */
export const abertos = () => ligados;

/** Baixa tudo o que o cenário precisa. Chamado já na entrada, para a partida abrir na hora. */
export async function preparar(qual = 'sitio') { const cena3d = await abrirCena3d(); return baixar(cena3d.THREE, qual); }

export async function criarMundo(tela, qual = 'sitio') {
  const tema = TEMAS[qual], cena3d = await abrirCena3d(), baixado = await baixar(cena3d.THREE, qual), [G, grama, mata, morros, nuvens, corMenina, relevoMenina] = baixado;
  desligarOsFechados();                                                    // um cenário novo só abre com o anterior desligado
  const c = cena3d.criarCena(tela, { fundo: tema.fundo, neblina: [tema.neblina, VISAO + 12], sombra: true }), { THREE, scene, camera, renderer, sol } = c;
  ligados++; let fechado = false;
  renderer.shadowMap.type = THREE.PCFShadowMap; scene.fog.color.set(tema.bruma); camera.near = 0.2; camera.far = 170;
  let doCeu; scene.traverse((o) => { if (o.isHemisphereLight) { doCeu = o; o.color.set(tema.luz[0]); o.groundColor.set(tema.luz[1]); o.intensity = tema.luz[2]; } });
  const ladeira = new THREE.Group(); ladeira.rotation.x = -LADEIRA; scene.add(ladeira);
  const altura = tema.rua ? () => 0 : morro;                                // a rua é plana de casa a casa
  // sol baixo de fim de tarde, da esquerda; a sombra é calculada só perto da menina
  sol.color.set(tema.sol[0]); sol.intensity = tema.sol[1]; sol.shadow.normalBias = 0.04; sol.shadow.bias = -0.0005; Object.assign(sol.shadow.camera, { left: -15, right: 15, top: 11, bottom: -11, near: 1, far: 60 }); ladeira.add(sol, sol.target);
  const M = new THREE.Matrix4(), M2 = new THREE.Matrix4(), Y = new THREE.Vector3(0, 1, 0), Q = new THREE.Quaternion(), v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), tinta = new THREE.Color();

  // ---------- o fundo em camadas: cada uma é um pedaço de cilindro em volta da câmera, e anda no seu passo ----------
  const GRAU = Math.PI / 180, V3 = (c) => `vec3(${c.map((x) => x.toFixed(3))})`, [CEU0, CEU1, CEU2, CEU3, CLARAO] = tema.ceu.map(V3), ceu = new THREE.Mesh(new THREE.SphereGeometry(150, 32, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, vertexShader: 'varying vec3 v; void main(){ v=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec3 v; void main(){ vec3 d=normalize(v); float az=atan(d.x,-d.z), el=asin(d.y); vec3 c=mix(${CEU0},${CEU1},smoothstep(-.02,.17,el)); c=mix(c,${CEU2},smoothstep(.12,.42,el)); c=mix(c,${CEU3},smoothstep(.4,1.,el)); c=mix(c,${CLARAO},exp(-pow(length(vec2(az+.95,el-.12))*1.7,2.))*.75); gl_FragColor=vec4(c,1.); }` }));
  ceu.renderOrder = -1; const vivo = !!tema.vivo, luzDoCeu = vivo ? ambiente({ THREE, renderer, scene, ceu, neve: tema.vivo }) : null, filme = vivo && typeof WebGL2RenderingContext !== 'undefined' && renderer.getContext() instanceof WebGL2RenderingContext ? cinema({ THREE, renderer, scene, camera }) : null; ceu.frustumCulled = false; scene.add(ceu);
  function camada(mapa, raio, de, ate, graus, ordem, repete = 1) {              // de e ate: altura no céu, em graus
    const alto = raio * (Math.tan(ate * GRAU) - Math.tan(de * GRAU)), g = new THREE.CylinderGeometry(raio, raio, alto, 48, 1, true, (180 - graus / 2) * GRAU, graus * GRAU); g.translate(0, raio * Math.tan(de * GRAU) + alto / 2, 0);
    mapa.wrapS = THREE.RepeatWrapping; mapa.repeat.x = -repete; mapa.offset.x = 1;
    const o = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: mapa, side: THREE.BackSide, fog: false, toneMapped: false, depthWrite: false, transparent: true })); o.renderOrder = ordem; o.frustumCulled = false; scene.add(o); return o;
  }
  const altas = camada(nuvens.clone(), 148, 14, 36, 180, -9, 1.15), baixas = camada(nuvens, 146, 1.5, 19, 180, -8, 1.4), longe = camada(morros, 143, -22, 22, 130, -7), perto = camada(mata, 140, -22, 22, 130, -6); altas.material.opacity = 0.55; altas.material.map.needsUpdate = true;
  /** Quanto cada camada gira (em radianos) com a menina no lado x, a dist metros do começo, seg segundos depois. A ladeira faz curvas largas. */
  function camadas(x, dist, seg = 0) { const curva = Math.sin(dist * TAU / VOLTA) * GIRO; return { mata: x * 0.42 * GRAU + curva, morros: x * 0.2 * GRAU + curva * 0.72, nuvens: x * 0.07 * GRAU + curva * 0.5 + seg * 0.0035, altas: x * 0.03 * GRAU + curva * 0.42 + seg * 0.0016 }; }

  const emPe = !!(tema.esqui || tema.rua || tema.bici);                                    // de esqui ou de skate ela vai em pé, sem papelão
  // ---------- chão ----------
  grama.wrapS = grama.wrapT = THREE.RepeatWrapping; grama.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const chao = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshLambertMaterial({ map: grama, vertexColors: true }));
  const uso = { uDist: { value: 0 }, uLarg: { value: 10 }, uTempo: { value: 0 }, uFino: { value: 1 } }, SOMBRA_DE_NUVEM = ['#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= 1. - .3 * vNuvem;'];
  // os lugares: o chão de dois lugares na mesma malha. uTroca: [onde está a fronteira na malha, 1 / FAIXA]; aPeso: quanto cada ponto é de fora da pista, de pista e de trilha gasta;
  // uCorA e uCorB: as três cores de cada lugar; uChao2: a imagem do chão do lugar de lá. uFaixa: quanto da faixa branca da ciclovia cada um dos dois lugares tem (RN-129): ela é pintada
  // logo depois da beira da pista, com a borda mais macia quanto mais longe. Só contas que o WebGL 1 faz.
  const uTroca = { value: new THREE.Vector2(-1e3, 1 / FAIXA) }, uChao2 = { value: grama }, uCorA = { value: new THREE.Matrix3() }, uCorB = { value: new THREE.Matrix3() }, uFaixa = { value: new THREE.Vector2() };
  if (!vivo) chao.material.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uso); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + RELEVO).replace('#include <begin_vertex>', `#include <begin_vertex>\nvNuvem = nuvem(position.x, uDist - position.z - mod(uDist, ${P}.));`); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vNuvem;').replace(...SOMBRA_DE_NUVEM);
    if (!tema.lugares) return; Object.assign(s.uniforms, { uTroca, uChao2, uCorA, uCorB, uFaixa });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aPeso; uniform vec2 uTroca; uniform mat3 uCorA, uCorB; varying float vTroca, vFora;').replace('#include <color_vertex>', '#include <color_vertex>\nvFora = abs(position.x) - uLarg * .5; vTroca = (uTroca.x - position.z) * uTroca.y + .5 + .1 * sin(position.x * .8) + .06 * sin(position.x * 2.1 + 1.7); vColor.rgb = mix(uCorA * aPeso, uCorB * aPeso, clamp(vTroca, 0., 1.));');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uChao2; uniform vec2 uFaixa; varying float vTroca, vFora;').replace('#include <map_fragment>', 'diffuseColor *= mix(texture2D(map, vMapUv), texture2D(uChao2, vMapUv), smoothstep(0., 1., vTroca));')
      .replace('#include <color_fragment>', '#include <color_fragment>\nfloat mole = .015 + .0012 * abs(vViewPosition.z), faixa = smoothstep(.04 - mole, .04 + mole, vFora) * (1. - smoothstep(.36 - mole, .36 + mole, vFora)) * mix(uFaixa.x, uFaixa.y, smoothstep(0., 1., vTroca)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.94, .93, .89), faixa);');
  };
  if (vivo) { chao.material.dispose(); chao.material = neveViva(THREE, grama, uso); }
  chao.receiveShadow = true; chao.frustumCulled = false; ladeira.add(chao);
  let largura = 0;
  function terreno(larg) {
    largura = larg; const xs = [], L = larg / 2; for (const x of [0, 0.35, 0.6, 0.8, 0.93, 1, 1.05, 1.12]) xs.push(x * L); for (const a of [1.3, 2.2, 3.4, 5, 7, 9.5, 13, 18, 26, 40, 64]) xs.push(L + a);
    const X = [...xs.slice(1).reverse().map((x) => -x), ...xs], Z = []; for (let z = 12; z >= -VISAO - P - 14; z -= 1.5) Z.push(z);
    const pos = [], uv = [], cor = [], peso = [], idx = [], [fora, pista, gasta] = tema.pista;
    Z.forEach((z, j) => X.forEach((x, i) => {
      const s = -z, a = Math.abs(x), y = altura(x, s, larg); pos.push(x, y, z); uv.push(x / 3, -z / 3);
      const borda = tema.rua ? macio((a - L - 1.6) / 0.12) : macio((a - L + 0.15 + 0.12 * Math.sin(s * TAU / 6 + x)) / 0.5), trilha = macio(1 - Math.abs(a - L * 0.42 - 0.3 * Math.sin(s * TAU / 24)) / (L * 0.36)) * 0.8, mancha = 1 + 0.12 * Math.sin(s * TAU / 16 + x * 0.7) + 0.08 * Math.sin(s * TAU / 48 + x * 0.23);
      for (let k = 0; k < 3; k++) { const p = pista[k] + (gasta[k] - pista[k]) * trilha; cor.push((p + (fora[k] - p) * borda) * mancha * (1 + 0.1 * Math.min(3, y))); }
      if (tema.lugares) { const k = mancha * (1 + 0.1 * Math.min(3, y)); peso.push(borda * k, (1 - trilha) * (1 - borda) * k, trilha * (1 - borda) * k); }   // a mesma conta, sem as cores: quem põe as cores de cada lugar é a placa de vídeo
      if (i && j) { const n = X.length, q = j * n + i; idx.push(q - n - 1, q - n, q, q - n - 1, q, q - 1); }
    }));
    const g = chao.geometry; g.dispose(); chao.geometry = new THREE.BufferGeometry(); chao.geometry.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); chao.geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); chao.geometry.setAttribute('color', new THREE.Float32BufferAttribute(cor, 3)); if (tema.lugares) chao.geometry.setAttribute('aPeso', new THREE.Float32BufferAttribute(peso, 3)); chao.geometry.setIndex(idx); chao.geometry.computeVertexNormals();
  }

  // ---------- grama em pé e flores: quem move cada touceira é a placa de vídeo ----------
  const matGrama = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  // folha e capim: a luz é a da copa ou do chão, dos dois lados da folha (sem isto, metade fica preta)
  const DOIS_LADOS = ['#include <normal_fragment_begin>', 'vec3 normal = normalize( vNormal ); vec3 nonPerturbedNormal = normal;'];
  matGrama.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace(...DOIS_LADOS).replace('#include <common>', '#include <common>\nvarying float vNuvem;').replace(...SOMBRA_DE_NUVEM);
    Object.assign(s.uniforms, uso);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aOnde; attribute vec4 aCor;\n' + RELEVO).replace('#include <color_vertex>', '#include <color_vertex>\nvColor.rgb *= aCor.rgb;')
      .replace('#include <begin_vertex>', `float gx = aOnde.x < 1. && aOnde.x > -1. ? aOnde.x * uLarg * .5 : aOnde.x + sign(aOnde.x) * (uLarg * .5 - 1.);
        float gz = mod(aOnde.y + uDist, ${P}.) - ${P - 5}., gs = uDist - gz, giro = aCor.a * 6.283; float some = smoothstep(${-(P - 5)}., ${-(P - 17)}., gz);
        vNuvem = nuvem(gx, gs); vec3 transformed = position * vec3(aOnde.w, aOnde.z, aOnde.w) * some; transformed.xz = mat2(cos(giro), sin(giro), -sin(giro), cos(giro)) * transformed.xz;
        float vento = sin(uTempo * 2.6 + gx * .6 + gs * .45) * .5 + .5; transformed.x += position.y * position.y * aOnde.z * (.1 + .22 * vento) * some; transformed += vec3(gx, altura(gx, gs) - .02, gz);`)
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = vec3(.12, 1., .1);').replace('#include <defaultnormal_vertex>', 'vec3 transformedNormal = normalMatrix * objectNormal;');
  };
  function touceira(folhasN, flor) {
    const pos = [], cor = [], idx = [];
    for (let i = 0; i < folhasN; i++) { const a = i / folhasN * TAU + sorteio(i, 1), r = 0.05 + 0.13 * sorteio(i, 2), h = 0.65 + 0.35 * sorteio(i, 3), dx = Math.cos(a), dz = Math.sin(a), l = 0.035, k = pos.length / 3, inc = 0.16 + 0.22 * sorteio(i, 4);
      pos.push(dx * r - dz * l, 0, dz * r + dx * l, dx * r + dz * l, 0, dz * r - dx * l, dx * (r + inc * 0.4) - dz * l * 0.8, h * 0.6, dz * (r + inc * 0.4) + dx * l * 0.8, dx * (r + inc * 0.4) + dz * l * 0.8, h * 0.6, dz * (r + inc * 0.4) - dx * l * 0.8, dx * (r + inc), h, dz * (r + inc));
      for (const t of [0.42, 0.42, 0.95, 0.95, 1.5]) cor.push(t, t, t * 0.9); idx.push(k, k + 1, k + 3, k, k + 3, k + 2, k + 2, k + 3, k + 4); }
    if (flor) { pos.length = cor.length = idx.length = 0; for (const [cx, cz, h] of [[0, 0, 1], [0.2, 0.08, 0.8], [-0.14, 0.16, 0.72]]) { const k = pos.length / 3; pos.push(cx, h, cz); cor.push(1.6, 1.3, 0.4); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU, r = i % 2 ? 0.05 : 0.105; pos.push(cx + Math.cos(a) * r, h + (i % 2 ? 0 : 0.03), cz + Math.sin(a) * r * 0.9); cor.push(1.5, 1.5, 1.5); idx.push(k, k + 1 + i, k + 1 + (i + 1) % 10); } const b = pos.length / 3; pos.push(cx - 0.012, 0, cz, cx + 0.012, 0, cz, cx, h, cz); cor.push(0.2, 0.4, 0.1, 0.2, 0.4, 0.1, 0.3, 0.6, 0.2); idx.push(b, b + 1, b + 2); } }
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cor, 3)); g.setIndex(idx); return g;
  }
  function espalhar(g, n, faz) { const onde = new Float32Array(n * 4), cor = new Float32Array(n * 4); for (let i = 0; i < n; i++) { const r = faz(i); onde.set(r[0], i * 4); cor.set(r[1], i * 4); } g.setAttribute('aOnde', new THREE.InstancedBufferAttribute(onde, 4)); g.setAttribute('aCor', new THREE.InstancedBufferAttribute(cor, 4)); g.instanceCount = n; const m = new THREE.Mesh(g, matGrama); m.frustumCulled = false; m.receiveShadow = true; if (tema.capim) ladeira.add(m); return g; }
  // aOnde: x entre -1 e 1 = dentro da pista (rala e baixinha); além disso, metros para fora da borda
  const capim = espalhar(touceira(6), TOUCEIRAS, (i) => { const a = sorteio(i, 5), dentro = a < 0.3, l = sorteio(i, 6) < 0.5 ? -1 : 1, u = sorteio(i, 7), beira = a < 0.62, x = dentro ? u * 1.96 - 0.98 : l * (1.05 + (beira ? u * 1.5 : 1 + u * u * 13)), h = dentro ? 0.07 + 0.06 * sorteio(i, 8) : beira ? 0.24 + 0.24 * sorteio(i, 8) : 0.22 + 0.3 * sorteio(i, 8), t = sorteio(i, 9);
    return [[x, sorteio(i, 10) * P, h, dentro ? 0.6 : 1 + 0.5 * sorteio(i, 11)], dentro ? [0.4 + 0.14 * t, 0.47 + 0.08 * t, 0.1, sorteio(i, 12)] : [0.26 + 0.34 * t, 0.4 + 0.16 * t, 0.07, sorteio(i, 12)]]; });
  espalhar(touceira(1, true), FLORES, (i) => { const l = sorteio(i, 6) < 0.5 ? -1 : 1, k = Math.floor(sorteio(i, 13) * 4); return [[l * (1.15 + sorteio(i, 7) ** 2 * 7), sorteio(i, 10) * P, 0.36 + 0.2 * sorteio(i, 8), 1.25], [...[[1, 1, 0.95], [1, 0.62, 0.05], [0.95, 0.3, 0.5], [0.55, 0.36, 0.95]][k], sorteio(i, 12)]]; });

  // ---------- as coisas ----------
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), PERTO = 24; mat.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace(...DOIS_LADOS); };
  function varios(geo, n, { material = mat, sombra = true, recebe = true } = {}) {
    const m = new THREE.InstancedMesh(geo, material, n); m.frustumCulled = false; m.castShadow = sombra; m.receiveShadow = recebe; m.count = 0; m.userData.perto = 0; ladeira.add(m);
    let todos = 0; m.onBeforeShadow = () => { todos = m.count; m.count = m.userData.perto; }; m.onAfterShadow = () => { m.count = todos; };   // só os de perto entram na conta da sombra
    return m;
  }
  let aqui = 0;
  // aqui: o lugar (o número dele na lista) da coisa que está sendo posta; no cenário sem lugares é sempre 0
  const poe = (m, x, y, z, giro = 0, ex = 1, ey = ex, ez = ex) => { if (!m || m.count >= m.instanceMatrix.count) return; if (m.userData.dono) m.userData.dono[m.count] = aqui; m.setMatrixAt(m.count++, M.compose(v1.set(x, y, z), Q.setFromAxisAngle(Y, giro), v2.set(ex, ey, ez))); if (z > -PERTO) m.userData.perto = m.count; };
  const matEstrela = vivo ? ouro(THREE) : new THREE.MeshLambertMaterial({ vertexColors: true, emissive: '#c87800', emissiveIntensity: 0.75, fog: false });
  const cupins = varios(G.cupim, 60), fenos = varios(G.feno, 120, vivo ? { material: vidro(THREE) } : {}), troncos = varios(G.tronco, 6), galhos = varios(G.galho, 6), rampas = varios(G.rampa, 6), estrelas = varios(G.estrela, 30, { material: matEstrela, recebe: false });
  const cercas = varios(G.cerca, 80), mangas = varios(G.mangueira, vivo ? 60 : 24, { sombra: !!vivo }), jacas = varios(G.jacaranda, vivo ? 80 : 12, { sombra: !!vivo }), moitas = varios(G.moita, 40, { sombra: false }), pedras = varios(G.pedra, 24, { sombra: false }), vacas = varios(G.vaca, 10, { sombra: false });
  // sombra redonda e macia no pé de cada coisa (assenta no chão, mesmo longe ou sem a sombra do sol)
  const mancha = document.createElement('canvas'); mancha.width = mancha.height = 64; { const x = mancha.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.45, 'rgba(255,255,255,.62)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); }
  const pes = varios(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), 160, { sombra: false, recebe: false, material: new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(mancha), color: tema.pe, transparent: true, opacity: 0.5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }) });
  const setas = varios(new THREE.ConeGeometry(0.2, 0.36, 4).rotateX(Math.PI), 1, { sombra: false, recebe: false, material: new THREE.MeshBasicMaterial({ color: '#ff4fa3', fog: false }) });   // mostra onde o outro está
  const TODOS = [setas, cupins, fenos, troncos, galhos, rampas, estrelas, cercas, mangas, jacas, moitas, pedras, vacas, pes];
  const vida = fazerVida({ THREE, scene, ladeira, altura, sorteio, cai: tema.cai, sitio: !tema.esqui, comPipas: !tema.esqui && !tema.bici, pouso: tema.rua ? 0.17 : tema.bici ? 0.5 : 0.98 }), rastro = tema.esqui && marcas({ THREE, ladeira }), molhado = tema.bici ? chaoMolhado({ THREE, ladeira, sorteio }) : null, lift = tema.esqui && teleferico({ THREE, ladeira, varios, poe, G, altura }), rua = tema.rua && fazerRua({ THREE, ladeira, varios, poe, G, altura, sorteio }); if (lift) TODOS.push(...lift.lista); if (rua) TODOS.push(...rua.lista);
  const paredoes = tema.bici && G.casa ? varios(G.casa, 16, { sombra: false }) : null; if (paredoes) TODOS.push(paredoes);   // a chapada: paredões de arenito dos dois lados, com vãos para o vale aparecer (FICHA-CAMADA-11.md, RN-124)

  // ---------- os lugares da descida (só o cenário que tem; FICHA-CAMADA-11.md, RN-125 a RN-127) ----------
  // Cada lugar: o que ele diz em temas.js por cima do que o cenário diz. As peças "peça@sufixo" do pacote viram uma malha a mais, guardada na malha da peça do cenário (outras[lugar]).
  const PECAS = { cerca: cercas, casa: paredoes, mangueira: mangas, jacaranda: jacas, moita: moitas, pedra: pedras, vaca: vacas, cupim: cupins, feno: fenos, tronco: troncos, galho: galhos, rampa: rampas }, DA_BEIRA = [];
  const uOutro = { value: mata }, uMistura = { value: 0 }, CHEIA = { mangueira: 112, jacaranda: 64, casa: 40, moita: 48, vaca: 24 };
  const LUG = !tema.lugares ? null : tema.lugares.map((l, k) => {
    const o = Object.assign({ depois: [], longe: 1 }, tema, l, { cacos: Object.assign({}, tema.cacos, l.cacos) }), [chaoDele, pertoDele] = baixado[baixado.length - 1][k], cor = (c) => new THREE.Color(c); if (!l.neblina) o.neblina = [tema.neblina, VISAO + 12];
    o.chaoT = chaoDele || grama; o.chaoT.wrapS = o.chaoT.wrapT = THREE.RepeatWrapping; o.chaoT.anisotropy = grama.anisotropy; o.pertoT = pertoDele || mata; o.pertoT.wrapS = THREE.RepeatWrapping; o.pertoT.repeat.x = -1; o.pertoT.offset.x = 1; renderer.initTexture(o.chaoT); renderer.initTexture(o.pertoT);   // as imagens já vão para a placa de vídeo: a troca não engasga
    o.molha = [cor(o.poca), cor(o.marca)]; o.caiC = cor(l.cai || tema.cai.cor);   // as cores da poça, da marca do pneu e do que cai do céu
    o.cores = new THREE.Matrix3().fromArray([].concat(...o.pista)); o.ar = { bruma: cor(o.bruma), ceu: cor(o.luz[0]), solo: cor(o.luz[1]), sol: cor(o.sol[0]), pe: cor(o.pe) };
    for (const peca in PECAS) { const base = PECAS[peca], g = l.sufixo && G[peca + '@' + l.sufixo]; if (!base) continue; if (!k) { base.userData.peca = peca; base.userData.desenho = ''; base.userData.dono = new Uint8Array(base.instanceMatrix.count); DA_BEIRA.push(base); } if (!g) continue;
      const m = varios(g, Math.max(base.instanceMatrix.count, l.mata || l.bichos ? CHEIA[peca] || 0 : 0), { sombra: base.castShadow && !l.semSombra, recebe: base.receiveShadow }); Object.assign(m.userData, { peca, desenho: l.sufixo, dono: new Uint8Array(m.instanceMatrix.count) }); (base.userData.outras = base.userData.outras || [])[k] = m; TODOS.push(m); DA_BEIRA.push(m); }
    return o;
  });
  // o fundo de perto dos dois lugares na mesma camada: nenhum desenho a mais. Cada cor entra na conta com o peso da transparência dela: onde a imagem é transparente, a cor guardada ali não vale nada
  if (LUG) perto.material.onBeforeCompile = (s) => { s.uniforms.uOutro = uOutro; s.uniforms.uMistura = uMistura; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uOutro; uniform float uMistura;').replace('#include <map_fragment>', 'vec4 deCa = texture2D(map, vMapUv), deLa = texture2D(uOutro, vMapUv); float cheio = mix(deCa.a, deLa.a, uMistura); diffuseColor *= vec4(mix(deCa.rgb * deCa.a, deLa.rgb * deLa.a, uMistura) / max(cheio, .001), cheio);'); };
  // o que o lugar põe uma vez só (marcos, em temas.js): a porteira e o cata-vento da roça (RN-128). Fora do pacote, a peça não existe para o jogo
  const MARCOS = [], EIXO = new THREE.Vector3(0, 0, 1); if (LUG) LUG.forEach((o, k) => { for (const a of o.marcos || []) { const g = G[a.peca + '@' + o.sufixo]; if (!g) continue; const m = varios(g, 1, { sombra: false }); Object.assign(m.userData, { peca: a.peca, desenho: o.sufixo, dono: new Uint8Array(1) }); TODOS.push(m); DA_BEIRA.push(m); MARCOS.push(Object.assign({ m, k }, a)); } });
  /** A volta de um marco que fica ao lado da pista: ali não se planta árvore, nem casa, nem bicho. */
  const noMarco = (x, s) => MARCOS.some((a) => a.lado && a.lado * x > 0 && em.length >= a.k && Math.abs(s - em[a.k - 1] - a.em) < 7);
  // CASAS: como a peça grande da beira (o paredão, o milharal, a barraca) se espalha, se o lugar não diz outra coisa. falta: a chance de um vão; fora: metros da beira da pista, mais até "largo"; tam e alto: [menor, quanto varia]; desce: metros para dentro do chão; pula: um vão certo a cada tantas
  const CASAS = { falta: 0.3, fora: 10.5, largo: 5, tam: [0.9, 0.4], alto: [0.75, 0.6], desce: 0.5 };
  let em = [], par = -1, passadas = 0, mistura = 0, fator = 1, ondeEla = tema, ultima = 0;
  /** O lugar (o número dele) de quem está a s metros do começo. */
  const lugarDe = (s) => { let k = 0; while (k < em.length && em[k] <= s) k++; return k; };
  /** A malha com que a peça é desenhada no lugar "aqui", a s metros do começo: a do lugar, se o pacote trouxe; null se o lugar deixou a peça para depois e ainda é cedo. */
  const doLugar = (m, s) => { const v = aqui && m.userData.outras && m.userData.outras[aqui]; return !v ? m : LUG[aqui].depois.indexOf(m.userData.peca) >= 0 && s < em[aqui - 1] + TARDE ? null : v; };
  /** Um quadro dos lugares: onde estão as fronteiras, que dois lugares estão no chão e quanto do ar já é do segundo. */
  function trocarDeLugar(d, aj) {
    em = fronteiras(tema.lugares, d, aj); ultima = d.dist; ondeEla = LUG[lugarDe(d.dist)]; passadas = 0; while (passadas < em.length && em[passadas] <= d.dist - ATRAS) passadas++;
    const tem = passadas < em.length, A = LUG[passadas], B = tem ? LUG[passadas + 1] : A, falta = tem ? em[passadas] - d.dist : 1e3, m = mistura = tem ? macio((ANTES - falta) / (ANTES + PASSOU)) : 0, entre = (a, b) => a + (b - a) * m;
    if (par !== passadas * 2 + tem) { par = passadas * 2 + tem; chao.material.map = A.chaoT; uChao2.value = B.chaoT; uCorA.value.copy(A.cores); uCorB.value.copy(B.cores); uFaixa.value.set(A.faixa || 0, B.faixa || 0); perto.material.map = A.pertoT; uOutro.value = B.pertoT; }
    uTroca.value.x = tem ? -falta - d.dist % P : -1e3; uMistura.value = m; fator = entre(A.curva, B.curva);
    scene.fog.color.copy(A.ar.bruma).lerp(B.ar.bruma, m); scene.fog.near = entre(A.neblina[0], B.neblina[0]); scene.fog.far = entre(A.neblina[1], B.neblina[1]) * (c.leve ? 0.6 : 1);
    doCeu.color.copy(A.ar.ceu).lerp(B.ar.ceu, m); doCeu.groundColor.copy(A.ar.solo).lerp(B.ar.solo, m); doCeu.intensity = entre(A.luz[2], B.luz[2]); sol.color.copy(A.ar.sol).lerp(B.ar.sol, m); sol.intensity = entre(A.sol[1], B.sol[1]); pes.material.color.copy(A.ar.pe).lerp(B.ar.pe, m); vida.cai(tinta.copy(A.caiC).lerp(B.caiC, m));
    longe.material.opacity = entre(A.longe, B.longe); longe.visible = longe.material.opacity > 0.004;
  }

  // ---------- a menina: eu e, no jogo de dois, o outro, com as mesmas peças e roupa de outra cor ----------
  function criarMenina(outro) {
  const boneco = new THREE.Group(), corpo = new THREE.Group(); ladeira.add(boneco); boneco.add(corpo);
  const matMenina = tema.pintada ? roupa(THREE, corMenina, relevoMenina) : new THREE.MeshLambertMaterial({ vertexColors: true });
  if (!tema.pintada) matMenina.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'float beira = pow(1. - max(dot(normalize(vViewPosition), normal), 0.), 3.); outgoingLight += diffuseColor.rgb * beira * ' + V3(tema.beira) + ';\n#include <opaque_fragment>'); };   // contorno de luz do fim de tarde
  if (outro) outraRoupa(matMenina);
  const O = {}, ossos = G.menina.userData.ossos.map((b) => { const o = new THREE.Bone(); O[b.nome] = o; return o; });
  G.menina.userData.ossos.forEach((b, i) => { const pai = G.menina.userData.ossos[b.pai]; ossos[i].position.set(...b.em.map((v, j) => v - (pai ? pai.em[j] : 0))); if (pai) ossos[b.pai].add(ossos[i]); });
  const menina = new THREE.SkinnedMesh(G.menina, matMenina); menina.add(ossos[0]); menina.updateMatrixWorld(true); menina.bind(new THREE.Skeleton(ossos)); menina.castShadow = menina.receiveShadow = true; menina.frustumCulled = false;
  corpo.add(menina); const papelao = emPe ? null : new THREE.Mesh(G.papelao, mat); if (papelao) { papelao.castShadow = papelao.receiveShadow = true; corpo.add(papelao); } const esquiar = tema.esqui ? poseDeEsqui(O, G.menina.userData.ossos) : tema.rua ? poseDeSkate(O, G.menina.userData.ossos, THREE) : tema.bici ? poseDeBicicleta(O, G.menina.userData.ossos, THREE) : null; if (tema.bici) matMenina.alphaTest = 0.4;   // na bicicleta, o vão entre os raios das rodas é transparência do desenho
  const sombra = new THREE.Mesh(new THREE.PlaneGeometry(tema.bici ? 1.15 : 1.7, tema.bici ? 2.5 : 2.1), pes.material.clone()); sombra.material.opacity = tema.sombra; sombra.material.polygonOffset = false; sombra.renderOrder = -0.5; sombra.rotation.x = -Math.PI / 2; boneco.add(sombra);
  const mola = { x: 0, vx: 0, z: 0, vz: 0 };
  const S = { curva: 0, baixo: 0, ar: 0, tonto: 0 }, chega = (k, alvo, dt, tempo) => { S[k] += (alvo - S[k]) * (1 - Math.exp(-dt / tempo)); };
  const gira = (nome, x, y, z) => O[nome].rotation.set(x, y, z);
  /** Cada pose é um pouco de cada coisa ao mesmo tempo: curva (-1 a 1), agachada, no ar e tonta (0 a 1). */
  function posar(d, aj, dt, tomba) {
    const t = d.t, treme = Math.min(1, d.vel / 14) * (1 - S.ar) * 0.02 * Math.sin(t * 31), c1 = S.curva, dirE = Math.max(0, -c1), dirD = Math.max(0, c1), b = S.baixo, a = S.ar, w = S.tonto, bal = Math.sin(t * 22) * w;
    if (esquiar) esquiar(S, t, d.vel, tomba, d); else {
    gira('quadril', 0, 0, 0); gira('barriga', 0.1 - 0.62 * b - 0.12 * a + treme, -c1 * 0.18, -c1 * 0.2 + bal * 0.2); gira('peito', 0.05 - 0.6 * b + 0.12 * a, -c1 * 0.16, -c1 * 0.2 + bal * 0.2); gira('cabeca', -0.04 + 0.5 * b + 0.12 * a, c1 * 0.1, c1 * 0.26 - bal * 0.3);
    // braço de dentro da curva procura o chão; o de fora abre; no ar, os dois sobem; tonta, sacodem
    const sacode = Math.sin(t * 19) * 0.5 * w, alto = 1.95 * a + 1.1 * w;
    gira('bracoE', 0.95 * b - 0.35 * (1 - b) * (1 - a), 0, 0.42 * (1 - a) * (1 - w) - alto - sacode - dirD * 1.05 * (1 - a) - dirE * 0.3); gira('bracoD', 0.95 * b - 0.35 * (1 - b) * (1 - a), 0, -0.42 * (1 - a) * (1 - w) + alto - sacode + dirE * 1.05 * (1 - a) + dirD * 0.3);
    gira('maoE', 0.3 * b, 0, 0.25 * a + 0.15 * Math.sin(t * 9) * a - 0.15); gira('maoD', 0.3 * b, 0, -0.25 * a + 0.15 * Math.sin(t * 9 + 1) * a + 0.15);
    }
    const u = (d.t - d.jogouEm) / 0.42; if (u >= 0 && u < 1 && !tema.bici) {               // arremesso: o braço sobe para trás e vem por cima, com o corpo junto
      const s = d.jogouLado, arma = macio(u / 0.25), solta = macio((u - 0.25) / 0.3), volta = 1 - macio((u - 0.62) / 0.38); O[s > 0 ? 'bracoD' : 'bracoE'].rotation.set((0.55 * arma - 2.1 * solta) * volta, 0, s * 2.25 * arma * volta); O[s > 0 ? 'maoD' : 'maoE'].rotation.set((0.9 * arma - 0.9 * solta) * volta, 0, 0); O.peito.rotation.y += s * (-0.5 * arma + 0.95 * solta) * volta;
    }
    const p1 = 0.05 * Math.sin(t * 13) * (1 - a); if (!esquiar) { gira('coxaE', -0.16 * b + 0.3 * a + p1 * 0.4 + dirE * 0.08, 0.06, 0); gira('coxaD', -0.16 * b + 0.3 * a - p1 * 0.4 + dirD * 0.08, -0.06, 0); gira('canelaE', 0.18 * b - 0.35 * a - p1, 0, 0); gira('canelaD', 0.18 * b - 0.35 * a + p1, 0, 0); }
    // rabo de cavalo: uma mola que fica para trás quando ela vira, sobe quando ela cai
    const px = 0.25 + Math.min(1, d.vel / 16) * 0.28 + (d.noAr ? -d.vy * 0.14 : 0) + (tema.bici ? 0 : 0.5 * b), pz = -d.vx / aj.lateral * 0.7, n = Math.max(1, Math.ceil(dt / 0.012)), h = dt / n;
    for (let i = 0; i < n; i++) { mola.vx += ((px - mola.x) * 150 - mola.vx * 9) * h; mola.vz += ((pz - mola.z) * 130 - mola.vz * 7) * h; mola.x += mola.vx * h; mola.z += mola.vz * h; }
    const lim = (v) => Math.max(-0.95, Math.min(1.1, v)); gira('rabo1', -lim(mola.x) * 0.75, 0, lim(mola.z) * 0.8); gira('rabo2', -lim(mola.x) * 0.6 + 0.08 * Math.sin(t * 8), 0, lim(mola.z) * 0.8);
  }
  /** Um quadro: d é a descida (a minha) ou o que se sabe do outro. fazBola: na neve, depois de jogar no jogo de dois, ela se abaixa e faz a próxima. */
  function animar(d, aj, dir, dt, fazBola) {
    const tonta = d.t < d.livreAte && d.batidas ? Math.min(1, d.livreAte - d.t) : 0, jogou = d.t - d.jogouEm, abaixa = d.agachado || (fazBola && jogou > 0.5 && jogou < 1.05 && !d.noAr);
    chega('curva', Math.max(-1, Math.min(1, d.vx / aj.lateral * 0.7 + dir * 0.4)), dt, 0.07); chega('baixo', abaixa ? 1 : 0, dt, 0.06); chega('ar', d.noAr && !d.agachado ? 1 : 0, dt, d.noAr ? 0.07 : 0.1); chega('tonto', tonta, dt, 0.05);
    const curva = d.vx / aj.lateral, k = d.t - (d.levouEm === undefined ? -9 : d.levouEm), levou = k >= 0 && k < 1 ? k : 0, cai = Math.min(1, Math.sin(levou * Math.PI) * 1.6);   // quem leva: na neve tomba de lado e levanta; no papelão roda como pião
    const tomba = -curva * (tema.esqui ? 0.34 : tema.rua ? 0.13 : tema.bici ? 0.26 : 0.2) + Math.sin(d.t * 28) * (tema.bici ? 0.1 : 0.16) * tonta + (tema.rua || tema.bici ? Math.sin(levou * 30) * 0.2 * cai : 0); posar(d, aj, dt, tomba);   // na rua, quem leva o balão bambeia no skate; na trilha, quem leva a bola de lama bambeia na bicicleta
    boneco.position.set(d.x, d.y + (tema.bici ? 0.004 : 0.03), 0); sombra.position.set(0, 0.02 - (d.noAr ? d.y : 0), -0.05); sombra.scale.setScalar(1 - Math.min(0.5, d.y * 0.18));
    corpo.rotation.set(d.noAr ? Math.max(-0.3, Math.min(0.35, d.vy * 0.07)) : d.y > 0.02 ? 0.29 : 0, -curva * 0.4 + (emPe ? 0 : macio(levou) * TAU * 2), tomba + (tema.esqui ? cai * 1.35 : 0)); corpo.position.y = Math.abs(Math.sin(tomba)) * (tema.esqui ? 0.04 : tema.rua ? 0.11 : tema.bici ? 0 : 0.4) + (tema.bici ? 0.003 : 0.012) * Math.sin(d.t * 23) * (d.noAr ? 0 : 1) + (tema.esqui ? cai * 0.16 : 0);
  }
  return { boneco, corpo, menina, papelao, O, animar };
  }
  const eu = criarMenina(false), { boneco, corpo, menina, papelao, O } = eu; let outro = null;
  /** O outro jogador. Muito atrás ele sai da tela, para não tapar a minha menina. */
  function desenharOutro(d, aj, dt) {
    const r = d.rival, z = r ? d.dist - r.dist : 99, ve = z > -VISAO && z < 2.2; if (ve && !outro) { outro = criarMenina(true); entortarTudo(); } if (!outro) return;
    outro.boneco.visible = ve; if (!ve) return; outro.animar(r, aj, 0, dt, !!tema.esqui); outro.boneco.position.z = z;
    poe(setas, r.x, r.y + 2.05 + 0.1 * Math.sin(d.t * 5) - 0.4 * !emPe, z, d.t * 2, 1 + Math.min(2.5, Math.max(0, -z) / 18));
  }

  // ---------- ciscos de grama e palha que voam ----------
  const gc = new THREE.BufferGeometry(); gc.setAttribute('position', new THREE.Float32BufferAttribute([-0.025, 0, 0, 0.025, 0, 0, 0, 0.17, 0.02], 3)); gc.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
  const ciscos = new THREE.InstancedMesh(tema.esqui ? new THREE.IcosahedronGeometry(vivo ? 0.026 : 0.05, 0) : gc, new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, ...(vivo && { emissive: '#8fa9cc' }) }), CISCOS); ciscos.frustumCulled = false; ladeira.add(ciscos); const voo = Array.from({ length: CISCOS }, () => ({ vida: 0, p: new THREE.Vector3(), v: new THREE.Vector3(), g: 0 })); let vez = 0, resto = 0, poeira = 0, soprou = 0;
  ciscos.setColorAt(0, tinta.set('#ffffff'));
  const sopra = (x, y, z, forca, cor) => { const i = vez++ % CISCOS, o = voo[i], r = () => Math.random() - 0.5; o.vida = 0.45 + Math.random() * 0.35; o.p.set(x + r() * 0.5, y, z + r() * 0.5); o.v.set(r() * 2.5 + forca, 1.4 + Math.random() * 2, 2 + Math.random() * 3); o.g = Math.random() * 6; ciscos.setColorAt(i, tinta.set(cor)); ciscos.instanceColor.needsUpdate = true; };
  const po = vivo ? polvilho(THREE, ladeira) : null; let noAr = false, batidas = 0;
  function voar(d, aj, dt) {
    if (po) po.atualizar(d, dt, Math.abs(d.vx) / aj.lateral, renderer.getPixelRatio() * renderer.domElement.clientHeight);
    const forca = Math.abs(d.vx) / aj.lateral; if (!d.noAr && forca > 0.35 && dt) { resto += forca * dt * (tema.esqui ? 90 : 38); while (resto > 1) { resto--; sopra(d.x + Math.sign(d.vx) * 0.35, 0.05, 0.4, -d.vx * 0.35, ondeEla.ciscos[Math.random() < 0.6 ? 0 : 1]); } }
    if (tema.bici && dt) { if (!d.noAr && d.vel > 2) { poeira += d.vel * dt * 1.5; while (poeira > 1) { poeira--; sopra(d.x, 0.04, 0.6, 0, ondeEla.ciscos[Math.random() < 0.7 ? 0 : 1]); soprou++; } } }   // a roda de trás levanta a terra vermelha
    if (noAr && !d.noAr) for (let i = 0; i < 18; i++) sopra(d.x + (i % 2 ? 0.5 : -0.5), 0.05, 0.2, (i % 2 ? 2 : -2), ondeEla.ciscos[i % 3 ? 0 : 1]);
    if (d.batidas > batidas) for (let i = 0; i < 30; i++) sopra(d.x, 0.5, -0.5, 0, ondeEla.ciscos[i % 3 ? 2 : 0]); noAr = d.noAr; batidas = d.batidas;
    voo.forEach((o, i) => { if (o.vida > 0) { o.vida -= dt; o.v.y -= 7 * dt; o.p.addScaledVector(o.v, dt); if (o.p.y < 0.02) { o.p.y = 0.02; o.v.set(0, 0, d.vel); } o.g += dt * 9; ciscos.setMatrixAt(i, M.makeRotationFromEuler(giroC.set(o.g, o.g * 0.7, o.g * 0.4)).setPosition(o.p)); } else ciscos.setMatrixAt(i, M2.makeScale(0, 0, 0)); }); ciscos.instanceMatrix.needsUpdate = true;
  }
  const giroC = new THREE.Euler();

  // ---------- o que ela joga, e os cacos do que quebra ----------
  function bola() {                                                       // bola de neve; ou tomate: gomos, umbigo e folhinhas em cima
    if (tema.esqui) { const g = new THREE.IcosahedronGeometry(0.17, 1), q = g.attributes.position; g.setAttribute('color', new THREE.Float32BufferAttribute(new Array(q.count * 3).fill(1), 3)); return g; }
    if (tema.bici) { const g = new THREE.IcosahedronGeometry(0.17, 2), q = g.attributes.position, c = []; for (let i = 0; i < q.count; i++) { const x = q.getX(i), y = q.getY(i), z = q.getZ(i), k = 1 + 0.09 * Math.sin(x * 31 + y * 17) * Math.cos(z * 23 - y * 11), b = 0.8 + 0.5 * (k - 1) / 0.09 * 0.3 + 0.25 * y / 0.17; q.setXYZ(i, x * k, y * k * 0.92, z * k); c.push(0.3 * b, 0.17 * b, 0.08 * b); } g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.computeVertexNormals(); return g; }   // bola de lama: marrom e meio torta
    if (tema.rua) { const g = new THREE.IcosahedronGeometry(0.17, 2), q = g.attributes.position, c = []; for (let i = 0; i < q.count; i++) { const y = q.getY(i) / 0.17; q.setXYZ(i, q.getX(i) * (1 - 0.12 * y), q.getY(i) * 1.12 + (y > 0.93 ? 0.03 : 0), q.getZ(i) * (1 - 0.12 * y)); const b = 0.75 + 0.35 * y; c.push(y > 0.93 ? 0.9 : 0.1 * b, y > 0.93 ? 0.9 : 0.42 * b, 1.1 * b); } g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.computeVertexNormals(); return g; }   // balão d'água, com o nó em cima
    const pos = [], cor = [], idx = [], N = 12, A = 8; for (let j = 0; j <= A; j++) for (let i = 0; i <= N; i++) { const a = i / N * TAU, b = j / A * Math.PI, r = 0.17 * (1 + 0.05 * Math.cos(a * 5) * Math.sin(b)), v = 0.8 + 0.3 * Math.cos(b); pos.push(Math.cos(a) * Math.sin(b) * r, Math.cos(b) * r * 0.86, Math.sin(a) * Math.sin(b) * r); cor.push(0.85 * v, 0.06 * v, 0.03 * v); if (i && j) { const n = N + 1, q = j * n + i; idx.push(q - n - 1, q - n, q, q - n - 1, q, q - 1); } }
    for (let i = 0; i < 5; i++) { const a = i / 5 * TAU, k = pos.length / 3; pos.push(0, 0.15, 0, Math.cos(a - 0.3) * 0.07, 0.165, Math.sin(a - 0.3) * 0.07, Math.cos(a) * 0.16, 0.13, Math.sin(a) * 0.16, Math.cos(a + 0.3) * 0.07, 0.165, Math.sin(a + 0.3) * 0.07); for (let j = 0; j < 4; j++) cor.push(0.12, 0.36, 0.04); idx.push(k, k + 2, k + 1, k, k + 3, k + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cor, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  const CACOS = 60, tomates = varios(bola(), 5, { recebe: false, material: new THREE.MeshLambertMaterial({ vertexColors: true, emissive: tema.brilho || (tema.esqui ? '#5a7ba8' : tema.bici ? '#2a1508' : '#7a1408'), fog: false }) }), cacos = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.16, 0), new THREE.MeshLambertMaterial(), CACOS), pedacos = []; cacos.frustumCulled = false; cacos.setColorAt(0, tinta.set('#fff')); ladeira.add(cacos); TODOS.push(tomates);
  let quebras = 0, levadas = 0;
  function quebrar(d, q) {
    const reto = !q.xs.length, n = reto ? 34 : 16 * q.xs.length, r = () => Math.random() - 0.5, dali = LUG ? LUG[lugarDe(q.z)] : tema; if (q.z < d.dist) return;
    for (let i = 0; i < n; i++) { const x = reto ? r() * largura : q.xs[i % q.xs.length] + r() * 0.9, perto = Math.max(0, 1 - Math.abs(x - q.x) / 5); pedacos.push({ p: new THREE.Vector3(x, (q.tipo === 'galho' ? 1.2 : 0.2) + Math.random() * 0.8, d.dist - q.z + r() * 0.6), v: new THREE.Vector3((x - q.x) * 1.6 + r() * 3, 2 + Math.random() * 3.5 * (0.4 + perto), -d.vel * 0.55 + r() * 4), g: Math.random() * 6, e: 0.5 + Math.random() * 0.9, cor: dali.cacos[q.tipo][i % 3], vida: 1.1 }); }
    while (pedacos.length > CACOS) pedacos.shift(); for (let i = 0; i < 20; i++) sopra(q.x, q.y + 0.2, d.dist - q.z + 0.4, 0, dali.respingo[i % 4 ? 0 : 1]);
  }
  function arremessos(d, dt) {
    for (const q of d.tiros) { const k = Math.min(1, (d.t - q.t) / q.dura); poe(tomates, q.xDe + (q.x - q.xDe) * k, q.yDe + (q.y - q.yDe) * k + Math.sin(k * Math.PI) * 0.9, -0.3 + (d.dist - q.z + 1.1) * k, d.t * 14, 1.6); }
    if (d.duelo) for (const v of d.duelo.vindos) { const r = d.rival, k = Math.max(0, Math.min(1, (d.t - v.de) / Math.max(0.1, v.em - v.de))), xDe = r ? r.x : v.x, zDe = r ? Math.min(4, d.dist - r.dist) : -8; poe(tomates, xDe + (v.x - xDe) * k, 1.1 + Math.sin(k * Math.PI) * 1.1 - 0.2 * k, zDe * (1 - k), d.t * 14, 2); }   // a bola que o outro jogou em mim
    if (d.duelo && d.duelo.levadas > levadas) { levadas = d.duelo.levadas; for (let i = 0; i < 26; i++) sopra(d.x, 0.9, -0.4, 0, ondeEla.respingo[i % 4 ? 0 : 1]); } if (!d.duelo || !d.duelo.levadas) levadas = 0;
    for (; quebras < d.quebras.length; quebras++) quebrar(d, d.quebras[quebras]); if (!d.quebras.length) quebras = 0;
    for (let i = pedacos.length; i--;) { const o = pedacos[i]; o.vida -= dt; if (o.vida <= 0) { pedacos.splice(i, 1); continue; } o.v.y -= 11 * dt; o.p.addScaledVector(o.v, dt); o.p.z += d.vel * dt; if (o.p.y < 0.08) { o.p.y = 0.08; o.v.set(o.v.x * 0.5, Math.abs(o.v.y) * 0.35, o.v.z * 0.4); } o.g += dt * 8; }
    cacos.count = pedacos.length; pedacos.forEach((o, i) => { cacos.setMatrixAt(i, M.compose(o.p, Q.setFromEuler(giroC.set(o.g, o.g * 0.6, 0)), v2.setScalar(o.e * Math.min(1, o.vida * 3)))); cacos.setColorAt(i, tinta.set(o.cor)); }); cacos.instanceMatrix.needsUpdate = cacos.instanceColor.needsUpdate = true;
  }

  // ---------- a curva: cada material pendurado na ladeira empurra os pontos para o lado, do lugar da menina para a frente (RN-148 e 149) ----------
  const uCurva = { value: 0 }, uPerto = { value: 5 }, semJeito = [], tortos = new WeakSet(), EMPURRA = 'float alem = max(0.0, -mvPosition.z - uPerto); mvPosition.x += uCurva * alem * alem; gl_Position = projectionMatrix * mvPosition;'; let forcada = null, vezes = 0;
  function entortar(m) {
    if (tortos.has(m)) return; tortos.add(m);   // a marca fica fora do material: a cópia de um material leva o userData, mas não leva a curva
    const antes = m.onBeforeCompile, tinha = Object.prototype.hasOwnProperty.call(m, 'customProgramCacheKey') ? m.customProgramCacheKey : null, marca = 'torto|' + (tinha ? tinha.call(m) : antes ? antes.toString() : '');
    m.onBeforeCompile = function (sh, r) {
      if (antes) antes.call(this, sh, r); sh.uniforms.uCurva = uCurva; sh.uniforms.uPerto = uPerto; const v = sh.vertexShader;
      let n = v.replace('#include <project_vertex>', '#include <project_vertex>\n' + EMPURRA); if (n === v) n = v.replace(/gl_Position\s*=\s*projectionMatrix\s*\*\s*(\w+)\s*;/, (t, a) => EMPURRA.split('mvPosition').join(a));   // material escrito à mão
      if (n === v) { semJeito.push(m.type); return; } sh.vertexShader = 'uniform float uCurva; uniform float uPerto;\n' + n;
    };
    m.customProgramCacheKey = () => marca; m.needsUpdate = true;
  }
  const pecas = (f) => ladeira.traverse((o) => { if (o.material) for (const m of [].concat(o.material)) f(m, o); });
  const entortarTudo = () => pecas((m, o) => { entortar(m); o.frustumCulled = false; });   // a peça entortada pode estar na tela com o lugar reto fora dela
  /** Para os testes: o que está pendurado na ladeira e não entorta. Olha o programa com que a peça é desenhada de verdade (não só a marca) e a aresta mais comprida na descida:
      a curva só move os pontos, e a aresta entre dois pontos continua reta. RETA = quanto o meio de uma aresta pode ficar longe da curva (m). */
  const RETA = 0.1, semCurva = () => {
    const l = semJeito.slice(), I = new THREE.Matrix4(), M = new THREE.Matrix4(), volta = new THREE.Matrix4().copy(ladeira.matrixWorld).invert(), nome = (o, m) => o.type + ' ' + (o.geometry ? o.geometry.type : '') + ' ' + m.type;
    pecas((m, o) => { const prog = renderer.properties.get(m).currentProgram; if (!tortos.has(m) || (prog && !prog.getUniforms().map.uCurva)) l.push('sem curva: ' + nome(o, m)); });
    ladeira.traverse((o) => {
      if (!o.isMesh || o.isSkinnedMesh || !o.geometry.attributes.position) return; const at = o.geometry.attributes.position, ix = o.geometry.index, n = ix ? ix.count : at.count; let pior = 0;
      for (let i = 0, vezes = o.isInstancedMesh ? o.count : 1; i < vezes; i++) {
        M.multiplyMatrices(volta, o.matrixWorld); if (o.isInstancedMesh) { o.getMatrixAt(i, I); M.multiply(I); } const e = M.elements;
        for (let t = 0; t + 2 < n; t += 3) for (let k = 0; k < 3; k++) { const a = ix ? ix.getX(t + k) : t + k, b = ix ? ix.getX(t + (k + 1) % 3) : t + (k + 1) % 3; const za = Math.min(0, e[2] * at.getX(a) + e[6] * at.getY(a) + e[10] * at.getZ(a) + e[14]), zb = Math.min(0, e[2] * at.getX(b) + e[6] * at.getY(b) + e[10] * at.getZ(b) + e[14]); pior = Math.max(pior, Math.abs(za - zb)); }   // só o pedaço da menina para a frente: para trás nada entorta
      }
      if (CURVA * fator * pior * pior / 4 > RETA) l.push('reta por ' + pior.toFixed(0) + ' m: ' + nome(o, [].concat(o.material)[0]));
    });
    return l;
  };

  // ---------- cada quadro ----------
  let nivel = 1, ralo = false, aspecto = 0, camX = 0, camY = 0, atras = -Infinity, tempo = 0;
  const olho = new THREE.Vector3(), alvo = new THREE.Vector3();
  const nitidez = (n) => { nivel = Math.max(0, Math.min(NITIDEZ.length - 1, n)); renderer.setPixelRatio(Math.min(devicePixelRatio || 1, NITIDEZ[nivel])); sol.castShadow = nivel < 2 && !c.leve; capim.instanceCount = nivel > 3 ? 0 : nivel < 2 && !c.leve ? TOUCEIRAS : TOUCEIRAS / 2; ralo = nivel > 3; altas.visible = !ralo; vida.nivel(ralo); if (filme) { const fino = nivel < 3 && !c.leve && filme.pode; filme.ligar(fino); uso.uFino.value = fino ? 1 : 0; scene.environment = fino ? luzDoCeu.texture : null; doCeu.intensity = tema.luz[2] * (fino ? 1 : 1.9); } };
  nitidez(1);

  function atualizar(d, aj, dir, dt) {
    if (largura !== aj.largura) terreno(aj.largura);
    if (LUG) trocarDeLugar(d, aj);
    if (vezes++ % 90 === 0) entortarTudo(); uCurva.value = CURVA * fator * (forcada === null ? curvaEm(d.dist) : forcada);   // peça nova (o outro jogador, por exemplo) entra na curva em até 90 quadros
    const L = aj.largura / 2, ex = aj.largura / 10; tempo += dt; uso.uDist.value = d.dist; uso.uLarg.value = aj.largura; uso.uTempo.value = tempo; chao.position.z = d.dist % P;
    for (const m of TODOS) { m.count = 0; m.userData.perto = 0; } atras = -Infinity; aqui = 0;
    // beira da pista: cerca, árvores, moitas e pedras, sempre as mesmas em cada trecho
    for (let i = Math.floor((d.dist - 5) / LANCE); i * LANCE - d.dist < (ralo ? 30 : vivo ? 60 : 72); i++) for (const l of [-1, 1]) { const s = i * LANCE, x = l * (L + 1.55 + 0.05 * Math.sin(i * 2.1)); if (LUG) aqui = lugarDe(s); poe(doLugar(cercas, s), x, altura(x, s, aj.largura) - 0.03, d.dist - s, l > 0 ? 0 : Math.PI, 1, 0.94 + 0.1 * sorteio(i, l + 3)); }
    if (paredoes) for (let i = Math.floor((d.dist - 14) / 13); i * 13 - d.dist < (ralo ? 45 : VISAO); i++) for (const l of [-1, 1]) {
      const s = i * 13 + sorteio(i, l + 51) * 4; if (LUG) { aqui = lugarDe(s); if (LUG[aqui].mata) continue; } const jeito = (LUG && LUG[aqui].casas) || CASAS; if (sorteio(i, l + 50) < jeito.falta || (jeito.pula && (i + (l > 0 ? 1 : 0)) % jeito.pula === 0)) continue;
      const x = l * (L + jeito.fora + sorteio(i, l + 52) * jeito.largo); if (noMarco(x, s)) continue; poe(doLugar(paredoes, s), x, altura(x, s, aj.largura) - jeito.desce, d.dist - s, l > 0 ? -Math.PI / 2 : Math.PI / 2, jeito.tam[0] + jeito.tam[1] * sorteio(i, l + 53), jeito.alto[0] + jeito.alto[1] * sorteio(i, l + 54), 1); }
    // a mata fechada (o lugar que diz "mata"): o fundo de mata dos dois lados, atrás das árvores, quase sem vão (RN-124 e RN-127)
    if (LUG && paredoes) for (let k = lugarDe(d.dist - 14); k <= lugarDe(d.dist + VISAO); k++) { const selva = LUG[k].mata; if (!selva) continue; aqui = k;
      for (let i = Math.floor((d.dist - 14) / selva.cortina); i * selva.cortina - d.dist < Math.min(selva.ate, ralo ? 60 : VISAO); i++) for (const l of [-1, 1]) { const s = i * selva.cortina + sorteio(i, l + 61) * 0.8; if (lugarDe(s) !== k || (k && s < em[k - 1] + COBRE) || sorteio(i, l + 60) < selva.vao) continue; const x = l * (L + 18 + sorteio(i, l + 62) * 3); poe(doLugar(paredoes, s), x, altura(x, s, aj.largura) - 0.6, d.dist - s, l > 0 ? -Math.PI / 2 : Math.PI / 2, 1 + 0.08 * sorteio(i, l + 63), 0.95 + 0.35 * sorteio(i, l + 64), 1); } }
    for (let i = Math.floor((d.dist - 6) / 5.5); i * 5.5 - d.dist < (ralo ? 45 : VISAO); i++) {
      const s = i * 5.5 + sorteio(i, 1) * 3, z = d.dist - s, longeDoCabo = (x) => (lift ? foraDoCabo(x, aj.largura) : x), l = sorteio(i, 2) < 0.5 ? -1 : 1, q = sorteio(i, 3), planta = (m0, x, e, sm) => { const m = doLugar(m0, s); if (!m || (m0 !== moitas && noMarco(x, s))) return; const y = altura(x, s, aj.largura); poe(m, x, y - 0.05, z, sorteio(i, 4) * TAU, e); if (sm) poe(pes, x + sm * 0.12, y + 0.06, z, 0, sm, 1, sm * 0.8); };
      if (LUG) aqui = lugarDe(s); const selva = LUG && LUG[aqui].mata;
      if (selva) { if (-z > selva.ate) continue; const fina = doLugar(jacas, s) || mangas, n = ralo ? selva.arvores / 2 : selva.arvores;   // árvores dos dois lados, bem juntas; samambaias nas duas beiras; pedra com musgo e tucano de vez em quando
        if (q < 0.5) planta(mangas, l * (L + 5.6 + sorteio(i, 5) * 9), 0.8 + sorteio(i, 6) * 0.4, 5.6); else if (q < 0.68) planta(fina, l * (L + 5.4 + sorteio(i, 5) * 6), 0.8 + sorteio(i, 6) * 0.35, 4.6);
        for (let k = 0; k < n; k++) if (sorteio(i, 20 + k) < selva.cheia) planta(k % 2 ? fina : mangas, (k < n / 2 ? -1 : 1) * (L + 5 + sorteio(i, 24 + k) * 12), 0.7 + sorteio(i, 28 + k) * 0.55, 0);
        planta(moitas, -l * (L + 2.3 + sorteio(i, 7) * 3.5), 0.8 + sorteio(i, 8) * 0.6, 1.8); planta(moitas, l * (L + 2.3 + sorteio(i, 14) * 3.5), 0.8 + sorteio(i, 15) * 0.6, 1.8);
        if (sorteio(i, 9) < 0.3) planta(pedras, l * (L + 2.6 + sorteio(i, 10) * 3), 0.7 + sorteio(i, 11) * 0.5, 1.6); if (i % 5 === 2 || i % 11 === 4) planta(vacas, -l * (L + 3.4 + sorteio(i, 12) * 2.5), 0.95 + sorteio(i, 13) * 0.15, 1.2); continue; }
      if (rua) { const cal = (m, x, e, sm) => { poe(m, x, altura(x, s, aj.largura) - 0.02, z, sorteio(i, 4) * TAU, e); if (sm) poe(pes, x + sm * 0.1, altura(x, s, aj.largura) + 0.05, z, 0, sm, 1, sm * 0.8); };   // a calçada: ipê, coqueiro, vaso, hidrante e o caramelo
        if (q < 0.34) cal(mangas, l * (L + 2.9), 0.85 + sorteio(i, 6) * 0.3, 3.2); else if (q < 0.5) cal(jacas, l * (L + 3), 0.9 + sorteio(i, 6) * 0.35, 1.6); cal(moitas, -l * (L + 2.6 + sorteio(i, 7) * 0.6), 0.8 + sorteio(i, 8) * 0.4, 1.2); if (sorteio(i, 9) < 0.22) cal(pedras, l * (L + 2.3), 1, 0.9); if (i % 7 === 3) cal(vacas, -l * (L + 2.2), 1, 1.4); continue; }
      const pinho = vivo && z < -27 ? jacas : mangas;                      // de longe, o pinheiro leve
      if (q < 0.5) planta(pinho, longeDoCabo(l * (L + 5.6 + sorteio(i, 5) * 9)), 0.8 + sorteio(i, 6) * 0.45, 5.6); else if (q < 0.68) planta(vivo ? pinho : jacas, longeDoCabo(l * (L + 5.4 + sorteio(i, 5) * 6)), (vivo ? 0.55 : 0.85) + sorteio(i, 6) * 0.35, 4.6);
      if (vivo && !ralo) for (let k = 0; k < 4; k++) if (sorteio(i, 20 + k) < 0.78) planta(pinho, longeDoCabo((k < 2 ? -1 : 1) * (L + 6.5 + sorteio(i, 24 + k) * 17)), 0.7 + sorteio(i, 28 + k) * 0.7, 0);   // a mata fechada dos dois lados
      planta(moitas, -l * (L + 2.7 + sorteio(i, 7) * 5), 0.7 + sorteio(i, 8) * 0.7, 2.3); if (sorteio(i, 9) < 0.35) planta(pedras, l * (L + 2.4 + sorteio(i, 10) * 3), 0.6 + sorteio(i, 11) * 0.8, 1.3);
      const cadaTantos = LUG && LUG[aqui].bichos; if (cadaTantos ? i % cadaTantos === 0 : i % 5 === 2 || i % 11 === 4) planta(vacas, (cadaTantos && i % (2 * cadaTantos) ? 1 : -1) * (cadaTantos ? 1 : l) * (L + 5 + sorteio(i, 12) * 5), 0.95 + sorteio(i, 13) * 0.15, 2.6);
      if (tema.bici) { planta(moitas, l * (L + 2.3 + sorteio(i, 14) * 3.5), 0.6 + sorteio(i, 15) * 0.6, 1.8); if (sorteio(i, 16) < 0.3) planta(pedras, -l * (L + 3.2 + sorteio(i, 17) * 4), 0.7 + sorteio(i, 18) * 0.5, 1.3); }   // a chapada é mais cheia de perto: capim dourado e mandacaru dos dois lados
    }
    // os marcos do lugar: a porteira na entrada (cresce com a pista), o cata-vento e a roda dele, que gira sozinha
    for (const a of MARCOS) { if (a.k > em.length) continue; const s = em[a.k - 1] + a.em, z = d.dist - s, x = a.lado ? a.lado * (L + a.fora) : 0; if (z < -VISAO || z > 14) continue; aqui = a.k; poe(a.m, x, altura(x, s, aj.largura) + (a.alto || 0), z + (a.frente || 0), 0, a.lado ? 1 : ex, 1, 1); if (a.gira) { a.m.setMatrixAt(0, M.compose(v1, Q.setFromAxisAngle(EIXO, tempo * a.gira), v2)); } }
    // a pista
    if (!d.semObstaculos) for (let i = primeiraDesde(d, aj, d.dist - 45); ; i++) {
      const f = fileira(d, aj, i), z = d.dist - f.z; if (z < -VISAO) break; if (LUG) aqui = lugarDe(f.z);
      for (const s of f.estrelas) if (!s.pega && s.z > d.dist) poe(estrelas, s.x, s.y + 0.85 + 0.06 * Math.sin(d.t * 4 + s.z), d.dist - s.z, d.t * 2.6 + s.z);
      if (z > 1.2) continue;                                              // já passou: sumir, senão tapa a menina
      if (f.quebrado) continue;
      if (f.tipo === 'tronco') { poe(doLugar(troncos, f.z), 0, 0, z, 0, ex, 1, 1); poe(pes, 0, 0.05, z, 0, aj.largura * 1.15, 1, 1.5); }
      if (f.tipo === 'galho') { poe(doLugar(galhos, f.z), 0, 0, z, 0, ex, 1, 1); for (const l of [-1, 1]) poe(pes, l * 5.45 * ex, 0.05, z, 0, 1.5); }
      if (f.tipo === 'rampa') { poe(doLugar(rampas, f.z), f.passagem, 0, z); }
      f.itens.forEach((o, k) => { if (o.quebrado) return; atras = Math.max(atras, z); if (o.tipo === 'cone') { poe(doLugar(cupins, f.z), o.x, 0, z, sorteio(i, k) * TAU); poe(pes, o.x, 0.05, z, 0, 1.7); } else { poe(doLugar(fenos, f.z), o.x, 0, z, sorteio(i, k) < 0.5 ? 0 : Math.PI); poe(pes, o.x, 0.05, z, 0, 2.3, 1, 2.1); } });
    }
    aqui = 0; if (lift) lift.atualizar(d, aj.largura, tempo); if (rastro) rastro(d); if (molhado) molhado.atualizar(d, aj, { some: ralo || !!d.semPocas, corDe: (s) => LUG[lugarDe(s)].molha, aoEspirrar: (x, z) => { for (let i = 0; i < 16; i++) sopra(x, 0.08, z, 0, ondeEla.respingo[i % 4 ? 0 : 1]); } }); if (rua) rua.atualizar(d, aj.largura, tempo, ralo);
    desenharOutro(d, aj, dt); arremessos(d, dt); for (const m of TODOS) m.instanceMatrix.needsUpdate = true;
    if (filme) filme.velocidade(Math.min(1, d.vel / 22) * (d.noAr ? 1.25 : 1));
    // a menina
    if (d.duelo) d.levouEm = d.duelo.levouEm; eu.animar(d, aj, dir, dt, !!d.duelo && !!tema.esqui);
    voar(d, aj, dt);
    // câmera atrás e acima, seguindo o lado com um pouco de atraso; a abertura muda com a forma da tela
    if (camera.aspect !== aspecto) { aspecto = camera.aspect; camera.fov = Math.max(aspecto > 1 ? 60 : 46, Math.min(78, 2 * Math.atan(Math.tan(22.5 * Math.PI / 180) / aspecto) * 180 / Math.PI)); camera.updateProjectionMatrix(); }
    camY += (d.y * 0.6 - camY) * (1 - Math.exp(-dt / (d.y * 0.6 < camY ? 0.03 : 0.12))); camX += (d.x * 0.92 - camX) * (1 - Math.exp(-dt / 0.11));   // desce depressa com ela: no pouso os pés não saem da tela
    ladeira.updateMatrixWorld(); const deitado = aspecto > 1 ? 1 : 0, dist = aj.camera * (0.76 + 0.1 * deitado);
    camera.position.copy(ladeira.localToWorld(olho.set(camX, 0.95 + dist * 0.38 + camY, dist))); camera.lookAt(ladeira.localToWorld(alvo.set(camX * 0.94, 0.75 + 0.95 * deitado + camY, -aj.camera * 1.2))); camera.updateMatrixWorld(); uPerto.value = -p.set(camX, 0.8, 0).applyMatrix4(ladeira.matrixWorld).applyMatrix4(camera.matrixWorldInverse).z;

    const gira = camadas(camX, d.dist, tempo), chegou = Math.min(1, d.dist / 1000); for (const [o, a] of [[ceu, gira.altas], [altas, gira.altas], [baixas, gira.nuvens], [longe, gira.morros], [perto, gira.mata]]) { o.position.copy(camera.position); o.rotation.y = a; }
    perto.scale.setScalar(1 + 0.16 * chegou); longe.scale.setScalar(1 + 0.05 * chegou); perto.position.y -= 3 * chegou;   // descendo, o vale chega mais perto
    sol.position.set(camX - 15, 14, -2); sol.target.position.set(camX, 0, -8);
    return vida.atualizar({ d, larg: aj.largura, tempo, dt, camera, giro: gira.morros });
  }
  const p = new THREE.Vector3(), inv = new THREE.Matrix4();
  /** Para os testes: os lugares. agora: onde ela está; fronteiras: as marcadas no chão (em = metros desde o começo); mistura: 0 = o ar é todo do primeiro lugar, 1 = todo do segundo...;
      curva: quanto a curva do desenho é maior que a da pista; faixa: os metros em que os dois chãos se misturam; ar: a névoa e as luzes de agora. No cenário sem lugares, null. */
  const naTela = (x, y, z) => { p.set(x, y, z).applyMatrix4(ladeira.matrixWorld).project(camera); return [p.x, p.y]; };
  const lugar = () => (!LUG ? null : { agora: ondeEla.nome, lista: LUG.map((l) => l.nome), fronteiras: em.map((x, k) => ({ de: LUG[k].nome, para: LUG[k + 1].nome, em: x })).filter((f) => f.em > JA / 2), mistura: passadas + mistura, curva: fator, faixa: FAIXA,
    ar: { bruma: scene.fog.color.toArray(), neblina: [scene.fog.near, scene.fog.far], luz: [...doCeu.color.toArray(), ...doCeu.groundColor.toArray(), doCeu.intensity], sol: [...sol.color.toArray(), sol.intensity] } });
  /** Para os testes: cada coisa da beira e cada obstáculo na tela: [peça, lugar em que foi posta, metros desde o começo, lado (x), desenho ('' = o do cenário), x e y na tela (-1 a 1, sem contar a curva)]. */
  const beira = () => { if (!LUG) return null; const l = []; for (const m of DA_BEIRA) for (let i = 0; i < m.count; i++) { m.getMatrixAt(i, M); const e = M.elements; p.set(e[12], e[13], e[14]).applyMatrix4(ladeira.matrixWorld).project(camera); l.push([m.userData.peca, LUG[m.userData.dono[i]].nome, ultima - e[14], e[12], m.userData.desenho, p.x, p.y]); } return l; };
  return {
    chao: () => (LUG && ondeEla.som) || tema.chao, espirros: () => (molhado ? molhado.espirros() : 0),   // o som do pneu no chão de onde ela está; quantas vezes a roda passou numa poça
    atualizar, camadas, curva: () => uCurva.value / CURVA, curvar: (f) => { forcada = f; }, semCurva, revoada: (k, em) => vida.revoada(k, em, largura), nitidez, get nivel() { return nivel; }, aCadaQuadro: c.aCadaQuadro, desenhos: () => renderer.info.render.calls, triangulos: () => renderer.info.render.triangles,
    lugar, enfeites: () => ({ pocas: molhado ? molhado.pocas().map((q) => q.concat(naTela(q[0], 0.016, ultima - q[1]))) : [], marca: molhado ? molhado.marca().map((q) => q.concat(naTela(q[0], 0.013, ultima - q[1]))) : null, espirros: molhado ? molhado.espirros() : 0, cai: vida.caiCor(), roda: (() => { const a = MARCOS.find((a) => a.gira); if (!a || !a.m.count) return null; a.m.getMatrixAt(0, M); return Math.atan2(M.elements[1], M.elements[0]); })(), pipas: vida.pipas(), rua: rua ? rua.conta() : null, poeira: soprou, paredoes: paredoes ? [-1, 1].map((l) => { let n = 0; for (const m of [paredoes].concat(paredoes.userData.outras || []).filter(Boolean)) for (let i = 0; i < m.count; i++) { m.getMatrixAt(i, M); if (M.elements[12] * l > 0) n++; } return n; }) : null, lugar: lugar(), beira: beira(), sombra: sol.castShadow, grama: capim.instanceCount, filme: !!filme && filme.ligado, relevo: !!menina.material.normalMap, arvores: [...mangas.count ? [mangas] : [], ...jacas.count ? [jacas] : []].flatMap((m) => Array.from({ length: m.count }, (_, i) => { m.getMatrixAt(i, M); return [M.elements[12], M.elements[14]]; })) }),
    naTela() {
      const x = (v) => p.set(v, 0.8, 0).applyMatrix4(ladeira.matrixWorld).project(camera).x, topo = O.cabeca.localToWorld(p.set(0, tema.esqui ? 0.405 : 0.445, 0)).clone(); ladeira.worldToLocal(topo);
      const r = { boneco: x(boneco.position.x), meio: x(0), esquerda: 9, direita: -9, baixo: 9, cima: -9, atras, vao: VAO, ceu: p.set(Math.sin(0) * 100, camera.position.y + 100 * Math.tan(8 * GRAU), camera.position.z - 100).project(camera).y, cabeca: topo.y - boneco.position.y };
      const ve = (m, i) => { m.localToWorld(m.getVertexPosition(i, p)).project(camera); r.esquerda = Math.min(r.esquerda, p.x); r.direita = Math.max(r.direita, p.x); r.baixo = Math.min(r.baixo, p.y); r.cima = Math.max(r.cima, p.y); };
      for (const m of [menina, papelao]) if (m) for (let i = 0; i < m.geometry.attributes.position.count; i += 3) ve(m, i);
      return r;
    },
    /** Para o teste: distância entre o short e o papelão, e o ponto mais baixo das pernas em relação a ele (de esqui, em relação ao chão). */
    assento() {
      if (tema.bici) return medirBicicleta(menina, O, ladeira, THREE);                                      // na bicicleta o teste faz as contas: aqui só os ossos e os pontos
      const g = G.menina.attributes, meio = tema.esqui ? 0 : 0.055; let q = 9, pernas = 9; inv.copy(corpo.matrixWorld).invert();
      for (let i = 0; i < g.position.count; i++) { const y = menina.localToWorld(menina.getVertexPosition(i, p)).applyMatrix4(inv).y, osso = g.skinIndex.getX(i); if (osso === 0) q = Math.min(q, y); if (osso >= 10) pernas = Math.min(pernas, y); }
      const r = { folga: q - meio, pes: pernas - meio };
      if (tema.esqui) { const nomes = G.menina.userData.ossos.map((b) => b.nome), baixo = { peE: 9, peD: 9 }; r.topo = -9; inv.copy(boneco.matrixWorld).invert(); for (let i = 0; i < g.position.count; i++) { const y = menina.localToWorld(menina.getVertexPosition(i, p)).applyMatrix4(inv).y, n = nomes[g.skinIndex.getX(i)]; if (n in baixo) baixo[n] = Math.min(baixo[n], y); if (n === 'cabeca') r.topo = Math.max(r.topo, y); } r.esquis = [baixo.peE, baixo.peD]; }
      if (tema.rua) { const nomes = G.menina.userData.ossos.map((b) => b.nome), sk = new THREE.Matrix4().copy(O.skate.matrixWorld).invert(), sola = { peE: 9, peD: 9 }, meio = { peE: [0, 0, 0], peD: [0, 0, 0] }, cx = [9, -9, 9, -9]; r.rodas = 9; r.topo = -9; inv.copy(boneco.matrixWorld).invert();   // rodas em relação ao chão, capacete em relação a ela; a sola de cada tênis em relação à prancha
        for (let i = 0; i < g.position.count; i++) { const n = nomes[g.skinIndex.getX(i)]; if (n !== 'skate' && n !== 'cabeca' && !(n in sola)) continue; menina.localToWorld(menina.getVertexPosition(i, p)); if (n in sola) { const q = p.clone().applyMatrix4(sk); sola[n] = Math.min(sola[n], q.y); meio[n][0] += q.x; meio[n][1] += q.z; meio[n][2]++; continue; } if (n === 'skate') { const q = p.clone().applyMatrix4(sk); if (q.y > -0.03) { cx[0] = Math.min(cx[0], q.x); cx[1] = Math.max(cx[1], q.x); cx[2] = Math.min(cx[2], q.z); cx[3] = Math.max(cx[3], q.z); } } if (n === 'skate') r.rodas = Math.min(r.rodas, ladeira.worldToLocal(p).y); else r.topo = Math.max(r.topo, p.applyMatrix4(inv).y); } r.solas = [sola.peE, sola.peD]; r.fora = [meio.peE, meio.peD].map(([x, z, k]) => Math.max(0, cx[0] - x / k, x / k - cx[1], cx[2] - z / k, z / k - cx[3])); }   // fora: quanto o meio de cada tênis sai do retângulo da prancha
      return r;
    },
    /** Para de desenhar já; o 3D é desligado depois que a tela trocou, fora de qualquer quadro, ou antes de abrir outro cenário. */
    destruir() {
      if (fechado) return; fechado = true; scene.visible = false;
      const agora = () => { ligados--; if (filme) filme.destruir(); if (luzDoCeu) luzDoCeu.dispose(); c.destruir(); scene.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.skeleton) o.skeleton.dispose(); if (o.isInstancedMesh) o.dispose(); if (o.material) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); } }); if (sol.shadow.map) sol.shadow.map.dispose(); if (LUG) for (const l of LUG) { l.chaoT.dispose(); l.pertoT.dispose(); } renderer.forceContextLoss(); };
      adiados.push(agora); setTimeout(() => { const i = adiados.indexOf(agora); if (i >= 0) { adiados.splice(i, 1); agora(); } }, 250);
    }
  };
}
