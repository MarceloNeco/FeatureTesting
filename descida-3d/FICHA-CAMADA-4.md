# Ficha: Descida 3D, arremesso, resposta e tela deitada (0.6.0)

Pedido do dono (28/12/2026): "levantar o braço e atacar um tomate [...] 5 coisas que você pode atacar para livrar os obstáculos [...] ele explode, assim,
quebra [...] Nada violento"; "um pouco lento [...] demora um pouquinho [...] quando é pela câmera"; "tem que estar otimizado para celular, tablet
[...] deitado ou computador". E o recado do motor de câmera do mesmo dia (direção cheia em 10°, avisos grandes com palavra, comandos por uma porta só).

## Regras
- **RN-33** Cada partida começa com 5 coisas para jogar; no sítio, tomates. Quando acabam, acabaram.
- **RN-34** Jogar: levantar um braço (o punho passa bem acima do ombro), tocar no botão 🍅, ou a tecla X. Um arremesso por levantada: para jogar de
  novo, o braço desce. Os dois braços juntos, ou no meio do pulo, não jogam: é a pessoa pulando.
- **RN-35** Não precisa mirar: vai no primeiro obstáculo do caminho dela (tronco, galho, ou o que está na frente). No paredão, abre uma passagem.
  A rampa não é alvo. Sem alvo por perto, não gasta. O tomate sempre chega antes dela.
- **RN-36** O obstáculo se desmancha em pedaços e some; não bate mais, o aviso de pular ou agachar some, e vale 10 pontos vezes o multiplicador.
  A coisa jogada muda com o cenário.
- **RN-37** A quantidade aparece grande, e um recado com palavra ensina o gesto no começo da descida.
  Desde a 0.11.5 (dono, 30/12/2026, sobre "TOQUE NO 🎈: QUEBRA!": "essa mensagem ficou esquisita"): com o dedo, "TOQUE NO [coisa] PARA ATIRAR!"; no teclado,
  "APERTE X PARA ATIRAR [coisa]!"; com o corpo continua "✋ LEVANTE O BRAÇO: [coisa]". O recado cabe inteiro na tela mais estreita (320 pontos) e não cobre
  o botão de atirar. Teste: `teste/teclado.test.js`.
- **RN-38** Direção cheia em 10°, igual à referência (`camtv-inclina`, 0.1.4). Substitui os 13° da RN-10. A leitura continua sendo cópia.
- **RN-39** Com o corpo, o jogo antecipa a inclinação que está em andamento e o boneco vira mais depressa. Parado em pé, continua parado.
- **RN-40** O jogo recebe tudo por uma função, `comandos()` (direção, pulo, agachamento, arremesso), e não olha a câmera. A origem pode ser trocada
  por outra (`usarFonte`), por exemplo números que venham de outro aparelho. Nada de TV é feito agora.
- **RN-41** Deitado (celular, tablet, computador), aparecem céu, morros e a pista; avisos e placar crescem com a tela. Virar o celular no meio do jogo
  recomeça a régua do corpo, para não virar um agachamento falso.

## Critérios de aceite
- **CA-71** Dado um tronco, galho, feno ou cupim no caminho, quando joga, então ele quebra antes de ela chegar, não há batida e sobram 4.
- **CA-72** Dado o paredão, quando joga do lado fechado, então abre passagem onde ela está.
- **CA-73** Dados 5 arremessos, então o sexto não faz nada; dada só a rampa por perto, então não gasta.
- **CA-74** Dado um braço que sobe, fica e desce, então joga uma vez; os dois braços, ou pulando, nenhuma; braço aberto na altura do ombro, nenhuma.
- **CA-75** Dado o botão 🍅 ou a tecla X, então joga, o número baixa, há som de arremesso e de quebra, e o obstáculo some da tela.
- **CA-76** Dada uma inclinação de 0 a 14° em 0,3 s, com 11 leituras por segundo, então metade da direção chega pelo menos 60 ms antes de como era na
  0.5.0; com a pessoa parada balançando 1°, a direção fica em zero.
- **CA-77** Dada uma fonte de comandos de fora, então ela dirige, pula, agacha e joga sem câmera ligada.
- **CA-78** Dadas as telas 740x360, 1180x820 e 1440x900, então ela aparece inteira, há céu na tela, e o aviso tem pelo menos 1/9 da altura.
- **CA-79** Dado o celular que vira no meio da partida com o corpo, então a régua recomeça.

## Desempenho
Mais 3 desenhos por quadro no máximo; continuam os limites da camada 3 (40 desenhos, 300 mil triângulos). Sons abaixo de 500 KB.

## Fora desta versão
TV, espelhamento, mira manual, pegar mais tomates na pista, tomate em outros jogos.

## Versão 0.9.1: agachar que responde de primeira (28/Dez/2026)

Pedido do dono: "O agachar tá muito ruim. Ele até agacha, mas precisa tentar várias vezes, tá horrível, tá?"

Causa, reproduzida com uma pessoa simulada lida pelo código real (`teste/pessoa.js`): a altura "em pé" ficava presa no lugar onde a pessoa se
calibrou. Um passo depois, o jogo perdia mais da metade dos agachamentos ou achava que ela estava agachada o tempo todo. E só o quadril contava:
quem se abaixa pouco, ou dobrando o tronco, não era visto. A leitura do corpo (`leitura.js`) continua igual; o conserto é na porta dos comandos.

- **RN-76** Abaixar de qualquer jeito vale: dobrando os joelhos, pouco ou muito, ou o tronco para a frente.
- **RN-77** Andar um passo, chegar perto ou afastar não estraga o agachar nem deixa a menina agachada sozinha.
- **RN-80** Quem fica abaixado continua agachado até 5 s, esperando o galho.
- **RN-81** O pulo segue a mesma régua: um passo depois da calibração ele continua valendo (antes, 3 de cada 4 pulos se perdiam). Pular levanta a menina na hora.
- **RN-78** O jogo perdoa mais no galho: quem se levantou até 0,6 s antes, ou se abaixou até 0,25 s depois, passa.
- **CA-103** Dada a pessoa parada (criança ou adulto, celular alto, baixo ou no chão), quando se abaixa fundo, médio ou pouco, então agacha em 97 % das vezes, em até 0,3 s.
- **CA-104** Dado um passo para trás ou para a frente, então ela fica de pé, e o agachamento seguinte vale em 85 % das vezes ou mais.
- **CA-105** Dada a pessoa que só dobra o tronco, então agacha em 70 % das vezes ou mais.
- **CA-106** Dada a pessoa inclinando de lado ou balançando, então não agacha sozinha. Dado o pulo, então continua pulando.
- **CA-107** Dado o quadril fora da câmera, ou a leitura que some no meio da descida, então agacha do mesmo jeito.
- **CA-120** Dada a pessoa abaixada por 5 s, pouco ou fundo, então a menina fica agachada o tempo todo em 90 % das vezes (pés à vista ou não).
- **CA-121** Dado um passo para trás ou para a frente, então o pulo vale em 90 % das vezes, e parado em 97 %; agachar e levantar não vira pulo.
- **CA-122** Dada a leitura que some com a pessoa em pé, então ninguém agacha.
- **CA-108** Dado o galho, então vale a folga da RN-78.
Não testado: gente de verdade. A pessoa simulada tem câmera, distância, altura e tremor, mas não é o leitor de corpo num celular.
