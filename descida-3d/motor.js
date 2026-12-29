/* Escolhe o Motor PIXEL. Aparelho sem WebGL 2 usa a cópia com o three r158 em semwebgl2/ (FICHA-CAMADA-10.md, RN-107). Navegador de TV de 2021 (Chromium 79) não lê o three.js de hoje: usa a cópia convertida em tv2021/,
   até o Motor PIXEL publicar a dele (pedido em frentes/recados/). Como refazer a cópia: tv2021/LEIA-ME.md */
const antigo = typeof FinalizationRegistry === 'undefined' || typeof WeakRef === 'undefined';
let motor = null, tipo = null;
function tem(q) { try { const g = document.createElement('canvas').getContext(q); if (!g) return false; const e = g.getExtension('WEBGL_lose_context'); if (e) e.loseContext(); return true; } catch (e) { return false; } }
/** 2 = WebGL 2; 1 = só o WebGL 1; 0 = este aparelho não desenha em 3D. */
export function tresD() { if (tipo === null) tipo = tem('webgl2') ? 2 : tem('webgl') || tem('experimental-webgl') ? 1 : 0; return tipo; }
export function abrirCena3d() {
  if (antigo && !window.WeakRef) { window.WeakRef = class { constructor(x) { this.x = x; } deref() { return this.x; } }; window.FinalizationRegistry = class { register() {} unregister() {} }; }
  if (!motor) { motor = import(tresD() === 1 ? './semwebgl2/motor.js' : antigo || new URLSearchParams(location.search).has('tv2021') ? './tv2021/motor.js' : '../../motor-pixel/1.0/motor.js').then((m) => m.Motor.usar('cena3d')).then((m) => m.cena3d); motor.catch(() => { motor = null; }); }
  return motor;
}
