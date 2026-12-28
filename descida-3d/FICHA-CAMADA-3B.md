# Descida 3D, camada 3 (continuação): céu vivo, música e efeitos (0.5.0)

Pedido do dono em 28/Dez/2026, depois de jogar a 0.4.0 ("Ficou bem legal, os gráficos estão bonitos"): paralaxe no céu, passarinhos, mais
elementos sem pesar; música do acervo da Bolinho FM; efeitos sonoros melhores ("tá muito infantil"). Partida dele no celular, com o dedo:
59,3 quadros por segundo, 0 engasgos, desenho no nível 1.

- **RN-26** O fundo é feito de camadas (céu, nuvens altas, nuvens baixas, morros, mata com a casa). As nuvens andam sozinhas; ao ir para o lado e
  ao descer, o que está mais perto anda mais. A ladeira parece fazer curvas largas.
- **RN-27** Vida: garças cruzando o céu, passarinhos pousados na cerca que levantam voo quando ela chega, borboletas, vacas no pasto, pipas, um
  balão, pétalas de jacarandá no vento e sombra de nuvem na grama. Nada disso é obstáculo nem entra na pista na altura dela.
- **RN-28** Velocidade primeiro: valem os limites da camada 3; no nível mais leve somem borboletas, pétalas e a camada alta de nuvens.
- **RN-29** Música: 11 músicas de banda do acervo da Bolinho FM, tocadas do endereço delas (`/kids/`), sem cópia, em ordem sorteada, todas na
  mesma altura (medida do catálogo). Começa no toque em Descer, segue na tela de fim, para no início. Música que não abre é pulada; se nenhuma
  abre, o jogo segue sem música. Nome e autor aparecem ao trocar; créditos na ajuda e em `CREDITOS.md`.
- **RN-30** Efeitos: papelão raspando na grama, vento no voo, pulo, pouso, batida em palha e em madeira, estrelas que sobem de nota na sequência,
  violão na largada, no multiplicador e no fim. Feitos por programa em `estudio/sons.py`, tocados pelo motor de efeitos do SonarONE
  (`../motor-audio/motor-audio-efeitos.js`), nunca copiado. Os apitos ficam só na calibragem da câmera.
- **RN-31** Nos Ajustes: ligar e desligar música e efeitos, separados, lembrados no aparelho, e trocar de música. Fora da tela, silêncio.
- **RN-32** Os números técnicos saem da vista de quem joga: "Ver os números" e os quadros por segundo só com `?medir`; Sair volta ao início.

- **CA-57** Dada a menina que vai para o lado, então a mata anda mais que os morros, e os morros mais que as nuvens; parada no lugar, as nuvens andam.
- **CA-58** Dada a chegada perto da cerca, então os passarinhos saem do pouso e sobem, e nenhum passa na pista abaixo de 2,5 m.
- **CA-59** Dado o jogo em qualquer trecho, então menos de 40 desenhos e 300 mil triângulos; `sitio/` abaixo de 1.100 KB e `sons/` abaixo de 500 KB.
- **CA-60** Dada a lista de músicas, então cada uma existe no catálogo do kids com o mesmo nome, autor e licença, nenhuma aposentada.
- **CA-61** Dado o toque em Descer, então a música toca; no início ela para; desligada nos Ajustes, não toca, e isso é lembrado.
- **CA-62** Dadas músicas que não abrem, então o jogo segue sem erro.
- **CA-63** Dados pulo, pouso, estrela, batida em palha, batida em madeira, rampa e largada, então cada um pede o seu efeito; no chão o laço é o da grama,
  no ar é o do vento, em pausa nenhum.
- **CA-64** Dados os arquivos de som, então nenhum estoura nem está mudo, e os laços emendam sem estalo.
- **CA-65** Dado o jogo sem `?medir`, então não aparecem quadros por segundo nem "Ver os números", e Sair volta ao início.
- Beleza do som: sem teste automático e sem ouvido de máquina; quem julga é o dono.
- **CA-66** Dados os Ajustes abertos em 320x568, 360x740 ou 740x360, então Pronto, Música e Efeitos já estão à vista, sem rolar.

## Fora desta versão
Voz da menina, mugido, música que muda com o jogo, música guardada para tocar sem internet.
- **CA-67** Dado um aparelho que não deixa a página mudar o volume (iPhone), então a música toca na altura certa e para ao sair.
- **CA-68** Dada a volta de outro app, então o som da grama e a música voltam; a contagem apita no 3, no 2, no 1 e no Vai.
- **CA-69** Dada a música desligada, então nenhum nome de música aparece; ligada, o nome cabe numa linha em 320 de largura.
- **CA-70** (sem teste automático, conferido em foto) Dadas as pétalas, então nenhuma passa sobre a pista abaixo de 2,5 m.
