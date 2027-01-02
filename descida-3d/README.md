# Descida 3D: protótipo

Descida em 3D controlada pelo corpo, num celular só, em dois cenários: papelão na grama do sítio e esqui na neve. São 60 segundos,
desviar, pular, agachar, voar nas rampas, pontos, estrelas, fim e recorde. Regras: `FICHA.md` (controle), `FICHA-CAMADA-2.md` (jogo) e
`FICHA-CAMADA-3.md` (cenário do sítio) e `FICHA-CAMADA-3B.md` (céu vivo, bichos, música e efeitos) e `FICHA-CAMADA-4.md` (arremesso, resposta e tela deitada) e `FICHA-CAMADA-5.md` (neve).

Endereço: `https://solverone.com.br/FeatureTesting/descida-3d/`

## Como testar (5 minutos)

1. Abra o endereço no Chrome do celular e toque em **Descer com o dedo**: arraste para virar, deslize para cima ou para baixo.
2. Apoie o celular em pé, a uns 2 metros, na altura da cintura, e toque em **Descer com o corpo**. Fique parado até o apito.
3. Incline para desviar, **pule** o tronco, **agache** no galho (a tela avisa antes) e passe pela rampa de terra para voar.
4. **Levante um braço** (ou toque no 🍅, ou tecla X) para jogar um dos 5 tomates e quebrar o que está na frente. Funciona em pé e deitado.

Medição dos jeitos de ler o corpo (técnica, fora da tela de quem joga): `?medir` no fim do endereço. Desenho mais leve: `?nivel=4`.

## Arquivos

| Arquivo | O que faz |
|---|---|
| `regras.js` | A descida sem tela: direção, batida, fileiras sempre com passagem, pontos, dificuldade, fim, medidor de quadros |
| `leitura.js` | A leitura do corpo, cópia do `../camtv-inclina/jogo.js`, igual letra por letra (um teste compara) |
| `comandos.js` | A porta única dos comandos: direção, pulo, agachamento e arremesso. O jogo não olha a câmera; outra fonte entra com `usarFonte` |
| `modos.js` | Os jeitos de ler: junto do desenho, até 15 por segundo, em fila separada, em fila separada no processador |
| `cena.js` | O sítio: menina, ladeira, grama, obstáculos, câmera e níveis de nitidez, sobre o módulo `cena3d` do Motor PIXEL (`/motor-pixel/1.0/`, Three.js sem CDN) |
| `temas.js`, `esqui.js` | O que muda de um cenário para o outro (cores, sons, o que se joga); a pose de esqui, as marcas no chão e o teleférico |
| `canal.js`, `tv.js` | O cano de recados pela internet e o "Jogar na TV" (`FICHA-CAMADA-6.md`) |
| `dupla.js`, `duelo.js`, `roupa.js` | O jogo de dois (`FICHA-CAMADA-7.md`): sala, relógio comum e movimento do outro; esbarrão e arremesso no outro; a roupa dele |
| `vida.js` | O que se mexe sem ser obstáculo: garças, passarinhos da cerca, borboletas, pipas, balão e pétalas |
| `som.js`, `musicas.js`, `sons/` | A música própria de cada cenário (`musicas/`), depois as da Bolinho FM (toca do endereço de lá, em `/kids/`; créditos em `CREDITOS.md`) e efeitos nossos, tocados pelo motor do SonarONE (`../motor-audio/motor-audio-efeitos.js`) |
| `jogo.js`, `index.html` | Telas, ajustes, dedo, teclado, medição e relatório |
| `bicicleta.js`, `trilha.js`, `bicicleta/` | O quarto cenário, a bicicleta (`FICHA-CAMADA-11.md`), no ar para todos desde a 0.13.0. `trilha.js`: as poças e a marca do pneu, num desenho só (só desenho: a regra não sabe delas). A descida passa por lugares (`lugares` no tema `bicicleta` do `temas.js`; a troca é a função `fronteiras` do `cena.js`; peças do lugar no pacote como `peça@lugar`, de `estudio/floresta.mjs`, `roca.mjs` e `praia.mjs`; são quatro: chapada, mata, roça e praia; o que o lugar põe uma vez só, como a porteira e o cata-vento, está em `marcos`). A pose dela na bicicleta; os modelos e as imagens da chapada (`node estudio/gerar-bicicleta.mjs`, `python estudio/ciclista-jogo.py`, `python estudio/paisagem-bicicleta.py`, `paisagem-roca.py`, `paisagem-praia.py`) |
| `modelos.js`, `sitio/`, `neve/` | Abre os modelos e as imagens prontos (menos de 1.200 KB cada cenário; só o escolhido é baixado) |
| `estudio/` | Faz o que está em `sitio/`, só no computador: `node estudio/gerar.mjs` (modelos), `pintar.mjs` (nuvens, morros, mata e grama), `capa.mjs` (tela inicial); para `neve/`: `gerar-neve.mjs estudio/chale.bin`, `pintar.mjs neve` e `capa.mjs neve`; e o que está em `sons/`: `python3 estudio/sons.py` |
| `teste/` | `node --test descida-3d/teste/*.test.js`, com `motor-pixel` e `kids` ao lado do `FeatureTesting` |

## Privacidade

A imagem da câmera é usada só na hora, dentro do aparelho: não é gravada nem enviada. Só em "Jogar na TV" e "Jogar de dois" a página troca números com o outro aparelho, pelo serviço de salas. A página barra qualquer conexão para
fora disso, inclusive na fila separada. O relatório tem só números. Os ajustes, o recorde e a escolha de som ficam guardados neste aparelho.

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
| Perfeito | 3.097 | 0 |
| Gente (reage ao aviso em meio segundo, erra um pouco) | 1.896 | 1,6 |
| Gente, e a câmera perde 1 gesto em cada 4 | 1.302 | 3,9 |
| Criança (demora mais, erra mais, câmera perde 1 em 4) | 599 | 8,2 |
| Só inclina, nunca pula nem agacha | 518 | 8,8 |
| Parado | 250 | 16,5 |

## Não testado

O cenário do sítio em celular de verdade (velocidade incluída), pulo, agachamento e rampas com o corpo de verdade, tela apagada de verdade, calor, bateria, iPhone, criança, pessoa de lado, gente passando atrás, sala escura.

## O que falta no Motor PIXEL (achado aqui, nada foi mudado lá)

Pausar a cena sem destruir; baixar a nitidez quando os quadros caem; câmera de descida; pista sem fim.
