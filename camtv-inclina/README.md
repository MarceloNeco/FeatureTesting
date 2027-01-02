# Inclina! — protótipo do motor de câmera num aparelho só

Página de teste, não é jogo do Bolinho de Chuva. Serve para sentir e **medir** a leitura do corpo pela câmera da frente
do celular: inclinar, pular e agachar. O desenho é simples de propósito; o visual fica para o Motor PIXEL depois.

Endereço: `https://solverone.com.br/FeatureTesting/camtv-inclina/`

## Como testar (5 minutos)

1. Abra o endereço no Chrome do celular.
2. Apoie o celular **em pé**, na altura da cintura, e fique a uns **2 metros**, com luz na sua frente.
3. Toque em **Jogar com o corpo** e permita a câmera. Fique parado até o apito: é a calibração.
4. Incline o tronco para os lados para pegar estrelas e desviar das pedras. Quando aparecer a faixa, pule ou agache.
5. Depois toque em **Medir a precisão**: a tela pede cada movimento. No fim, **Copiar o relatório** e cole na conversa.

Se os pés não aparecem, o jogo funciona só inclinando (sem as faixas de pular e agachar).

## O que tem aqui

| Arquivo | O que faz |
|---|---|
| `index.html` | As telas. Barra qualquer conexão para fora do site (inclusive as métricas da biblioteca de visão). |
| `jogo.js` | Câmera, leitura do corpo, os gestos, o jogo, a medição guiada e o relatório. Os limites ficam em `LIM`, no topo. |
| `braco.js` | O braço para cima. Fica fora do `jogo.js` porque o Slide copia a leitura de lá. |
| `teste/` | `node --test camtv-inclina/teste/*.test.js` (precisa do Playwright; uns 15 segundos). |

Usa a biblioteca e os modelos que já estão em `../camtv-fase0/libs/` e o modelo leve do `kids`. Nada vem da internet.

## Privacidade

A imagem da câmera é usada só na hora, dentro do aparelho: não é gravada nem enviada. O relatório e o arquivo de pontos
têm só números. O recorde do dia fica só neste aparelho e não tem nome.

## Limites conhecidos

- Uma medição num celular Android (28/Dez/2026): inclinação boa; pulo e agachamento ainda sem confirmação.
- Só português (página de teste).
- Uma pessoa por vez. Quem passa atrás pode confundir.
- Versão 0.2.2 (02/Jan/2027): na TV o jogo desenha em imagem menor (até 1280 x 720), porque a TV LG medida faz 40 quadros por segundo em 1920 x 1080 e 60 em 1280 x 720. No celular nada muda. Conferido em navegador de teste fingindo ser a TV; ainda não visto na TV.
- Versão 0.2.1 (01/Jan/2027): o braço para cima conta uma vez por subida, mesmo quando o leitor perde o punho por um instante, e não dispara com a pessoa inclinando de braços abertos. Conferido com corpo inventado; ainda não medido num celular.
- Versão 0.2.0 (28/Dez/2026): gesto novo "braço para cima" (no jogo, quebra a pedra à frente; na medição, 5 vezes); altura do quadril medida em pixels (a régua mudando criava subida ou descida falsa); alvos com 5 s; pulo, agachamento e braço terminam assim que a contagem fecha.
- Versão 0.1.4 (28/Dez/2026): limite do agachamento de 0,35 para 0,28 (quarta medição: 1 de 3, com descida máxima de 0,39).
- Versão 0.1.3 (28/Dez/2026): na medição, a inclinação confortável é medida sem a bolinha (ela fazia a pessoa parar na ponta) e os alvos ganharam palavra grande (ESQUERDA, DIREITA, CENTRO).
- Versão 0.1.2 (28/Dez/2026): direção cheia em 10° (segunda medição: 10° confortáveis; pulo 6 de 5 e agachamento 3 de 3) e o relatório separa o tempo de começar a se mexer do tempo de chegar no alvo.
- Versão 0.1.1 (28/Dez/2026): direção afinada com a primeira medição num celular (folga 3°, cheio 13°) e régua do corpo consertada (pulo e agachamento contavam zero).
- Os limites de pulo e agachamento são um ponto de partida; a medição serve para afinar.
