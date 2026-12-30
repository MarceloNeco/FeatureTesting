# Ficha: Slide, o corpo manda melhor (andar para o lado e aparelho lento)

**Situação: parte A no jogo desde a 0.11.4 (30/12/2026; o dono disse "Andar também vale" e escolheu a ordem "TV primeiro", depois o andar). Partes B e C: ainda proposta.**

Pedido do dono (30/12/2026): achar os problemas "de atraso, de lag, de você vai para o lado, ele não detecta, se levanta o braço, ele não coisa".
Decisão dele no mesmo dia: "Andar também vale".

Revisão feita antes desta ficha, com uma pessoa feita de números e o código de verdade (`frentes`, `passagens/materiais/slide-testes/revisao-leitura-2026-12-30.mjs`):

| O que foi visto | Prova |
|---|---|
| Dar um passo para o lado, com o corpo reto, não move a menina. Só inclinar o tronco vale | passo de 0,2 a 0,6 m: direção 0 |
| Em aparelho lento (1,5 leitura por segundo), um passo rápido de 0,5 m deixa o ombro fora da parte da imagem que o leitor recebe; um de 0,7 m é recusado como "outra pessoa" por 2 s | conta feita com `dono.js` |
| Com 2 leituras por segundo, um em cada três arremessos rápidos não é visto. Com 5 ou mais, todos | 27 de 40; 40 de 40 |
| O jogo lê o corpo do mesmo jeito em todo aparelho (pelo processador) e nunca compara sozinho com a placa de vídeo | leitura do código (`jeito()` em `jogo.js`); não medido em aparelho |

Os números 116 a 129 (regras) e 170 a 189 (critérios) ficam para a ficha 11, da bicicleta.

## Regras

**Parte A: andar para o lado vale**
- **RN-130** Dar um passo para o lado move a menina para aquele lado, do mesmo jeito que inclinar. O jogo mede quanto o meio do quadril saiu do lugar onde a pessoa estava, em "troncos"
  (a distância do ombro ao quadril de quem joga). Até 0,2 tronco não conta: é o balanço de quem está parado. Com 0,7 tronco a direção é total.
  Para uma criança de 1,20 m isso dá uns 7 cm e 25 cm; para um adulto, 10 cm e 35 cm.
- **RN-131** Passo e inclinação se somam, sem passar do total. Quem inclina sem sair do lugar joga igual a hoje.
- **RN-132** O lugar de quem joga acompanha a pessoa devagar (em uns 4 segundos). Quem deu um passo e ficou lá não precisa voltar para a marca: ali passa a ser o centro dela.
  Quem saiu da câmera por mais de 1 segundo recomeça com o centro onde reaparecer.
- **RN-133** Chegar perto da câmera, ir para longe, pular, agachar e dobrar o corpo para a frente não viram passo para o lado.
- **RN-134** Vale igual no "Jogar na TV" e no "Jogar de dois", sem mudar o recado que o celular manda (a direção já vai pronta).
- **RN-135** O começo do jogo diz, à vista, que dá para inclinar ou dar um passo para o lado.

**Parte B: aparelho lento não perde quem joga**
- **RN-136** A parte da imagem que o leitor recebe acompanha quem joga entre duas leituras (pelo mesmo seguidor da RN-96) e abre com o tempo desde a última leitura boa:
  quem dá um passo rápido não fica com o ombro cortado.
- **RN-137** Muda a RN-99: a distância que quem joga pode ter andado cresce com o tempo desde a última leitura boa, sem o teto de 0,6 s que havia. Assim, quem joga e
  pulou para o lado volta a valer na leitura seguinte (antes, até 2 s depois). Continua valendo: outra pessoa que aparece ao lado, com quem joga à vista, é recusada; e o lugar só
  fica livre para outra pessoa depois de 2,5 s.
- **RN-138** Se o leitor não acha ninguém no pedaço que recebeu, o pedaço abre até a imagem inteira em 1,5 s.

**Parte C: o jogo escolhe sozinho o jeito mais rápido de ler**
- **RN-139** Enquanto a pessoa se posiciona (a tela "Fique em pé, parado"), o jogo experimenta os dois jeitos de ler fora do fio do desenho, pela placa de vídeo e pelo processador,
  cerca de 1,5 s cada um, e fica com o mais rápido. A escolha fica guardada no aparelho, junto com a versão do jogo; versão nova, experimenta de novo. Ninguém precisa medir nem ver número.
- **RN-140** Se, com a leitura na placa de vídeo, o desenho ficar abaixo de 24 quadros por segundo durante 5 s seguidos, o jogo volta para o processador e guarda isso.
- **RN-141** A tela `?medir` continua existindo e a escolha feita nela vale sobre a automática.

## Critérios de aceite
- **CA-190** Dada uma pessoa em pé, de tronco reto, que dá um passo de 0,3 m para a direita (criança de 1,20 m e adulto de 1,75 m; celular em pé e tablet deitado), então a direção vai
  para a direita com pelo menos metade da força em até 0,3 s, com 11 leituras por segundo. O mesmo para a esquerda.
- **CA-191** Dada a pessoa parada, só com o tremor da leitura e um balanço de 3 cm, então a direção fica em 0.
- **CA-192** Dada a pessoa que só inclina (5, 8 e 12 graus), então a direção é a mesma de hoje, com diferença de até 0,1.
- **CA-193** Dada a pessoa que deu um passo e ficou lá, então em 10 s a direção volta a 0 sem ela se mexer.
- **CA-194** Dada a pessoa 0,3 m fora do centro que anda 0,6 m para a frente ou para trás, pula, agacha ou dobra o corpo 30 graus para a frente, então a parte do passo não passa de 0,25.
  (Medida só na parte do passo: fora do centro, dobrar o corpo para a frente já parecia inclinação antes desta ficha, pela perspectiva; uma criança 0,3 m fora do centro
  chega a 0,43 de direção. Fica anotado como defeito antigo, fora desta ficha.)
- **CA-195** Dado o jogo aberto no navegador com uma pessoa de mentira que dá um passo para o lado sem inclinar, então a menina anda para aquele lado.
- **CA-196** Dado o começo do jogo, então o texto à vista fala em passo para o lado.
- **CA-197** Dado um aparelho com 1,5 leitura por segundo e quem joga dando um passo de 0,5 m em 0,6 s, então os dois ombros ficam dentro do pedaço que o leitor recebe.
- **CA-198** Dado o mesmo aparelho e um passo de 0,7 m em 0,6 s, então a leitura seguinte de quem joga é aceita.
- **CA-199** Os critérios CA-148 (outra pessoa ao lado é recusada), CA-149 (lugar livre depois de 2,5 s) e CA-150 (quem joga nunca é recusado) continuam passando sem mudar.
- **CA-200** Dado que o leitor não acha ninguém, então em 1,5 s ele passa a receber a imagem inteira.
- **CA-201** Dado um aparelho em que a placa de vídeo lê em 25 ms e o processador em 90 ms (leitores de mentira), então fica valendo a placa de vídeo; com os tempos trocados, o
  processador. A escolha aparece guardada e, na segunda vez, o jogo não experimenta de novo.
- **CA-202** Dado que a placa de vídeo não abre, então vale o processador, sem erro na tela.
- **CA-203** Dada a leitura na placa de vídeo e o desenho a 15 quadros por segundo por 5 s, então o jogo volta para o processador.
- **CA-204** Dada uma escolha feita na tela `?medir`, então a automática não a troca.
- **CA-205** Os arquivos continuam abrindo no Chromium 79 (CA-91) e a `leitura.js` continua cópia da referência (só a linha da versão muda).

## Onde mexe
`comandos.js` (parte A), `dono.js` e `modos.js` (parte B), `modos.js` e `jogo.js` (parte C), `index.html` (texto da RN-135), `leitura.js` (só a versão), testes novos em `teste/`.
Não mexe: a regra de `leitura.js`, `regras.js`, `tv.js`, `canal.js`, cenários, sons.

## Entrega em três versões, cada uma testada e publicada sozinha
1. Parte A (andar para o lado). **Feita na 0.11.4.** Testes: `teste/andar.test.js` (pessoa de números, 8) e `teste/passo.test.js` (jogo aberto, 2). Onze erros plantados, um de cada
   vez: dez mordiam; o que escapou (direção total cedo demais) ganhou teste próprio.
2. Parte B (aparelho lento não perde quem joga).
3. Parte C (escolha sozinha do jeito de ler).

## O que só aparelho de verdade mostra
- Se a placa de vídeo é mesmo mais rápida no celular e no tablet da casa. O computador da conversa não tem placa de vídeo: a parte C é provada com leitores de mentira.
- Se o passo para o lado fica gostoso de jogar para criança (os números 0,2 e 0,7 tronco são um chute bem pensado, fáceis de mudar).
- Como fica voltar para a marca: quem dá um passo, fica 2 s e volta leva a menina um pouco para o outro lado (criança: até 0,32 da força por uns 2,6 s; adulto: 0,10),
  porque o centro já tinha andado. É o combinado da RN-132; se incomodar, o número a mexer é o tempo de 4 s.
- Se o meio do quadril que o leitor de verdade enxerga balança quando a pessoa só inclina ou levanta o braço.

## Revisão independente da parte A (30/12/2026, uma rodada)
Dois achados reproduzidos, consertados com teste antes: uma leitura perdida derrubava o passo que a pessoa segurava (agora segura 0,4 s, como a inclinação); com 2 leituras por
segundo o centro acompanhava na metade da velocidade (agora usa o tempo de verdade entre as leituras). Suspeitas não reproduzidas, deixadas: girar o celular no meio da descida não
recomeça o centro; a tela do começo, num celular de 320 x 568, rola 4 pontos com a frase mais comprida. Sem teste: RN-134 (TV e dois: conferido só lendo o código).

## Fora desta versão
- TV com ligação direta pelo Wi-Fi, sem dar a volta pela internet (próxima ficha).
- Curvas na pista (ficha própria; pedido do dono em 30/12/2026).
- Ver o braço em aparelho de 2 leituras por segundo: só melhora com leitura mais rápida (parte C) ou com um leitor mais leve, que é outra conversa.
- Achados 9 e 11 da revisão da 0.10.4 (duas pessoas ao mesmo tempo; seguidor só dentro do tronco).
