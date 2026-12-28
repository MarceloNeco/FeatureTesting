# Descida 3D, camada 3: o visual. Cenário 1: papelão na grama (sítio)

"Pode" do dono em 28/Dez/2026: "Pode começar o visual pela menina no papelão na grama". Um cenário por vez; as regras do jogo não mudam.
Referência: o estudo de poses e a vista do sítio que ele mandou. Dela vêm o clima e as poses; a personagem e o desenho são nossos.

- **RN-20** A menina desce sentada no papelão, vista de costas: inclina e põe a mão no chão na curva, encolhe ao agachar, sobe os braços no pulo
  e na rampa, balança na batida. O rabo de cavalo acompanha com atraso.
- **RN-21** Cada obstáculo da caixa cinza vira coisa de sítio, do mesmo tamanho da regra: cone = cupinzeiro, bloco = fardo de feno, tronco = tronco
  caído, galho = galho com folhas, rampa = barranco de terra, estrela = estrela dourada.
- **RN-22** Ladeira de grama com touceiras, flores, cerca e árvores que passam; ao fundo, morros, mata e a casa de telha, luz de fim de tarde.
- **RN-23** Tudo do 3D é nosso, feito por programa em `estudio/`, guardado pronto em `sitio/`; o celular só desenha. Three.js do Motor PIXEL.
- **RN-24** Velocidade primeiro: se os quadros caírem de 28 por segundo, o jogo tira a nitidez, depois a sombra e metade da grama e, no último
  nível, a grama em pé e as árvores distantes. `?nivel=4` no endereço já começa no mais leve (os testes de comportamento usam).
- **RN-25** O boneco de blocos e a escolha "em pé ou sentado" saem: neste cenário só há a menina.

- **CA-50** Dados os modelos, então cada obstáculo tem o tamanho da regra (até 12 cm de diferença) e nada do galho desce abaixo do vão, dentro da pista.
- **CA-51** Dada a menina em cada pose, então ela é uma peça só, sentada no papelão, sem flutuar nem afundar, e aparece inteira na tela.
- **CA-52** Dado o jogo em qualquer trecho, então são menos de 40 desenhos e 300 mil triângulos por quadro.
- **CA-53** Dada a pasta `sitio/`, então ela pesa menos de 1.100 KB (eram 900 até a 0.4.0; ver `FICHA-CAMADA-3B.md`), e nada vem de fora do site.
- **CA-54** Dado o celular lento, então sombra e metade da grama saem; no nível mais leve, menos da metade dos triângulos; e o jogo continua.
- **CA-55** Dada a menina sentada, então a cabeça passa do vão do galho; agachada, cabe.
- **CA-56** Dado o arquivo de um modelo que não chega, então aparece um recado e dá para tentar de novo.
- Beleza: sem teste automático; fotos olhadas de perto e o olho do dono.

## Mudou depois da revisão independente (6 achados, todos com teste antes do conserto)
- Deitado, o aviso de pular e agachar fica no alto, entre os pontos e o multiplicador; antes tapava o obstáculo.
- O cenário começa a baixar já na entrada; se a partida começar antes, aparece "Carregando o sítio…" com o botão de voltar.
- A câmera chega no máximo a 5 m (antes 3 m): mais perto, a menina saía da tela no alto do voo.
- Qualquer arquivo que falte dá o recado em português; ao aliviar o desenho, só contam os quadros novos; a ajuda aberta rola até o topo.
- "Medir a velocidade" saiu da tela a pedido do dono (28/Dez/2026): abre só com `?medir` no endereço.

## Fora desta versão
Outros esportes e cenários, música, bichos, chegada na casa.
