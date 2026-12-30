// Uma pessoa feita de números na frente de uma câmera de verdade (altura, distância, tremor), lida pelo código real da leitura e dos comandos. Sem navegador.
import { readFileSync } from 'node:fs';
import { leitorDeCorpo } from '../comandos.js'; import { afastar } from '../dono.js';
const texto = readFileSync(new URL('../leitura.js', import.meta.url), 'utf8'), corte = (a, b) => texto.slice(texto.indexOf(a), texto.indexOf(b));
const W = 480, H = 640, FOCO = 560;                                        // celular em pé
/** A leitura.js de verdade, sem navegador. */
export function leituraSemTela(now, W, H) {
  const cria = new Function('performance', 'video', 'mostrar', `${corte('const LIM = {', "const BIB =")} ${corte('const corpo = {', 'const leituras = []')} const leituras = []; const eventos = { pulo: 0, agacho: 0, braco: 0 }; let aoLer = null, gravando = null; ${corte('function ler(res)', 'const porSegundo')} return { LIM, corpo, ler, zerar() { quadril0 = null; pe0 = null; Tref = null; troncos.length = 0; } };`);
  return cria({ now }, { videoWidth: W, videoHeight: H });
}
/** cam: altura da câmera e inclinação; o que a pessoa faz vem de move(t) = { baixa (m que o quadril desce), dobra (graus para a frente), sobe (pulo, m), z (distância), lado (graus), x (m para a direita dela) }. tela: [largura, altura] da imagem da câmera. */
export function filma({ altura = 1.7, cam = 0.9, ang = 0, ruido = 0.004, porSegundo = 20, dur, move = () => ({}), semente = 1, some = () => false, tela = [W, H] }) {
  const [W_, H_] = tela;
  let agora = 1000, s = semente * 7919 % 2147483647; const sorte = () => ((s = s * 48271 % 2147483647) / 2147483647 - 0.5) * 2, k = altura / 1.7;
  const L = leituraSemTela(() => agora, W_, H_), fonte = leitorDeCorpo(L.corpo, L.LIM, () => W_ / H_), saida = [];
  for (let t = 0; t < dur; t += 1 / porSegundo) {
    agora = 1000 + t * 1000; const m = { baixa: 0, dobra: 0, sobe: 0, z: 2.4, lado: 0, x: 0, ...move(t) }, a = m.dobra * Math.PI / 180, b = m.lado * Math.PI / 180, qh = 0.94 * k - m.baixa + m.sobe;
    const no = (x, y, z) => { const d = m.z - z, dy = y - cam, c = Math.cos(ang), n = Math.sin(ang), fz = d * c + dy * n, fy = dy * c - d * n; return { x: 0.5 - (FOCO * (x + m.x) / fz) / W_ + sorte() * ruido, y: 0.5 - (FOCO * fy / fz) / H_ + sorte() * ruido, z: 0 }; };
    const tronco = (h, x) => no(Math.sin(b) * h + x * Math.cos(b), qh + h * Math.cos(a) * Math.cos(b), h * Math.sin(a)), l = Array.from({ length: 33 }, () => no(0, qh, 0)), T = 0.5 * k;
    l[0] = tronco(T + 0.22 * k, 0); l[11] = tronco(T, -0.18 * k); l[12] = tronco(T, 0.18 * k); l[13] = tronco(T - 0.27 * k, -0.24 * k); l[14] = tronco(T - 0.27 * k, 0.24 * k); l[15] = tronco(T - 0.5 * k, -0.24 * k); l[16] = tronco(T - 0.5 * k, 0.24 * k);
    l[23] = no(-0.1 * k, qh, 0); l[24] = no(0.1 * k, qh, 0); for (const [i, x] of [[27, -0.1], [28, 0.1]]) l[i] = no(x * k, 0.08 + m.sobe, 0);
    for (const p of l) p.visibility = p.y > 1.02 ? 0.2 : p.y > 0.98 ? 0.55 : 0.95;
    L.ler(some(t) ? { landmarks: [] } : { landmarks: [afastar(l)] }); if (!some(t)) L.corpo.pontos = l; if (t === 0 || Math.abs(t - 1) < 0.5 / porSegundo) L.zerar(); const r = fonte(); saida.push({ t, agacha: r.agachado, pula: r.pulando, dir: r.dir, passo: r.passo, antigo: L.corpo.agachado, vendo: r.vendo });
  }
  return saida;
}
/** Vai e volta: começa em t0, leva desce segundos, fica embaixo segura segundos e volta. 0 a 1. */
export const vaivem = (t, t0, desce, segura) => { const u = t - t0, lisa = (x) => x * x * (3 - 2 * x); return u < 0 || u > 2 * desce + segura ? 0 : u < desce ? lisa(u / desce) : u < desce + segura ? 1 : lisa((2 * desce + segura - u) / desce); };
