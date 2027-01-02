# Slide, camada 11: bicicleta, da chapada até a praia (quarto cenário)

**Situação: aprovada pelo dono em 30/Dez/2026; as quatro fatias construídas; a quarta (a estreia, 0.13.0) espera o "pode" para publicar.** A imagem: "se essa for a imagem, tá aprovada" (`estudio/bicicleta-proposta.webp`). As curvas: "Esse curva só no
desenho, tem que ter curvas em todos os cenários" (feitas na 0.12.0, ficha 14). O peso (saída A, teto de 2.400 KB): "Pode sim" (à pergunta "Posso construir o cenário
da bicicleta com esse teto de 2.400 KB?"). **Em construção, em fatias (abaixo); nada aparece para quem joga até a última.**

## Fatias (como a construção foi dividida)
O cenário é grande demais para uma fatia só. Até a última, a bicicleta só aparece para quem abre o jogo com `?bicicleta` no endereço (o tema é apagado em `temas.js`
sem isso): quem joga continua vendo três cenários.

| Fatia | O que entra | Regras e critérios |
|---|---|---|
| 1. A menina na bicicleta, na chapada | escolha escondida, a menina e a bicicleta com as poses, os obstáculos da terra, a bola de lama e o botão com o desenho dela, chão, beira e fundo da chapada, recorde próprio | RN-116 (escondida), RN-118, RN-119 (terra), RN-120, parte da RN-122; CA-170 (terra), CA-171, CA-172, CA-178, CA-179, CA-181, e o CA-177 só nos desenhos e triângulos |
| 2. Os lugares trocam: a mata | a troca de lugar pelo tempo, vinda de longe, e a trilha na mata | RN-117, RN-122 (mata); CA-173 (dois lugares), CA-174 |
| 3. Roça e praia | os dois lugares que faltam, os obstáculos da ciclovia, a beira até as bordas na tela deitada | RN-119 (ciclovia), RN-122, RN-124; CA-170 (ciclovia), CA-173 inteiro, CA-182, CA-177 inteiro (peso) |
| 4. Sons, poças, marca do pneu e estreia | sons de pneu e lama, poças e marca do pneu, folhas na mata, conferência na TV de 2021, a escolha aparece para todos, card da estante | RN-130 a RN-135 (fecham a RN-116 e a RN-123); CA-190 a CA-199, CA-180 |

A RN-121 e os CA-175 e CA-176 (curvas) já valem para os quatro cenários desde a 0.12.0 (ficha 14).

### Fatia 1, o que já está feito (30/Dez/2026)
- **Escolha escondida, download e recorde** (RN-116, CA-178, CA-181): testes em `teste/bicicleta.test.js`.
- **Bola de lama no botão e no aviso** (RN-120, CA-179): no tema, `desenho: 'lama'` diz que a coisa que se joga é um desenho da página (`i.lama` no `index.html`,
  feito só com cores, sem imagem) e `coisa` vira só a marca do lugar dele no texto; `comCoisa` no `jogo.js` troca a marca pelo desenho. Os outros cenários seguem com a figurinha.
- **A menina na bicicleta** (RN-118, CA-171, CA-172): `estudio/ciclista-jogo.py` faz o modelo leve (12.980 triângulos, 1.804 da bicicleta; 29 ossos: os dela de sempre,
  mais `quadro`, `garfo`, `rodaF`, `rodaT`, `nuca`, as luvas e marcas de lugar) e as duas imagens (337 KB); `bicicleta.js` tem a pose (`poseDeBicicleta`) e a medição do
  teste (`medirBicicleta`); testes em `teste/bicicleta-pose.test.js`. **O guidão do jogo fica a 0,75 m** (o da imagem aprovada tem 0,815 m): era o ponto apertado
  previsto, e a imagem não foi refeita (6 cm não se veem). **Agachada, o ponto mais alto fica a 0,99 m (vão de 1,02 m), e para caber o peito entra de 2 a 4 cm no guidão,**
  escondido da câmera; o teste de "nada atravessado" tolera 2 cm com o corpo em cápsulas. Os pedais não giram (ela desce sem pedalar) e os raios são pintados.
- **A chapada** (RN-119 da terra, parte da RN-122, CA-170, CA-177 por quadro): peças em `estudio/terra.mjs` (pedras, cupinzeiro, tronco com cogumelos, cipó entre duas
  árvores, monte de terra com tábuas; ipê, buriti, capim dourado, barranco, pedras com mandacaru, arara no toco, paredão de arenito), 237 KB; chão, fundo, nuvens e capa por
  `estudio/paisagem-bicicleta.py`; testes em `teste/bicicleta-pecas.test.js`. No `cena.js`, só com `tema.bici`: paredões dos dois lados com vãos (`paredoes`), mais capim e
  mandacaru de perto, poeira vermelha atrás da roda, sem pipas no céu, passarinhos pousando na altura do barranco. Trecho mais cheio: 33 desenhos e 160 mil triângulos
  (teto 40 e 300 mil). A pasta pesa 1.196 KB com um lugar (teto 2.400 KB para os quatro).
- **Não feito nesta fatia:** capim das peças balançando, poças de lama e marca do pneu que a roda deixa (a marca do chão é pintada), sons próprios, os outros três lugares.
- **Achado no caminho, consertado** (defeito antigo, valia para o skate): quando a música do catálogo não chegava, a seguinte da fila podia ser a própria de outro
  cenário. `alheia()` em `som.js` pula essa música; teste RN-123 em `teste/bicicleta.test.js` (seis começos seguidos com o acervo fora do ar).
- **Outro achado no caminho, consertado:** o guidão não virava na curva: um comentário no meio da linha cortou a conta (`bicicleta.js`). Teste em
  `teste/bicicleta-pose.test.js` e guarda em `teste/tv.test.js` (nenhum comentário de fim de linha termina em ponto e vírgula).

### Fatia 1, revisão independente (31/Dez/2026): "não pode publicar", 3 achados reproduzidos (1 médio, 2 baixos), os três consertados com teste vermelho antes
Testes em `teste/bicicleta-junto.test.js`.
1. **Médio: a TV aberta sem o endereço de teste deixava de ouvir o celular que escolhia a bicicleta** (o tema era apagado em quem não tinha `?bicicleta`, e a TV joga fora
   o recado de cenário que não conhece). Agora o tema existe em todo aparelho e o que é escondido é só a escolha: `escondido: true` no tema e `oferecidos()` no `temas.js`
   (botões e cenário guardado). **A TV e quem entra na dupla acompanham quem escolheu, com ou sem o endereço de teste**: é assim que se testa a bicicleta na TV de verdade.
2. **Baixo: no jogo de dois, quem entrava nunca ficava na bicicleta** (`dupla.js` tinha a lista de cenários escrita à mão; agora pergunta ao `temas.js`).
3. **Baixo, antigo: a música própria de outro cenário entrava quando uma música terminava sozinha ou no botão "outra".** A regra agora mora em `proxima()` do `som.js`:
   vale para a que termina, a que falha e a que a pessoa pede.

**Conferência da fatia 1 (31/Dez/2026):** bateria completa depois dos consertos, 31 arquivos, 272 testes, nenhuma falha. Erros plantados, um de cada vez: 24 (8 na escolha,
bola de lama, recorde, música e beira; 7 na pose; 4 no tamanho das peças; 5 nos consertos da revisão), todos pegos; um tinha sido plantado no lugar errado e foi trocado
(o bambeio do guidão de quem leva lama não tem teste: é só desenho). Chromium 79 à mão, motor novo e antigo: a bicicleta roda a descida inteira pela TV e abre a segunda.
Não testado: celular, tablet e TV de verdade; criança jogando; som ouvido.

Testes fracos que a revisão apontou e ficam anotados (nenhum é impossível de falhar): o de paredões soma os quatro trechos e roda no nível mais ralo; o CA-171 no ar só vê a
roda a 25 cm dela; o limite de "nada atravessado" (2 cm) passa por 1 mm na agachada; o vão do cipó é medido até 4,4 m do meio (o corpo chega a 5); a face do monte só até
1 m do meio; o CA-177 por quadro mede um jogador só (a revisão mediu a dupla à parte: 35 desenhos e 190 mil triângulos). Suspeitas não reproduzidas como defeito: a roda entra
no chão por 1 ou 2 quadros ao sair e ao pousar do pulo (igual nos outros cenários); ao lado do monte, a 1,4 m do meio, a bicicleta passa por dentro do barranco (igual no sítio).


### Fatia 2: os lugares trocam, e a trilha na mata (em construção, 31/Dez/2026)
Pedido do dono ao liberar a fatia: "Pode seguir para a fatia 2" e, logo depois, "Cenários com curvas". As curvas já valem para todo cenário e todo lugar desde a 0.12.0
(tudo o que fica pendurado na ladeira entorta); na mata, que no pedido original é a "trilha na mata (com curvas e obstáculos)", a trilha fica mais curva que nos outros lugares.

| # | Regra |
|---|---|
| RN-125 | Enquanto a roça e a praia não existem, a descida de bicicleta tem dois lugares: a chapada no começo e a mata até o fim. A lista de lugares e quanto dura cada um ficam no tema (`temas.js`); o último da lista vai até o fim da partida. Os nomes no código: `chapada`, `floresta` (a mata; "mata.webp" já é o nome da camada de fundo de perto em todo cenário), `roca`, `praia` |
| RN-126 | A troca: a fronteira entre dois lugares é marcada no chão quando ainda está além do que a tela desenha, de modo que a menina passe por ela na hora certa (15 s, com folga de 3 s numa descida sem batida), e dali em diante não sai do lugar. Cada coisa da beira e cada obstáculo é do lugar onde está. O chão dos dois lugares se mistura numa faixa de uns 8 m. O fundo de perto, a névoa e a luz passam de um lugar para o outro aos poucos, enquanto ela chega à fronteira. Quem bateu muito chega mais tarde, mas chega |
| RN-127 | A mata: árvores dos dois lados, fechando a vista; samambaias, raízes e pedras com musgo na beira; tucano; chão de terra escura com folhas. O cone da regra, que na chapada é cupinzeiro, na mata é um toco de árvore com musgo, do mesmo tamanho. A trilha da mata faz curvas mais fechadas: a curva do desenho vale uma vez e meia a dos outros lugares, e essa força entra e sai aos poucos na fronteira |

- **CA-173 (dois lugares)** Dada uma descida inteira sem batida, então ela começa na chapada, passa para a mata entre 12 e 18 s e termina na mata. Dada uma descida com muitas batidas, então ela também termina na mata.
- **CA-174** Dada a troca, então, quadro a quadro, nenhuma coisa aparece, some ou muda de desenho a menos de 40 m da menina; o chão não tem buraco nem emenda dura (a mistura dos dois chãos ocupa pelo menos 4 m); e o fundo, a névoa e a luz não dão salto de um quadro para o outro.
- **CA-183** Dada a mata, então a curva do desenho é uma vez e meia a da chapada no mesmo ponto da pista, passa de uma para a outra aos poucos, e nada fica reto (`Descida.semCurva()` vazio) na chapada, na travessia e na mata. As regras continuam as mesmas (CA-175 e CA-176).
- **CA-184** Dada a tela deitada mais larga, na mata há coisas de beira nas duas faixas laterais da tela (o CA-182, para a mata).
- **CA-185** Dado o toco da mata, então ele tem o tamanho do cone da regra; e as peças e imagens da mata cabem em 450 KB (a pasta, com dois lugares, abaixo de 1.650 KB).
- **CA-177, na troca** Até 40 desenhos e 300 mil triângulos por quadro também com os dois lugares na tela.

Fora desta fatia: roça, praia, obstáculos da ciclovia, sons, poças e marca de pneu, a estreia. A bicicleta continua escondida.

**Fatia 2, o que está feito (31/Dez/2026):**
- **A troca** (`cena.js`, função `fronteiras`; lista `lugares` no tema `bicicleta`): a fronteira é marcada a 130 m dela, 20 m além do que a tela desenha, quando o tempo mais
  130 m na velocidade de cruzeiro chega aos 15 s. Medido: sem batida ela cruza aos 15,2 s; com 48 batidas, aos 19,7 s. Fundo, névoa, luz e força da curva passam de 60 m antes
  a 10 m depois; o chão se mistura em 8 m.
- **A mata** (`estudio/floresta.mjs`): duas árvores, samambaia, barranco com musgo e raízes, pedras com cogumelos, tucano, cortina de mata que fecha os lados e o toco no
  tamanho do cone da regra; chão e fundo próprios. 237 KB; a pasta inteira tem 1.440 KB.
- **Para caber no limite de desenhos:** as peças da mata não fazem sombra de sol; a árvore fina, a pedra e o tucano só entram 128 m depois da fronteira.
- **Fora do limite, sabido:** no jogo de dois, na qualidade mais alta, são até 43 desenhos por alguns quadros perto da fronteira (o CA-177 mede um jogador: até 38).
- **Ficou da chapada:** céu, balão e pétalas; pedras, tronco, cipó e monte são os mesmos nos dois lugares.

**Fatia 2, revisão independente (31/Dez/2026): "pode publicar", 3 achados, todos baixos.**
1. Aparência: na curva da mata, as árvores do fundo viravam recortes claros com buracos escuros (a névoa era mais clara que o fundo pintado). Consertado: a névoa tem a cor
   do fundo e começa mais longe. Teste na tela.
2. Aparência: deitada, a mata começava com uma parede verde lisa de cada lado. Consertado: a cortina entra 18 m depois da fronteira, com árvores na frente. Teste.
3. No jogo de dois, até 43 desenhos perto da fronteira (ver "Fora do limite, sabido"). Fica assim.

O revisor conferiu também que a curva mais forte não engana a batida: passando 4 cm para dentro do limite bateu em 113 de 113 vezes, 4 cm para fora em nenhuma de 110,
igual com curva para os dois lados e sem curva.

**Testes fracos que a revisão apontou:** a quantidade de árvores e a cor da poeira ganharam teste. Ficam anotados, sem teste: o modo leve com lugares (a névoa mais curta), o
limite de desenhos no jogo de dois e o CA-176 dentro da mata (conferido à mão). Erros plantados nesta fatia: 8 na construção e 4 nos consertos, todos pegos (a emenda dura do
chão e a poeira só depois de o teste ganhar a medida certa). Não testado: celular, tablet e TV de verdade; criança jogando.

### Fatia 3: a roça e a praia (construída em 31/Dez/2026, conta Brazino; versão 0.12.3, no ramo `claude/slide-fatia-3`, esperando o "pode" para publicar)
O cenário, a imagem e o peso já estão aprovados (alto desta ficha). O dono autorizou assumir a frente e construir em ramo separado; **juntar na `main` e publicar espera o "pode" dele.**
O traço é o da imagem aprovada (`estudio/bicicleta-proposta.webp`): o meio dela mostra a roça (milharal, cerca de madeira, vacas brancas, cata-vento, estrada de terra) e o fundo mostra a
praia (coqueiros, guarda-sóis coloridos, barcos a vela, farol vermelho e branco, bandeirinhas). Nada é inventado do zero: as formas saem de `trilha.py`, `sitio.mjs`, `rua.mjs` e `terra.mjs`.

| # | Regra |
|---|---|
| RN-125 (muda) | A descida tem os quatro lugares: `chapada`, `floresta`, `roca` e `praia`, 15 s cada um dos três primeiros; a praia vai até o fim da partida |
| RN-126 (vale igual) | As três fronteiras seguem a mesma regra da primeira: marcadas longe da vista, não andam, chão misturado em uns 8 m, ar que passa aos poucos |
| RN-128 | A roça: vista aberta, de dia claro. Estrada de terra batida clara com capim nas beiras; cerca de madeira dos dois lados; uma porteira aberta logo na entrada, com os moirões fora da pista; milharal em blocos, com vãos por onde se vê o pasto; vacas brancas malhadas; mangueiras de copa redonda; e um cata-vento de ferro cuja roda gira sozinha. Os obstáculos são os da terra; o cone continua o cupinzeiro da chapada. A curva do desenho é 1,2 vez a da chapada |
| RN-129 | A praia: a pista é uma ciclovia vermelha com faixa branca nas duas beiras, e fora dela é areia clara; coqueiros, moitas de restinga, guarda-sóis abertos com cadeira, barraca de coco; ao fundo o mar, os barcos a vela e o farol. A faixa branca é pintada no próprio chão, colada na beira da pista. A curva do desenho é 1,2 vez a da chapada. Os cinco obstáculos são os da ciclovia (tabela "Obstáculos"), nos tamanhos da regra |

- **CA-173 (inteiro)** Dada uma descida sem batida, então ela passa por chapada, mata, roça e praia, nesta ordem, cruza cada fronteira a no máximo 3 s da hora (15, 30 e 45 s) e termina na praia. Dada uma descida com muitas batidas, então a ordem é a mesma e ela também termina na praia.
- **CA-174, CA-177 e CA-183 nas três trocas** O que valia na troca da chapada para a mata vale nas outras duas: nada aparece, some ou muda de desenho a menos de 40 m; chão sem buraco nem emenda dura; ar sem salto; nada reto; até 40 desenhos e 300 mil triângulos por quadro.
- **CA-170 (ciclovia)** Castelo de areia, guarda-sol fechado, tronco de coqueiro, bandeirinhas e monte de areia têm o tamanho da regra, e na praia nenhum obstáculo da terra é desenhado (nem o contrário).
- **CA-182 (os quatro lugares)** Na tela deitada mais larga, em cada lugar há coisas de beira nas duas faixas laterais.
- **CA-186** As peças da roça cabem em 170 KB e as da praia também; o fundo de cada uma em 140 KB e o chão em 25 KB; a pasta inteira, abaixo de 2.150 KB (o teto aprovado é 2.400).
- **CA-187** Na roça, a roda do cata-vento gira com o tempo, o resto dele fica parado, e a porteira aparece uma vez só, na entrada, sem nada dela dentro da pista.
- **CA-188** Na praia, a pista é vermelha e o lado de fora é areia (medido na tela), com a faixa branca nas duas beiras.
- **CA-189** Os outros três cenários e os dois primeiros lugares da bicicleta continuam iguais: mesmos desenhos, mesmas peças, nada a mais baixado fora da bicicleta.

Nomes das peças no pacote: os de sempre com a marca do lugar (`cerca@roca`, `mangueira@praia`...). Peças novas, só da roça: `porteira@roca`, `catavento@roca` (a torre) e `roda@roca` (o que gira).
Fora desta fatia: sons, poças, marca do pneu, folhas caindo, a estreia (fatia 4). A bicicleta continua escondida.

**Fatia 3, como ficou:**
- **O que um lugar aceita agora em `temas.js`:** `marcos` (o que aparece uma vez só: a porteira, o cata-vento e a roda), `casas` (como a peça grande da beira se espalha), `bichos` (de quantos em
  quantos pedaços vai a vaca ou o guarda-sol), `faixa` (a faixa branca pintada no chão). Peças em `estudio/roca.mjs` e `estudio/praia.mjs`; imagens em `paisagem-roca.py` e `paisagem-praia.py`.
- **Peso:** a pasta `bicicleta/` tem uns 1.880 KB (teto 2.150).
- **Hora das trocas:** sem batida, 15,1, 30,4 e 45,1 s. Em 1.200 partidas simuladas de quem bate muito (até 21 batidas) a praia chegou sempre, no pior caso aos 53 s.
- **Desenhos por quadro, um jogador:** no máximo 39 nas três trocas, em 8 partidas por troca (o CA-177 mede direto; a estimativa antiga de "até 5 peças em dobro" saiu, porque reprovava trocas de 39).
- **Consertado na construção:** na troca de fundo apareciam retângulos claros no céu (a mistura usava a cor escondida onde a imagem é transparente): 74 % dos pontos fora do caminho, agora 0 %.

**Fatia 3, revisão independente (31/Dez/2026): "pode publicar", 2 achados (1 médio, 1 baixo) e 1 teste fraco.**
1. No jogo de dois, até 43 desenhos por alguns quadros perto da fronteira da mata para a roça (41 na da praia). É o mesmo número já sabido da fatia 2. Fica assim, sem teste.
2. O fundo pintado da praia tinha uma ciclovia própria, solta na areia, que parecia uma segunda pista. Consertado: saiu do fundo. Teste na imagem.
3. Nenhum teste via a faixa branca do lado errado na troca. Ganhou teste, que pega o erro plantado.

**Sabido:** no jogo de dois, cada aparelho marca as fronteiras pela descida dele; depois de batidas, os dois podem ver lugares diferentes na mesma distância (vem da RN-117, a troca é pelo tempo).
O fundo pintado da roça tem um cata-vento dele, atrás do cata-vento de verdade. Em pé, a viga da porteira cobre os pontos por um instante.
**Erros plantados:** 11 (8 na construção, 2 na medida da troca, 1 no conserto). Dois passaram na primeira vez (a faixa branca, confundida com areia clara; a névoa na tela): o teste da faixa foi apertado, e a
névoa é pega pelo teste quadro a quadro. **Navegador antigo da TV (Chromium 79), à mão:** a descida inteira pelos quatro lugares, com e sem WebGL 2, e o "jogar de novo". **Não testado:** celular, tablet e TV de verdade; criança jogando.

### Fatia 4: sons, poças, marca do pneu e a estreia (01/Jan/2027; o dono: "Pode")
A última fatia. Até aqui a bicicleta só aparecia com `?bicicleta` no endereço; agora é a quarta escolha de todo mundo. Versão 0.13.0.

| # | Regra |
|---|---|
| RN-130 | **Estreia.** A bicicleta é a quarta escolha para todos, na tela inicial e no "Jogar na TV", sem nada no endereço (`?bicicleta` continua abrindo igual, para o endereço antigo não quebrar). Os quatro botões ficam em duas linhas de dois, inteiros e sem nome cortado, do celular mais estreito (320 pontos) à TV. Quem guardou a bicicleta volta nela |
| RN-131 | **Sons (fecha a RN-123).** Rodando no chão: o laço `terra` (pneu na terra) na chapada, na mata e na roça, e o `asfalto`, que já existe, na ciclovia da praia (o lugar diz o seu em `som`, na lista de `temas.js`; a troca é quando ela entra no lugar). No ar, o vento de sempre. `lama` (lama espirrando): quando a bola acerta, quando ela leva ou esbarra, e mais baixo quando a roda passa numa poça. Tronco e cipó continuam com `madeira`. Tudo feito em código por `estudio/sons.py`, sem gravação e sem crédito; os sons que já existiam não mudam em nada. A pasta `sons/` pode pesar até 900 KB (eram 700) |
| RN-132 | **Poças.** Há poças no chão da pista nos quatro lugares, só desenho: a regra do jogo não sabe delas. O lugar de cada uma sai da distância (a mesma conta em todo aparelho: a TV mostra as mesmas do celular), uma a cada 11 m em média e nunca a menos de 4 m uma da outra, dentro da pista, nunca a menos de 2,5 m de uma fileira de obstáculos (contando a borda da poça e o corpo inteiro da rampa). A poça que cairia perto de uma fileira não é desenhada. A cor é a do lugar (`poca`, na lista): barro escuro na terra, asfalto molhado na ciclovia; o meio pega um pouco do céu. Quando a roda passa por cima, no chão, espirra (respingos com as cores de `respingo` do lugar) e toca `lama` baixo; pulando por cima, nada |
| RN-133 | **Marca do pneu.** A roda de trás deixa uma marca escura e fina no chão, por onde ela passou, que some aos poucos em cerca de 9 m, seja qual for a velocidade do aparelho (conta a distância, e não os quadros). No ar não marca. Os outros cenários ficam como são (a neve com as duas marcas do esqui; sítio e skate sem marca) |
| RN-134 | **Folhas na mata.** O que cai do céu muda de cor com o lugar: dourado na chapada, folha verde na mata (`cai`, na lista). A troca é aos poucos, junto com o ar |
| RN-135 | **Desempenho.** Poças e marca são um desenho só, a mais. O limite de 40 desenhos por quadro com um jogador continua valendo, também nas trocas, medido como sempre, sem bola no ar (com uma bola voando e os cacos dela, o número já passava de 40 antes desta fatia: ver a revisão). No aparelho mais lento (nitidez no último nível) as poças e a marca não são desenhadas |

- **CA-190** Dado o jogo aberto sem nada no endereço, então a bicicleta é a quarta escolha nas duas telas, com o nome "🚲 Bicicleta na trilha"; escolhida, troca a capa, a coisa e o recorde, e fica guardada. **Não pode:** depender de `?bicicleta`; quebrar com `?bicicleta`.
- **CA-191** Dadas as telas de 320 x 568, 360 x 740, 740 x 360 e 1280 x 720, então os quatro botões dos cenários estão inteiros dentro da tela, em duas linhas de dois, sem um por cima do outro, cada um com pelo menos 40 pontos de altura e o nome inteiro numa linha só; e os botões de jogar continuam aparecendo ou rolando, como antes. **Não pode:** nome cortado ou quebrado em duas linhas; botão fora da tela.
- **CA-192** Dado o "Jogar na TV" e o "Jogar de dois" sem nada no endereço, quando o celular escolhe a bicicleta, então o outro aparelho desenha a bicicleta. **Não pode:** a TV ou o segundo aparelho ficar em outro cenário.
- **CA-193** Dada a pasta `sons/`, então existem `terra` (laço, que emenda com ele mesmo sem estalo) e `lama`, a pasta pesa até 900 KB e cada arquivo que já existia é o mesmo, byte por byte. **Não pode:** mudar um som dos outros cenários.
- **CA-194** Dada a descida de bicicleta, então no chão toca `terra` na chapada, na mata e na roça e `asfalto` na praia, no ar toca `vento`, e a bola de lama que acerta faz ouvir `lama`. Nos outros três cenários os laços são os de sempre. **Não pode:** `grama` na bicicleta; `terra` fora dela.
- **CA-195** Dado cada um dos quatro lugares, então nos 60 m à frente há de 2 a 7 poças, todas dentro da pista, nenhuma a menos de 2,5 m de uma fileira de obstáculos, as mesmas em dois aparelhos na mesma distância, e cada uma aparece na tela (o chão ali fica com outra cor). **Não pode:** poça fora da pista ou embaixo de obstáculo; poça nos outros cenários.
- **CA-196** Dada uma poça no caminho, quando a roda passa por cima no chão, então saem respingos e toca `lama`; quando ela passa pulando, nada. Em nenhum dos casos a descida (lugar, velocidade, pontos, batidas) muda. **Não pode:** a poça mexer na regra.
- **CA-197** Dada a menina andando de lado a lado, então há uma marca no chão atrás da roda de trás, por onde ela passou, com 6 m ou mais; no pulo a marca para e recomeça no pouso. Nos outros cenários nada muda. **Não pode:** marca no ar; marca no sítio ou no skate.
- **CA-198** Dada a mata, então o que cai tem a cor de folha da lista; na chapada, a do cenário; no meio da troca, uma cor entre as duas. **Não pode:** trocar de cor de repente.
- **CA-199** Dada a descida inteira, então continuam valendo os 40 desenhos por quadro (os testes do CA-177 medem com as poças e a marca), e no último nível de nitidez elas não são desenhadas. **Não pode:** passar de 40 com um jogador.
- **CA-180** (já escrito acima) é conferido à mão nesta fatia: Chromium 79, com e sem WebGL 2, a descida pelos quatro lugares com as poças e a marca.

**Fatia 4, como ficou (01/Jan/2027):**
- **Estreia:** o botão da bicicleta está na página (`index.html`, nos dois grupos); `escondido` saiu do tema. O mecanismo de esconder um cenário em construção continua em `temas.js` (`oferecidos`), para o próximo. Os botões dos cenários passaram de uma linha de três para duas linhas de dois, em todos os cenários.
- **Sons:** `terra.wav` (laço de 2 s, do tamanho dos outros laços) e `lama.mp3`, feitos por `estudio/sons.py` (`python3 estudio/sons.py terra lama` refaz só os dois; sem nome, refaz todos, iguais byte a byte). A pasta `sons/` foi de 672 para 763 KB. O som do chão sai de `mundo.chao()` (o lugar onde ela está diz o dele em `som`). **Ninguém ouviu os sons:** foram conferidos por medida (altura igual à do `asfalto` e à da `agua`, sem estouro, emenda sem estalo).
- **Poças e marca:** `trilha.js`, uma malha só. A poça de número j sai de `pocaDe` (a distância e as fileiras da descida): uma em cada pedaço de 11 m; a que encostaria numa fileira ou no corpo de uma rampa não é desenhada. A marca guarda os últimos 9 m por onde a roda de trás passou, contados em metros. Cores em `poca` e `marca`, no cenário e em cada lugar. `d.semPocas = true` tira as duas (só para os testes compararem a tela).
- **Folhas:** `cai` no lugar da mata; `vida.cai(cor)` troca a cor junto com o ar.
- **Desenhos por quadro:** um a mais (a malha das poças e da marca). Nas trocas, com um jogador, o máximo medido continua dentro dos 40 (os testes do CA-177 medem).
- **Na tela deitada de celular**, o grupo dos cenários ganhou meio ponto de margem embaixo (`margin-bottom:4.5px`): com as duas linhas, o último botão da tela ficava 0,4 ponto para fora no fim da rolagem (teste antigo "cabe no celular pequeno e deitado").
- **TV de 2021 (CA-180), à mão, em Chromium 79, com e sem WebGL 2:** a descida inteira pelos quatro lugares e a segunda descida, sem erro de página. Ali a TV roda no nível mais leve, em que poças e marca não são desenhadas (RN-135).
- **Testes de antes que mudaram, com o motivo:** `bicicleta.test.js` (saiu "até a estreia só existe com o endereço") e `bicicleta-junto.test.js` (dois testes da revisão da fatia 1 diziam que, sem o endereço, a bicicleta não era oferecida: agora é); `vida.test.js` (peso da pasta de sons: 900 KB, eram 700).
- **Não testado:** celular, tablet e TV de verdade; criança jogando; som ouvido.

- **CA-200** (da revisão) Dadas descidas com os ajustes de fábrica e com os extremos (largura 6 e 16, espaço entre fileiras 14 e 40), então nenhuma poça fica a menos de 4 m de outra, nenhuma encosta numa fileira nem no corpo de uma rampa (2,5 m livres além da borda da poça), e todas cabem na pista. Teste sem navegador. **Não pode:** duas poças quase no mesmo lugar; poça no pé da rampa.
- **CA-201** (da revisão) Dado um aparelho lento (10 quadros por segundo) e um rápido (60), então a marca tem de 6 a 10 m nos dois, e a 6 m atrás dela já está com menos da metade da força. **Não pode:** a marca crescer quando o aparelho é lento.
- **CA-202** (da revisão) Dada a tela do controle da TV (`#controle`) em 320 x 568 e 740 x 360, então os quatro botões de `#cenariosTV` estão inteiros, em duas linhas de dois, com o nome numa linha só. **Não pode:** medir só o arranjo do grupo.

**Fatia 4, revisão independente (01/Jan/2027, uma rodada, outro modelo, sem contexto): "pode publicar", 4 achados baixos, todos reproduzidos.**
1. **Com uma bola no ar e os cacos dela, os desenhos por quadro passam de 40 nas trocas: 40, 43 e 41 (antes desta fatia: 39, 42 e 40).** O limite já era passado nesse caso; a malha das poças e da marca soma um. Sem bola: 37, 40 e 38. No jogo de dois: até 43 (eram 42). Triângulos: até 194 mil. **Fica assim, escrito na RN-135:** o CA-177 mede sem bola no ar.
2. **A marca do pneu crescia no aparelho lento** (13 m a 60 quadros por segundo, 78 m a 10): sumia pela conta de quadros. Consertado: some pela distância, em 9 m (CA-201).
3. **Poças coladas uma na outra** (a menor distância medida foi 2,3 m): a poça que caía perto de uma fileira era empurrada para depois dela e podia parar em cima da seguinte. Consertado: cada poça mora no seu pedaço de 11 m, e a que encostaria numa fileira não é desenhada (CA-200).
4. **Poça no pé da rampa, só com os ajustes mudados** (14 em 9.800): a rampa ocupa os 3 m antes da fileira, e a conta olhava os 3 m depois. Consertado junto com o item 3 (CA-200).

Testes fracos apontados e o que mudou: os botões do controle da TV não eram medidos (CA-202, novo); o corpo da rampa e a distância entre poças não tinham teste (CA-200, novo, sem navegador, com os ajustes nos extremos); a marca só era medida a um passo fixo por quadro (CA-201, novo).
O revisor achou que as poças pareciam "buracos escuros": o meio delas ficou mais claro (pega mais do céu). É juízo de olho: o dono decide se está bom.
**Sabido, de propósito:** aparelho que roda a menos de 28 quadros por segundo cai para o nível mais leve e fica sem poças, respingo e marca (RN-135).
**Erros plantados:** 9 antes da revisão, em cópia de rascunho; 8 pegos pelo teste certo; um (tirar o "não quebrar linha" dos botões) não muda nada nos tamanhos testados. **A cópia de rascunho precisa do `motor-pixel` ao lado, senão o jogo não abre e tudo "falha" por isso** (aconteceu na primeira tentativa).

**O card da estante** (repositório `kids`): a frase da semana do card "Slide" passa a contar a bicicleta. Ficha e teste lá (`docs/specs/descida-3d-card.md`).

Fora desta fatia, escrito para não ficar prometido: **o capim das peças balançando** (RN-122 dizia "capim dourado balançando"; as peças ficam paradas, e o movimento vem da poeira, das folhas, das poças e do cata-vento), poça que reflete o céu, lama que suja a tela, música própria.

**Para que serve:** descer de bicicleta por quatro lugares do Brasil numa descida só. Pedido do dono (30/Dez/2026): "mistura de ciclovia na beira da
praia, estrada de terra na roça, chapada de terra vermelha, trilha na mata (com curvas e obstáculos)". Rumo do desenho, o mesmo do skate: "Eu quero que
continue parecendo um desenho, não um filme. Mas ele tem que ser com o mínimo de detalhe decente."

**Como o pedido foi lido (é proposta, o dono corrige):** uma descida "da chapada até a praia", sempre nesta ordem: chapada de terra vermelha, trilha na
mata, estrada de terra da roça, ciclovia na beira da praia. A imagem aperta a viagem inteira numa vista só, para o dono ver os quatro de uma vez; no jogo
cada lugar dura um quarto da partida e os outros aparecem só ao longe.

## Regras
As regras do jogo não mudam: mesma pista, mesmos tamanhos, mesmos pontos, mesmos comandos. Muda o desenho, o som e o que se joga.

| # | Regra |
|---|---|
| RN-116 | A tela inicial ganha a quarta escolha: 🚲 bicicleta, com recorde próprio, também no "Jogar na TV" e no "Jogar de dois" |
| RN-117 | A descida passa por quatro lugares, sempre na mesma ordem: chapada, mata, roça e praia. Cada um dura 15 dos 60 segundos da partida. A troca é pelo tempo, e não pela distância, para toda partida terminar na praia, mesmo a de quem bateu muito. O lugar novo começa lá longe e vem chegando; nada troca de repente na frente da menina |
| RN-118 | A menina desce sentada numa bicicleta de trilha de criança (aro 20), de capacete com aba, luvas, joelheira e cotoveleira. Mãos sempre no guidão e pés sempre nos pedais; as rodas giram; na curva, ela inclina junto com a bicicleta; no pulo, a bicicleta vai junto e ela levanta do selim; agachada, deita o peito no guidão |
| RN-119 | Obstáculos com os tamanhos de sempre (cubo 1,4 m de largura e 1,2 m de altura; cone 1,2 m; tronco 0,45 m, de lado a lado; galho com vão de 1,02 m; rampa de 2,6 x 3 m, borda a 0,9 m). O desenho de cada um está na tabela "Obstáculos" |
| RN-120 | O que se joga é bola de lama. Obstáculo acertado espirra lama; quem leva, na dupla, fica enlameado e a bicicleta bambeia. Nada violento. O botão de jogar mostra um desenho nosso da bola de lama (não há figurinha de lama que apareça em toda TV antiga) |
| RN-121 | A trilha faz curvas só no desenho: o chão, a beira e os obstáculos lá na frente aparecem entortados para um lado e para o outro, e o fundo gira junto. A regra continua com a pista reta (ver "Curvas") |
| RN-122 | Caminho vivo. Chapada: araras, capim dourado balançando, buritis, poeira vermelha atrás da roda. Mata: tucano no cipó, folhas caindo, samambaias. Roça: porteira aberta, vacas, milharal, cata-vento girando. Praia: ciclovia vermelha com faixa branca, coqueiros, guarda-sóis, barcos e farol. Em todos: marca do pneu no chão e poças de lama que espirram quando a roda passa (as poças são só desenho, não contam na regra) |
| RN-123 | Sons de pneu na terra, lama espirrando e batida na madeira, feitos do mesmo jeito dos outros cenários. A música própria fica para depois (ver "Fora desta versão"): até lá a partida abre com uma música do catálogo |

### Obstáculos
Dois jogos de desenho, com as mesmas medidas: um para a terra (chapada, mata e roça) e um para a ciclovia. Na imagem só aparece o da terra.

| Na regra | Na terra (está na imagem) | Na ciclovia da praia (não está na imagem) |
|---|---|---|
| cubo, 1,4 m de largura e 1,2 m de altura | pedras empilhadas | castelo de areia |
| cone, 1,2 m | cupinzeiro | guarda-sol fechado, fincado na areia |
| tronco, 0,45 m, de lado a lado (pula) | tronco caído, com musgo e cogumelos | tronco de coqueiro caído (o mesmo modelo, com outra cor) |
| galho, vão de 1,02 m (agacha) | cipó de uma árvore à outra, com fios e folhas pendurados | fio de bandeirinhas baixo |
| rampa, 2,6 x 3 m, borda a 0,9 m | monte de terra batida com tábuas por cima | monte de areia com as mesmas tábuas |

## Critérios de aceite
- **CA-170** Dada a bicicleta, então cada obstáculo dos dois jogos de desenho tem o tamanho da regra (o mesmo teste do sítio, da neve e do skate).
- **CA-171** Dada cada pose (reta, curvas, pulo, agachada, levou lama), então as duas rodas ficam no chão ou no ar junto com ela, as duas mãos tocam o guidão, os dois pés tocam os pedais e nada fica solto ou atravessado.
- **CA-172** Dada a pose agachada, então ela e a bicicleta ficam abaixo do vão do cipó (1,02 m).
- **CA-173** Dada uma partida inteira, então aparecem chapada, mata, roça e praia, nesta ordem, 15 segundos cada, e a partida termina na praia.
- **CA-174** Dada a troca de um lugar para o outro, então o chão não mostra buraco nem emenda dura, e nenhuma coisa aparece ou some a menos de 40 m da menina.
- **CA-175** Dada a mesma partida (mesma semente e mesmos comandos) com a curva do desenho ligada e desligada, então lugares, batidas e pontos são idênticos.
- **CA-176** Dada a curva do desenho ligada, então na tela a menina e cada obstáculo continuam no mesmo lugar um em relação ao outro: batida que se vê é batida que conta, e o que passa ao lado não conta.
- **CA-177** Dado o cenário, então até 40 desenhos e 300 mil triângulos por quadro, também durante a troca de lugar, e a pasta pesa menos de 2.400 KB, sem contar a música (ver "Desempenho": é mais que os 1.900 KB dos outros, e o dono decide).
- **CA-178** Dada a bicicleta escolhida, então nada do sítio, da neve nem do skate é baixado, e o contrário também.
- **CA-179** Dado o arremesso, então sai bola de lama e o botão mostra o desenho dela; quem leva na dupla bambeia e segue. O bambear não tem teste (é só desenho); o resto tem.
- **CA-180** Dada a TV de 2021 (Chromium 79), com e sem WebGL 2, então o cenário abre e desenha, com a curva do desenho ou, se ela não couber ali, com a trilha reta. Sem teste automático (o Chromium 79 não entra na bateria): conferir à mão; o teste CA-91 confere a escrita dos arquivos.
- **CA-181** Dado o fim da partida, então o recorde da bicicleta não mexe nos outros três.

Os números 186 a 189 (critérios) e 128 a 129 (regras) foram usados pela fatia 3.

## Curvas
Hoje a pista do jogo é reta. A regra (`regras.js`) só conhece duas medidas: o lado em que a menina está e quanto já desceu. O desenho (`cena.js`) já finge
curvas largas girando o fundo até 7 graus para cada lado, mas o chão na frente dela continua reto. Há três caminhos:

| Caminho | O que a pessoa vê | O que custa |
|---|---|---|
| 1. Deixar como está | O fundo gira, a trilha na frente é reta | Nada |
| 2. Curva só no desenho (**recomendado**) | A trilha serpenteia na frente dela: chão, beira e obstáculos entortam para o lado conforme a distância | Uma conta a mais no desenho de cada coisa do `cena.js`; conferir sombra, TV de 2021 e os testes de imagem. A regra não muda uma linha |
| 3. Curva de verdade na regra | A menina teria de virar para acompanhar | Muda pista, comandos e testes dos quatro cenários. Não recomendo |

No caminho 2 a curva começa suave (desvio de até uns 6 m a 60 m de distância) e o horizonte não inclina, para não dar enjoo em criança. Se no aparelho
lento a conta pesar, a bicicleta cai sozinha para o caminho 1.

## O que na imagem é do Blender e fica mais simples no jogo
A imagem parada usa cerca de 930 mil faces e luz calculada com calma. No jogo:

| Na imagem | No jogo |
|---|---|
| Os quatro lugares na mesma vista | um lugar de cada vez; os outros entram no panorama do fundo e vêm chegando com a descida |
| Menina esculpida (226 mil pontos) | modelo de até 13 mil triângulos, com cor e relevo assados em imagem, como na neve e no skate, e ossos para as poses |
| Bicicleta montada peça por peça (48 raios, corrente, cabos de freio, pneu com cravos) | um modelo leve junto com a menina; rodas separadas para girar, com os raios pintados num disco; corrente, cabos e cravos pintados |
| Paredão de arenito esculpido, com as camadas no relevo | poucos pedaços de paredão com o relevo pintado, repetidos |
| Árvores com milhares de folhas soltas, cipós fio a fio, samambaias folha a folha | copas e samambaias de cartões com folhas pintadas; o cipó do obstáculo é um modelo simples |
| Milharal pé a pé, cerca tábua a tábua, vacas e casa modeladas | cartões e peças repetidas num desenho só; casa, vacas e cata-vento simples |
| Praia, mar, barcos, farol, morros e nuvens | panorama fotografado desta mesma cena |
| Chão pintado de cima, com rachaduras, pedrinhas e a marca do pneu | uma imagem que se repete para cada lugar, mais poças e pedras soltas por cima |
| Poça que reflete o céu, luz que rebate no paredão | uma luz de sol com sombra, luz do céu e sombra dos cantos já pintada nas imagens |

O desenho, as cores e a arrumação são os da imagem; o que se perde é maciez de luz e detalhe visto de muito perto.

## Desempenho
**Por quadro cabe.** Só um lugar é desenhado de cada vez (na troca, o fim de um e o começo do outro), então a conta é a dos outros cenários: repetidos num
desenho só, o resto no panorama. Aparelho lento desliga sombra e tratamento da imagem, como hoje.

**No peso da pasta, não cabe do mesmo jeito.** O skate pesa 1.604 KB com um lugar só. Aqui, a menina com a bicicleta (perto de 460 KB), os obstáculos e
a capa servem aos quatro lugares, mas cada lugar pede o seu chão, o seu fundo e as suas coisas de beira de caminho. A conta honesta, com cada lugar mais
simples que a rua do skate, dá perto de 2.300 KB. Três saídas:

| Saída | O que muda |
|---|---|
| A. Teto de 2.400 KB só para a bicicleta (**recomendado**) | A primeira vez demora um pouco mais para abrir (uns 40 % a mais que o skate). Os quatro lugares saem de uma vez |
| B. Manter 1.900 KB | Cada lugar fica bem mais pobre de beira de caminho (o fundo pintado faz quase tudo). Risco de não ficar "decente" |
| C. Dois lugares agora, dois depois | Primeiro chapada e mata (os das "curvas e obstáculos"), dentro dos 1.900 KB; roça e praia numa versão seguinte |

Os sons de todos os cenários juntos hoje cabem em 700 KB; os da bicicleta (pneu na terra, lama) pedem subir esse teto, e o número entra aqui quando os
sons existirem.

## Telas: como os controles aparecem em cada aparelho
Pedido do dono (30/Dez/2026): "seria legal ver uma versão com celular deitado, ou TV, tablet, desktop [...] pra saber como os controles vão aparecer na tela".
Feitas sete imagens paradas (celular deitado com o dedo e com o corpo, tablet deitado, computador com o teclado, TV, celular em pé com o corpo e com o dedo):
o jogo de verdade aberto em cada tamanho de tela, com a imagem da bicicleta no lugar do desenho 3D e a bola de lama no lugar do balão. Os controles são os
mesmos dos outros cenários, sem nada novo: tempo, pontos e multiplicador no alto; o aviso de como jogar a bola nos primeiros segundos (levantar o braço,
tocar no botão ou apertar X); o botão da bola com quantas restam; Sair e Ajustes embaixo; no computador, as teclas à vista; na TV, nenhum botão.
A imagem deitada sai do mesmo estúdio com `DEITADO=<largura/altura>` (a câmera de tela deitada do jogo: abre 60 graus, fica um pouco mais longe).
As imagens e o roteiro que as faz (`telas.mjs`) estão no repositório `frentes`, em `passagens/materiais/slide-bicicleta/`.

**O que a imagem deitada mostrou:** a cena foi montada para o celular em pé, e na tela larga as laterais aparecem vazias (chão liso à esquerda, paredão sem
nada à direita). Vira regra:

| # | Regra |
|---|---|
| RN-124 | Em tela deitada (celular, tablet, computador, TV) a beira do caminho vai até as bordas da tela nos quatro lugares: nada de chão liso ou vazio dos lados |

- **CA-182** Dada a tela deitada mais larga que o jogo aceita, quando a descida passa por cada um dos quatro lugares, então nas duas faixas laterais da
  tela (o quinto de cada lado) há coisas de beira de caminho desenhadas, e não só chão ou céu.

## Pontos apertados, ditos antes
- **Agachar de bicicleta:** o guidão da imagem fica a 0,82 m do chão e o capacete tem de passar abaixo de 1,02 m. Só cabe com ela bem deitada sobre o
  guidão. Se a pose não ficar natural, o guidão do jogo desce para uns 0,75 m (a bicicleta continua parecendo de criança) e a imagem é refeita igual.
- **Cupinzeiro na roça e na mata:** o jogo de obstáculos "da terra" foi pensado para os três lugares; na mata o cupinzeiro pode parecer fora de lugar.
  Trocar por um toco de árvore só na mata é um modelo a mais (cabe na saída A).
- **A imagem mostra a mata só de um lado da trilha,** para o vale e o mar aparecerem. No jogo, dentro da mata, há árvores dos dois lados.

## Fora desta versão
- Música própria da bicicleta (os créditos de música voltam depois de 25/01/2027; decide o dono).
- Obstáculos diferentes em cada um dos quatro lugares (fardo de feno na roça, por exemplo): ficam dois jogos, terra e praia.
- Bichos atravessando a trilha, outras pessoas na ciclovia, chuva, lama que suja a tela, manobras com pontos, escolher a bicicleta ou a personagem.
- Vacas, barcos e cata-vento ao longe ficam no fundo pintado; só o cata-vento perto da estrada gira.

## Como refazer a imagem
Da pasta `descida-3d`: `python estudio/ciclista.py PASTA 0.004` e depois `python estudio/trilha.py PASTA saida.png` (Blender por programa, sem serviço
de fora e sem crédito). `PASTA` é uma pasta de rascunho, fora do repositório. Para um rascunho rápido: `python estudio/trilha.py PASTA saida.png 400 14`.
