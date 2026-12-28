/* As músicas da Descida 3D: arquivo do acervo da Bolinho FM (repositório kids), nome, autor, licença e altura medida (LUFS), iguais ao catálogo de lá
   (kids/musicas/catalogo.json). Um teste compara.
   As de "nossa" moram em musicas/ e abrem a partida do cenário delas. Música nova = uma linha aqui e uma em CREDITOS.md. */
const m = (arquivo, nome, autor, licenca, lufs) => ({ arquivo, nome, autor, licenca, lufs });
export const MUSICAS = [
  { ...m('ladeira-abaixo.mp3', 'Ladeira Abaixo', 'SolverONE', 'own work', -12.3), nossa: 'sitio' }, { ...m('avalanche.mp3', 'Avalanche', 'SolverONE', 'own work', -10.8), nossa: 'neve' },
  m('musicas/americana.mp3', 'Americana', 'HoliznaCC0', 'CC0', -16.1), m('musicas/classic.mp3', 'Classic', 'HoliznaCC0', 'CC0', -16.2),
  m('musicas/cool-rock.mp3', 'Cool Rock', 'Kevin MacLeod', 'CC BY 4.0', -16.4), m('musicas/feelin-good.mp3', 'Feelin Good', 'Kevin MacLeod', 'CC BY 4.0', -16.5),
  m('musicas/hotrock.mp3', 'Hotrock', 'Kevin MacLeod', 'CC BY 4.0', -15.8), m('peluqueria/musicas/getting-it-done.mp3', 'Getting it Done', 'Kevin MacLeod', 'CC BY 4.0', -14.4),
  m('vruuum/musicas/take-the-lead.mp3', 'Take the Lead', 'Kevin MacLeod', 'CC BY 4.0', -11.3),
  m('vruuum/musicas/anthem-leave-the-country.mp3', 'Leave the Country (Instrumental)', 'Anthem of Rain', 'CC BY 4.0', -13.7),
  m('vruuum/musicas/anthem-rock-this-house.mp3', 'Rock This House (Instrumental)', 'Anthem of Rain', 'CC BY 4.0', -11.9),
  m('purpurina-nova/musicas/sem-medo-de-voar.mp3', 'Sem Medo de Voar', 'Bolinho de Chuva', 'own work', -15.4),
  m('purpurina-nova/musicas/verao-que-nao-acaba.mp3', 'Verão Que Não Acaba', 'Bolinho de Chuva', 'own work', -15.4)
];
