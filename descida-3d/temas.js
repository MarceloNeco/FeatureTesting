/* Os cenários da Descida 3D. Ficha: FICHA-CAMADA-5.md. Cenário novo = uma entrada aqui e a pasta dele, com os mesmos nomes de modelo.
   As cores da pista são multiplicadores da textura do chão: fora da pista, pista e trilha mais gasta. */
export const TEMAS = {
  sitio: {
    nome: 'o sítio', coisa: '🍅', coisas: 'tomate', chao: 'grama', macio: 'palha', textura: 'grama.webp', capim: true,
    bruma: '#a9b65c', neblina: 38, fundo: '#4f9be2', luz: ['#e4f0ff', '#8c9a4e', 1.25], sol: ['#ffdfae', 3.1],
    ceu: [[0.98, 0.86, 0.62], [0.50, 0.76, 0.93], [0.26, 0.57, 0.88], [0.17, 0.45, 0.80], [1, 0.9, 0.66]],
    pista: [[0.62, 0.66, 0.5], [1.05, 0.9, 0.72], [1.5, 1.04, 0.86]], pe: '#1d3208', sombra: 0.6, beira: [1.3, 1.05, 0.7],
    ciscos: ['#8fbf3c', '#d9d774', '#f2cf62'], respingo: ['#e23a22', '#ffb14a'], cai: { cor: '#b58be6', n: 46 },
    cacos: { cubo: ['#e9b84a', '#c98f2c', '#fbe08d'], cone: ['#b5623a', '#8a4527', '#d98a58'], tronco: ['#8a5a36', '#5f3d24', '#c89a63'], galho: ['#4f8f2a', '#6f4a2e', '#8fbf3c'] }
  },
  neve: {
    nome: 'a montanha', coisa: '❄️', coisas: 'bola de neve', chao: 'neve', macio: 'gelo', vivo: '#cfe0f5', pintada: true, textura: 'chao.webp', esqui: true,
    bruma: '#dbe9f8', neblina: 60, fundo: '#4f9be2', luz: ['#9cc4ff', '#8fb0e6', 0.75], sol: ['#ffe6bd', 3.6],
    ceu: [[0.86, 0.93, 0.98], [0.52, 0.76, 0.96], [0.18, 0.48, 0.88], [0.08, 0.30, 0.72], [1, 0.97, 0.88]],
    pista: [[0.86, 0.92, 1.02], [0.92, 0.96, 1.02], [0.98, 1, 1.03]], pe: '#4a7ab8', sombra: 0.38, beira: [0.9, 1.05, 1.3],
    ciscos: ['#ffffff', '#dcebfb', '#c3dcf7'], respingo: ['#ffffff', '#cfe5fb'], cai: { cor: '#ffffff', n: 260 },
    cacos: { cubo: ['#9fdcf7', '#4fa9de', '#f0fbff'], cone: ['#ffffff', '#d5e6f8', '#b9d3ef'], tronco: ['#8a5a36', '#ffffff', '#c89a63'], galho: ['#2f7a57', '#ffffff', '#6f4a2e'] }
  },
  // rua: em pé no skate, casas dos dois lados; pintada: a menina vem com cor e relevo em imagem (FICHA-CAMADA-9.md)
  skate: {
    nome: 'a ladeira', coisa: '🎈', coisas: "balão d'água", chao: 'asfalto', macio: 'agua', textura: 'chao.webp', rua: true, pintada: true, brilho: '#123a8a',
    bruma: '#bfe3f2', neblina: 58, fundo: '#4f9be2', luz: ['#eaf4ff', '#b7a892', 1.4], sol: ['#fff0cf', 3.0],
    ceu: [[0.80, 0.93, 0.98], [0.45, 0.76, 0.97], [0.20, 0.56, 0.93], [0.10, 0.40, 0.84], [1, 0.96, 0.85]],
    pista: [[1.45, 1.38, 1.24], [1, 1, 1], [1.07, 1.07, 1.1]], pe: '#1c2030', sombra: 0.5, beira: [0.9, 1.0, 1.2],
    ciscos: ['#c9ccd4', '#9aa0ad', '#eef0f5'], respingo: ['#3fa9ff', '#d8f1ff'], cai: { cor: '#ffd23a', n: 50 },
    cacos: { cubo: ['#c98f2c', '#e9b84a', '#e2432f'], cone: ['#ff6a1c', '#ffffff', '#d94f10'], tronco: ['#e2432f', '#ffffff', '#c9c9c9'], galho: ['#ff4f86', '#3fb8e8', '#ffd23a'] }
  },
  // bicicleta: da chapada até a praia (FICHA-CAMADA-11.md). bici: sentada na bicicleta. desenho: a coisa que se joga não é figurinha, é um desenho da página (classe .lama); coisa é só a marca do lugar dele no texto. chao e macio: os sons do pneu na terra e da lama. poca e marca: as cores da poça e da marca do pneu (FICHA-CAMADA-11.md, fatia 4)
  bicicleta: {
    nome: 'a trilha', coisa: '\u25cf', desenho: 'lama', coisas: 'bola de lama', chao: 'terra', macio: 'lama', textura: 'chao.webp', bici: true, pintada: true, poca: '#55290f', marca: '#3a170a',
    bruma: '#f0cfa2', neblina: 60, fundo: '#4f9be2', luz: ['#fff1dc', '#b8683c', 1.3], sol: ['#ffe2b0', 3.2],
    ceu: [[0.99, 0.88, 0.70], [0.55, 0.80, 0.96], [0.24, 0.58, 0.92], [0.12, 0.42, 0.84], [1, 0.94, 0.78]],
    pista: [[0.92, 0.78, 0.66], [1, 1, 1], [1.1, 1.04, 0.98]], pe: '#3a160a', sombra: 0.5, beira: [1.25, 1.0, 0.75],
    ciscos: ['#c8552b', '#e08a4c', '#f2c58a'], respingo: ['#6b3a1e', '#a8683c'], cai: { cor: '#e7b04a', n: 40 },
    cacos: { cubo: ['#b9643c', '#8f4526', '#e2a06c'], cone: ['#b5623a', '#8a4527', '#d98a58'], tronco: ['#8a5a36', '#5f8f3a', '#c89a63'], galho: ['#4f8f2a', '#6f4a2e', '#8fbf3c'] },
    /* Os lugares por onde a descida passa, na ordem (FICHA-CAMADA-11.md, RN-125 a RN-127). Lugar novo = uma linha aqui, as duas imagens dele e, se tiver, as peças "peça@sufixo" no pacote.
       dura: segundos no lugar (o último vai até o fim). chao e perto: as imagens do chão e do fundo de perto. curva: quanto a curva do desenho é maior que a da pista.
       O que o lugar não diz (bruma, luz, sol, pista, pe, ciscos, respingo, cacos) é o do cenário, aí em cima. neblina: [onde começa, onde fecha], em metros. longe: quanto do fundo de longe aparece (0 a 1).
       sufixo: as peças do lugar no pacote ("mangueira@floresta"); a peça que o pacote não traz é a do cenário. semSombra: só a menina faz sombra de sol (debaixo das copas).
       mata: a beira fechada dos dois lados. arvores: quantas a mais a cada 5,5 m (cheia: a chance de cada uma); cortina: de quantos em quantos metros vai o fundo de mata; vao: a chance de faltar um;
       ate: até onde se desenha (m). depois: as peças que só entram um trecho depois da fronteira (assim os dois desenhos da mesma peça nunca estão juntos na tela, CA-177).
       bichos: de quantos em quantos pedaços de 5,5 m vai a peça "vaca" (a vaca da roça, o guarda-sol da praia), um de cada lado por vez; sem isto, de vez em quando.
       casas: como a peça grande da beira se espalha (o milharal, a barraca): ver CASAS em cena.js. faixa: 1 = a faixa branca da ciclovia pintada nas duas beiras da pista.
       som: o som do pneu no chão do lugar (sem isto, o do cenário). poca e marca: as cores da poça e da marca do pneu. cai: a cor do que cai do céu (sem isto, a do cenário).
       marcos: o que o lugar põe uma vez só. em: metros depois da entrada; lado e fora: de que lado e a quantos metros da pista (sem lado = no meio, de fora a fora); alto e frente: onde fica o centro da peça; gira: voltas (radianos por segundo). */
    lugares: [
      { nome: 'chapada', dura: 15, chao: 'chao.webp', perto: 'mata.webp', curva: 1, neblina: [60, 122] },
      { nome: 'floresta', dura: 15, sufixo: 'floresta', cai: '#7fae3a', poca: '#2a1c0c', marca: '#1c1206', chao: 'chao-floresta.webp', perto: 'perto-floresta.webp', curva: 1.5, semSombra: true, longe: 0,
        bruma: '#4f7d58', neblina: [30, 110], luz: ['#dcf2c8', '#4a6a30', 1.12], sol: ['#f4f2c4', 2.3], pista: [[0.66, 0.92, 0.62], [1.06, 1.06, 0.96], [1.2, 1.14, 1]], pe: '#12200a',
        ciscos: ['#5a3c22', '#7a8f3a', '#c9a24a'], respingo: ['#3f2a16', '#6f8f3a'], cacos: { cone: ['#6b4a2c', '#4f7a2e', '#9a7a4a'] },
        mata: { arvores: 4, cheia: 0.8, cortina: 6.5, vao: 0.04, ate: 96 }, depois: ['jacaranda', 'pedra', 'vaca'] },
      { nome: 'roca', dura: 15, sufixo: 'roca', poca: '#6b4722', marca: '#4a2c12', chao: 'chao-roca.webp', perto: 'perto-roca.webp', curva: 1.2, longe: 0,
        bruma: '#b4d596', neblina: [60, 124], luz: ['#eef6ff', '#8a9a52', 1.25], sol: ['#fff0c4', 3], pista: [[0.3, 0.9, 0.24], [1, 1, 1], [1.12, 1.1, 1.06]], pe: '#22300c',
        ciscos: ['#d8b072', '#8fbf3c', '#e6c65a'], respingo: ['#8a6434', '#c9a06a'], bichos: 3, casas: { falta: 0.1, pula: 4, fora: 6.5, largo: 3, tam: [0.95, 0.25], alto: [0.95, 0.2], desce: 0.15 },
        marcos: [{ peca: 'porteira', em: 3 }, { peca: 'catavento', em: 55, lado: 1, fora: 8 }, { peca: 'roda', em: 55, lado: 1, fora: 8, alto: 8, frente: 0.35, gira: 1.8 }], depois: ['jacaranda', 'pedra'] },
      { nome: 'praia', sufixo: 'praia', som: 'asfalto', poca: '#5e1410', marca: '#3c0805', chao: 'chao-praia.webp', perto: 'perto-praia.webp', curva: 1.2, semSombra: true, longe: 0, faixa: 1,
        bruma: '#ecd6a6', neblina: [60, 122], luz: ['#eef8ff', '#d8b074', 1.3], sol: ['#fff0cc', 3], pista: [[1.06, 0.9, 0.5], [0.72, 0.1, 0.055], [0.8, 0.13, 0.075]], pe: '#4a2410',
        ciscos: ['#f4d993', '#e8c478', '#fff1c4'], respingo: ['#14b8c4', '#e8fbff'], bichos: 2, casas: { falta: 0.72, fora: 9.5, largo: 4, tam: [1, 0.1], alto: [1, 0.1], desce: 0.05 },
        cacos: { cubo: ['#f4d993', '#c89a5a', '#ff2440'], cone: ['#14b8c4', '#ffd23f', '#fff8ea'], tronco: ['#8c6236', '#c9a068', '#5ea32a'], galho: ['#ff4f86', '#ffd23f', '#14b8c4'] }, depois: ['jacaranda', 'pedra'] }
    ]
  }
};
/** Os cenários que esta página oferece para escolher. O que estiver em construção (escondido: true) só é oferecido com o nome dele no endereço (a bicicleta foi assim até a estreia, na 0.13.0).
    Todo aparelho sabe desenhar todos: a TV e quem entra no jogo de dois acompanham quem escolheu, com ou sem o endereço de teste. */
export const oferecidos = () => Object.keys(TEMAS).filter((k) => !TEMAS[k].escondido || (typeof location !== 'undefined' && new RegExp('[?&]' + k + '\\b').test(location.search)));
