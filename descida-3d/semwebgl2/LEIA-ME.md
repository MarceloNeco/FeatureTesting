# Motor PIXEL 1.0.0 para aparelho sem WebGL 2

Para o aparelho que só desenha com o WebGL 1 (pode ser o caso das TVs de 2021). O three.js de hoje (r187) não abre nele.
- `libs/three.module.js`: three.js **r158**, o último em que tudo o que o jogo usa (inclusive personagem com ossos) funciona no WebGL 1.
  Veio do pacote `three@0.158.0` (`build/three.module.js`), convertido com `esbuild --target=chrome79 --format=esm --minify`.
- `libs/three-addons/controls/OrbitControls.js`: o do mesmo pacote, com `from 'three'` trocado pelo caminho relativo e a mesma conversão (sem minificar).
- `motor.js`, `modulos/`: iguais aos de `tv2021/`. `manifesto.json`: o mesmo, sem o `three.core.js`, que o r158 não tem.
Ninguém edita aqui. Quem escolhe esta pasta é o `motor.js` do jogo. Licença do three.js: MIT, em `libs/LICENSE-three.txt`.
Regra para o desenho do jogo: nada de `gl_InstanceID`, `textureSize`, `texelFetch` nem `texture(` nos trechos de shader próprios.
