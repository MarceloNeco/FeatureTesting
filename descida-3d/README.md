# Descida 3D: protótipo, camadas 1 e 2 (caixa cinza)

Descida em 3D controlada pela inclinação do corpo, num celular só. A camada 1 acertou o controle; a camada 2 fez dela um jogo:
60 segundos, pular, agachar, rampas, pontos, estrelas, multiplicador, dificuldade crescente, fim e recorde. Ainda só formas simples. Regras: `FICHA.md`
(camada 1) e `FICHA-CAMADA-2.md`.

Endereço: `https://solverone.com.br/FeatureTesting/descida-3d/`

## Como testar (5 minutos)

1. Abra o endereço no Chrome do celular. Apoie o celular em pé, a uns 2 metros, na altura da cintura.
2. Toque em **Descer com o corpo**, fique parado até o apito. Vem a contagem 3, 2, 1.
3. Incline para desviar e pegar as estrelas. **Pule** no tronco vermelho, **agache** no galho roxo (a tela avisa antes) e passe pela
   rampa verde para voar. São 60 segundos. Com o dedo: arraste para virar, deslize para cima ou para baixo.
4. No fim, veja os pontos e toque em **Jogar de novo**. Tente passar do recorde.
5. Toque em **Ver os números**, depois em **Copiar os números**, e cole na conversa.

## Arquivos

| Arquivo | O que faz |
|---|---|
| `regras.js` | A descida sem tela: direção, batida, fileiras sempre com passagem, pontos, dificuldade, fim, medidor de quadros |
| `leitura.js` | A leitura do corpo, cópia do `../camtv-inclina/jogo.js`, igual menos a direção cheia, que aqui é 13° (um teste compara) |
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

## Medido no celular do dono (Android, 28/Dez/2026, camada 1)

60 quadros por segundo sem engasgo, 11,4 leituras por segundo (separada, no processador), 0 % do tempo sem ver o corpo.

## Equilíbrio da partida (60 pistas simuladas, sem gente de verdade)

| Quem joga | Pontos, em média | Batidas |
|---|---|---|
| Perfeito | 2.110 | 0 |
| Gente (0,25 s de atraso, erra um pouco) | 1.119 | 2,5 |
| Quem demora 0,5 s e erra mais | 474 | 8,1 |
| Parado | 244 | 13,7 |
| Encostado na borda direita | 175 | 7,6 |

## Não testado

A camada 2 em celular de verdade, tela apagada de verdade, calor, bateria, iPhone, criança, pessoa de lado, gente passando atrás, sala escura.

## O que falta no Motor PIXEL (achado aqui, nada foi mudado lá)

Pausar a cena sem destruir; baixar a nitidez quando os quadros caem; câmera de descida; pista sem fim.
