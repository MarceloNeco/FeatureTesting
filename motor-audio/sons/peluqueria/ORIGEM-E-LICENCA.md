# Sons do módulo de cortar cabelo da Peluqueria: origem e licença

Feito em 27/12/2026 (por volta das 14h50 de Brasília), pela conta Brazino, frente separada só para os sons.

## Resumo

- São **16 arquivos de som**, **367 kB no total** (366.669 bytes): 12 sons de um toque e 4 sons contínuos (laços).
- **Todos foram fabricados por programa**, nesta pasta, pelo `make-sounds.py`. Nada foi baixado, gravado, copiado de jogo,
  vídeo, aplicativo ou pacote de sons. Por isso não existe licença de terceiros para cumprir nem crédito para dar.
- **Custo: zero.** Nenhuma ferramenta paga foi chamada, nem para estimar preço.
- **Ninguém ouviu estes sons.** Quem fez é um assistente que não consegue ouvir. O que está escrito aqui foi **medido**
  (duração, volume, emenda do laço, tamanho, onde fica a energia do som). Se o som é bonito, se parece mesmo uma tesoura,
  só uma pessoa pode dizer.
- Nada foi posto no jogo. O repositório `kids` não foi tocado.

## Os arquivos

Origem, licença e mudança são iguais para todos, por isso ficam aqui em cima e não se repetem em cada linha:

- **Origem:** fabricado pelo `make-sounds.py` desta pasta (ondas simples e chiado moldado, com sementes fixas).
- **Licença:** material próprio do projeto, sem obra de terceiros. Pode ser usado em público e em produto pago.
  A melodia da musiquinha foi escrita para este jogo, nota por nota, no próprio programa.
- **O que foi mudado:** nada, porque não existe um original. Os três `.mp3` são a mesma fabricação, só comprimida.

| Arquivo | Para que serve no jogo | Tipo | Duração | Tamanho | Formato |
|---|---|---|---|---|---|
| `scissors-1.wav` | tesoura, um "tic" por corte (variação 1) | um toque | 0,16 s | 7,1 kB | WAV |
| `scissors-2.wav` | tesoura (variação 2, um pouco mais aguda e curta) | um toque | 0,15 s | 6,7 kB | WAV |
| `scissors-3.wav` | tesoura (variação 3, um pouco mais grave e longa) | um toque | 0,18 s | 8,0 kB | WAV |
| `thinning-scissors.wav` | tesoura de desbaste (com um "trrr" dos dentes antes do tic) | um toque | 0,22 s | 9,7 kB | WAV |
| `razor.wav` | navalha, uma raspada curta | um toque | 0,34 s | 15,0 kB | WAV |
| `water-spray.wav` | borrifador, um jato curto | um toque | 0,32 s | 14,2 kB | WAV |
| `cream-plop.wav` | creme e pomada, um "ploc" macio | um toque | 0,20 s | 8,9 kB | WAV |
| `undo-whoosh.wav` | desfazer, um "vup" para trás | um toque | 0,30 s | 13,3 kB | WAV |
| `hair-fall.wav` | pontas de cabelo caindo (quase nada) | um toque | 0,40 s | 17,7 kB | WAV |
| `grow-tonic.mp3` | tônico que faz crescer, sininhos subindo | um toque | 0,95 s | 8,1 kB | MP3 |
| `celebration.mp3` | comemoração do fim do corte | um toque | 1,60 s | 13,4 kB | MP3 |
| `finished-tune.mp3` | musiquinha de cabelo pronto (tela de revelação) | um toque | 4,58 s | 37,2 kB | MP3 |
| `clipper-loop.wav` | máquina de cortar ligada | laço | 1,00 s | 44,1 kB | WAV |
| `dryer-loop.wav` | secador ligado | laço | 1,30 s | 57,4 kB | WAV |
| `flat-iron-loop.wav` | chapinha, chiado suave | laço | 1,20 s | 53,0 kB | WAV |
| `comb-brush-loop.wav` | pente ou escova passando no cabelo, bem baixo | laço | 1,20 s | 53,0 kB | WAV |

As três tesouras existem para o jogo sortear uma a cada corte e não soar como metralhadora.

Todos são mono. Os WAV são de 16 bits a 22.050 amostras por segundo; os MP3 são de 64 kbps a 44.100.
Todos ficaram dentro do alvo de tamanho: um toque abaixo de 30 kB, laço abaixo de 60 kB, musiquinha abaixo de 120 kB.

## Como refazer

Dentro desta pasta, um comando:

```
python3 make-sounds.py
```

Ele regrava os 16 arquivos e imprime as duas tabelas de medidas abaixo. Precisa de Python com `numpy` e `scipy`, e do
`ffmpeg` (só para os três MP3 e para a medida de volume). Rodado duas vezes seguidas aqui, deu arquivos idênticos byte a byte.
Para mudar um som, muda-se o número no programa e roda-se de novo.

## Medidas (feitas no arquivo final, depois de gravado)

| Arquivo | Tipo | Segundos | kB | Pico (dBFS) | Volume médio RMS (dBFS) | LUFS | Centro do som (Hz) | 95 % da energia abaixo de (Hz) | Energia acima de 6 kHz |
|---|---|---|---|---|---|---|---|---|---|
| `scissors-1.wav` | um toque | 0,16 | 7,1 | −3,0 | −23,8 | — | 3317 | 5894 | 4,7 % |
| `scissors-2.wav` | um toque | 0,15 | 6,7 | −3,0 | −21,8 | — | 3589 | 6006 | 5,0 % |
| `scissors-3.wav` | um toque | 0,18 | 8,0 | −3,0 | −24,0 | — | 3204 | 5622 | 2,6 % |
| `thinning-scissors.wav` | um toque | 0,22 | 9,7 | −3,0 | −25,2 | — | 2605 | 4627 | 1,1 % |
| `razor.wav` | um toque | 0,34 | 15,0 | −3,0 | −23,3 | — | 3091 | 5553 | 3,3 % |
| `water-spray.wav` | um toque | 0,32 | 14,2 | −3,0 | −19,2 | — | 3448 | 6153 | 5,7 % |
| `cream-plop.wav` | um toque | 0,20 | 8,9 | −3,0 | −15,7 | — | 523 | 915 | 0,0 % |
| `undo-whoosh.wav` | um toque | 0,30 | 13,3 | −3,0 | −17,6 | — | 739 | 1420 | 0,0 % |
| `hair-fall.wav` | um toque | 0,40 | 17,7 | −14,0 | −27,2 | — | 1592 | 3005 | 0,1 % |
| `grow-tonic.mp3` | um toque | 0,95 | 8,1 | −3,3 | −16,4 | −15,7 | 1029 | 1320 | 0,0 % |
| `celebration.mp3` | um toque | 1,60 | 13,4 | −3,4 | −19,2 | −18,3 | 774 | 1049 | 0,0 % |
| `finished-tune.mp3` | um toque | 4,58 | 37,2 | −3,5 | −16,9 | −17,0 | 736 | 1048 | 0,0 % |
| `clipper-loop.wav` | laço | 1,00 | 44,1 | −9,6 | −23,0 | −23,1 | 722 | 2040 | 0,0 % |
| `dryer-loop.wav` | laço | 1,30 | 57,4 | −11,2 | −23,0 | −22,2 | 1324 | 3905 | 1,3 % |
| `flat-iron-loop.wav` | laço | 1,20 | 53,0 | −15,4 | −28,0 | −24,9 | 3542 | 5883 | 4,4 % |
| `comb-brush-loop.wav` | laço | 1,20 | 53,0 | −14,6 | −30,0 | −27,5 | 2546 | 4528 | 0,8 % |

Como ler, em palavras simples:

- **Pico:** o ponto mais forte do som. Zero é o máximo que cabe no arquivo; −3 é uma folga segura. Os sons de um toque
  ficaram em −3 (o `hair-fall`, de propósito, em −14: é para ser quase nada).
- **Volume médio e LUFS:** o quanto o som parece alto. Quanto mais negativo, mais baixo. Os contínuos ficaram de 5 a 10
  pontos abaixo da musiquinha; o pente/escova é o mais baixo de todos. O LUFS só existe para som de 0,9 s ou mais
  (nos laços foi medido com o laço tocado quatro vezes).
- **Centro do som e energia acima de 6 kHz:** mostram se o som é agudo. Nenhum arquivo tem mais de 6 % da energia acima
  de 6 kHz, e os WAV não guardam nada acima de 11 kHz. Isso sustenta o "não é estridente" só até certo ponto: tesoura,
  navalha, borrifador e chapinha são chiados que moram perto de 3 kHz, justamente a faixa em que o ouvido é mais sensível.
  São curtos ou baixos, mas é uma pessoa que tem de dizer se incomodam.
- Todo som de um toque começa e termina em zero, com 5 milésimos de segundo de subida e de descida, para não estalar.
  (O programa confere isso nos WAV e para se não for verdade.)

### A emenda dos laços

Cada laço foi tocado duas vezes em seguida e a emenda foi medida. "Salto" é a diferença entre a última amostra e a
primeira; "dobra" é a mudança de inclinação; os números são degraus de 16 bits (o máximo é 65.535).

| Laço | Salto na emenda | Salto típico dentro | Salto alto dentro (99 %) | Dobra na emenda | Dobra alta dentro (99 %) | Volume na emenda (dB) | Trecho mais baixo dentro (dB) | Emenda |
|---|---|---|---|---|---|---|---|---|
| `clipper-loop.wav` | 17 | 206 | 3295 | 155 | 1532 | +0,8 | −7,7 | ok |
| `dryer-loop.wav` | 56 | 751 | 2907 | 717 | 3118 | +1,0 | −4,6 | ok |
| `flat-iron-loop.wav` | 20 | 873 | 3405 | 525 | 4052 | −1,0 | −4,8 | ok |
| `comb-brush-loop.wav` | 36 | 521 | 2087 | 132 | 2029 | −1,8 | −3,8 | ok |

Ou seja: na emenda o som salta menos do que salta normalmente lá dentro, e o volume ali não cai. Não há estalo nem buraco
que a medida enxergue.

**O teste foi testado.** Estraguei os laços de propósito para ver se a conferência reclama:

- laço com 5 ms de subida e descida nas pontas (o erro de tratar laço como som de um toque): reclamou nos quatro;
- laço com 25 ms de silêncio no fim (o que um MP3 faz): reclamou nos quatro;
- máquina com o zumbido fora do compasso do laço (120,4 Hz em vez de 120): o programa recusou, porque ele fabrica duas
  voltas de cada laço e só segue se a segunda for igual à primeira;
- laço com 60 amostras cortadas do fim: **só o secador foi pego** pela medida do salto. Num chiado, um corte errado se
  confunde com o próprio chiado. Por isso a garantia de que o laço fecha não vem dessa medida, e sim da conferência das
  duas voltas, que roda toda vez.

Os laços **não têm** subida e descida nas pontas (se tivessem, haveria um buraco a cada volta). Eles começam num ponto em
que a onda passa pelo zero. Quem toca precisa subir e descer o volume em uns 10 a 20 milésimos de segundo ao ligar e ao
desligar, senão estala quando o dedo levanta.

## Por que dois formatos

O jogo precisa tocar sem internet no iPhone (Safari), num iPad de 2014 e num tablet Fire. Os dois formatos que todo
navegador entende são WAV simples e MP3, então não há nada em Ogg.

- **Laços em WAV.** O MP3 guarda um pedacinho de silêncio no começo e no fim. Medi aqui: o laço do secador salvo em MP3
  e aberto sem aparar esse silêncio ficou com 1358 ms em vez de 1300, com um buraco a cada volta (a conferência
  reclamou). O da máquina ficou com 1071 ms em vez de 1000. O WAV não tem isso: fecha amostra por amostra.
- **Sons que acompanham o dedo, em WAV.** Tesoura, navalha, borrifador, creme, desfazer e pontas caindo. Medi nos três
  MP3 desta pasta: quando o tocador não apara, o som começa **25 milésimos de segundo atrasado** (1105 amostras). Para
  um "tic" que tem de sair junto com o dedo, é atraso de graça. Em WAV de 22.050 amostras por segundo eles ficam
  pequenos mesmo assim (de 7 a 18 kB).
- **Os três mais longos em MP3.** Tônico, comemoração e musiquinha. Em WAV teriam 42, 71 e 202 kB; em MP3 têm 8, 13 e
  37 kB. Neles, 25 milésimos de atraso não fazem diferença.

O que eu **não** medi: como cada aparelho de verdade abre esses arquivos. Nenhum foi testado em iPhone, iPad ou Fire. A
escolha veio do que se sabe desses formatos e das medidas acima, feitas com o `ffmpeg`. Se o SonarONE preferir outro
formato, o programa refaz tudo em segundos.

## Limites, ditos com franqueza

**Fato (medido):** durações, tamanhos, picos, volumes, emendas, faixa de agudos, atraso do MP3, e que as notas da
musiquinha saem na altura escrita (conferi as 14 notas da melodia no arquivo final: todas certas).

**Palpite (ninguém ouviu):**

1. **Som fabricado por conta costuma soar "de brinquedo".** Serve para o jogo deixar de ser mudo e para testar a peça do
   motor. Pode não servir como som final.
2. **Quem ouvir, comece por estes quatro**, na ordem: a **tesoura** (é o som mais repetido do módulo; pode soar como um
   "tchic" qualquer, e não como metal), a **máquina** (zumbido fabricado pode lembrar mosquito ou brinquedo eletrônico),
   o **secador** (pode soar como chuveiro ou rádio fora do ar) e a **musiquinha** (as notas estão certas, mas o timbre é
   de caixinha de música simples; pode parecer toque de telefone antigo).
3. **Chapinha e pente/escova são só chiados baixos.** Podem ficar parecidos entre si, e com o secador, num alto-falante
   pequeno. O pente/escova está tão baixo que pode sumir num tablet com volume no meio; quem toca pode aumentar.
4. **Laço de 1 a 1,3 s pode deixar perceber que repete** (um "uó-uó" de fundo), mesmo sem estalo.
5. **O "ploc" do creme é grave** (centro em 520 Hz). Alto-falante de celular reproduz mal o grave; pode sair fraco.
6. **Os volumes entre os sons são um primeiro chute.** O acerto fino é de quem ouve, no jogo.
7. A melodia foi escrita aqui e não foi copiada de música nenhuma, mas ninguém a comparou de ouvido com músicas conhecidas.

**O que talvez mereça versão gravada ou paga depois**, se os fabricados não agradarem:

- **Tesoura, máquina e secador:** gravação de verdade resolve melhor. Existem gravações de uso livre (domínio público) em
  acervos como o Freesound, mas esta sessão não alcança esses sites (o acesso foi recusado e não insisti). Custo: zero, se
  alguém com acesso buscar e anotar a licença de cada uma.
- **Musiquinha e comemoração:** são as que mais ganhariam com geração paga. **Não sei o preço**, porque consultar já seria
  chamar a ferramenta paga, e isso só com o "pode" do Marcelo. Nada foi gerado.

## O que não foi feito

- Nada entrou no `kids`. Nenhum arquivo de lá foi lido, mudado ou testado por esta frente.
- Nenhum crédito foi gasto e nenhuma ferramenta paga foi chamada.
- Nenhum som foi baixado.
- Nenhum som foi testado em aparelho, nem ouvido por ninguém.
