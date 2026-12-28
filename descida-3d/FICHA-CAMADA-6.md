# Descida 3D, camada 6: Jogar na TV (PROPOSTA, nada ligado)

Estado: **espera o "pode" do dono**, porque liga uma conversa entre dois aparelhos (regra zero). Pedido: recado do motor de
câmera de 28/Dez/2026 ("O dono quer a opção 'Jogar na TV' já neste jogo... Não use espelhamento de tela").

## Em uma frase
A TV abre o jogo no navegador dela, mostra 4 letras e desenha tudo; o celular digita as letras, vira só câmera e manda números.

## O que seria usado
| O quê | Qual | Observação |
|---|---|---|
| Serviço de recados | o das salas do Bolinho de Chuva (Supabase Realtime, projeto SolverONE Central) | já existe; nada novo é criado |
| Endereço | `wss://qvdvkqydhnadhewcidia.supabase.co` | a página passa a aceitar conexão só para ele |
| Chave | a chave **pública** das salas, a mesma de `kids/sala-rede.js` | é pública por definição e não abre tabela; fica no jogo, nunca no motor |
| O que passa | direção (-1 a 1), pulo, agacho, braço, um número de ordem e a hora do envio | nunca imagem, pontos do corpo ou nome |
| Custo | zero | franquia grátis de 2 milhões de recados por mês; cada envio conta 2 (sai e chega) |

A 20 envios por segundo são 40 recados por segundo: a franquia dá cerca de **14 horas de jogo por mês**, divididas com os
outros jogos de sala. Por isso o celular só manda quando algo muda (e um sinal de vida por segundo).
Isto muda uma regra de hoje, "nenhuma conexão para fora do site": passaria a valer "só na opção TV, só para este endereço".

## Regras propostas
| # | Regra |
|---|---|
| RN-49 | "Jogar na TV" na tela inicial. Sem tocar nela, nenhuma conexão é aberta |
| RN-50 | A TV abre `descida-3d/tv.html`, mostra 4 letras grandes e o endereço, e funciona com o controle remoto |
| RN-51 | O celular mostra só: ligado ou não, o aviso do momento e "Sair". Não desenha o jogo; a tela não apaga |
| RN-52 | A TV usa a porta única dos comandos (`usarFonte`); regras, obstáculos e pontos são os mesmos |
| RN-53 | Sem recado por 1 s, a descida pausa e a TV diz o porquê; volta sozinha quando o celular volta |
| RN-54 | A TV mostra na tela os quadros por segundo e o atraso do celular até ela |
| RN-55 | O que chega é conferido: número fora da faixa ou recado estranho é ignorado; o primeiro celular que entra fica dono da sala |
| RN-56 | O lado da TV roda no Chromium 79: sem `?.`, `??`, `:has()`, `gap` em flex, `inset`, `:is()` |

## Critérios de aceite
- CA-87: dado o jogo aberto, quando ninguém toca em "Jogar na TV", então nenhuma conexão sai do site.
- CA-88: dado o código certo, quando o celular inclina, pula, agacha e levanta o braço, então a menina da TV faz o mesmo.
- CA-89: dado um código que não existe, então o celular diz isso em até 5 s, com o que fazer.
- CA-90: dada uma partida, quando o celular some, então a TV pausa em até 1,5 s e continua quando ele volta.
- CA-91: dado o Chromium 79, então a página da TV abre sem erro e os dois cenários desenham.
- CA-92: dada uma partida, então o que saiu do celular são só os campos da tabela acima (o teste lê cada recado).
- CA-93: dada a TV ligada, então ela mostra quadros por segundo e atraso.

## Medido em laboratório (28/Dez/2026)
- O three.js do Motor PIXEL, como está, **não abre** no Chromium 79. Uma cópia convertida para esse navegador, com um pequeno
  suprimento de duas funções que faltam, abre e desenha os dois cenários (neve: 25 desenhos, 125 mil triângulos).
- Isso prova que funciona, não que é rápido: o computador do teste não tem placa de vídeo. A TV de verdade é que vai dizer.
- O recado demora cerca de 86 ms pelo serviço (medida do kit do motor de câmera), somados à leitura do corpo.

## Fora desta versão
Dois jogadores, canal direto entre os aparelhos, aplicativo instalado na TV, espelhamento de tela.
Antes de construir: a cópia convertida do three.js é do Motor PIXEL (pedido em `frentes/recados/`).
