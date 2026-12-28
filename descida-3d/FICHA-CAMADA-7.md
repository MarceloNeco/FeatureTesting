# Descida 3D, camada 7: em dupla (versão 0.10.0)

**Para que serve:** duas pessoas descem a mesma ladeira ao mesmo tempo, uma contra a outra, cada uma no seu aparelho.
Pedido do dono (28/Dez/2026): "jogar em dupla... cada um no seu celular... 2 dispositivos, um competindo contra o outro." No máximo dois.
Aprovado pelo dono em 28/Dez/2026 ("Pode sim."), com a mesma ligação pela internet do "Jogar na TV". Não depende da TV. Vale com o corpo ou com o dedo, no celular, no tablet ou no computador.

## O que passa entre os dois
Só números, pelo mesmo serviço de recados do "Jogar na TV", e só depois do toque em "Jogar de dois". A imagem da câmera nunca sai do aparelho.
Nada fica guardado. Cada aparelho desenha tudo sozinho (dono: "a renderização... fica local em cada dispositivo. Você só manda os dados mínimos").

| Recado | Conteúdo | Quando |
|---|---|---|
| oi, olá, cheia, tchau | apelido sorteado, versão do jogo e cenário | ao entrar e ao sair |
| r (relógio e sala) | ida e volta da rede, "pronto", número da partida, hora da largada, semente da pista, resultado final | 4 por segundo na sala; 1 por segundo na descida |
| a (estou aqui) | hora, metros, lado, altura, velocidades, agachado, tonto, no ar, pontos, o último arremesso, quantas vezes levou e quantos esbarrões | até 8 por segundo |

Arremesso, "levei" e esbarrão vão como contas dentro do "estou aqui": se um recado se perde, o seguinte traz tudo.

## Regras
| # | Regra |
|---|---|
| RN-60 | Um convida e recebe 4 letras; o outro digita; os dois veem "ligados" e apertam "Pronto"; aí vem a contagem, junto nos dois |
| RN-61 | A mesma pista, com os mesmos obstáculos e estrelas (nasce da mesma semente). Cada um vê o outro descendo, com roupa de outra cor |
| RN-62 | Encostar um no outro desacelera os dois e empurra cada um para o seu lado |
| RN-63 | O arremesso acerta o outro: tomate na grama, bola de neve na neve. Na neve, depois de jogar, a menina se abaixa sozinha e faz a próxima bola |
| RN-64 | Quem é acertado cai de brincadeira e perde velocidade: na neve tomba, no papelão gira. Nada violento. Depois, 2 s sem poder ser acertado |
| RN-82 | Quem está mais de 10 m atrás desce até 15 % mais depressa (vácuo), para os dois se encontrarem. Os arremessos voltam, um a cada 5 s, até 5 |
| RN-83 | O arremesso mira o outro quando ele está de 8 m atrás a 28 m à frente; senão, mira o obstáculo. A bola leva 0,9 s para chegar, com aviso na tela de quem vai levar: sair do lugar, pular ou agachar escapa. Acertar vale 30 pontos |
| RN-84 | Na dupla o jogo não pausa: a hora é a mesma nos dois. Se a câmera perde a pessoa, o boneco segue reto com o aviso. Os ajustes ficam escondidos e a pista é a padrão. Não vale recorde |
| RN-65 | Antes do "Pronto" o jogo mede a rede. Lenta (ida e volta acima de 300 ms, ou falhando): "A gente testou a rede e ela não está muito rápida. Quer ir mesmo assim?" |
| RN-66 | Só vai ao ar se a prova com atraso e falha de rede simulados não mostrar tranco no movimento do outro |
| RN-67 | Entre um recado e outro, o aparelho completa o movimento do outro jogador |
| RN-68 | Quando os aparelhos discordam, vale o de quem foi acertado: ninguém cai por algo que não viu |
| RN-69 | Se um sai ou perde a rede por 5 s, o outro é avisado e termina a descida sozinho |
| RN-79 | Ganha quem chegar mais longe em 60 s; empate até 1 m se decide nos pontos. No fim: quem ganhou, "De novo" (os dois tocam) e "Sair" |

## Critérios de aceite
- **CA-110** Dado o código certo, quando os dois tocam em "Pronto", então a contagem termina nos dois com menos de 0,15 s de diferença.
- **CA-111** Dada a mesma semente, então as 60 fileiras de obstáculos são iguais nos dois.
- **CA-112** Dada a rede com 150 ms e 5 % de falha, então o outro nunca pula mais de 0,5 m além do que andaria entre dois quadros.
- **CA-113** Dado o esbarrão, então os dois perdem velocidade, uma vez só.
- **CA-114** Dada a bola que acerta, então quem levou cai, os dois veem, e por 2 s não cai de novo.
- **CA-115** Dada a rede lenta, então aparece a pergunta da RN-65, e "Sim" deixa jogar.
- **CA-116** Dado quem sai no meio, então o outro é avisado em até 6 s e termina a descida.
- **CA-117** Dada uma partida inteira, então saíram só os campos da tabela, menos de 13 recados por segundo de cada lado.
- **CA-118** Sem tocar em "Jogar de dois", nenhuma conexão. Terceiro celular é recusado, com aviso.
- **CA-123** Dada uma bola a caminho, quando a pessoa sai mais de 1 m do lugar, pula ou agacha, então não leva.
- **CA-124** Dado o fim, então os dois mostram o mesmo vencedor, e "De novo" nos dois começa outra partida, com outra pista.
- **CA-125** Dado o link mandado pelo convite, então basta um toque para entrar.
- **CA-126** Cada cenário começa a partida com a sua música própria; as outras do acervo vêm depois.
- **CA-127** Dado o fim, quando o outro ainda está terminando, então o jogo espera por ele em vez de dizer que saiu; se ele sai, o aviso aparece uma vez só.
- **CA-128** Dada a câmera negada no "Pronto, com o corpo", então a sala continua e a pessoa pode ir com o dedo.
- **CA-129** Dado quem convidou fora do jogo (mandando o convite), então quem entra continua procurando por até 1 minuto, e os dois se ligam quando ele volta. Na sala, sumir por até 30 s não desfaz a dupla.
- **CA-119** Com os dois na tela, a cena continua com menos de 45 desenhos e até 320 mil triângulos.

## Desempenho e gasto
Um boneco a mais na tela, com os mesmos arquivos (só as cores mudam no desenho). Franquia grátis do serviço, conferida na documentação dele em
28/Dez/2026: 2 milhões de recados por mês, contando cada recado uma vez para quem manda e uma para quem recebe, e 100 por segundo somando tudo.
Uma partida gasta cerca de 2.500 contando os dois lados: cabem perto de 800 partidas por mês, menos o que as salas do Bolinho de Chuva e a TV usarem.
Por segundo, cada dupla usa uns 36: **duas duplas ao mesmo tempo cabem; três já passam do limite** e o serviço pode derrubar a ligação.

## Músicas próprias
Duas instrumentais de 65 s feitas no ElevenLabs em 28/Dez/2026 com o "pode" do dono (974 créditos): "Ladeira Abaixo" (papelão) e "Avalanche" (esqui). Moram em `musicas/`.

## Fora desta versão
Três ou mais pessoas, dois no mesmo aparelho, conversa por voz, ranking na internet, jogar em dupla com cada um numa TV.
