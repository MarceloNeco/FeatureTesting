# Kit de testes CamTV — fase 0

Páginas de **medição**, não é jogo nem código do motor. Servem para responder, na TV e no celular de verdade, o que o
laboratório não responde. Pesquisa e contexto: repositório `motor-camtv`, pasta `docs/`.

- Na TV: `solverone.com.br/FeatureTesting/camtv-fase0/tv.html`
- No celular: aponte a câmera para o quadrado que aparece na TV (ou abra `…/camtv-fase0/celular.html` e digite as 4 letras)

## Roteiro (uns 15 minutos)

**Antes de começar**

1. TV e celular no **mesmo Wi-Fi de casa** (não use a rede de convidados).
2. No celular: Configurações → Tela → Tempo limite da tela → 10 minutos. Deixe-o fora do carregador, se der.
3. Na TV: confira se a hora está em "automático" (Configurações → Geral → Hora e data).

**Passo 1 — abrir na TV (navegador)**

1. No controle, aperte **Home** (a casinha) e abra **Navegador Web**.
2. Na barra de endereço, digite `solverone.com.br/FeatureTesting/camtv-fase0/tv.html` e confirme.
3. Guarde nos favoritos (menu do navegador → Adicionar aos favoritos), para não digitar de novo.
4. A página testa sozinha por uns 15 segundos e mostra um quadrado (QR) e 4 letras.
5. Aperte algumas teclas do controle: setas, OK, Voltar, as coloridas. A tela pisca a cada tecla reconhecida.
   Se **Voltar** sair da página, abra de novo pelos favoritos: isso também é um resultado.

**Passo 2 — celular**

1. Aponte a câmera do celular para o quadrado da TV e abra o endereço (use o **Chrome**).
2. Toque em **1. Entrar na sala da TV** se ele não entrar sozinho. Deve aparecer "TV encontrada".
3. Toque em **2. Testar a conversa com a TV** e espere 1 minuto. Aparecem três linhas (✓ ou ✗).
4. Toque em **3. Testar a câmera e a leitura do corpo**, permita a câmera, apoie o celular e fique de corpo inteiro
   na frente dele, a 2 ou 3 metros. Dura uns 2 minutos. Na TV, bolinhas amarelas devem acompanhar seu corpo.
   Durante o teste a câmera ocupa a tela toda do celular e o pedido aparece em amarelo por cima dela (kit 0.2.1).
5. Toque em **3b. Testar rosto e mãos** e siga os pedidos na faixa amarela, por cima da câmera (boca aberta, sorriso, piscar, sobrancelha,
   bochecha, inclinar a cabeça; depois mão aberta, punho, joinha e "V", de perto e a 2 metros). Dura uns 2 minutos.
6. (Opcional) **4. Teste de 5 minutos**, para ver se o celular esquenta e fica lento.
7. Toque em **5. Montar o resultado**, depois **Copiar o resultado**, e cole na conversa com o Claude.

**Passo 3 (opcional) — filmar o atraso**

Com um segundo celular em câmera lenta, filme a TV e o primeiro celular juntos e toque em **Piscar a TV**.
Os dois piscam; a diferença entre um e outro no vídeo é o atraso.

**Se sobrar tempo, repita o passo 2 com:** o celular no 4G/5G (Wi-Fi desligado); o navegador "Samsung Internet".
Cada repetição gera outro resultado para colar.

## Se der errado

| O que aparece | O que tentar |
|---|---|
| Tela da TV em branco | Confira o endereço; recarregue. Anote se aparece alguma mensagem. |
| "Ligação com a internet" com ✗ na TV | Hora da TV errada ou internet fora. Acerte a hora e recarregue. |
| Celular diz "Procurando a TV…" para sempre | As 4 letras mudaram (a TV recarregou). Leia o quadrado de novo. |
| Canal direto com ✗ | **É um resultado válido**: copie mesmo assim. Significa que a TV só conversa pelo retransmissor. |
| A TV escurece ou mostra descanso de tela | Aperte uma tecla do controle a cada minuto. A página não consegue impedir. |
| A câmera não abre | Toque no cadeado ao lado do endereço → Permissões → Câmera → Permitir. |

## O que cada arquivo faz

| Arquivo | Para quê |
|---|---|
| `tv.html`, `tv.js` | Lado da TV, escrito para navegador de 2021 (Chromium 79). Mede o que o navegador entende, a velocidade de desenho, as teclas; responde aos testes do celular. |
| `celular.html`, `celular.js` | Lado do celular. Mede a conversa (retransmissor e canal direto), a câmera e a leitura do corpo em 4 configurações, e monta o resultado. |
| `canal.js` | A sala: fala com o mesmo serviço de salas dos jogos do Bolinho de Chuva, direto pelo WebSocket, sem a biblioteca que não carrega na TV de 2021. |
| `libs/` | Cópias: gerador de QR (MIT), biblioteca de leitura do corpo 1.5.0 e os modelos "completo" do corpo, do rosto e dos gestos de mão (Apache 2.0). A biblioteca antiga e o modelo "leve" são lidos de `/kids/libs/mediapipe/`. |

## Privacidade

- A imagem da câmera fica no celular: não é gravada nem enviada. Pela sala passam só números de teste e 33 pontos do corpo.
- O resultado não tem nome, endereço de rede nem imagem. Tem o modelo do navegador e os números medidos.
- A biblioteca de leitura do corpo tenta mandar ao Google um pacote pequeno de métricas de uso a cada minuto (medido em
  23/Dez/2026, nas duas versões). A página do celular **barra** esse envio e anota no resultado quantas vezes barrou.
- A sala usa a chave publicável do serviço, a mesma de `/kids/sala-rede.js`: é pública por definição e não abre tabela.

## Ensaio de laboratório (23/Dez/2026)

Rodado com a TV num Chromium 79 e o celular num Chromium atual com câmera falsa, na mesma máquina: as duas páginas sem
erro, retransmissor 100 de 100 (mediana 86 ms), canal direto 300 de 300 nos dois modos, 4 configurações de leitura
medidas, envio de métricas barrado. Isso prova que o kit funciona; **não** diz como a TV e o celular de verdade se saem.
