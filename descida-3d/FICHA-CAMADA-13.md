# Ficha: Slide, a tela verde na TV no fim da descida

**Situação: aprovada pelo dono em 30/12/2026 ("TV primeiro"; "Pode mandar e consertar").**

O dono jogou a 0.11.2 na TV LG de verdade (webOS, Chromium 79, 1 GB de memória) em 30/12/2026. A descida correu; **no fim, com "1s" no relógio e uns 1.120 pontos, a tela ficou toda
verde-água e parou**, só com os números por cima. A foto ficou em outra conversa dele; aqui chegou a descrição.

## O que foi achado
1. **A causa mais provável, reproduzida.** No fim de toda descida o jogo desligava o desenho em 3D no meio de um quadro e, no mesmo quadro, o motor ainda mandava desenhar mais uma vez
   em cima do 3D já desligado: 12 programas de desenho recompilados e 26 chamadas de desenho, medidos. O navegador de hoje ignora em silêncio. O Chromium 79 (o da TV) dá erro nesse
   exato momento, com "1s" no relógio (visto rodando uma descida inteira nele). Na TV de verdade, o momento e o relógio batem com o que o dono contou.
2. **Uma falha vizinha, também reproduzida.** Se o navegador perde o desenho em 3D no meio da descida (pouca memória de vídeo, ou voltar de segundo plano), o jogo não percebia: o
   cenário sumia e o tempo e os pontos seguiam contando.

O que não dá para provar daqui: que na TV dele a cor verde vem do item 1. O laboratório não tem a placa de vídeo da TV. Se a tela verde voltar depois desta versão, o item 2 faz a TV
dizer o que houve, em vez de ficar muda.

## Regras
- **RN-142** Quando uma descida fecha (fim do tempo, sair, erro, jogar de novo), o jogo primeiro troca a tela e só depois, fora de qualquer quadro, desliga o desenho em 3D. Depois de
  desligado, nada mais é desenhado nele.
- **RN-143** Um cenário novo só abre depois que o anterior foi desligado: nunca ficam dois desenhos em 3D ligados.
- **RN-144** Se o navegador perder o desenho em 3D durante a descida, o jogo percebe na hora, para o tempo e os pontos, mostra "Arrumando o desenho…", abre o cenário de novo um degrau
  mais leve (a mesma nitidez menor que o aparelho lento já usa) e continua a mesma descida de onde estava.
- **RN-145** Na terceira perda da mesma descida o jogo para e explica: "Este aparelho não está aguentando o desenho de <cenário>." Na TV, o celular mostra o motivo (RN-104).
- **RN-146** Perda com o jogo em segundo plano (a pessoa saiu e voltou) só reabre o cenário: não conta para as três e não deixa o desenho mais leve.

## Critérios de aceite
- **CA-206** Dada uma descida que chega ao fim do tempo, então aparece a tela do fim, não há erro de página e nenhuma chamada de desenho foi feita num 3D já desligado. O mesmo ao
  sair no meio da descida.
- **CA-207** Dado o fim de uma descida, quando a pessoa toca em jogar de novo na hora, então a descida nova abre com um só desenho em 3D ligado e sem erro.
- **CA-208** Dada uma descida no meio (sítio, com o dedo), quando o navegador perde o desenho em 3D, então em até 5 s o cenário está de novo na tela (a imagem tem muitas cores, e não
  uma só), um degrau mais leve, a descida é a mesma (pontos e distância não voltaram a zero, o tempo de jogo não andou mais de 1 s durante o conserto) e não há erro de página.
- **CA-209** Dadas três perdas na mesma descida, então o jogo volta ao começo com a explicação escrita.
- **CA-210** Dada uma perda com o jogo em segundo plano, então o cenário reabre com a mesma nitidez e a perda não conta.
- **CA-211** Dada a TV com o celular: o fim da descida não faz nenhuma chamada de desenho num 3D desligado e mostra a tela do fim; uma perda no meio não derruba a descida; na
  terceira, o celular mostra "não está aguentando".
- **CA-212** A escrita dos arquivos continua valendo no Chromium 79 (CA-91). À mão, uma descida inteira no Chromium 79 termina sem nenhum erro.

## Onde mexe
`cena.js` (desligar depois, e antes de abrir outro), `jogo.js` (perceber a perda, reabrir, contar), `leitura.js` (só a versão), `teste/desenho.test.js` (novo).
Não mexe: regras, leitura do corpo, `tv.js`, `canal.js`, sons, imagens, o Motor PIXEL e as cópias dele.

## O que só a TV de verdade mostra
- Se a tela verde some no fim da descida.
- Se, sumindo, o "jogar de novo" (levantar o braço) abre a segunda descida.

## Fora desta versão
- Imagens menores na TV (só as de fundo ocupam 22 MB no sítio e 46 MB na neve e no skate). Só se a TV perder o desenho no meio da descida: agora ela avisa.
- Ligação direta entre celular e TV pelo Wi-Fi.
