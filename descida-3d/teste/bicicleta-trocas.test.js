// As outras duas trocas de lugar da descida de bicicleta: mata > roça e roça > praia (FICHA-CAMADA-11.md, fatia 3). O que valia na primeira troca vale aqui, com as mesmas conferências (lugares-ajuda.js).
import test from 'node:test'; import assert from 'node:assert/strict'; import { ERROS, quadroAQuadro, chaoNaTela, nadaReto, conta } from './lugares-ajuda.js';
for (const [k, nome] of [[1, 'da mata para a roça'], [2, 'da roça para a praia']]) {
  test(`CA-174 (quadro a quadro), ${nome}: nada aparece, some ou muda de desenho a menos de 40 m dela, e o ar não dá salto`, () => quadroAQuadro(k));
  test(`CA-174 (na tela), ${nome}: o chão se mistura sem emenda dura, e o fundo e a névoa não dão salto`, () => chaoNaTela(k));
  test(`CA-183, ${nome}: a força da curva passa aos poucos e nada fica reto`, () => nadaReto(k));
  test(`CA-177, ${nome}, com as sombras ligadas: até 40 desenhos e 300 mil triângulos`, () => conta(k));
}
test('nenhum erro de página nas trocas', () => assert.deepEqual(ERROS, []));
