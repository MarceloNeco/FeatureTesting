# CamTV · testes na TV

Páginas para abrir **na TV** (no Navegador da Web da LG), digitando `solverone.com.br/tv/teste`.
Servem para decidir, com número, entre duas rotas: o jogo rodando na TV ou o jogo rodando fora e a TV só mostrando vídeo.
A pesquisa que pediu estes testes está no repositório `frentes`, em `ideias/2027-01-02-jogo-na-tv-lg-por-que-netflix-roda-bem.md`.

| Arquivo | O que é |
|---|---|
| `index.html` | Entrada com dois botões grandes, para o controle remoto (setas e OK). |
| `engasga.html`, `engasga.js` | Teste 1: a mesma cena 2D em 1080, 720 e 540 linhas, com 300 e 150 figuras. Mostra quadros por segundo, pior quadro, travadas e a conta por quadro, e diz se o limite é pixel ou trabalho por figura. Só a TV. |
| `video.html`, `video.js` | Teste 2, lado da TV: recebe um vídeo de teste por ligação direta (WebRTC) e mostra se abriu, quadros recebidos e perdidos, o decodificador e o tipo de cada caminho. |
| `mandar.html`, `mandar.js` | Teste 2, lado de quem manda (celular ou computador): desenha o vídeo de teste (sem câmera) e manda em três rodadas: H.264 720p, VP8 720p, H.264 1080p. |
| `teste/tela.test.js` | Testes automáticos. `NODE_PATH=$(npm root -g) node --test camtv-tv/teste/*.test.js` |

Regras: o lado da TV é JavaScript antigo (Chromium 79: sem `?.`, `??`, `gap` em flex). O canal de recados é o do kit `camtv-fase0`.
Nenhuma imagem de câmera é usada. Nenhum endereço de rede é guardado nem mostrado: só o tipo do caminho
("host", "host escondido", "srflx"). Se a ligação direta não abre, quem manda pode repetir com a permissão da câmera:
a câmera é desligada na mesma hora e nada é enviado nem gravado.

Não medido ainda na TV de verdade. O teste 1 usa desenho 2D; jogo em 3D pede um teste próprio.
