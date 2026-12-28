# Ficha: Descida 3D, camada 1 (caixa cinza)

28/Dez/2026. "Pode" do dono em 28/Dez/2026. Protótipo no laboratório; onde o jogo vai morar é decisão posterior dele.

## Para que serve
Acertar, com formas simples, a sensação de descer controlando com o corpo num celular só, e provar que o 3D e a leitura do
corpo cabem juntos a 30 quadros por segundo.

## Regras
- **RN-1** Só inclinar. Pulo e agachamento não fazem nada nesta camada (entraram na camada 2, versão 0.3.0).
- **RN-2** A leitura do corpo é a do `camtv-inclina/jogo.js`, copiada sem mudança (limites: folga 3°, cheio 13°).
- **RN-3** Descida sem fim, sem pontos. Bater freia para 35 % da velocidade e dá 1,2 s sem nova batida. A borda segura e freia para 70 %.
- **RN-4** Toda fileira de obstáculos tem uma passagem, e dá tempo de ir de uma passagem à seguinte. Ficar parado no meio não basta.
- **RN-5** Ajustes na tela: velocidade, largura da pista, espaço entre obstáculos, distância da câmera, força da inclinação e
  boneco em pé ou sentado. Ficam no aparelho. Abrir os ajustes pausa.
- **RN-6** Quatro jeitos de ler: junto do desenho sem limite, junto com até 15 leituras por segundo, separado (outra fila, na
  placa de vídeo) e separado no processador (não disputa a placa com o desenho). Cada um aquece até a leitura engrenar.
  "Medir a velocidade" compara os quatro com o desenho sozinho, mostra os números e guarda o melhor. Sem medição, vale o separado no
  processador (o melhor no laboratório). Se o separado não abrir, usa o junto com 15.
- **RN-7** Abaixo de 28 quadros por segundo, a nitidez cai um degrau. Na medição ela fica fixa, para comparar igual com igual.
- **RN-8** Sem ver a pessoa por 5 s, pausa. Câmera negada ou ausente: aviso claro e jogo com o dedo ou o teclado.
- **RN-9** Imagem da câmera não é gravada nem enviada; nenhuma conexão para fora do site. O relatório só tem números.
- **RN-11** Entrar e sair com a câmera: cancelar ou sair vale na hora e desliga a câmera, mesmo com a permissão ou o modelo
  ainda chegando; nada de uma sessão antiga mexe na nova. Jogar de novo não acumula leituras.
- **RN-12** Tela apagada ou outro app durante a medição: ela para, avisa e não guarda nada. Voltando ao jogo, a tela volta a
  ficar acesa. Câmera que cai no meio: solta a direção, avisa e volta ao início.
- **RN-13** Leituras por segundo contam só o tempo de jogo, sem as pausas.
- **RN-10** Three.js vem do Motor PIXEL (`/motor-pixel/1.0/`), cópia única da plataforma, sem CDN.

## Critérios de aceite
- **CA-1** Dado o arquivo do Inclina!, quando comparo a leitura, então os dois textos são iguais.
- **CA-2** Dada qualquer combinação extrema dos ajustes, quando gero 300 fileiras, então todas têm passagem alcançável.
- **CA-3** Dado o boneco parado no meio, quando desce 60 s, então bate ao menos uma vez.
- **CA-4** Dada uma inclinação para a direita, então o boneco vai para a direita, na física e na tela.
- **CA-5** Dada uma batida, então a velocidade cai, volta sozinha, e não há segunda batida em 1,2 s.
- **CA-6** Dado um quadro lento (0,05 s) na velocidade máxima, então o boneco não atravessa obstáculo.
- **CA-7** Dada a tecla ou o dedo, então o boneco vira, e volta ao centro da direção ao soltar.
- **CA-8** Dada a câmera negada, então aparece o aviso e o jogo com o dedo abre.
- **CA-9** Dado um ajuste mudado, então vale na hora e continua depois de recarregar; "voltar ao padrão" desfaz.
- **CA-10** Dados os resultados da medição, então escolhe o jeito com 30 quadros e mais leituras; sem nenhum em 30, o de mais quadros.
- **CA-11** Dada a página inteira em uso, então nenhum pedido sai do site, nem pela fila separada.
- **CA-12** Dada a leitura separada, então ela alimenta a mesma regra de leitura do Inclina!.
- **CA-13** Dada a pessoa fora da câmera por 5 s, então pausa, e volta quando ela volta.
- **CA-15** Dado o boneco na borda, em pé ou sentado, com a tela em pé ou deitada, então aparece inteiro; obstáculo que já
  passou some e não tapa o boneco.
- **CA-16** Dadas três sessões seguidas com o corpo, então a terceira faz tantas leituras por segundo quanto a primeira.
- **CA-17** Dado "Voltar" com a permissão pendente, então a câmera não fica ligada e "Descer com o dedo" abre na hora.
- **CA-18** Dado "Sair" no meio da medição, então a câmera desliga e "Descer com o dedo" abre na hora.
- **CA-19** Dada a tela apagada na medição, então ela para, avisa, desliga a câmera e não guarda jeito nenhum.
- **CA-20** Dada a volta ao jogo com a câmera ligada, então a trava de tela é pedida de novo.
- **CA-21** Dada a câmera caída no meio do jogo, então volta ao início com o aviso.
- **CA-22** Dada uma pausa longa nos ajustes, então as leituras por segundo do relatório não passam das da câmera.
- **CA-14** No celular do dono: 30 quadros por segundo ou mais com a leitura ligada. **Sem teste automático**: só o aparelho dele responde.

## Desempenho desde o desenho
Um aparelho, sem banco nem rede. Teto: 33 ms por quadro. Objetos repetidos num desenho só (menos de 25 desenhos por quadro).

## Fora desta versão
Pontos, recorde, fim de partida, dificuldade crescente (camada 2); modelos, cenários, neve, personagem, sons próprios (camada 3);
pulo, agachamento, curvas na pista, TV, inglês e espanhol (página de teste).

## Referências do dono para a camada 3 (só texto; as imagens não entram neste repositório público)
Cinco esportes (esqui, surfe, skate, sandboard e patins), vistos de frente e de costas, em seis poses: base, esquerda, direita,
agachado, pernas abertas e pulo. E uma menina descendo de papelão numa ladeira de grama de sítio, vista de costas, sentada, com
21 poses (inclinações, curva forte, freio com os pés, equilíbrio, salto no calombo, chegada com os braços para cima). Por causa
dela, a caixa cinza já testa o boneco sentado: ele é mais baixo e muda a câmera.
