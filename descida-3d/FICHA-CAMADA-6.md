# Descida 3D, camada 6: Jogar na TV

Estado: **aprovada pelo dono em 28/Dez/2026** ("Pode ligar o Jogar na TV e construir"). Pedido: recado do motor de
câmera de 28/Dez/2026 ("O dono quer a opção 'Jogar na TV' já neste jogo... Não use espelhamento de tela").

## Em uma frase
A TV abre o jogo no navegador dela, mostra 4 letras e desenha tudo; o celular digita as letras, vira só câmera e manda números.

## O que seria usado
| O quê | Qual | Observação |
|---|---|---|
| Serviço de recados | o das salas do Bolinho de Chuva (Supabase Realtime, projeto SolverONE Central) | já existe; nada novo é criado |
| Endereço | `wss://qvdvkqydhnadhewcidia.supabase.co` | a página passa a aceitar conexão só para ele |
| Chave | a chave **pública** das salas, a mesma de `kids/sala-rede.js` | é pública por definição e não abre tabela; fica no jogo, nunca no motor |
| O que passa | direção (-1 a 1), pulo, agacho, braço (quantos e de que lado), se o corpo está à vista, o cenário escolhido, um número de ordem, a hora do envio, o atraso medido e um apelido sorteado para o celular | nunca imagem, pontos do corpo ou nome |
| Custo | zero | franquia grátis de 2 milhões de recados por mês; cada envio conta 2 (sai e chega) |

A 20 envios por segundo são 40 recados por segundo: a franquia dá cerca de **14 horas de jogo por mês**, divididas com os
outros jogos de sala. Por isso o celular só manda quando algo muda (e um sinal de vida a cada 0,4 s; com 1 por segundo a TV pausaria à toa).
Isto muda uma regra de hoje, "nenhuma conexão para fora do site": passa a valer "só na opção TV, só para este endereço".

## Regras
| # | Regra |
|---|---|
| RN-49 | "Jogar na TV" na tela inicial. Sem tocar nela, nenhuma conexão é aberta |
| RN-50 | A TV abre `descida-3d/tv.html`, mostra 4 letras grandes, e funciona com o controle remoto (OK começa e liga o som; Voltar sai da descida) |
| RN-57 | Com o celular ligado e o corpo à vista, a descida começa levantando um braço, ou com OK no controle; no fim, do mesmo jeito, joga de novo |
| RN-51 | O celular mostra só: ligado ou não, o aviso do momento e "Sair". Não desenha o jogo; a tela não apaga |
| RN-52 | A TV usa a porta única dos comandos (`usarFonte`); regras, obstáculos e pontos são os mesmos |
| RN-53 | Sem recado por 1,2 s, a descida pausa e a TV diz o porquê; volta sozinha quando o celular volta |
| RN-54 | A TV mostra na tela os quadros por segundo e o atraso do celular até ela |
| RN-55 | O que chega é conferido: número fora da faixa ou recado estranho é ignorado; o primeiro celular que entra fica dono da sala |
| RN-56 | O lado da TV roda no Chromium 79: sem `?.`, `??`, `:has()`, `gap` em flex, `inset`, `:is()` |

## Critérios de aceite
- CA-87: dado o jogo aberto, quando ninguém toca em "Jogar na TV", então nenhuma conexão sai do site.
- CA-88: dado o código certo, quando o celular inclina, pula, agacha e levanta o braço, então a menina da TV faz o mesmo.
- CA-89: dado um código que não existe, então o celular diz isso em até 5 s, com o que fazer.
- CA-90: dada uma partida, quando o celular some, então a TV pausa em até 1,5 s e continua quando ele volta. Câmera travada ou celular guardado: pausa em até 3 s, em vez de repetir a última pose. TV recarregada fica com as mesmas letras. No fim, celular sumido por 5 s devolve a TV à sala.
- CA-91: dado o Chromium 79, então a página da TV abre sem erro e os dois cenários desenham.
- CA-92: dada uma partida, então o que saiu do celular são só os campos da tabela acima (o teste lê cada recado).
- CA-93: dada a TV ligada, então ela mostra quadros por segundo e atraso.
- CA-94: dado o corpo à vista, quando a pessoa levanta um braço (ou aperta OK), então a descida começa; no fim, começa outra.
- CA-95: dado um segundo celular ou um recado estranho, então a partida de quem está jogando não muda. Quem perdeu a vez para outro celular é avisado.

## Medido em laboratório (28/Dez/2026)
- O three.js do Motor PIXEL, como está, **não abre** no Chromium 79. Uma cópia convertida para esse navegador, com um pequeno
  suprimento de duas funções que faltam, abre e desenha os dois cenários (neve: 25 desenhos, 125 mil triângulos).
- Isso prova que funciona, não que é rápido: o computador do teste não tem placa de vídeo. A TV de verdade é que vai dizer.
- O recado demora cerca de 86 ms pelo serviço (medida do kit do motor de câmera), somados à leitura do corpo.

## Fora desta versão
Dois jogadores, canal direto entre os aparelhos, aplicativo instalado na TV, espelhamento de tela.
A cópia convertida do three.js fica em `tv2021/` só até o Motor PIXEL publicar a dele (pedido em `frentes/recados/`); aí esta pasta sai.

## Acréscimo 0.10.1: a TV se reconhece sozinha
O dono abriu o jogo na TV e parou na tela do celular (28/12/2026): "Devia ter uma opção para dizer que esse daqui é a TV, ou até detectar, que
senão é sacanagem ficar digitando aquele endereço grande inteiro, né?"
- **RN-85** Navegador de TV (LG, Samsung, Android TV, Fire TV) abre direto na tela das 4 letras; a sala é ligada sem toque só nesse caso.
- **RN-86** Em qualquer tela, "Jogar na TV" tem o botão "Esta tela é a TV". O endereço ensinado é o curto, solverone.com.br/kids.
- **CA-130** Dado o endereço comum aberto numa TV, então aparecem as 4 letras. Celular, tablet e computador continuam na tela inicial.
- **CA-131** Dada uma TV que não foi reconhecida, quando se toca em "Jogar na TV" e "Esta tela é a TV", então aparecem as 4 letras.

## Acréscimo 0.10.2: começar sem depender do gesto
Primeira vez na TV de verdade, com a família (28/12/2026): "Minha filha levanta o braço, eu tento levantar o braço, o negócio não funciona." O gesto exigia um braço
alto e o outro embaixo, os dois bem vistos.
- **RN-87** Ligado o celular e vista a pessoa por 3 segundos, a primeira descida começa sozinha, com a contagem escrita na TV. Quem saiu com Voltar não é puxado de volta.
- **RN-88** Para começar ou repetir vale qualquer braço para cima, um ou os dois, mesmo com o outro mal visto; o OK do controle; ou o botão "Começar" no celular.
- **RN-89** O celular ligado mostra o que a câmera vê, com o desenho do corpo por cima. A TV diz quando não vê a pessoa e o que fazer.
- **CA-132** Dada a pessoa vista e parada, então a descida começa sem gesto nenhum; depois do Voltar, não.
- **CA-133** Dado o fim, quando levanta os dois braços, ou um com o outro mal visto, então joga de novo.
- **CA-134** Dado o botão "Começar" no celular, então a descida começa na TV. Dada a pessoa fora da câmera, então a TV diz.
