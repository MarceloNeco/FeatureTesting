# Ficha: Slide, curvas na pista (só no desenho), em todos os cenários

**Situação: aprovada pelo dono em 30/12/2026.** Palavras dele: "esse joguinho, ele tem que ter curvas. Eu não vi nenhuma curva" e, à pergunta "As curvas
podem ser só no desenho, com a menina seguindo a trilha sozinha?": "Esse curva só no desenho, tem que ter curvas em todos os cenários [...] vai em frente."

**Feita na versão 0.12.0 (30/12/2026).** Bateria: 27 arquivos, 239 testes, nenhuma falha. Erros plantados: oito, um de cada vez, todos pegos. Uma revisão independente:
"não pode publicar", 2 achados reproduzidos (1 médio: os cabos do teleférico da neve ficavam retos na curva; 1 baixo: a sombra do outro jogador não entortava e a
lista não avisava), cada um com teste vermelho em commit próprio antes do conserto (CA-216 mais exigente e CA-220). No navegador de 2021 da TV (Chromium 79), com o
3D novo e com o antigo: sítio, neve e skate descem inteiros com curva, sem erro, e a segunda descida abre. **Ninguém jogou num aparelho de verdade.**

**Sem teste automático, ditos pela revisão:** a curva na tela deitada, com a menina na beira da pista ou no ar (só a tela em pé, no meio, tem teste; conferido à mão
na deitada); o lado do fundo contra o lado da pista olhando a tela (o CA-215 compara os números); a curva nos motores antigos (só à mão, CA-219).

**Para que serve:** a descida deixar de parecer uma reta sem fim. A pista entorta para um lado e para o outro, e quem joga continua fazendo o que já
fazia: desviar, pular, agachar e atirar.

**Como é hoje:** o fundo (mata, morros, nuvens) já gira uns 7 graus para cada lado conforme a descida anda (`camadas` em `cena.js`), como se a pista
virasse. Mas o chão, a beira e os obstáculos são desenhados sempre retos, então ninguém vê curva.

## Regras
| # | Regra |
|---|---|
| RN-147 | Nos três cenários (sítio, neve, skate) a pista entorta para a direita e para a esquerda durante a descida. A curva é só desenho: a regra do jogo continua com a pista reta. Pontos, obstáculos, batidas, tamanhos e comandos não mudam, e quem joga não precisa virar para acompanhar a curva |
| RN-148 | Tudo o que está no chão entorta junto: o chão, a beira (cerca, árvores, casas), os obstáculos, as estrelas, as sombras, o que é atirado, os pedaços do que quebra e o outro jogador, no jogo de dois. Nada fica reto no meio de uma pista torta |
| RN-149 | Perto da menina nada sai do lugar: da câmera até ela, o desenho é o mesmo de antes. A curva cresce dali para a frente. Assim, o obstáculo chega exatamente na faixa em que a regra diz que ele está |
| RN-150 | A curva da pista é a mesma do fundo: quando o fundo gira como numa curva para a direita, a pista entorta para a direita. O caminho das curvas depende só de quanto já se desceu, então é igual em toda partida, na TV e nos dois aparelhos do jogo de dois |
| RN-151 | A descida começa reta: nos primeiros metros a pista vai entortando aos poucos. Nada entorta de repente, em momento nenhum |
| RN-152 | Vale em todo aparelho em que o jogo abre hoje (celular, tablet, computador, TV de 2021, aparelho sem o 3D novo) e não custa desenhos a mais: os limites de desenhos e de triângulos por quadro são os de antes |
| RN-153 | Coisa nova pendurada no chão já nasce entortando: um teste lista o que ficou de fora |

## Critérios de aceite
- **CA-213** Dado cada um dos três cenários, com a descida parada num ponto, quando a curva é posta toda para a direita, então a parte de longe da pista
  aparece deslocada para a direita na tela, e toda para a esquerda, deslocada para a esquerda; a faixa de baixo da tela (perto da menina) fica igual à da
  pista reta. Teste: `teste/curvas.test.js` (mede os pontos da tela).
- **CA-214** Dada uma descida de 700 m, então a pista passa por curva para os dois lados (pelo menos 80 % da curva mais forte em cada um), nos primeiros
  5 m quase não há curva (menos de um décimo da mais forte), e de um metro para o outro a curva nunca muda mais que 3 % da mais forte. Mesmo teste.
- **CA-215** Dado qualquer ponto da descida, então a pista entorta para o mesmo lado para o qual o fundo está girando. Mesmo teste.
- **CA-216** Dado cada cenário, no meio da descida, então nenhuma peça pendurada no chão ficou sem entortar. Mesmo teste. Desde a revisão de 30/12/2026 a lista olha o programa
  com que cada peça é desenhada de verdade e mede a aresta mais comprida de cada peça no sentido da descida: o meio de uma aresta não fica a mais de 10 cm da curva (a curva só move
  os pontos; uma peça de 150 m com um ponto em cada ponta ficava reta).
- **CA-220** Dado cada cenário e o outro jogador 30 m à frente, então ele, a sombra e a seta dele entortam desde o primeiro quadro em que aparecem, e continuam 200 quadros depois.
  Mesmo teste.
- **CA-217** Dadas as mesmas ações de quem joga, então a partida dá o mesmo resultado de antes: o arquivo das regras não sabe da curva (teste: nenhuma
  palavra de curva em `regras.js`), e os testes de regras, pontos e batidas que já existiam continuam passando sem mudança.
- **CA-218** Dado o trecho mais cheio da pista, então os desenhos e os triângulos por quadro continuam dentro dos limites de antes (teste que já existe:
  CA-52 e os equivalentes da neve e do skate).
- **CA-219** Dado o navegador de 2021 da TV, então o jogo abre, desce com curva e termina sem erro (conferido à mão com o Chromium 79, sem teste automático;
  a escrita proibida para ele continua vigiada pelo CA-91).

## Como é feito (para quem for mexer)
Um número só, a curva do momento, vai para o desenho de cada material pendurado no grupo `ladeira`: cada ponto é empurrado para o lado na conta
`curva x (distância além da menina) ao quadrado`. O fundo não entra nisso: ele já gira. As sombras continuam certas, porque são calculadas com a pista
reta e seguem o objeto. Nada do que a regra usa é tocado.

## O que só aparelho de verdade mostra
- Se a curva está forte o bastante para se ver e fraca o bastante para não confundir a criança na hora de desviar. A força é um número só (`FORCA`).
- Se a TV de 2021 mantém a velocidade (a conta é leve, mas ninguém mediu na TV).

## Fora desta versão
- Curva que quem joga tem de acompanhar virando (muda as regras do jogo inteiro; o dono escolheu "só no desenho").
- Inclinar a câmera ou a menina na curva. Placas de curva na beira.
- O cenário da bicicleta (ficha 11): já nasce com esta curva.
