# Descida 3D: protótipo, camada 1 (caixa cinza)

Descida sem fim controlada pela inclinação do corpo, num celular só. Só formas simples: serve para acertar a câmera, a
velocidade, a largura da pista e o controle, e para medir se o 3D e a leitura do corpo cabem juntos. Regras: `FICHA.md`.

Endereço: `https://solverone.com.br/FeatureTesting/descida-3d/`

## Como testar (5 minutos)

1. Abra o endereço no Chrome do celular. Apoie o celular em pé, a uns 2 metros, na altura da cintura.
2. Toque em **1. Medir a velocidade**, permita a câmera e fique em pé na frente. O boneco desce sozinho por 1 minuto.
3. Toque em **Copiar os números** e cole na conversa.
4. Toque em **2. Descer com o corpo**, fique parado até o apito e incline para desviar.
5. Toque em **⚙ Ajustes** para mudar velocidade, pista, câmera, força e o boneco (em pé ou sentado). Desça de novo.
6. Toque em **✕ Sair** e copie os números outra vez: eles levam os ajustes que você escolheu.

## Arquivos

| Arquivo | O que faz |
|---|---|
| `regras.js` | A descida sem tela: direção, batida, fileiras sempre com passagem, medidor de quadros |
| `leitura.js` | A leitura do corpo, cópia idêntica do `../camtv-inclina/jogo.js` (um teste compara) |
| `modos.js` | Os jeitos de ler: junto do desenho, até 15 por segundo, em fila separada, em fila separada no processador |
| `cena.js` | O desenho, sobre o módulo `cena3d` do Motor PIXEL (`/motor-pixel/1.0/`, Three.js sem CDN) |
| `jogo.js`, `index.html` | Telas, ajustes, dedo, teclado, medição e relatório |
| `teste/` | `node --test descida-3d/teste/*.test.js`, com `motor-pixel` e `kids` ao lado do `FeatureTesting` |

## Privacidade

A imagem da câmera é usada só na hora, dentro do aparelho: não é gravada nem enviada. A página barra qualquer conexão para
fora do site, inclusive na fila separada. O relatório tem só números. Os ajustes ficam guardados neste aparelho.

## Medido em laboratório (28/Dez/2026, computador sem placa de vídeo, pessoa simulada numa câmera falsa)

| Jeito de ler | Quadros por segundo | Leituras por segundo |
|---|---|---|
| Só o desenho | 60 | 0 |
| Junto do desenho | 16 | 9 |
| Junto, até 15 por segundo | 18 | 8 |
| Fila separada, placa de vídeo | 18 | 9 |
| Fila separada, processador | 60 | 23 |

Não vale para celular: lá a placa e o processador são outros. Por isso a página mede.

## Não testado

Celular de verdade (quadros, tela apagada de verdade, calor, bateria), iPhone, criança, pessoa de lado, gente passando atrás, sala escura.

## Limite conhecido

Na tela de posição aparece "pular e agachar ligados": o texto é do Inclina! e vem junto com a cópia. Aqui só vale inclinar.

## O que falta no Motor PIXEL (achado aqui, nada foi mudado lá)

Pausar a cena sem destruir; baixar a nitidez quando os quadros caem; câmera de descida; pista sem fim.
