# Descida 3D, camada 9: ladeira de skate (terceiro cenário)

**Situação: proposta, esperando o ok do dono na imagem** (`estudio/skate-proposta.webp`). Nada disto está no jogo ainda.
**Para que serve:** descer uma ladeira de rua brasileira de skate. Pedido do dono (28/Dez/2026): "para descer uma ladeira de skate [...] com cenários
legais, diferentes, enfim, nada muito mal feito não, com músicas bem bacanas." Rumo do desenho: "Eu quero que continue parecendo um desenho, não um filme.
Mas ele tem que ser com o mínimo de detalhe decente."

## Regras
As regras do jogo não mudam: mesma pista, mesmos tamanhos, mesmos pontos, mesmos comandos. Muda o desenho, o som e o que se joga.

| # | Regra |
|---|---|
| RN-90 | A tela inicial ganha a terceira escolha: 🛹 skate na ladeira, com recorde próprio, também no "Jogar na TV" e no "Jogar de dois" |
| RN-91 | A menina desce em pé, de lado no skate, joelhos dobrados e braços abertos, de capacete, joelheira, cotoveleira e munhequeira. Pés sempre na prancha; na curva, inclina com ela; no pulo, o skate vai junto; agachada, segura a prancha |
| RN-92 | Obstáculos: caixotes de feira (cubo, 1,4 m de largura), cone de trânsito (cone, 1,2 m), cavalete de obra (tronco, 0,45 m, de lado a lado), varal de roupa (galho, vão de 1,02 m) e rampa de madeira (2,6 x 3 m, borda a 0,9 m) |
| RN-93 | O que se joga é balão d'água 🎈. Obstáculo acertado estoura em água; quem leva, na dupla, fica encharcado e o skate bambeia. Nada violento |
| RN-94 | Rua viva: bandeirinhas ao vento, roupa balançando, pipas, cachorro caramelo na calçada, fusca parado, coqueiros, barcos no mar e nuvens |
| RN-95 | Sons de roda no asfalto, batida na madeira e balão estourando. A música própria do cenário fica para depois (os créditos não chegam; ver "Fora desta versão"): até lá a partida abre com uma música do catálogo |

## Critérios de aceite
- **CA-135** Dado o skate, então cada obstáculo tem o tamanho da regra (o mesmo teste do sítio e da neve).
- **CA-136** Dada cada pose (reta, curvas, pulo, agachada, levou balão), então as rodas ficam no chão ou no ar junto com ela, os dois pés tocam a prancha e nada fica solto ou atravessado.
- **CA-137** Dada a pose agachada, então ela fica abaixo do vão do varal.
- **CA-138** Dado o cenário, então até 40 desenhos e 300 mil triângulos por quadro, e a pasta pesa menos de 1.900 KB, sem contar a música (a menina pintada, com relevo, pesa o mesmo que a da neve).
- **CA-139** Dado o skate escolhido, então nada do sítio nem da neve é baixado, e o contrário também.
- **CA-140** Dado o arremesso, então sai balão d'água e o botão mostra 🎈; quem leva na dupla bambeia e segue. O bambear não tem teste (é só desenho); o resto tem.
- **CA-141** Dada a TV de 2021 (Chromium 79), então o cenário abre e desenha. Sem teste automático (o Chromium 79 não entra na bateria): conferido à mão em 29/12/2026 num Chromium 79, com e sem WebGL 2; o teste CA-91 confere a escrita dos arquivos e o CA-158 roda o skate sem WebGL 2.
- **CA-142** Dado o fim da partida, então o recorde do skate não mexe nos outros dois.

## O que na imagem é do Blender e fica mais simples no jogo
A imagem parada usa cerca de 1,2 milhão de faces e luz calculada com calma. No jogo:

| Na imagem | No jogo |
|---|---|
| Menina esculpida (288 mil pontos) | modelo de até 13 mil triângulos, com cor e relevo assados em imagem, como na neve, e ossos para as poses |
| Luz que rebate de parede em parede | uma luz de sol com sombra, luz do céu e sombra dos cantos já pintada nas imagens |
| Casas, venezianas e telhas modeladas uma a uma | poucos modelos de casa com o relevo pintado, repetidos em cores diferentes |
| Copas com milhares de folhas soltas | copas de cartões com folhas pintadas |
| Cidade lá embaixo, mar, morros e nuvens | panorama fotografado desta mesma cena |
| Asfalto pintado para a festa | uma imagem que se repete, mais desenhos soltos por cima |

O desenho, as cores e a arrumação da rua são os da imagem; o que se perde é maciez de luz e detalhe visto de muito perto.

## Desempenho
Os sons de todos os cenários juntos passam a caber em 700 KB (eram 600): entraram a roda no asfalto e o balão d'água (CA-59).
Mesma conta de quadro da neve: repetidos num desenho só (casas, bandeirinhas, postes, meio-fio), o resto no panorama. Aparelho lento desliga sombra e tratamento da imagem.

## Fora desta versão
- Música própria do skate: a estimativa (894 créditos) passa do que há (790). Decide o dono: agora, com outra música mais curta, ou depois de 25/01/2027.
- Fusca parado, roupa balançando no varal da calçada e barcos se mexendo no mar: ficam na imagem de fundo, parados.
Bicicleta (próximo cenário), manobras com pontos, escolher personagem, trânsito andando.

## Como refazer a imagem
`python estudio/skatista.py PASTA 0.004` e depois `python estudio/ladeira.py PASTA saida.png` (Blender por programa, sem serviço de fora e sem crédito).
