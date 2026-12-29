# Ficha: Slide, resposta em aparelho lento (0.10.3)

Pedido do dono (28/12/2026), com um vídeo da família jogando num tablet infantil: "O delay tá muito grande !!!!".
Medido no vídeo: perto de meio segundo entre inclinar o corpo e a boneca ir para o lado. O jogo rodava no próprio tablet, sem TV.
A causa provável é o tempo de cada leitura do corpo; o tablet não foi medido por dentro.

## Regras
- **RN-96** Quando cada leitura do corpo demora mais de 130 ms, o jogo segue o movimento dos ombros e do quadril na imagem da câmera, em cinza e pequena, a cada quadro, a partir da última leitura.
  A leitura completa continua corrigindo. Em aparelho rápido nada muda.
- **RN-97** Se a imagem não ajuda (escuro demais, alguém passou na frente, leitura velha de mais de 1,2 s), vale só a leitura completa, como antes.
- **RN-98** A imagem pequena fica só na memória, dentro do aparelho, e é trocada a cada quadro. Vale também para o celular que é câmera da TV.

- **RN-99** O jogo fica com quem começou (Marcelo, 28/12/2026: "passa uma outra pessoa pertinho, assim, ele já muda o foco"). Uma leitura que pula para longe ou muda muito de tamanho é de
  outra pessoa e não vale. Só depois de 2,5 s sem quem jogava o lugar fica livre para outra.
- **RN-100** O leitor só recebe a parte da imagem em volta de quem joga; o resto vai pintado de preto. Em aparelho lento a imagem vai menor.
- **RN-101** Quem joga perto da câmera, com o quadril na borda de baixo ou fora dela, continua sendo lido: virar, agachar e pular valem. (No vídeo do dono era este o caso, e a leitura era jogada fora.)
- **RN-102** Levantar um braço para começar vale com a mão acima do ombro ou o cotovelo na altura dele, de qualquer lado, mesmo com a mão fora da imagem ou mal vista. Enquanto o braço está no alto, o pedido se repete.
- **RN-103** Com leitura lenta, o desenho já começa mais leve.
- **RN-104** A TV conta ao celular em que tela está e, se não conseguiu abrir o cenário, por quê. O celular mostra isso escrito. (Marcelo, 28/12/2026: "o botão no celular de começar não vai".)
- **RN-105** O pedido de começar se repete até a TV confirmar. Sem confirmação em 12 s, o celular diz o que fazer.
- **RN-106** Uma falha ao abrir nunca deixa a TV presa: o pedido seguinte tenta de novo.
- **RN-107** O jogo abre também em aparelho sem o 3D novo (WebGL 2), como podem ser as TVs de 2021: nesse caso usa uma cópia do three.js r158, o último que desenha com o WebGL 1
  (pasta `semwebgl2/`, convertida para o Chromium 79, licença ao lado). O desenho é o mesmo, sem o tratamento de imagem da neve. (Provado só em laboratório: não se sabe se a TV do dono é assim.)
- **RN-108** A TV confere ao abrir se consegue desenhar. Se não consegue, diz isso na tela, antes de qualquer celular ligar.
- **RN-109** (revisão independente de 28/12/2026) A TV e o celular dizem a versão um ao outro. Diferentes: a TV busca a versão nova e se recarrega sozinha (até 2 vezes), e o celular avisa.
  A TV mostra a versão embaixo das letras. Falha de rede ao carregar na TV também recarrega.
- **RN-110** Com poucos quadros por segundo o jogo não anda em câmera lenta: o tempo do jogo acompanha o relógio (até 0,25 s por quadro).
- **RN-111** Um erro num quadro não congela a tela: o jogo volta para o começo com o motivo, e dá para jogar de novo. Abrir o cenário tem prazo de 30 s.
- **RN-112** A nitidez que o aparelho aguentou fica guardada nele, e cai mais depressa quando o desenho está muito lento.
- **RN-113** A leitura só encolhe a pessoa (RN-101) quando o quadril passa da borda; quem está longe continua valendo como antes.

- **RN-114** No computador (mouse e teclado) o jogo fala do teclado, não do dedo: o botão do começo diz "Descer com o teclado", as teclas ficam escritas embaixo dele e no pé da tela durante a descida (← → vira, ↑ pula, ↓ agacha, X joga, Esc sai). Enter começa e joga de novo. No celular e na TV nada muda. (Marcelo, 29/12/2026, com foto: "como é que joga no desktop?")
- **RN-115** A tela das letras só abre em TV, ou quando a pessoa escolhe "Esta tela é a TV" (`?tv=sim`). O endereço `?tv` que vem da estante é só um palpite: em computador, celular e tablet abre o começo normal; em aparelho desconhecido, sem toque e que não é computador, vale como TV. (Marcelo, 29/12/2026: "se for na TV, continua tentando detectar [...] Mas ele não tem que forçar eu entrar com esse código se eu tiver num tablet, num desktop, num celular".) Escolhida num aparelho que não é TV, ela mostra "Jogar aqui, sem TV", que leva ao começo.

## Critérios de aceite
- **CA-143** Dada uma leitura que demora 400 ms e uma pessoa que inclina de um lado para o outro, então o ângulo usado no jogo anda no máximo 120 ms atrás do corpo (sem isso, mais de 400).
- **CA-144** Dada a mesma pessoa que abaixa, então a altura dos ombros acompanha do mesmo jeito.
- **CA-145** Dada uma leitura rápida (até 130 ms), então nada é seguido pela imagem.
- **CA-146** Dada a imagem que muda de repente (alguém na frente), então nada é inventado: espera a próxima leitura.
- **CA-147** Dado o jogo aberto no navegador com leitura de 400 ms, então a direção vira em até 250 ms depois do corpo.
- **CA-148** Dada outra pessoa que aparece ao lado ou bem mais perto da câmera, então a leitura dela é recusada e quem jogava continua valendo quando volta a ser visto.
- **CA-149** Dado que quem jogava saiu há mais de 2,5 s, então a próxima pessoa é aceita.
- **CA-150** Dado quem joga andando de lado, inclinando ou pulando, então ele nunca é recusado.
- **CA-151** Dado o jogo no navegador, então o que chega ao leitor é preto longe de quem joga.
- **CA-152** Dada uma leitura de 250 ou 400 ms, então pelo menos 9 de 10 agachadas e pulos valem, em até 350 ms, e balançar para os lados não vira nem um nem outro.
- **CA-153** O mesmo com o quadril fora da imagem.
- **CA-154** Dado um braço no alto (mão fora da imagem, ou com certeza de 0,3, ou só o cotovelo erguido), então vale; braços soltos ou abertos, não. Sem ver o quadril também vale.
- **CA-155** Dada uma TV que não desenha em 3D, quando se toca em Começar, então o celular mostra que a TV recebeu e o motivo.
- **CA-156** Dado que os primeiros pedidos se perdem na internet, então a TV começa mesmo assim.
- **CA-157** Dado um erro qualquer ao abrir, então o próximo Começar funciona.
- **CA-158** Dado um navegador sem WebGL 2, quando se joga no sítio e na neve, então a descida roda, com a menina na tela, sem erro de página nem de desenho.
- **CA-159** A cópia em `semwebgl2/` é o three.js r158 e não tem nada novo demais para o Chromium 79.
- **CA-160** Dada uma TV sem 3D nenhum, então a tela das letras já avisa.
- **CA-161** Dados TV e celular em versões diferentes, então a TV se recarrega no máximo 2 vezes e o celular mostra o aviso de versão.
- **CA-162** Dado o desenho a 8 quadros por segundo, então em 3 s de relógio o jogo anda pelo menos 2,5 s.
- **CA-163** Dado um erro no meio de um quadro, então aparece o começo com o motivo e a partida seguinte roda.
- **CA-164** Dada a pessoa inteira na imagem, os pontos passam iguais; com o quadril fora, encolhem só o que precisa.
- **CA-165** Dada a nitidez 3 guardada, o jogo já abre nela.
- **CA-166** Dado um computador, então o começo diz "teclado" e mostra as teclas; Enter começa; durante a descida as teclas continuam à vista, sem ficar em cima dos botões; setas viram, pulam e agacham, X joga e Esc sai.
- **CA-167** Dado um celular, então nada de teclado aparece.
- **CA-168** Dada a tela das letras num computador, então há "Jogar aqui, sem TV", dentro da tela, que abre o começo sem o código; numa TV de verdade, não há.
- **CA-169** Dado o endereço com `?tv` ou `?tv=auto`, quando aberto em computador Windows, Mac ou Linux, celular ou tablet, então aparece o começo, sem letras e sem conexão; em TV (LG, Samsung, Fire TV, Android TV ou desconhecida sem toque), aparecem as letras.
