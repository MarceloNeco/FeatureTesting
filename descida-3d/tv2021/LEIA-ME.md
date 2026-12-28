# Motor PIXEL 1.0.0 para o navegador das TVs de 2021

Cópia de `motor-pixel/1.0/` (só `motor.js`, `manifesto.json`, `nucleo`, `cena3d`, `three` e `OrbitControls`), convertida para o
Chromium 79 com `esbuild --target=chrome79 --format=esm` (arquivo por arquivo, sem juntar; as duas partes do three com `--minify`).
Ninguém edita aqui. Mudou o motor, refaça a cópia: o teste CA-91 compara a versão. A pasta sai quando o Motor PIXEL publicar a dele.
three.js: licença MIT, ao lado em `libs/LICENSE-three.txt`.
