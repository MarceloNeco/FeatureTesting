/* O acabamento: neve com relevo e faísca, reflexo do céu nas coisas lisas e o tratamento da imagem pronta (brilho, cor, velocidade).
   Ficha: FICHA-CAMADA-8.md. Tudo aqui pode ser desligado sem mudar o jogo: aparelho lento fica com o desenho simples. */
const RUIDO = `float h2(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x); }
float r2(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }`;
/** O céu da cena vira luz: o que é liso reflete o azul de cima e o clarão do sol. */
export function ambiente({ THREE, renderer, scene, ceu, neve }) {
  const s = new THREE.Scene(), c = ceu.clone(), g = new THREE.PMREMGenerator(renderer); s.add(c);
  const piso = new THREE.Mesh(new THREE.CircleGeometry(140, 24), new THREE.MeshBasicMaterial({ color: neve })); piso.rotation.x = -Math.PI / 2; piso.position.y = -6; s.add(piso);
  const sol = new THREE.Mesh(new THREE.SphereGeometry(9, 12, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(30, 26, 19) })); sol.position.set(-85, 62, -70); s.add(sol);
  const rt = g.fromScene(s, 0.02, 0.1, 300); scene.environment = rt.texture; g.dispose(); piso.geometry.dispose(); piso.material.dispose(); sol.geometry.dispose(); sol.material.dispose(); return rt;
}
/** Neve: ondas do vento fora da pista, pente da máquina dentro dela, grão de perto e faíscas que acendem com o sol. */
export function neveViva(THREE, mapa, uso) {
  const m = new THREE.MeshStandardMaterial({ map: mapa, vertexColors: true, roughness: 0.82, metalness: 0, envMapIntensity: 0.4 });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uso);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOnde; uniform float uDist;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOnde = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vOnde; uniform float uDist, uLarg, uFino; ${RUIDO}
      vec2 chaoEm(){ return vec2(vOnde.x, vOnde.z); }
      float relevo(vec2 p){ float fora = smoothstep(uLarg*.47, uLarg*.56, abs(p.x)); vec2 q = p + vec2(r2(p*.5), r2(p*.5+7.))*1.6;
        float ondas = r2(q*vec2(1.1,2.9))*.075 + r2(q*vec2(2.6,6.3)+3.)*.03, bolos = r2(p*.42+11.)*.16;
        float pente = (.5+.5*sin(p.x*62.8))*.007*(.35+.65*r2(p*vec2(.7,.25))), pisado = r2(p*vec2(1.5,.55)+5.)*.05 + r2(p*vec2(5.,3.)+9.)*.016;
        return mix(pente + pisado, ondas + bolos, fora) + r2(p*23.)*.0035; }`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      vec2 cp = chaoEm(); if (uFino > .5) { float longe = length(vViewPosition), e = .012 + longe*.0022, forca = 1. - smoothstep(26., 75., longe);
      float r0 = relevo(cp); vec3 gx = (relevo(cp+vec2(e,0.))-r0)/e * vec3(1,0,0), gz = (relevo(cp+vec2(0.,e))-r0)/e * vec3(0,0,1);
      normal = normalize(normal - (viewMatrix * vec4(gx+gz, 0.)).xyz * forca * 1.15); }`)
      .replace('#include <opaque_fragment>', `
      float acende = 0., longe = length(vViewPosition); if (uFino > .5 && longe < 24.) { vec2 gr = cp*vec2(46.,46.); vec2 id = floor(gr); float sorte = h2(id+3.); vec3 face = normalize(vec3(h2(id)-.5, .55, h2(id+17.)-.5)); vec3 olho = normalize(vViewPosition);
      acende = pow(max(dot(normalize((viewMatrix*vec4(face,0.)).xyz), normalize(olho + normalize((viewMatrix*vec4(-.62,.6,-.5,0.)).xyz))), 0.), 90.) * step(.72, sorte) * smoothstep(.5,.1,length(fract(gr)-.5)) * (1.-smoothstep(7.,24.,longe)); }
      float sombraDaNeve = 1. - smoothstep(.25, 1.1, dot(outgoingLight, vec3(.333)));
      outgoingLight = mix(outgoingLight, outgoingLight*vec3(.80,.95,1.2), sombraDaNeve*.75) + vec3(1.,.97,.9)*acende*7.*(1.-sombraDaNeve);
      #include <opaque_fragment>`);
  };
  return m;
}
/** Rega o quadro pronto: brilho em volta do que é claro, cor de cinema, borda mais escura e borrão nas beiradas com a velocidade. */
export function cinema({ THREE, renderer, scene, camera }) {
  const meio = { type: THREE.HalfFloatType, depthBuffer: false }, cheio = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }), a = new THREE.WebGLRenderTarget(4, 4, meio), b = new THREE.WebGLRenderTarget(4, 4, meio), a2 = new THREE.WebGLRenderTarget(4, 4, meio), b2 = new THREE.WebGLRenderTarget(4, 4, meio);
  const V = 'varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }', passe = (f, uniforms) => new THREE.ShaderMaterial({ vertexShader: V, fragmentShader: 'varying vec2 u;\n' + f, uniforms, depthTest: false, depthWrite: false, toneMapped: false }), foto = () => ({ value: null });
  const claro = passe('uniform sampler2D t; uniform vec2 px; void main(){ vec3 c=vec3(0.); for(int i=0;i<4;i++){ vec2 o=vec2(i<2?-1.:1., (i==0||i==2)?-1.:1.); c+=min(texture2D(t,u+o*px).rgb,vec3(6.)); } c*=.25; float l=max(c.r,max(c.g,c.b)); gl_FragColor=vec4(c*smoothstep(1.5,3.2,l),1.); }', { t: foto(), px: { value: new THREE.Vector2() } });
  const borra = passe('uniform sampler2D t; uniform vec2 d; void main(){ vec3 c=texture2D(t,u).rgb*.227; c+=(texture2D(t,u+d*1.385).rgb+texture2D(t,u-d*1.385).rgb)*.316; c+=(texture2D(t,u+d*3.23).rgb+texture2D(t,u-d*3.23).rgb)*.0703; gl_FragColor=vec4(c,1.); }', { t: foto(), d: { value: new THREE.Vector2() } });
  const junta = passe(`uniform sampler2D t, g, g2; uniform float vel; uniform float forca;
    vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
    void main(){ vec2 c=u-vec2(.5,.56); float r=dot(c,c); vec3 k=texture2D(t,u).rgb; float b=vel*smoothstep(.14,.5,r)*.007; if(b>.0005){ for(int i=1;i<6;i++) k+=texture2D(t,u-c*b*float(i)).rgb; k/=6.; }
      k+=(texture2D(g,u).rgb*.5+texture2D(g2,u).rgb*.6)*forca; k=aces(k*.64); float l=dot(k,vec3(.2126,.7152,.0722));
      k=mix(vec3(l),k,1.16); k+=mix(vec3(-.012,.0,.026),vec3(.02,.008,-.016),smoothstep(.15,.85,l)); k*=1.-r*.42; gl_FragColor=vec4(pow(max(k,0.),vec3(1./2.2)),1.); }`, { t: foto(), g: foto(), g2: foto(), vel: { value: 0 }, forca: { value: 0.55 } });
  const tela = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), junta), cena = new THREE.Scene(), olho = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), tam = new THREE.Vector2(), desenha = renderer.render.bind(renderer); tela.frustumCulled = false; cena.add(tela);
  const passar = (m, alvo) => { tela.material = m; renderer.setRenderTarget(alvo); desenha(cena, olho); }, info = renderer.info; let ligado = true;
  renderer.render = (s, c) => {
    if (!ligado || s !== scene || renderer.getRenderTarget()) { desenha(s, c); return; }
    renderer.getDrawingBufferSize(tam); if (cheio.width !== tam.x || cheio.height !== tam.y) { cheio.setSize(tam.x, tam.y); for (const [x, k] of [[a, 4], [b, 4], [a2, 12], [b2, 12]]) x.setSize(Math.max(2, Math.round(tam.x / k)), Math.max(2, Math.round(tam.y / k))); }
    renderer.setRenderTarget(cheio); desenha(s, c); const n = [info.render.calls, info.render.triangles], auto = info.autoReset; info.autoReset = false;
    claro.uniforms.t.value = cheio.texture; claro.uniforms.px.value.set(1 / tam.x, 1 / tam.y); passar(claro, a);
    for (const [x, y, de] of [[a, b, a], [a2, b2, a]]) { borra.uniforms.t.value = de.texture; borra.uniforms.d.value.set(1 / x.width, 0); passar(borra, y); borra.uniforms.t.value = y.texture; borra.uniforms.d.value.set(0, 1 / x.height); passar(borra, x); }
    junta.uniforms.t.value = cheio.texture; junta.uniforms.g.value = a.texture; junta.uniforms.g2.value = a2.texture; passar(junta, null); info.autoReset = auto; info.render.calls = n[0]; info.render.triangles = n[1];
  };
  // sem o tratamento, a conta de cor é a do próprio three.js
  const tem = (n) => !!renderer.getContext().getExtension(n), pode = tem('EXT_color_buffer_float') || tem('EXT_color_buffer_half_float');   // sem isto a placa não guarda a imagem do tratamento
  return { pode, get ligado() { return ligado; }, ligar(v) { ligado = v; renderer.toneMapping = v ? THREE.NoToneMapping : THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.76; }, velocidade(v) { junta.uniforms.vel.value += (v - junta.uniforms.vel.value) * 0.1; }, destruir() { for (const x of [cheio, a, b, a2, b2, claro, borra, junta, tela.geometry]) x.dispose(); } };
}

/** A menina: a cor, o relevo e o quanto cada parte é lisa vêm da escultura fina (estudio/esquiadora.py), guardados em duas imagens. */
export function roupa(THREE, cor, relevo) {
  relevo.colorSpace = THREE.NoColorSpace; for (const t of [cor, relevo]) t.anisotropy = 4;
  const m = new THREE.MeshStandardMaterial({ map: cor, normalMap: relevo, roughness: 1, metalness: 0, envMapIntensity: 0.8 });
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace('#include <roughnessmap_fragment>', 'vec4 rel = texture2D(normalMap, vNormalMapUv); float liso = rel.b; float roughnessFactor = mix(.92, .2, liso);')
      .replace('#include <normal_fragment_maps>', 'vec2 rxy = (rel.xy * 2. - 1.) * 1.25; normal = normalize(tbn * vec3(rxy, sqrt(max(.05, 1. - dot(rxy, rxy)))));')
      .replace('#include <opaque_fragment>', 'float beira = pow(1. - max(dot(normalize(vViewPosition), normal), 0.), 3.); outgoingLight += (diffuseColor.rgb * .7 + vec3(.12, .17, .24)) * beira * .7;\n#include <opaque_fragment>');
  };
  return m;
}
/** Neve em pó: nuvenzinhas macias que saem dos esquis, crescem e somem. Um desenho só. */
export function polvilho(THREE, ladeira) {
  const N = 260, pos = new Float32Array(N * 3), dado = new Float32Array(N * 2), g = new THREE.BufferGeometry(), v = Array.from({ length: N }, () => ({ vida: 0, dura: 1, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, t: 1 }));
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('dado', new THREE.BufferAttribute(dado, 2));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { alto: { value: 700 } }, vertexShader: 'attribute vec2 dado; varying float vA; uniform float alto; void main(){ vA=dado.y; vec4 q=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*q; gl_PointSize=min(alto*.4, dado.x*alto*1.25/max(.4,-q.z)); }', fragmentShader: 'varying float vA; void main(){ vec2 c=gl_PointCoord-.5; float r=length(c)*2., a=smoothstep(1.,.05,r); a*=a*vA; if(a<.004) discard; gl_FragColor=vec4(mix(vec3(1.25,1.5,1.95),vec3(2.5,2.6,2.8),smoothstep(.45,-.45,c.y+c.x*.5)),a); }' });
  const pts = new THREE.Points(g, m); pts.frustumCulled = false; pts.renderOrder = 5; ladeira.add(pts); let vez = 0, resto = 0, voava = false;
  const sai = (x, y, z, vx, vy, vz, t, dura) => { const o = v[vez++ % N], r = () => Math.random() - 0.5; Object.assign(o, { vida: dura, dura, x: x + r() * 0.12, y, z: z + r() * 0.7, vx: vx + r() * 0.8, vy: vy * (0.5 + Math.random()), vz: vz + r(), t: t * (0.6 + Math.random() * 0.8) }); };
  return { atualizar(d, dt, forca, alto) {
    m.uniforms.alto.value = alto;
    if (!d.noAr && d.y < 0.05 && dt) { resto += dt * Math.min(1, d.vel / 12) * (22 + 190 * Math.max(0, forca - 0.12)); while (resto > 1) { resto--; const l = Math.random() < 0.5 ? -0.15 : 0.15, k = Math.min(1, forca * 1.3); sai(d.x + l, 0.04, 0.45, -Math.sign(d.vx) * k * 2.6, 0.35 + k * 1.9, 2.2 + d.vel * 0.18, 0.1 + 0.16 * k, 0.35 + 0.4 * k); } }
    if (voava && !d.noAr) for (let i = 0; i < 46; i++) { const a = i / 46 * 6.283; sai(d.x, 0.05, 0.1, Math.cos(a) * 2.4, 1.5, Math.sin(a) * 1.6 + 2, 0.26, 0.75); } voava = d.noAr;
    v.forEach((o, i) => { if (o.vida > 0) { o.vida -= dt; o.vy -= 4.2 * dt; o.x += o.vx * dt; o.y = Math.max(0.03, o.y + o.vy * dt); o.z += o.vz * dt; o.vx *= 1 - 1.6 * dt; } const k = Math.max(0, o.vida / o.dura); pos[i * 3] = o.x; pos[i * 3 + 1] = o.y; pos[i * 3 + 2] = o.z; dado[i * 2] = o.t * (1.9 - k); dado[i * 2 + 1] = k > 0 ? 0.4 * Math.min(1, k * 1.6) : 0; }); g.attributes.position.needsUpdate = g.attributes.dado.needsUpdate = true;
  } };
}
/** Gelo: liso, azul no miolo, claro na quina, com o céu refletido. */
export function vidro(THREE) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.12, metalness: 0.1, envMapIntensity: 1.3 });
  m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'float b = pow(1. - max(dot(normalize(vViewPosition), normal), 0.), 2.); outgoingLight += mix(vec3(.02, .16, .34), vec3(.55, .85, 1.1), b) * .75;\n#include <opaque_fragment>'); };
  return m;
}
export const ouro = (THREE) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.28, metalness: 0.35, envMapIntensity: 1.2, emissive: '#d07a00', emissiveIntensity: 0.55, fog: false });
