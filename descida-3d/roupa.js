/* A roupa do outro jogador (FICHA-CAMADA-7.md): as mesmas peças, com as cores vivas trocadas no desenho; pele, cabelo e branco ficam. Nada a mais para baixar. */
export function outraRoupa(m) {
  const antes = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => {
    antes(s, r);
    s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
    { vec3 k = diffuseColor.rgb; float azul = step(k.r * 1.5, k.b) * step(k.g * 1.25, k.b), quente = step(k.b * 3., k.r), vermelho = step(k.g * 4., k.r) * step(k.r * .02, k.b) * step(k.g, k.b * 1.5), amarelo = quente * step(k.r * .35, k.g) * step(k.b * 10., k.r) * (1. - vermelho);
      k = mix(k, vec3(k.b * .5, k.g * .35, k.b * .75), azul); k = mix(k, vec3(k.r * .06, k.r * .5, k.r * .16), vermelho); k = mix(k, vec3(k.r, k.g * .16, k.r * .5), amarelo); diffuseColor.rgb = k; }`);
  };
  m.customProgramCacheKey = () => 'outra-roupa';
}
