# FeatureTesting — pendências (lista oficial e viva)

Lista do que ainda falta no laboratório. Item novo entra no fim, com o próximo número (números não mudam nem são
reaproveitados). Criada em 31/Out/2026, com autorização do dono.

**Situações:** 🟡 aberta · 🔵 em andamento · ⏸ aguardando decisão do dono · ✅ feita (com a versão)

> **02/Nov/2026:** os jogos do Bolinho de Chuva (Bagunçolândia, Peluqueria, Vruuum!, Purpurina, Rabiscolândia, Dança na Sala)
> e os atalhos de TV LG mudaram para o repositório **kids** (solverone.com.br/kids/), com o histórico. As pendências deles
> estão lá. Aqui ficam só redirecionamentos para o endereço novo.

| # | Pendência | Origem | Situação |
|---|---|---|---|
| 1 | Dança na Sala: testar no navegador real da LG (WebRTC, desempenho dos efeitos, som do YouTube depois do primeiro OK) | Dono, 0.3.0 (30/Out/2026) | ➡ mudou para o repositório **kids** (#4 lá), em 02/Nov/2026 |
| 2 | Dança na Sala: a playlist "Lara" do dono está privada no YouTube; o app já trata o erro e explica na tela. Para tocar, a playlist precisa ficar pública ou "não listada" | Dono, 0.3.0 | ➡ mudou para o repositório **kids** (#5 lá), em 02/Nov/2026 |
| 3 | Dança na Sala: sincronizar os efeitos com a batida da música (ideia: microfone do celular) | Dono, 0.3.0 | ➡ mudou para o repositório **kids** (#6 lá), em 02/Nov/2026 |
| 4 | Dança na Sala instalada como app de TV (Modo Desenvolvedor da LG, receita do free-my-tv) | Dono, 0.3.0 | ➡ mudou para o repositório **kids** (#7 lá), em 02/Nov/2026 |
| 5 | Interruptor `danca-na-sala` aparecer no Controle dos apps do RootifyONE (o `feature-tester` é interno e ficava de fora) | Registro do experimento (31/Out/2026) | ✅ feita no RootifyONE 0.18.5 (31/Out/2026) |
| 6 | Dança na Sala: a chave da YouTube Data API da pessoa fica em texto aberto no `localStorage` (`danca:ytkey`); a diretriz manda chaves para o cofre comum (`cofre.js`) | Revisão do código (31/Out/2026) | ➡ mudou para o repositório **kids** (#8 lá), em 02/Nov/2026 |
| 7 | Dança na Sala: `supabase-js` vem do jsDelivr sem `integrity`; a diretriz pede hospedar no repositório ou fixar a versão com `integrity` | Revisão do código (31/Out/2026) | ➡ mudou para o repositório **kids** (#9 lá), em 02/Nov/2026 |
| 8 | ArchONE (mapa vivo) publicado aqui como protótipo F0 por decisão do dono (31/Out/2026); sai daqui quando o portal próprio `arch-one` nascer (F1 do mapa vivo, `rootify-one/docs/specs/mapa-vivo-plano-f1.md`) | Dono, 31/Out/2026 | ✅ 1.5.13 (10/Dez/2026): o portal próprio existe desde 02/Nov; o protótipo saiu daqui e `arch-one/` virou um aviso com o link oficial. 1.5.14 (10/Dez/2026): o endereço oficial passou a ser `https://arch.solverone.com.br/` e o aviso leva até ele sozinho |
| 9 | Peluqueria: fases 2 a 5 (TV com dois jogadores, palma e braços, minha foto + Gemini, Spotify) e fotos realistas — detalhe em `peluqueria/PENDENCIAS.md` | Dono, 31/Out/2026 | ➡ mudou para o repositório **kids** (#10 lá), em 02/Nov/2026 |
| 10 | Vruuum! (corrida de carrinho): testar com as crianças no celular, no tablet e na TV LG; depois, ideias de TV com o celular como volante e casca LG — detalhe em `vruuum/PENDENCIAS.md` | Dono, 01/Nov/2026 | ➡ mudou para o repositório **kids** (#11 lá), em 02/Nov/2026 |
| 11 | Purpurina (vestir e maquiar): testar com as crianças no celular e no tablet, deitado e em pé; depois, ajustes e ideias (pintar com o dedo, mais penteados, TV) — detalhe em `purpurina/PENDENCIAS.md` | Dono, 01/Nov/2026 | ➡ mudou para o repositório **kids** (#12 lá), em 02/Nov/2026 |
| 12 | Rabiscolândia (desenhar, colorir, pintar por números, mão na câmera, TV): testar com as crianças no celular, no iPad e na TV; depois, IA para deixar o desenho "de verdade" e o resto da lista — detalhe em `rabiscolandia/PENDENCIAS.md` | Dono, 01/Nov/2026 | ➡ mudou para o repositório **kids** (#13 lá), em 02/Nov/2026 |
| 13 | The Useless Man: decidir se ganha repositório próprio (solverone.com.br/useless-man/) e quais itens da diretriz entram (AssistONE, 💬 opinião e pergunta do dia, ler em voz alta, A−/A+, tela cheia, entrada no Portal); ideia de "modo ela vai viajar" (anotações da própria casa: onde fica cada coisa, tamanhos, telefones, guardadas só no aparelho) | Dono, 13/Nov/2026 (0.1.0) | ⏸ aguardando o dono |
| 14 | **Motor de câmera e TV (CamTV):** pesquisa pedida pelo dono em 17/Nov/2026 (motores de pose no celular, TV LG como segunda tela, apps na TV, espelhar x transmitir, modelo treinado pela pessoa) | Dono, 17/Nov/2026 (depois de instalar o free-my-tv na LG) | ➡ pesquisa feita em 19/Nov/2026 e levada para o repositório próprio **motor-camtv** (https://github.com/MarceloNeco/motor-camtv, `ARQUITETURA.md` e `PENDENCIAS.md` de lá). Relatório: https://docs.google.com/document/d/1mua3MU3Ql3nGsyBFD4ryhy0ov74Df767OJENj9cdYik/edit . O free-my-tv original foi instalado na LG do dono em 17/Nov/2026; o `instalar-lg.py` (hoje no **kids**, #7 lá) ainda não foi rodado numa TV. Nada a fazer aqui |
| 15 | Cópia do `recursos.js` desatualizada em relação ao master do `rootify-one` (sem número de versão → 1.1.0). Atualizar copiando sem alterar. | Varredura única do código (conversa de diretrizes, `rootify-one`, decisão do dono de 08/Dez/2026) | 🟡 aberta |
| 16 | Sem `arquitetura.json` (manifesto do ArchONE): quando ele for criado, os endereços de fora listados abaixo entram nele e as diferenças são conferidas de novo. Endereços de fora: `qvdvkqydhnadhewcidia.supabase.co` (banco SolverONE, em `motor-audio/index.html`); `esm.sh`, `cdn.jsdelivr.net` e `huggingface.co` (bibliotecas e modelos de voz listados em `motor-audio/modelos-locais.json`, cópia do repositório `motor-audio`); os demais estão só em `arch-one/manifestos/plataforma.json`, que é documentação da plataforma. | Varredura única do código (conversa de diretrizes, `rootify-one`, decisão do dono de 08/Dez/2026) | 🟡 aberta |
| 17 | Bibliotecas de voz vindas de CDN (`esm.sh`, `cdn.jsdelivr.net`) na cópia do motor de áudio: a diretriz prefere hospedar; a decisão é do `motor-audio` (dono do código), aqui só se atualiza a cópia. | Varredura única do código (conversa de diretrizes, `rootify-one`, decisão do dono de 08/Dez/2026) | 🟡 aberta |
| 18 | `useless-man/app.js` grava no `localStorage` com prefixo próprio (`K + chave`): conferir que o prefixo não colide com os outros apps da mesma origem quando o The Useless Man ganhar repositório (#13). | Varredura única do código (conversa de diretrizes, `rootify-one`, decisão do dono de 08/Dez/2026) | 🟡 aberta |

## Histórico das entregas

- **19/Nov/2026:** registrado o #14 (pesquisa do motor de câmera e TV, que mora no repositório `motor-camtv`).

- **14/Nov/2026:** The Useless Man 0.2.0 — visual novo "porta da geladeira" (post-it com a busca, folha de bloquinho, ímãs nas categorias, quadro de estrelinhas no medidor, geladeira de duas portas no computador), fontes no próprio app (Kalam e Atkinson Hyperlegible, OFL) e ícone novo.
- **13/Nov/2026:** card e pasta `useless-man/` (The Useless Man 0.1.0, Guia do Homem Inútil Offline: 90 situações em 12 categorias, PT/EN, busca, socorro rápido, medidor de inutilidade, sem internet e instalável); interruptor `useless-man` no `recursos-do-app.json`. Aberto o #13.
- **08/Nov/2026:** card ⚖️ Radar Judicial (LexSuiteONE, judicial.solverone.com.br) em 3º lugar; os 6 cards de joguinhos saem e fica um só, ☔ Bolinho de Chuva, que leva ao portal dos jogos (/kids/).
- **02/Nov/2026:** página do laboratório instalável como app (📲 Instalar como app, ícone 🧪, abre em tela cheia) e botão ⛶ Tela cheia; `manifest.webmanifest` e ícones novos; o `index.html` passa a registrar o `sw.js`.
- **31/Out/2026:** lista criada com o registro da Dança na Sala (no `main` já na 1.1.0). Fechou o #5 (RootifyONE 0.18.5).
- **31/Out/2026:** 1.4.0 — card e pasta `arch-one/` (ArchONE, mapa vivo, protótipo F0, lido dos manifestos); interruptor `arch-one` no `recursos-do-app.json`. Aberto o #8.
- **31/Out/2026:** card e pasta `peluqueria/` (Peluqueria 0.1.0, fase 1); interruptor `peluqueria` no `recursos-do-app.json`. Aberto o #9.
- **31/Out/2026:** Peluqueria 0.1.1 a 0.4.0 — músicas, abertura, lugares fora do centro, TV com celular como controle e movimento do corpo, 2 jogadores; casca `tv-lg-peluqueria/`.
- **01/Nov/2026:** card e pasta `vruuum/` (Vruuum! 0.1.0, corrida de carrinho, 1 ou 2 jogadores); interruptor `vruuum` no `recursos-do-app.json`. Aberto o #10.
- **01/Nov/2026:** Vruuum! 0.2.0 — botão de pular, 3 músicas animadas sem parar, tela cheia e bordas seguras (deitado ou em pé), 📥 baixar o jogo num arquivo só e 📲 instalar.
- **01/Nov/2026:** Vruuum! 0.3.0 — celular como volante pelo acelerômetro (inclinar vira, toquinho para cima pula) e um botão só para guardar no celular.
- **01/Nov/2026:** card e pasta `purpurina/` (Purpurina 0.1.0, vestir e maquiar, desafios, desfile, foto e looks); interruptor `purpurina` no `recursos-do-app.json`. Aberto o #11.
- **01/Nov/2026:** Purpurina 0.2.0 — aba 💎 Joias (brincos, colares, pulseiras, anéis, broches), zoom no rosto, 8 estilos de cílios, 18 penteados e mechas, roupas e sapatos novos, 2 desafios novos.
- **01/Nov/2026:** Purpurina 0.3.0 — girar a personagem (frente, lado, costas) com rastro de luz, ✕ Tirar peças, mãos com dedos, anel e pulseira só na frente, cabelo por fora do rosto.
- **01/Nov/2026:** Purpurina 0.4.0 — perfil de verdade, unhas, 28 sapatos, 30 penteados, 🚫 em todas as partes e tirar todos, reiniciar, foto em alta e vídeo girando para compartilhar.
- **01/Nov/2026:** Purpurina 0.5.0 — 📺 TV com o celular de controle (até 4 personagens), 🎵 música da Purpurina, YouTube e Spotify.
- **01/Nov/2026:** Purpurina 0.6.0 — volume, sombra macia, fundo desfocado e foto de estúdio renderizada.
- **01/Nov/2026:** Purpurina 0.7.0 — bolsas seguradas na mão com mais detalhe e aviso de versão nova.
- **01/Nov/2026:** Vruuum! 0.7.0 e 0.8.0 — garagem com 9 veículos e voo pelo céu; piloto de costas que vira e sorri; selfie com rosto achado sem internet (MediaPipe), guardada só no aparelho.
- **01/Nov/2026:** card e pasta `rabiscolandia/` (Rabiscolândia 0.1.0: desenhar, livro de colorir, pintar por números, adesivos animados, paisagens, música, mão na câmera e TV com celular de controle); interruptor `rabiscolandia` no `recursos-do-app.json`; modelo da mão `hand_landmarker.task` em `baguncolandia/libs/mediapipe/`. Aberto o #12.
- **01/Nov/2026:** Rabiscolândia 0.1.1 — 23 desenhos de colorir originais e contorno na ordem certa (partes escondidas sem linha atravessando).
- **01/Nov/2026:** Vruuum! 0.9.0 — visual Neon (padrão) com túneis, faróis, luz neon por baixo e postes piscando; Colorido continua como opção.
- **01/Nov/2026:** Purpurina 0.8.0 — giro contínuo (rosto numa esfera, perfil novo arredondado, cabelo girando junto) e nomes curtos nas abas.
- **02/Nov/2026:** Purpurina 0.14.1 — rosto de menina delicado em todos os formatos (sem queixo grande).
- **02/Nov/2026:** Purpurina 0.14.0 — testa em 4 alturas, cabelo cacheado solto com risca no meio, loiro escuro, olhos azul- e verde-acinzentados.
- **02/Nov/2026:** Purpurina 0.13.1 — olhos fininhos (sem dobrinha), fininhos puxadinhos e fechadinhos sorrindo.
- **02/Nov/2026:** Purpurina 0.13.0 — olhos, bocas, narizes, rostos, cabelo armado e 8 armações novas; foto de cinema com IA pronta e escondida (cofre comum, interruptor `purpurina-ia`).
- **02/Nov/2026:** Purpurina 0.12.0 — volta completa de 360° sem pular para as costas (pele do rosto presa na cabeça, cabelo de trás por cima das costas).
- **02/Nov/2026:** Purpurina 0.11.2 — menino com cara de menino (cabelo curto, olhos e sobrancelhas, queixo).
- **01/Nov/2026:** Purpurina 0.11.0 — corpo de perfil de verdade no giro (roupa de lado nas cores escolhidas) e cabelo de trás colado nas costas.
- **01/Nov/2026:** Purpurina 0.10.3 — na TV, "Brincar aqui, sem celular" grande e já selecionado.
- **01/Nov/2026:** Purpurina 0.10.2 — tablet de toque (Amazon Fire) não fica mais preso na tela da TV; página Kids tira o ?tv=auto em tablet.
- **01/Nov/2026:** Purpurina 0.10.1 — giro suave e natural: cabeça feita de volumes 3D, contorno sempre redondinho.
- **01/Nov/2026:** Purpurina 0.10.0 — desfile de verdade: passarela de show com luzes, holofotes, plateia com flashes e fogos; ela anda, sorri, dá tchau, olha para os lados e gira.
- **01/Nov/2026:** Purpurina 0.9.1 — giro sem distorção (cópias do rastro com recortes próprios) e escolher em dois passos (partes → opções).
- **01/Nov/2026:** Purpurina 0.9.0 — 8 músicas pop gravadas (CC BY 4.0 e CC0), olhos piscando, rosto sem sombra escura, menina/menino, 5 rostos, 5 narizes, 39 penteados, cílios, brincos, presilhas e tiaras novas.
- **01/Nov/2026:** Vruuum! 1.0.0 — mãos na câmera (volante no ar), visual Misto, pontos e checkpoints, skate.
- **01/Nov/2026:** Vruuum! 1.1.0 — rivais na corrida (posição e classificação) e 12 personagens de domínio público como pilotos.
- **01/Nov/2026:** Vruuum! 1.2.0 — skate de costas empurrando a rua (12 quadros) e olhadinha para trás com a cabeça girando em 3D.
- **01/Nov/2026:** Vruuum! 1.2.1 — olhar por cima do ombro (rosto de três quartos), cabeça do skatista maior e rivais sem tremer.
- **01/Nov/2026:** Vruuum! 1.3.0 — mais 20 rocks gravados (Kevin MacLeod e HoliznaCC0): 29 músicas no total.
- **02/Nov/2026:** Vruuum! 1.4.0 — mais 10 rocks animados (39 músicas), cabeça 3D cheia e bonita no giro, skatista com proporção de criança.
- **02/Nov/2026:** Vruuum! 1.5.0 — curvas fortes que jogavam para fora consertadas; skatista de lado no skate, com os braços seguindo as curvas.
- **02/Nov/2026:** Vruuum! 1.5.1 — braços do skatista com cotovelo de verdade (abertos e dobrados, contrapeso nas curvas).
- **02/Nov/2026:** Vruuum! 1.6.0 — transições de cor suaves, neon sem nada flutuando (sombras e chão com faixas) e mais 11 personagens (23 no total).
- **02/Nov/2026:** Vruuum! 1.6.1 — piso mudando de cor aos poucos (150–170 pedaços), grade neon acendendo devagar e névoa da distância.
- **02/Nov/2026:** Vruuum! 1.7.0 — túnel em 3D (paredes e teto contínuos, boca em arco) e tudo (postes, pórticos, enfeites, itens, luzes) trocando aos poucos entre dia e noite.
- **02/Nov/2026:** Vruuum! 1.8.0 — sempre abre com 1 jogador, "✕ Só 1 jogador", guia dos controles e corpo de menina ou menino.
- **02/Nov/2026:** 1.4.1 — ArchONE (`arch-one/`) ganha ícone próprio na aba (mini diagrama, igual ao do portal), no lugar do globo genérico.
- **02/Nov/2026:** `telacheia.js` (módulo comum novo, na raiz): botão de tela inteira e volta automática à tela inteira depois de travar o tablet, nos 6 jogos (Purpurina 0.17.0, Vruuum! 1.7.1, Peluqueria 0.6.7, Bagunçolândia 0.8.17, Rabiscolândia 0.1.10, Dança na Sala 1.3.5). Pedido do dono pelo tablet Fire da filha.
- **07/Dez/2026:** card novo 🎤 "Motor de áudio: teste do ditado" (`motor-audio/`, cópia do repositório `motor-audio`, motor 0.1.0), só para a equipe.
- **07/Dez/2026:** motor de áudio 0.2.0 (F2): o texto aparece frase a frase enquanto se fala (cópias atualizadas do `motor-audio`).
- **07/Dez/2026:** motor de áudio 0.3.0 (F2b): escolha "Palavra por palavra (teste)" ou "Frase a frase" na página de teste (cópias atualizadas do `motor-audio`).
- **08/Dez/2026:** página do motor de áudio: no palavra por palavra, as palavras entram uma a uma na caixa (cópia atualizada do `motor-audio`).
- **08/Dez/2026:** motor de áudio 0.3.1: frase a frase manda vários trechos ao mesmo tempo e pede de novo o que demora (cópias atualizadas do `motor-audio`).
- **10/Dez/2026:** 1.5.13 — o protótipo antigo do ArchONE saiu do laboratório (#8): `arch-one/` virou um aviso em português e inglês com o botão para o endereço oficial do mapa (`https://arch-one.pages.dev/`); saíram o card, o interruptor `arch-one` e as cópias antigas dos manifestos e das bibliotecas. Motivo: o dono abriu o protótipo de outubro achando que era o mapa atual.
- **10/Dez/2026:** 1.5.14 — o ArchONE ganhou endereço próprio, `https://arch.solverone.com.br/` (pedido do dono de 10/Dez/2026): o aviso de `arch-one/` agora leva até ele sozinho (`meta refresh`, sem script) e os dois botões apontam para ele. Motivo: o dono caiu no aviso, depois no endereço técnico, e se perdeu.
- **24/Dez/2026:** dois cards novos, 📖 "História em faixas: vozes abertas (padrão)" e 🎧 "História em faixas: vozes ElevenLabs" (`historia-em-faixas/`): os dois pilotos do UM Contador de Histórias que o dono ouviu e aprovou, a pedido dele. A versão ElevenLabs é só teste da equipe (a ElevenLabs proíbe produto para menores de 18 anos sem aprovação por escrito).
- **24/Dez/2026:** card 🧾 "Leitor de Comprovantes (OCR)" atualizado a pedido do dono: aponta para o endereço oficial `https://solverone.com.br/leitor-ocr/` (antes ia pelo endereço antigo, que redireciona) e a descrição passou a contar o que o leitor faz hoje (vários papéis numa foto, PDF, planilha, extrato, cartão pela câmera, sem internet), em português e inglês. `leitor-ocr.html` também leva direto ao endereço oficial.
- **27/Dez/2026:** card novo ✂️ "Peluqueria: cortar o cabelo (prova)", a pedido do dono ("pode colocar esse módulo aí simples no feature testing, eu gostei, pra persistir lá"). Abre a prova do cabelo pintado, que mora no repositório `kids` (`/kids/prova-cabelo/painted.html`) e fica guardada lá em vez de ser apagada. Nenhum arquivo do jogo foi copiado para cá: é só o cartão, como o do Bolinho de Chuva.
- **01/Jan/2027:** 1.5.22 — motor de áudio 0.9.1 na página de teste do SonarONE (`motor-audio/motor-audio.js`, igual à `main` do `motor-audio`), com o "pode" do dono: avisa quando a cota grátis do dia do ditado palavra por palavra acaba e segue frase a frase sem esperar.
- **27/Dez/2026:** 1.5.21 — card novo 🔊 "Peluqueria: sons do corte de cabelo" (`motor-audio/efeitos.html`), com o "Pode pôr no ar" do dono: a peça do SonarONE que toca efeitos curtos (`motor-audio-efeitos.js` 1.0.0) e os 16 sons em `motor-audio/sons/peluqueria/`. Cópias idênticas do `motor-audio` (PR 98); sem conta e sem servidor.
- **28/Dez/2026:** `descida-3d/` 0.1.0, a pedido do dono: protótipo do jogo de descida em 3D com o corpo, camada 1 (caixa cinza). Falta o dono medir no celular e aprovar a sensação antes da camada 2 (pontos e regras).
- **28/Dez/2026:** `descida-3d/` 0.2.0: camada 2 (partida de 60 segundos, pontos, multiplicador, dificuldade crescente, fim e recorde no aparelho). A camada 1 foi medida no celular do dono: 60 quadros por segundo. Falta ele jogar e dar o "pode" da camada 3 (visual).
- **28/Dez/2026:** `descida-3d/` 0.3.0, a pedido do dono: pular, agachar e rampas com voo. Não testado em celular de verdade. Próximo: camada 3 (visual), um cenário por vez, quando ele der o "pode".
- **28/Dez/2026:** `descida-3d/` 0.4.0: camada 3, primeiro cenário (menina no papelão, sítio), com o "pode" do dono; "Medir a velocidade" saiu da tela. Velocidade em celular de verdade não testada. Próximo: o olho do dono e o cenário seguinte.
- **28/Dez/2026:** `descida-3d/` 0.5.0, a pedido do dono: céu em camadas (paralaxe), bichos, pipas e balão, 11 músicas da Bolinho FM e efeitos sonoros novos. A 0.4.0 rodou a 59 quadros por segundo no celular dele, com o dedo. Não testado: som ouvido por gente, 0.5.0 em celular de verdade, jogo com o corpo no celular desde a 0.4.0. Próximo: o ouvido do dono e o cenário seguinte.
- **02/Jan/2027:** o Slide (`descida-3d/`) mudou para o repositório `kids` (`slide/`, `solverone.com.br/kids/slide/`), por decisão do dono. Aqui ficaram só as páginas que levam ao endereço novo e o teste delas. O que falta no jogo está no `kids` (`PENDENCIAS.md` #171).
