"""A menina de esqui, em duas versões: uma escultura de milhões de pontos e o modelo leve do jogo, que recebe o detalhe dela em textura (Blender).
Rodar da pasta descida-3d: python estudio/esquiadora.py [passo fino, 0.005]   (precisa de bpy, scikit-image, pillow e xatlas). Grava estudio/esquiadora.json e neve/menina-*.webp
Os nomes dos ossos são os que o esqui.js e o cena.js usam. Frente = -z, y para cima, metros."""
import bpy, json, sys, math, os
import numpy as np
from skimage.measure import marching_cubes
from PIL import Image
import xatlas
AQUI = os.path.dirname(os.path.abspath(__file__)); PASSO = float(sys.argv[1]) if len(sys.argv) > 1 else 0.005; LADO = 1024
OSSOS = [('quadril', -1, (0, .66, .05)), ('barriga', 0, (0, .78, .02)), ('peito', 1, (0, .94, -.02)), ('cabeca', 2, (0, 1.16, -.05)), ('rabo1', 3, (0, 1.2, .13)), ('rabo2', 4, (0, 1.03, .22)),
         ('bracoE', 2, (-.17, 1.07, -.02)), ('maoE', 6, (-.35, .88, .02)), ('bracoD', 2, (.17, 1.07, -.02)), ('maoD', 8, (.35, .88, .02)),
         ('coxaE', 0, (-.1, .62, .04)), ('canelaE', 10, (-.15, .4, -.12)), ('coxaD', 0, (.1, .62, .04)), ('canelaD', 12, (.15, .4, -.12)), ('peE', 11, (-.15, .13, 0)), ('peD', 13, (.15, .13, 0))]
o = {b[0]: i for i, b in enumerate(OSSOS)}
A = lambda *v: np.array(v, dtype=np.float32)
def lin(h): c = np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], dtype=np.float32) / 255; return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4).astype(np.float32)
mix = lambda a, b, t: a + (b - a) * np.clip(t, 0, 1)[:, None]
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
FINO = 1.                                                                    # 0 = sem o detalhe miúdo, para o modelo leve
def ruido(p, s=0):
    if not FINO: return np.zeros(len(p), np.float32)
    i = np.floor(p).astype(np.int64); f = (p - i).astype(np.float32); f = f * f * (3 - 2 * f); r = 0
    for a in (0, 1):
        for b in (0, 1):
            for c in (0, 1):
                n = (i[:, 0] + a) * 374761393 + (i[:, 1] + b) * 668265263 + (i[:, 2] + c) * 1274126177 + s * 97; n = (n ^ (n >> 13)) * 1274126177 & 0xffffffff
                r = r + ((n ^ (n >> 16)) & 0xffff) / 65535. * (f[:, 0] if a else 1 - f[:, 0]) * (f[:, 1] if b else 1 - f[:, 1]) * (f[:, 2] if c else 1 - f[:, 2])
    return (r * 2 - 1).astype(np.float32)
def elipse(c, r):
    c, r = A(*c), A(*r)
    def f(p): q = p - c; k0 = np.linalg.norm(q / r, axis=1); k1 = np.linalg.norm(q / r ** 2, axis=1); return k0 * (k0 - 1) / np.maximum(k1, 1e-6)
    return f
def eixo(p, a, b): a, b = A(*a), A(*b); d = b - a; t = np.clip((p - a) @ d / (d @ d), 0, 1); return t, np.linalg.norm(p - a - t[:, None] * d, axis=1)
def cano(a, b, ra, rb=None):
    def f(p): t, d = eixo(p, a, b); return d - (ra + ((rb if rb is not None else ra) - ra) * t)
    return f
def caixa(c, m, r=0, gira=None):
    c, m = A(*c), A(*m)
    def f(p):
        q = p - c
        if gira: s, k = math.sin(gira), math.cos(gira); q = np.stack([q[:, 0], q[:, 1] * k + q[:, 2] * s, -q[:, 1] * s + q[:, 2] * k], 1)
        q = np.abs(q) - m + r; return np.linalg.norm(np.maximum(q, 0), axis=1) + np.minimum(q.max(1), 0) - r
    return f
def suave(a, b, k):
    if k <= 0: return np.minimum(a, b)
    h = np.maximum(k - np.abs(a - b), 0) / k; return np.minimum(a, b) - h * h * k / 4

VERM, VERM2, AZUL, BRANCO = lin('#e2263c'), lin('#ff5a4a'), lin('#1f3f86'), lin('#fff7ea'); AZUL2, CIANO, PRETO, PELE = lin('#3563b8'), lin('#1fb5c4'), lin('#20232d'), lin('#dc9a70'); AMAR, AMAR2, CAB, CAB2 = lin('#ffb80a'), lin('#ffd84a'), lin('#4a2412'), lin('#a2612c'); PRATA = lin('#c9d2df')
ang = lambda p, cz=0: np.arctan2(p[:, 0], p[:, 2] - cz)
def gomos(u, passo, fundo):                                                  # casaco estofado: barriga cheia e costura funda e estreita
    f = np.abs(((u / passo) % 1) - .5) * 2; return (fundo * (1 - f ** 5) - fundo) * (FINO or .55), f
def puxado(p, u, f, q): return .0034 * ruido(np.stack([q * 26, u * 34, q * 0], 1), 3) * f ** 2 + .0016 * ruido(p * 55, 4)   # franzido que nasce da costura
def tronco(base):
    def f(p): u = p[:, 1] + .012 * np.cos(ang(p) * 2); g, c = gomos(u, .068, .013); return base(p) - g - .006 - puxado(p, u, c, ang(p))
    return f
def corTronco(p, n):
    u = p[:, 1] + .012 * np.cos(ang(p) * 2); c = mix(np.repeat(VERM[None], len(p), 0), VERM2, ss(.75, 1.1, p[:, 1]) * .5); c = mix(c, AZUL, ss(1.018, 1.022, u)); c = mix(c, BRANCO, ss(.944, .948, u) - ss(1.013, 1.017, u))
    c = mix(c, AZUL, 1 - ss(.742, .746, u)); f = np.abs(((u / .068) % 1) - .5) * 2; pesp = (np.sin(ang(p) * 150) > -.2) & (np.abs(f - .86) < .02); c[pesp] *= .72; return c
def manga(a, b, ra, rb, de=0):
    base, comp = cano(a, b, ra, rb), float(np.linalg.norm(A(*b) - A(*a)))
    def f(p): t, _ = eixo(p, a, b); g, c = gomos(t * comp + de, .058, .011); return base(p) - g - .005 - puxado(p, t * comp, c, np.arctan2(p[:, 1] - a[1], p[:, 2]))
    return f
def corManga(a, b, faixa):
    def c(p, n):
        t, _ = eixo(p, a, b); k = np.repeat(VERM[None], len(p), 0); return mix(k, faixa, ss(.0, .04, t - .12) - ss(.0, .04, t - .5)) if faixa is not None else mix(k, AZUL, ss(.62, .66, t))
    return c
def calca(a, b, ra, rb, ph):
    base = cano(a, b, ra, rb); comp = float(np.linalg.norm(A(*b) - A(*a)))
    def f(p):
        t, _ = eixo(p, a, b); q = np.arctan2(p[:, 0] - a[0], p[:, 2] - a[2]); w = t * comp * 60 + 2.2 * ruido(np.stack([q * 1.3, t * 5, q * 0 + ph], 1), 7) + ph; dobra = np.maximum(0, np.sin(w)) ** 2 * ruido(np.stack([q * 1.6, t * 7, q * 0 + ph], 1), 8); return base(p) - .012 * dobra - .003 * ruido(p * 40, 9)
    return f
def corCalca(s):
    def c(p, n):
        k = np.repeat(AZUL[None], len(p), 0); k = mix(k, AZUL2, .5 + .5 * ruido(p * 9, 2)) * .5 + k * .5; t, _ = eixo(p, (s * .1, .63, .04), (s * .15, .4, -.12)); cz = np.where(p[:, 1] > .4, .04 - .16 * t, -.12 + .085 * np.clip((.4 - p[:, 1]) / .165, 0, 1)); q = np.abs(p[:, 2] - cz) * (1 if s else 99) + 9 * (s * (p[:, 0] - s * .13) < 0); k = mix(k, BRANCO, 1 - ss(.0115, .0135, np.abs(q - .0))); return mix(k, VERM, 1 - ss(.0035, .005, q))
    return c
def tranca(p):                                                               # três mechas que se cruzam
    a, b = A(0, 1.205, .155), A(.005, .84, .232); t, _ = eixo(p, a, b); d = np.full(len(p), 9., np.float32); lados = []
    c = a + t[:, None] * (b - a); g = .034 * (1.08 - .55 * t)
    for k in range(3):
        w = t * 6.2832 * 2.3 + k * 2.0944; m = c + np.stack([np.sin(w) * g * 1.15, w * 0, np.sin(2 * w) * g * .62], 1); q = p - m; e = np.linalg.norm(q, axis=1) - g * .98 + .0018 * np.sin(np.arctan2(q[:, 0], q[:, 2]) * 9 + t * 60); lados.append(e); d = suave(d, e, .004)
    return d, t, lados
def corTranca(p, n):
    _, t, l = tranca(p); fio = .5 + .5 * np.sin(p[:, 0] * 520 + t * 90 + 3 * ruido(p * 30, 5)); return mix(np.repeat(CAB[None], len(p), 0), CAB2, .15 + .55 * fio * ss(-.2, .8, n[:, 2] * .6 + n[:, 1] * .5 + .2) + .15 * ruido(p * 18, 6))
casco = elipse((0, 1.36, -.045), (.213, .203, .223))
def capacete(p):
    d = np.maximum(casco(p), 1.215 - p[:, 1] - .02 * np.cos(ang(p) * 2)); d = np.maximum(d, -.2 - p[:, 2] - np.maximum(0, p[:, 1] - 1.42) * 1.6)
    for x in (-.115, -.058, .058, .115): d = np.maximum(d, -(cano((x, 1.535 - abs(x) * .35, .02), (x * 1.1, 1.485 - abs(x) * .3, .125), .0145)(p)))   # entradas de ar
    d = np.maximum(d, -(np.abs(np.abs(p[:, 0]) - .087 - .0) - .0022 + 9 * (np.abs(casco(p)) > .006)))
    return d
def corCapacete(p, n):
    c = mix(np.repeat(AMAR[None], len(p), 0), AMAR2, ss(1.3, 1.56, p[:, 1])); x = np.abs(p[:, 0]); c = mix(c, BRANCO, (x < .034).astype(np.float32)); c = mix(c, VERM, ((x > .034) & (x < .042)).astype(np.float32))
    c = mix(c, PRETO, (casco(p) < -.004).astype(np.float32) * .95); return mix(c, PRETO, (p[:, 1] < 1.232 - .02 * np.cos(ang(p) * 2)).astype(np.float32))
tira = lambda p: np.maximum(np.abs(elipse((0, 1.36, -.045), (.219, .209, .229))(p)) - .006, np.abs(p[:, 1] - 1.352 - p[:, 2] * .12) - .027) - .003 * (np.abs(p[:, 1] - 1.352 - p[:, 2] * .12) > .019)
def corTira(p, n): v = p[:, 1] - 1.352 - p[:, 2] * .12; c = np.repeat(PRETO[None], len(p), 0); c = mix(c, CIANO, (np.abs(v) < .006).astype(np.float32)); return mix(c, BRANCO, ((np.abs(v) < .013) & (np.abs(v) > .0095)).astype(np.float32))
def capuz(p): t = np.linalg.norm(np.stack([p[:, 0] * .84, (p[:, 2] - .015) * 1.0], 1), axis=1) - .118; u = p[:, 1] - 1.105 - .035 * np.minimum(0, -p[:, 2] * 4) - .02 * ss(.05, .16, p[:, 2]); return np.sqrt(t ** 2 + (u * .9) ** 2) - .05 - .006 * ruido(np.stack([ang(p) * 3.2, u * 22, u * 0], 1), 11) - .003 * np.abs(np.sin(ang(p) * 7))
def corRosto(p, n):
    c = np.repeat(PELE[None], len(p), 0); c = mix(c, lin('#e0705a'), .55 * (1 - ss(.0, .05, np.linalg.norm(np.abs(p[:, :2] - A(0, 0)) - A(.09, 1.262), axis=1)))); y = 1.228 + p[:, 0] ** 2 * 5; b = (np.abs(p[:, 0]) < .055) & (p[:, 1] < y + .013) & (p[:, 1] > y - .012 * (1 - (p[:, 0] / .055) ** 2)) & (p[:, 2] < 0); c[b] = lin('#7a1f28'); d = b & (p[:, 1] > y + .003); c[d] = BRANCO; return c
P = []                                                                       # peças: (campo, cor, fusão, osso, liso)
def peca(f, cor, k, osso, liso=0.): P.append((f, cor if callable(cor) else (lambda p, n, c=cor: np.repeat(c[None], len(p), 0)), k, o[osso], liso))
peca(calca((0, .70, .045), (0, .62, .06), .165, .150, 5), corCalca(0), 0, 'quadril', .1)
peca(tronco(elipse((0, .79, .025), (.192, .13, .160))), corTronco, .012, 'barriga', .22); peca(tronco(elipse((0, .965, -.02), (.198, .175, .148))), corTronco, .06, 'peito', .22)
peca(capuz, lambda p, n: mix(np.repeat(AZUL[None], len(p), 0), CIANO, (np.linalg.norm(np.stack([p[:, 0] * .84, p[:, 2] - .015], 1), axis=1) < .1).astype(np.float32)), .01, 'peito', .2)
peca(elipse((0, 1.32, -.075), (.166, .183, .168)), corRosto, 0, 'cabeca', .3); peca(elipse((0, 1.285, -.243), (.02, .018, .02)), PELE, .02, 'cabeca', .3); peca(capacete, corCapacete, 0, 'cabeca', 1.); peca(tira, corTira, 0, 'cabeca', .3); peca(caixa((0, 1.375, .178), (.03, .02, .011), .006), PRATA, 0, 'cabeca', .9); peca(elipse((0, 1.34, -.225), (.137, .062, .05)), lin('#6b3fd0'), 0, 'cabeca', 1.)
peca(lambda p: np.maximum(elipse((0, 1.27, .03), (.168, .11, .142))(p), p[:, 1] - 1.26) + .002 * np.sin(p[:, 0] * 420), lambda p, n: mix(np.repeat(CAB[None], len(p), 0), CAB2, .3 + .3 * np.sin(p[:, 0] * 420)), .01, 'cabeca', .4)
peca(lambda p: np.where(p[:, 1] > 1.03, tranca(p)[0], 9 + tranca(p)[0] * 0), corTranca, 0, 'rabo1', .45); peca(lambda p: np.where(p[:, 1] <= 1.032, tranca(p)[0], 9 + tranca(p)[0] * 0), corTranca, 0, 'rabo2', .45)
peca(lambda p: np.sqrt((np.linalg.norm(p[:, [0, 2]] - A(.0, .158), axis=1) - .032) ** 2 + (p[:, 1] - 1.198) ** 2) - .017 - .003 * np.sin(ang(p, .158) * 12), lin('#ff4f86'), 0, 'rabo1', .15); peca(cano((.004, .885, .223), (.004, .87, .226), .027), lin('#ff4f86'), 0, 'rabo2', .15)
for s in (-1, 1):
    l = 'E' if s < 0 else 'D'; om, co, pu = (s * .155, 1.05, -.02), (s * .35, .88, .02), (s * .4, .8, -.17); joe, tor = (s * .15, .4, -.12), (s * .15, .21, -.02); G = A(s * .41, .785, -.222); H = [(s * .41, .86, -.24), (s * .52, .12, .36)]; dH = (A(*H[1]) - A(*H[0])) / np.linalg.norm(A(*H[1]) - A(*H[0]))
    peca(manga(om, co, .081, .07), corManga(om, co, BRANCO), .035, 'braco' + l, .22); peca(manga(co, pu, .068, .06, .02), corManga(co, pu, None), .018, 'mao' + l, .22)
    pc = tuple(A(*pu) + (G - A(*pu)) * .05); pd = tuple(A(*pu) + (G - A(*pu)) * .55); peca(lambda p, a=pc, b=pd: cano(a, b, .06, .052)(p) - .003 * np.sin(eixo(p, a, b)[0] * 18), PRETO, 0, 'mao' + l, .35)
    peca(elipse(tuple(G + A(0, .004, -.004)), (.045, .05, .055)), lin('#2b303e'), .02, 'mao' + l, .35)
    for k in range(4):
        c0 = G + A(0, .034 - k * .021, -.02) ; a0 = tuple(c0 + A(s * .04, 0, .02)); b0 = tuple(c0 + A(s * .012, -.004, -.045)); c1 = tuple(c0 + A(-s * .034, -.004, -.03)); peca(cano(a0, b0, .0145), lin('#2b303e'), .006, 'mao' + l, .35); peca(cano(b0, c1, .0135), VERM if k == 1 else lin('#2b303e'), .006, 'mao' + l, .35)
    peca(cano(tuple(G + dH * -.075), tuple(G + dH * .055), .0165), lin('#12151c'), 0, 'mao' + l, .5); peca(cano(tuple(G + dH * .05), H[1], .0085, .0065), lambda p, n, a=H[0], b=H[1]: mix(np.repeat(PRATA[None], len(p), 0), VERM, ((eixo(p, a, b)[0] * 7) % 1 < .3).astype(np.float32)), 0, 'mao' + l, .9)
    ce = A(*H[1]) - dH * .075; peca(lambda p, c=ce, d=dH: np.maximum(np.linalg.norm(p - c, axis=1) - .05, np.abs((p - c) @ d) - .006), lin('#2a2f3d'), 0, 'mao' + l, .5)
    peca(calca((s * .1, .63, .04), joe, .104, .088, s + 2), corCalca(s), .03, 'coxa' + l, .1); peca(calca(joe, (s * .15, .235, -.035), .088, .092, s * 2 + 9), corCalca(s), .02, 'canela' + l, .1)
    peca(lambda p, c=(s * .15, .235, -.035): np.maximum(np.abs(np.linalg.norm(p[:, [0, 2]] - A(c[0], c[2]), axis=1) - .088) - .009, np.abs(p[:, 1] - c[1] + .008) - .012), CIANO, .004, 'canela' + l, .15)
    BO, BO2 = lin('#f4f6fa'), lin('#d92740')                                 # bota de plástico: cano, casco, espinha atrás, fivelas e sola
    peca(cano((s * .15, .265, -.04), (s * .15, .15, .0), .074, .07), BO, 0, 'pe' + l, .8); peca(lambda p, c=(s * .15, .085, -.045): caixa(c, (.06, .052, .135), .045)(p), BO, .018, 'pe' + l, .8); peca(caixa((s * .15, .042, -.045), (.058, .012, .142), .008), lin('#2a2f3d'), 0, 'pe' + l, .4)
    peca(caixa((s * .15, .175, .064), (.022, .062, .014), .008, .3), BO2, .004, 'pe' + l, .8); peca(lambda p, c=(s * .15, .205): np.maximum(np.abs(np.linalg.norm(p[:, [0, 2]] - A(c[0], -.02), axis=1) - .078) - .006, np.abs(p[:, 1] - .216) - .011), PRETO, 0, 'pe' + l, .3)
    for y, z in ((.195, -.085), (.15, -.09), (.1, -.13)): peca(caixa((s * .218, y, z * .4), (.007, .009, .026), .004), PRATA, 0, 'pe' + l, 1.); peca(caixa((s * .15, y, z), (.064, .008, .02), .006), PRETO, .003, 'pe' + l, .4)
    peca(caixa((s * .15, .038, .118), (.032, .02, .03), .008), PRETO, 0, 'pe' + l, .6); peca(caixa((s * .15, .062, .125), (.018, .016, .02), .006), BO2, 0, 'pe' + l, .8); peca(caixa((s * .15, .038, -.205), (.034, .018, .024), .008), PRETO, 0, 'pe' + l, .6)
def campo(p, quais=None):
    d = np.full(len(p), 9., np.float32)
    for f, _, k, _, _ in P: d = suave(d, f(p), k)
    return d
def grade(passo):
    mi, ma = A(-.6, .02, -.42), A(.6, 1.6, .42); n = np.ceil((ma - mi) / passo).astype(int) + 1; g = np.empty(n, np.float32); xs, ys = np.arange(n[0]) * passo + mi[0], np.arange(n[1]) * passo + mi[1]; X, Y = np.meshgrid(xs, ys, indexing='ij'); X, Y = X.ravel(), Y.ravel()
    for k in range(n[2]): g[:, :, k] = campo(np.stack([X, Y, np.full(len(X), mi[2] + k * passo)], 1).astype(np.float32)).reshape(n[0], n[1])
    v, f, _, _ = marching_cubes(g, 0, spacing=(passo,) * 3); return (v + mi).astype(np.float32), f
def normais(p, e): return (lambda g: g / np.maximum(np.linalg.norm(g, axis=1), 1e-6)[:, None])(np.stack([campo(p + A(*v)) - campo(p - A(*v)) for v in ((e, 0, 0), (0, e, 0), (0, 0, e))], 1))
def pinta(p, n):
    melhor = np.full(len(p), 9., np.float32); cor, liso = np.zeros((len(p), 3), np.float32), np.zeros(len(p), np.float32)
    for f, c, _, _, q in P:
        d = f(p); m = d < melhor - 1e-6
        if m.any(): cor[m] = c(p[m], n[m]); liso[m] = q; melhor[m] = d[m]
    return np.clip(cor, 0, 1), liso
def pesos(p):
    por = np.full((len(p), len(OSSOS)), 9., np.float32)
    for f, _, _, b, _ in P: por[:, b] = np.minimum(por[:, b], f(p))
    w = np.exp(-(por - por.min(1, keepdims=True)) / .022); i = np.argsort(-w, 1)[:, :4]; w = np.take_along_axis(w, i, 1); w[w < .02] = 0; return i, w / w.sum(1, keepdims=True)
def esqui(s, nx, nz):                                                        # prancha com ponta levantada e estampa
    v, f, c, l = [], [], [], []
    for j in range(nz + 1):
        u = j / nz; z = -.98 + u * 1.62; w = .06 * min(1, .22 + math.sqrt(u * 9)) * (1 - .14 * math.sin(u * math.pi)) * (1 - .25 * max(0, (u - .96) / .04)); y = .026 + max(0, .2 - u) ** 2 * 5 + max(0, u - .96) * .5
        for i in range(nx + 1): v.append((s * .15 + (i / nx * 2 - 1) * w, y, z))
        for i in range(nx + 1): v.append((s * .15 + (i / nx * 2 - 1) * w, y - .016, z))
    L = 2 * (nx + 1)
    for j in range(nz):
        for i in range(nx): a = j * L + i; f += [(a, a + L, a + L + 1, a + 1)]; b = a + nx + 1; f += [(b, b + 1, b + L + 1, b + L)]
        a = j * L; f += [(a, a + nx + 1, a + nx + 1 + L, a + L), (a + nx, a + nx + L, a + L - 1 + L, a + L - 1)]
    f += [tuple(range(nx + 1)) + tuple(range(2 * nx + 1, nx, -1)), tuple(range(nz * L + nx, nz * L - 1, -1)) + tuple(range(nz * L + nx + 1, nz * L + 2 * nx + 2))]
    v = np.array(v, np.float32); x, z = (v[:, 0] - s * .15) / .06, v[:, 2]; c = np.repeat(lin('#0fa3a8')[None], len(v), 0); c = mix(c, lin('#0b5f8a'), ss(-.2, .6, z)); r = ((z * 3.1 + x * .55) % 1); c = mix(c, AMAR, ((r < .16)).astype(np.float32)); c = mix(c, BRANCO, ((r > .2) & (r < .25)).astype(np.float32))
    c = mix(c, VERM, (z < -.74).astype(np.float32)); c = mix(c, BRANCO, ((z < -.725) & (z > -.75)).astype(np.float32)); c = mix(c, PRETO, (np.abs(x) > .9).astype(np.float32) * .85); base = np.arange(len(v)) % L > nx; c[base] = lin('#f1f4f8'); return v, f, c
def malha(nome, v, f, cor=None, liso=None):
    m = bpy.data.meshes.new(nome); m.from_pydata(v.tolist(), [], [tuple(int(i) for i in t) for t in f]); m.update()
    if cor is not None:
        a = m.color_attributes.new('cor', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.concatenate([cor, liso[:, None]], 1).astype(np.float32).ravel())
    ob = bpy.data.objects.new(nome, m); bpy.context.scene.collection.objects.link(ob); m.polygons.foreach_set('use_smooth', [True] * len(m.polygons)); return ob
def so(ob, *mais): bpy.ops.object.select_all(action='DESELECT'); [x.select_set(True) for x in (*mais, ob)]; bpy.context.view_layer.objects.active = ob
bpy.ops.wm.read_factory_settings(use_empty=True)
v, f = grade(PASSO); n = normais(v, PASSO * .4); cor, liso = pinta(v, n); alto = malha('alto', v, f, cor, liso); print('escultura', len(v), 'pontos', flush=True)
fino = [malha('fino', *(lambda e: (e[0], e[1], e[2], np.full(len(e[0]), .95, np.float32)))(esqui(s, 24, 500))) for s in (-1, 1)]
FINO = 0.; vb, fb = grade(.011); FINO = 1.
volume = lambda v, f: float(sum(np.dot(v[t[0]], np.cross(v[t[k]], v[t[k + 1]])) for t in f for k in range(1, len(t) - 1)))
assert volume(vb, fb) > 0 and volume(*esqui(1, 2, 16)[:2]) > 0, 'malha do avesso'; baixo = malha('baixo', vb, fb); so(baixo); d = baixo.modifiers.new('d', 'DECIMATE'); d.ratio = min(1, 12500 / len(fb)); bpy.ops.object.modifier_apply(modifier='d')
chatos = [malha('chato', *esqui(s, 2, 16)[:2]) for s in (-1, 1)]; nb = len(baixo.data.vertices); so(baixo, *chatos); bpy.ops.object.join(); so(baixo); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.quads_convert_to_tris(); bpy.ops.object.mode_set(mode='OBJECT')
me = baixo.data; me.calc_loop_triangles(); fs = np.array([t.vertices[:] for t in me.loop_triangles], np.uint32); vs = np.array([q.co[:] for q in me.vertices], np.float32); at_ = xatlas.Atlas(); at_.add_mesh(vs, fs); co = xatlas.ChartOptions(); co.max_iterations = 4; co.max_cost = 6.; co.normal_deviation_weight = .9; po = xatlas.PackOptions(); po.padding = 4; po.resolution = LADO; po.bilinear = True; at_.generate(co, po); vm, fi, uvx = at_[0]
nu = me.uv_layers.new(name='uv'); me.uv_layers.active = nu; onde = {tuple(int(vm[q]) for q in t): [uvx[q] for q in t] for t in fi}; falta = 0
for p in me.polygons:
    ks = [me.loops[l].vertex_index for l in p.loop_indices]
    for g in range(3):
        k = tuple(ks[g:] + ks[:g])
        if k in onde:
            for j, u in enumerate(onde[k]): nu.data[p.loop_indices[(g + j) % 3]].uv = (float(u[0]), 1 - float(u[1]))
            break
    else: falta += 1
print('ilhas', at_.chart_count, 'sem uv', falta, 'atlas', at_.width, at_.height, at_.atlas_count, flush=True)
print('leve', len(baixo.data.vertices), 'pontos', len(baixo.data.polygons), 'triângulos', flush=True)
sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = 24; sc.cycles.device = 'CPU'; b = sc.render.bake; b.use_selected_to_active = True; b.cage_extrusion = .012; b.max_ray_distance = .03; b.margin = 6
mat = bpy.data.materials.new('alto'); mat.use_nodes = True; nt = mat.node_tree; nt.nodes.clear(); at, em, sai = nt.nodes.new('ShaderNodeVertexColor'), nt.nodes.new('ShaderNodeEmission'), nt.nodes.new('ShaderNodeOutputMaterial'); at.layer_name = 'cor'; nt.links.new(em.outputs[0], sai.inputs[0]); [x.data.materials.append(mat) for x in (alto, *fino)]
mb = bpy.data.materials.new('baixo'); mb.use_nodes = True; tx = mb.node_tree.nodes.new('ShaderNodeTexImage'); mb.node_tree.nodes.active = tx; baixo.data.materials.clear(); baixo.data.materials.append(mb)
def assa(tipo, nome, saida=None):
    im = bpy.data.images.new(nome, LADO, LADO, float_buffer=True); im.colorspace_settings.name = 'Non-Color'; tx.image = im
    if saida: [nt.links.remove(l) for l in list(em.inputs[0].links)]; nt.links.new(at.outputs[saida], em.inputs[0])
    so(baixo, alto, *fino); bpy.ops.object.bake(type=tipo); a = np.empty(LADO * LADO * 4, np.float32); im.pixels.foreach_get(a); print('assado', nome, flush=True); return a.reshape(LADO, LADO, 4)[::-1, :, :3]
C = assa('EMIT', 'cor', 'Color'); LI = assa('EMIT', 'liso', 'Alpha')[:, :, 0]; N = assa('NORMAL', 'normal'); AO = assa('AO', 'ao')[:, :, 0]
C = C * (.42 + .58 * np.clip(AO, 0, 1) ** 1.1)[:, :, None]; srgb = lambda c: np.where(c <= .0031308, c * 12.92, 1.055 * np.maximum(c, 1e-6) ** (1 / 2.4) - .055); g8 = lambda a: Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8))
g8(srgb(C)).save(f'{AQUI}/../neve/menina-cor.webp', quality=88, method=6); g8(np.dstack([N[:, :, 0], N[:, :, 1], LI])).save(f'{AQUI}/../neve/menina-relevo.webp', quality=92, method=6)
m = baixo.data; m.calc_loop_triangles(); uv = m.uv_layers.active.data; ordem, pts, uvs, idx, nn = {}, [], [], [], []
for t in m.loop_triangles:
    for q in t.loops: k = (m.loops[q].vertex_index, round(uv[q].uv[0], 5), round(uv[q].uv[1], 5)); idx.append(ordem.setdefault(k, len(ordem))) ; (pts.append(m.vertices[k[0]].co[:]), uvs.append((k[1], k[2])), nn.append(m.vertices[k[0]].normal[:]), pts) if len(ordem) > len(pts) else None
pts = np.array(pts, np.float32); i4, w4 = pesos(pts); pr = [k[0] >= nb for k in ordem]
for k, e in enumerate(pr):
    if e: i4[k] = (o['peE'] if pts[k, 0] < 0 else o['peD'], 0, 0, 0); w4[k] = (1, 0, 0, 0)
R = lambda a, c=5: np.round(np.asarray(a, dtype=np.float64), c).tolist()
json.dump({'pos': R(pts), 'nor': R(nn, 4), 'uv': R(uvs), 'cor': [[1, 1, 1]] * len(pts), 'idx': idx, 'oss': i4.tolist(), 'pes': R(w4, 4), 'ossos': [{'nome': a, 'pai': b, 'em': list(c)} for a, b, c in OSSOS]}, open(f'{AQUI}/esquiadora.json', 'w'), separators=(',', ':'))
if '--ver' in sys.argv:
    cx = bpy.data.objects.new('c', bpy.data.cameras.new('c')); sc.collection.objects.link(cx); sc.camera = cx; cx.data.lens = 60; baixo.hide_render = True; [setattr(x, 'hide_render', True) for x in chatos if x.name in bpy.data.objects] if False else None
    nt.nodes.clear(); at, bs, sai = nt.nodes.new('ShaderNodeVertexColor'), nt.nodes.new('ShaderNodeBsdfPrincipled'), nt.nodes.new('ShaderNodeOutputMaterial'); at.layer_name = 'cor'; inv = nt.nodes.new('ShaderNodeMapRange'); inv.inputs[3].default_value = .8; inv.inputs[4].default_value = .18; nt.links.new(at.outputs['Alpha'], inv.inputs[0]); nt.links.new(inv.outputs[0], bs.inputs['Roughness']); nt.links.new(at.outputs[0], bs.inputs[0]); nt.links.new(bs.outputs[0], sai.inputs[0])
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.45, .65, 1, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .8; su = bpy.data.objects.new('s', bpy.data.lights.new('s', 'SUN')); su.data.energy = 4; su.data.color = (1, .9, .72); sc.collection.objects.link(su)
    from mathutils import Vector, Matrix
    su.rotation_euler = Vector((-.6, .8, .5)).to_track_quat('Z', 'Y').to_euler(); sc.render.resolution_x, sc.render.resolution_y = 560, 760; sc.cycles.samples = 24; sc.view_settings.view_transform = 'AgX'
    for i, e in enumerate(((.9, 1.5, 3.3), (-2.4, 1.2, -2.2))): cx.location = e; cx.rotation_euler = (Vector((0, .8, 0)) - Vector(e)).to_track_quat('-Z', 'Y').to_euler(); f_ = (Vector((0, .8, 0)) - Vector(e)).normalized(); d_ = f_.cross(Vector((0, 1, 0))).normalized(); u_ = d_.cross(f_); cx.rotation_euler = Matrix((d_, u_, -f_)).transposed().to_euler(); sc.render.filepath = f'{sys.argv[-1]}{i}.png'; bpy.ops.render.render(write_still=True)
