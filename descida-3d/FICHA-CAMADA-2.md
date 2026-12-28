# Ficha: Descida 3D, camada 2 (regra do jogo)

28/Dez/2026. "Pode começar a camada 2", do dono, em 28/Dez/2026, depois de medir a camada 1 no celular dele (60 quadros por
segundo, 11,4 leituras) e dizer que o boneco respondeu na hora. Continua em caixa cinza. A camada 1 segue em `FICHA.md`.

## Para que serve
Virar jogo: uma descida curta, com começo, meio e fim, que dá vontade de tentar de novo. Tem que dar para jogar a 2 metros da tela.

## Regras
- **RN-1** A partida dura **60 segundos** de jogo, depois de uma contagem 3, 2, 1. Pausa (ajustes, pessoa fora da câmera) não gasta tempo.
- **RN-2** Pontos: cada fileira de obstáculos passada sem bater vale **10**; cada estrela vale **10**. As estrelas ficam na passagem
  livre e mostram o caminho.
- **RN-3** Sequência: a cada 5 fileiras limpas o multiplicador sobe 1, de x1 até **x4**. Bater volta a x1 e não tira ponto.
  Fileira cruzada durante a proteção depois da batida não conta para nada.
- **RN-4** A dificuldade cresce com a distância, até 750 m: a velocidade vai de 85 % a 135 % da escolhida, as fileiras se
  aproximam, a passagem estreita e aparecem os **paredões** (blocos de lado a lado, com uma passagem só). Quem bate anda menos e
  demora mais a chegar na parte difícil.
- **RN-5** Toda fileira tem passagem e dá tempo de chegar nela, na velocidade daquele trecho, em qualquer ajuste. Ficar parado ou
  encostado na borda rende muito menos do que desviar.
- **RN-6** Recorde guardado neste aparelho, um para o corpo e um para o dedo ou teclado. Só vale com velocidade, largura, espaço e
  força no padrão, senão bastaria deixar a pista fácil. Sair no meio não vale.
- **RN-7** Fim: pontos, se é recorde, estrelas, fileiras limpas, maior sequência e batidas; jogar de novo, ver os números, início. A
  câmera desliga.
- **RN-8** Mudar um ajuste da pista no meio recomeça a partida.
- **RN-9** Na tela: tempo, pontos e multiplicador, grandes. Quadros e leituras continuam, pequenos.
- **RN-10** (substituída pela RN-38: 10° desde a 0.6.0) A direção cheia fica em 13°, a que o dono aprovou aqui. O Inclina! foi a 10° no mesmo dia; é a única diferença aceita.

## Critérios de aceite
- **CA-30** Dada uma partida, quando passam 60 s de jogo, então ela acaba uma vez só e nada mais anda nem pontua.
- **CA-31** Dadas fileiras limpas e estrelas, então os pontos seguem a RN-2 e a RN-3; batida volta a x1 sem tirar ponto.
- **CA-32** Dada qualquer combinação extrema dos ajustes, então toda fileira tem passagem alcançável, e o piloto perfeito não bate.
- **CA-33** Dada a descida, então a velocidade e o número de obstáculos por fileira crescem, e os paredões só aparecem na metade final.
- **CA-34** Dado um jogador com atraso e erro de gente (0,25 s, 11 comandos por segundo), então bate no máximo 4 vezes por partida, em
  média; e faz ao menos 3 vezes os pontos de quem fica parado ou encostado na borda.
- **CA-35** Dada a partida na página, então há contagem, placar, fim com os pontos, e "Jogar de novo" começa do zero.
- **CA-36** Dado um recorde, então fica depois de recarregar, separado por corpo e dedo; com ajuste mudado, não é guardado e a tela diz.
- **CA-37** Dada uma pausa, então o tempo da partida para.
- **CA-38** Dado o celular pequeno, em pé ou deitado, então placar e fim cabem na tela.
- **CA-39** Dado o fim com o corpo, então a câmera desliga.
- **CA-40** Dado um paredão, em qualquer largura de pista, então há uma abertura só, a da passagem.
- **CA-41** Dado "Voltar ao padrão" sem nada mudado, então a partida continua.

## Desempenho
Continua em menos de 25 desenhos por quadro: estrelas e paredões são objetos repetidos num desenho só.

## Fora desta versão
Modelos, cenários, neve, música e efeitos (camada 3); manobras no ar; fases, lojas, prêmios; placar pela
internet; jogar de novo sem tocar na tela; TV; inglês e espanhol.

## Versão 0.3.0: pular, agachar e rampas
Pedido do dono em 28/Dez/2026, depois de jogar a 0.2.0: "só ir para um lado ou pro outro é chato demais"; ele quer pulo,
agachamento, obstáculos que peçam os dois e "partes que você fica no ar porque tem uma rampinha". O Inclina! já mediu os gestos no
celular dele: pulo 6 de 5, agachamento 3 de 3 e depois 1 de 3 (o limite baixou para 0,28).

- **RN-11** Gestos: com o corpo, pular e agachar de verdade; com o dedo, deslizar para cima e para baixo; no teclado, setas para cima (ou
  espaço) e para baixo. O pulo dura 0,9 s e sobe 1 m. Quem já está no ar não pula de novo. O dedo que vira continua virando.
- **RN-12** Depois de 3 fileiras de aquecimento, uma em cada 3 pede um gesto, em rodízio sorteado: **tronco** (de borda a borda: pular),
  **galho** (de borda a borda: agachar) e **rampa** (no caminho livre: lança o boneco por mais de 1 segundo). Pulo não passa por cima de
  bloco nem de cone; o voo da rampa passa.
- **RN-13** Aviso grande na tela e um apito, perto de 1 segundo antes: "PULE!" ou "AGACHE!". Quem reage ao aviso em tempo de gente, passa.
- **RN-14** A câmera lê o gesto com atraso: gesto que chega até 0,15 s depois do obstáculo ainda vale.
- **RN-15** Pontos, vezes o multiplicador: tronco ou galho vencido, 10 a mais; rampa, 30; e três estrelas no ar em cada rampa.
- **RN-16** O relatório conta quantos troncos, galhos e rampas apareceram e quantos deram certo, para afinar os gestos.

- **CA-42** Dado um pulo, então dura 0,9 s, passa do tronco e não passa de bloco; no ar não há segundo pulo.
- **CA-43** Dado um tronco sem pulo, ou um galho sem agachar, então bate; com o gesto, passa e ganha os pontos; com o gesto até 0,15 s
  atrasado, passa; com 0,3 s, bate.
- **CA-44** Dada a rampa, então o voo dura mais de 1 s, as três estrelas do ar são alcançáveis e bloco embaixo não derruba.
- **CA-45** Dadas 20 pistas, então as 3 primeiras fileiras são só de desviar, e tronco, galho e rampa aparecem ao menos 3 vezes cada.
- **CA-46** Dado o dedo que desliza para cima ou para baixo, ou a tecla, então o boneco pula ou agacha, e a direção segue.
- **CA-47** Dado o corpo que pula ou agacha na leitura, então o boneco faz igual, um pulo por pulo.
- **CA-48** Dado um tronco ou galho chegando, então o aviso aparece antes e some depois.
- **CA-49** Dado o boneco no alto do voo, em pé ou deitado o celular, então ele aparece inteiro.
