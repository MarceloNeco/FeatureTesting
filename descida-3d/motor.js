/* Escolhe o Motor PIXEL. Navegador de TV de 2021 (Chromium 79) não lê o three.js de hoje: usa a cópia convertida em tv2021/,
   até o Motor PIXEL publicar a dele (pedido em frentes/recados/). Como refazer a cópia: tv2021/LEIA-ME.md */
const antigo = typeof FinalizationRegistry === 'undefined' || typeof WeakRef === 'undefined';
let motor = null;
export function abrirCena3d() {
  if (antigo && !window.WeakRef) { window.WeakRef = class { constructor(x) { this.x = x; } deref() { return this.x; } }; window.FinalizationRegistry = class { register() {} unregister() {} }; }
  if (!motor) { motor = import(antigo || new URLSearchParams(location.search).has('tv2021') ? './tv2021/motor.js' : '../../motor-pixel/1.0/motor.js').then((m) => m.Motor.usar('cena3d')).then((m) => m.cena3d); motor.catch(() => { motor = null; }); }
  return motor;
}
