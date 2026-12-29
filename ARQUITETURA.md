# FeatureTesting — arquitetura

Laboratório da plataforma SolverONE: cada card do `index.html` é um experimento que roda direto no navegador.
Publicado em https://solverone.com.br/FeatureTesting/ (GitHub Pages). No catálogo do RootifyONE é o app
`feature-tester` (interno: fica fora das listas públicas, mas entra no Controle dos apps desde o RootifyONE 0.18.5).

Antes de mexer, leia o `CLAUDE.md` e a diretriz geral em `.claude/skills/diretrizes-gerais-apps/SKILL.md`.
Pendências: `PENDENCIAS.md`.

## Arquivos

| Arquivo | O que faz | Pode mexer aqui? |
|---|---|---|
| `index.html` | Página do laboratório. A lista `FEATURES` (no fim do arquivo) gera os cards: `ic`, `nome`, `desc`, `url`, `status` (`ativo` ou `breve`). No topo, **📲 Instalar como app** (pedido do próprio navegador no Chrome/Edge/Samsung; passo a passo no iPhone/iPad, Safari do Mac e Firefox) e **⛶ Tela cheia**; instalado no computador, o primeiro toque liga a tela cheia. Textos PT/EN pelo idioma do aparelho. | sim — card novo = um objeto na lista |
| `baguncolandia/`, `peluqueria/`, `vruuum/`, `purpurina/`, `rabiscolandia/`, `danca-na-sala.html` | **Só redirecionam.** Os jogos do Bolinho de Chuva mudaram para o repositório **kids** (solverone.com.br/kids/) em 02/Nov/2026, com o histórico. Cada pasta tem um `index.html` que leva ao endereço novo e um `sw.js` que desliga o service worker antigo (apaga só as cópias do endereço antigo). | **Não** — mexa nos jogos no repositório kids |
| `404.html` | Link antigo de dentro de um jogo (ex.: `peluqueria/marcar.html`) vai para o mesmo lugar em `/kids/`. | Sim |
| `manifest.webmanifest`, `icone-192.png`, `icone-512.png`, `icone-180.png` | Instalar o laboratório como app (ícone 🧪 na tela inicial do celular/tablet ou no computador). Abre em **tela cheia** (`display: fullscreen`; onde o sistema não deixa, cai em janela própria). `icone-180.png` é o ícone do iPhone/iPad (`apple-touch-icon`). | sim |
| `sw.js` | Service worker **mínimo**, registrado pelo `index.html`: só existe para o "Instalar como app" funcionar; não guarda nada em cache (laboratório muda toda hora). | sim, mas continua sem cache |
| `arch-one/` | **Só um aviso que leva sozinho** ao endereço oficial do mapa, `https://arch.solverone.com.br/` (desde a 1.5.14; portal próprio, privado, repositório `arch-one`): "O ArchONE mudou de endereço", em português e inglês, com o botão para quando o navegador não seguir sozinho. De 31/Out a 10/Dez/2026 morou aqui o protótipo F0 do mapa (decisão do dono, 31/Out); saiu na 1.5.13, com as cópias antigas dos manifestos e das bibliotecas. O original do protótipo continua guardado em `rootify-one/docs/specs/mapa-vivo/prototipo/`. Página sem script; o único pedido para fora é a ida ao endereço oficial (`meta refresh`). | não: se o endereço oficial mudar, quem troca é a conversa do ArchONE |
| `useless-man/` | **The Useless Man — Guia do Homem Inútil Offline** (0.2.0, 14/Nov/2026), morando aqui até o dono decidir se ganha repositório próprio. `guia.js` = só o conteúdo (12 `CATEGORIAS` e 90 itens em `GUIA`, PT/EN; a piada é sempre com o homem e a resposta tem de funcionar); `app.js` = a tela (rotas `#/`, `#/c/<cat>`, `#/i/<item>`, `#/ajustes`, busca sem acento com "você quis dizer", "✓ Aprendi" e medidor, Voltar do celular, instalar, aviso de versão nova); `estilo.css` (visual "porta da geladeira": post-it, folha de bloquinho pautado, ímãs, quadro de estrelinhas; geladeira de duas portas no computador); fontes Kalam e Atkinson Hyperlegible em `fontes/` (OFL, ver `CREDITOS.md`); `sw.js` próprio (cache `dgo-useless-man-vX`, código rede primeiro em 4 s, apaga só o próprio prefixo) — subir `APP_VERSION` no `app.js`, `VERSAO` no `sw.js` e a entrada no `versoes.json` juntos. Guarda no aparelho só `uselessman:idioma`, `uselessman:aprendi` e `uselessman:instalado`; nada sai do aparelho. Interruptor `data-recurso="useless-man"`. Id de item publicado não muda (é o endereço compartilhado). | sim |
| `camtv-fase0/` | **Kit de testes do motor de câmera e TV** (23/Dez/2026): duas páginas de medição, `tv.html` (para o navegador da TV, escrito para Chromium 79) e `celular.html`, que se acham por uma sala com código de 4 letras e medem desenho, teclas, ida e volta pelo retransmissor e pelo canal direto, câmera e leitura do corpo. Não é jogo nem código do motor (esse mora no repositório `motor-camtv`). Usa o mesmo serviço de salas dos jogos (`canal.js`, WebSocket direto, chave publicável) e lê a biblioteca antiga de `/kids/libs/mediapipe/`. Roteiro e o que cada arquivo faz: `camtv-fase0/README.md`. Sem interruptor, sem service worker, não aparece na página inicial. | sim, enquanto durar a fase 0; depois pode ser apagada |
| `camtv-inclina/` | Protótipo do motor de câmera num aparelho só: jogo de inclinar, pular e agachar pela câmera da frente, com medição guiada e relatório (só números). Usa as bibliotecas de `camtv-fase0/libs/`. Página de teste | |
| `camtv-cast/` | Teste do botão "transmitir" (Google Cast) do motor de câmera: `index.html` no celular manda números, `tv.html` é o receptor que o Chromecast abre. Carrega a biblioteca de transmissão do site da Google (exigência dela). Página de teste | |
| `descida-3d/` | **Descida 3D, camadas 1 a 3** (28/Dez/2026): protótipo de um jogo de descida (menina no papelão, ladeira de grama de sítio) controlado pelo corpo (inclinar, pular, agachar), num celular só, com rampas, partida de 60 segundos, pontos e recorde no aparelho, com medição de quadros e leituras por segundo. Leitura igual à do `camtv-inclina/`; 3D pelo Motor PIXEL (`/motor-pixel/1.0/`); música do acervo da Bolinho FM (`/kids/`) e efeitos pelo motor de `motor-audio/`. Ficha, testes e roteiro na pasta. Página de teste | |
| `motor-audio/` | **Página de teste do motor de áudio** (ditado e o juiz de qualidade), só para a equipe: sem a conta da equipe, o porteiro `solverone-ia` recusa. `index.html` = cópia de `motor-audio/TESTE-AUDIO.html` e `motor-audio.js` = cópia do master, ambos do repositório privado `motor-audio` (ficha `docs/specs/f1-gravar-e-juiz.md`). Nenhum segredo: só a chave pública do Supabase. | **não** — só copiar do `motor-audio` |
| `motor-audio/efeitos.html` | **Sons do corte de cabelo da Peluqueria** (27/Dez/2026): página para ouvir os efeitos curtos. Cópias do repositório `motor-audio`: `TESTE-EFEITOS.html`, `motor-audio-efeitos.js` e `sons/peluqueria/` (origem e licença lá dentro). Sem conta, sem servidor. |
| `historia-em-faixas/` | **Pilotos da história em faixas do UM Contador de Histórias** (24/Dez/2026): a cena "O barulho no quintal" tocada em três faixas ao mesmo tempo (vozes, efeitos e música) por uma partitura. `vozes-abertas/` = o padrão, tudo aberto e gratuito (vozes Kokoro, efeitos CC0, música FreePD), com o texto acendendo palavra por palavra; `elevenlabs/` = a mesma cena com vozes, efeitos e música da ElevenLabs, só para comparar (não entra no app das crianças sem a aprovação dela por escrito). Cada pasta: `index.html`, `partitura.json`, `capa.jpg` e três `.mp3`. Páginas com `noindex`. A receita de produção fica no repositório `contador-de-historias`, em `docs/piloto-faixas/`. | sim, mas a fonte é o `contador-de-historias` |
| `recursos.js` | Interruptores do RootifyONE para páginas sem o módulo comum (`SolverRecursos`, `data-recurso`). | **não** — cópia; o master fica no repositório `rootify-one` |
| `recursos-do-app.json` | Lista pública do que este app obedece no Controle dos apps (hoje: `danca-na-sala`, `baguncolandia`, `peluqueria`, `vruuum`, `purpurina`, `rabiscolandia`). Nada de segredo aqui. | sim — interruptor novo entra aqui e no `data-recurso` da página |
| `testes-modulo-comum.html` | Roteiros de teste do módulo comum 1.9.0 (Fundo, Interruptores/Modo DEUS, Compatibilidade, Feedback); os cards "Teste: …" abrem cada seção. | sim |
| `leitor-ocr.html` | Só redireciona para o Leitor de Comprovantes, que ganhou repositório próprio (https://solverone.com.br/leitor-ocr/). | não precisa |
| `CLAUDE.md`, `.claude/skills/diretrizes-gerais-apps/SKILL.md` | Regras do projeto e diretriz geral, copiadas do `rootify-one` ("atualize a diretriz"). | **não** à mão — copiar de novo do `rootify-one` |

## Câmera e TV

O motor de câmera e TV da plataforma (ler o corpo pela câmera do celular, TV como segunda tela, cascas de app para TV)
mora no repositório próprio **motor-camtv** (https://github.com/MarceloNeco/motor-camtv), desde a pesquisa de
19/Nov/2026. Nada disso fica aqui.

## Dança na Sala

Mudou para o repositório **kids** em 02/Nov/2026 (ver `ARQUITETURA.md` de lá).

