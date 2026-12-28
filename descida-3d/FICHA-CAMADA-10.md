# Ficha: Slide, resposta em aparelho lento (0.10.3)

Pedido do dono (28/12/2026), com um vídeo da família jogando num tablet infantil: "O delay tá muito grande !!!!".
Medido no vídeo: perto de meio segundo entre inclinar o corpo e a boneca ir para o lado. O jogo rodava no próprio tablet, sem TV.
A causa provável é o tempo de cada leitura do corpo; o tablet não foi medido por dentro.

## Regras
- **RN-96** Quando cada leitura do corpo demora mais de 90 ms, o jogo segue o movimento dos ombros e do quadril na imagem da câmera, em cinza e pequena, a cada quadro, a partir da última leitura.
  A leitura completa continua corrigindo. Em aparelho rápido nada muda.
- **RN-97** Se a imagem não ajuda (escuro demais, alguém passou na frente, leitura velha de mais de 1,2 s), vale só a leitura completa, como antes.
- **RN-98** A imagem pequena fica só na memória, dentro do aparelho, e é trocada a cada quadro. Vale também para o celular que é câmera da TV.

## Critérios de aceite
- **CA-143** Dada uma leitura que demora 400 ms e uma pessoa que inclina de um lado para o outro, então o ângulo usado no jogo anda no máximo 120 ms atrás do corpo (sem isso, mais de 400).
- **CA-144** Dada a mesma pessoa que abaixa, então a altura dos ombros acompanha do mesmo jeito.
- **CA-145** Dada uma leitura rápida (até 90 ms), então nada é seguido pela imagem.
- **CA-146** Dada a imagem que muda de repente (alguém na frente), então nada é inventado: espera a próxima leitura.
- **CA-147** Dado o jogo aberto no navegador com leitura de 400 ms, então a direção vira em até 250 ms depois do corpo.
