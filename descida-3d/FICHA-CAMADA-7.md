# Descida 3D, camada 7: em dupla (FICHA COMPLETA, esperando o "pode" do dono)

**Para que serve:** duas pessoas descem a mesma ladeira ao mesmo tempo, uma contra a outra, cada uma no seu aparelho.
Pedido do dono (28/Dez/2026): "jogar em dupla... cada um no seu celular... 2 dispositivos, um competindo contra o outro." No máximo dois.
Não depende da TV (dono, 28/Dez/2026). Vale com o corpo ou com o dedo, no celular, no tablet ou no computador.

## O que passa entre os dois
Só números, pelo mesmo serviço de recados do "Jogar na TV", e só depois do toque em "Jogar de dois". A imagem da câmera nunca sai do aparelho.
Nada fica guardado. Cada aparelho desenha tudo sozinho (dono: "a renderização... fica local em cada dispositivo. Você só manda os dados mínimos").

| Recado | Conteúdo | Quando |
|---|---|---|
| convite | apelido sorteado, versão do jogo, cenário e semente da pista | ao entrar |
| pronto | sim ou não | ao tocar em "Pronto" |
| relógio | ida e volta, para medir a rede e acertar os dois relógios | na sala, por 3 s; depois 1 por segundo |
| estou aqui | metros, lado, altura, velocidade, agachado ou não, pontos | até 10 por segundo |
| joguei | qual, de que lado, em que instante | no arremesso |
| levei | instante e tipo (bola ou esbarrão) | quem foi acertado avisa |

## Regras
| # | Regra |
|---|---|
| RN-60 | Um convida e recebe 4 letras; o outro digita; os dois veem "ligados" e apertam "Pronto"; aí vem a contagem, junto nos dois |
| RN-61 | A mesma pista, com os mesmos obstáculos e estrelas (nasce da mesma semente). Cada um vê o outro descendo, com roupa de outra cor |
| RN-62 | Encostar um no outro desacelera os dois e empurra cada um para o seu lado |
| RN-63 | O arremesso acerta o outro: tomate na grama, bola de neve na neve. Na neve, depois de jogar, a menina se abaixa sozinha e faz a próxima bola |
| RN-64 | Quem é acertado cai de brincadeira e perde velocidade: na neve tomba, no papelão gira. Nada violento. Depois, 2 s sem poder ser acertado |
| RN-65 | Antes do "Pronto" o jogo mede a rede. Lenta (ida e volta acima de 300 ms, ou falhando): "A gente testou a rede e ela não está muito rápida. Quer ir mesmo assim?" |
| RN-66 | Só vai ao ar se a prova com atraso e falha de rede simulados não mostrar tranco no movimento do outro |
| RN-67 | Entre um recado e outro, o aparelho completa o movimento do outro jogador |
| RN-68 | Quando os aparelhos discordam, vale o de quem foi acertado: ninguém cai por algo que não viu |
| RN-69 | Se um sai ou perde a rede por 5 s, o outro é avisado e termina a descida sozinho |
| RN-79 | Ganha quem chegar mais longe em 60 s; empate até 1 m se decide nos pontos. No fim: quem ganhou, "De novo" (os dois tocam) e "Sair" |

## Critérios de aceite
- **CA-110** Dado o código certo, quando os dois tocam em "Pronto", então a contagem termina nos dois com menos de 0,15 s de diferença.
- **CA-111** Dada a mesma semente, então as 60 fileiras de obstáculos são iguais nos dois.
- **CA-112** Dada a rede com 150 ms e 5 % de falha, então o outro anda sem salto maior que 0,5 m de um quadro para o outro.
- **CA-113** Dado o esbarrão, então os dois perdem velocidade, uma vez só.
- **CA-114** Dada a bola que acerta, então quem levou cai, os dois veem, e por 2 s não cai de novo.
- **CA-115** Dada a rede lenta, então aparece a pergunta da RN-65, e "Sim" deixa jogar.
- **CA-116** Dado quem sai no meio, então o outro é avisado em até 6 s e termina a descida.
- **CA-117** Dada uma partida inteira, então saíram só os campos da tabela, menos de 13 recados por segundo de cada lado.
- **CA-118** Sem tocar em "Jogar de dois", nenhuma conexão. Terceiro celular é recusado, com aviso.
- **CA-119** Com os dois na tela, a cena continua com menos de 45 desenhos e até 320 mil triângulos.

## Desempenho e gasto
Um boneco a mais na tela. Uma partida passa cerca de 1.300 recados. Antes de construir, conferir na página do serviço a franquia grátis do mês e
escrever aqui quantas partidas cabem, somando o que as salas do Bolinho de Chuva já usam.

## Fora desta versão
Três ou mais pessoas, dois no mesmo aparelho, conversa por voz, ranking na internet, jogar em dupla com cada um numa TV.
