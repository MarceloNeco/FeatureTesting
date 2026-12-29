# Transmitir para a TV (Chromecast) — teste do motor de câmera

Página de teste do botão "transmitir" (Google Cast). O celular manda só números (direção, pulo, agacho, braço) e o
Chromecast desenha. Mede o atraso de ida e volta e os quadros por segundo da TV.

- `index.html` — o lado do celular: campo para o código do aplicativo, o ícone de transmitir, controles de dedo e a medição.
- `tv.html` — o lado da TV (o "receptor"). É este endereço que se cadastra na Google:
  `https://solverone.com.br/FeatureTesting/camtv-cast/tv.html`

As duas páginas carregam a biblioteca de transmissão direto do site da Google, porque a Google exige. O código do
aplicativo não é segredo e fica guardado só no navegador de quem testa.

## Limites conhecidos

- **Nunca rodou num Chromecast de verdade.** O laboratório não tem como transmitir; só conferiu que as páginas abrem sem erro.
- Nesta versão os comandos vêm do dedo. A leitura do corpo entra depois que a transmissão estiver confirmada.
- Só português (página de teste).
