"""Esculturas da ladeira de skate: a menina de skate e o vira-lata caramelo. Usa as ferramentas do esquiadora.py (que não muda).
Rodar da pasta descida-3d: python estudio/skatista.py SAIDA [passo, 0.007]   Grava SAIDA/menina.npz e SAIDA/cachorro.npz (pontos, faces, cor, lisura).
Frente = -z, y para cima, metros, como no jogo. O skate fica com as rodas em y = 0. Ficha: FICHA-CAMADA-9.md."""
import sys, os, math
AQUI = os.path.dirname(os.path.abspath(__file__)); SAIDA = sys.argv[1]; FINO_ = float(sys.argv[2]) if len(sys.argv) > 2 else .007; sys.argv = [sys.argv[0]]
exec(open(f'{AQUI}/esquiadora.py').read().split('P = []')[0].replace('import bpy, ', 'import ').replace('- .0022 + 9', '+ 9 + 9'))      # sem o Blender e sem o vinco do capacete
mix = lambda a, b, t: a + (b - a) * np.clip(np.broadcast_to(t, (len(a),)), 0, 1)[:, None]
V = lambda *v: np.array(v, np.float32)
un = lambda v: v / np.linalg.norm(v)
P = []                                                                       # (campo, cor, fusão, lisura, centro, raio)
def peca(f, cor, k=0, liso=.2, c=(0, .8, 0), r=1.2): P.append((f, cor if callable(cor) else (lambda p, n, q=cor: np.repeat(q[None], len(p), 0)), k, liso, V(*c), r + k))
def osso(a, b, ra, rb, cor, k=0, liso=.2, extra=None):
    a, b = V(*a), V(*b); g = cano(a, b, ra, rb); f = g if extra is None else (lambda p: g(p) + extra(p, eixo(p, a, b)[0])); peca(f, cor, k, liso, (a + b) / 2, np.linalg.norm(b - a) / 2 + max(ra, rb) + .05)
def oval(c, r, cor, k=0, liso=.2, M=None):
    e = elipse((0, 0, 0), r); c = V(*c); peca((lambda p: e((p - c) @ M)) if M is not None else (lambda p: e(p - c)), cor, k, liso, c, max(r) + .03)
def base3(z, cima):                                                          # colunas: x, y, z locais em coordenadas do mundo
    z = un(V(*z)); x = un(np.cross(V(*cima), z)); return np.stack([x, np.cross(z, x), z], 1).astype(np.float32)
def esculpe(nome, mi, ma, passo):
    mi, ma = V(*mi), V(*ma); n = np.ceil((ma - mi) / passo).astype(int) + 1; g = np.full(n, 9., np.float32); ax = [np.arange(n[i]) * passo + mi[i] for i in range(3)]
    for f, _, k, _, c, r in P:
        lo = np.clip(np.floor((c - r - mi) / passo).astype(int), 0, n); hi = np.clip(np.ceil((c + r - mi) / passo).astype(int) + 1, 0, n)
        if (hi <= lo).any(): continue
        q = np.stack(np.meshgrid(*[ax[i][lo[i]:hi[i]] for i in range(3)], indexing='ij'), -1).reshape(-1, 3).astype(np.float32); s = tuple(slice(lo[i], hi[i]) for i in range(3)); v = g[s]; g[s] = suave(v.ravel(), f(q).astype(np.float32), k).reshape(v.shape)
    v, f, no, _ = marching_cubes(g, 0, spacing=(passo,) * 3); v = (v + mi).astype(np.float32); melhor = np.full(len(v), 9., np.float32); cor, liso = np.zeros((len(v), 3), np.float32), np.zeros(len(v), np.float32); no = -no.astype(np.float32)
    for h, c, _, l, ce, r in P:
        i = np.nonzero(np.linalg.norm(v - ce, axis=1) < r * 1.75)[0]
        if not len(i): continue
        d = h(v[i]); m = d < melhor[i] - 1e-6; i = i[m]
        if len(i): melhor[i] = d[m]; cor[i] = c(v[i], no[i]); liso[i] = l
    np.savez_compressed(f'{SAIDA}/{nome}.npz', v=v, f=f, cor=np.clip(cor, 0, 1), liso=liso); print(nome, len(v), 'pontos', flush=True)

# ---------- a pose: de lado na prancha, joelhos dobrados, olhando ladeira abaixo ----------
DECK = .125
F = un(V(.72, 0, -.70)); R = un(np.cross(F, V(0, 1, 0)))                      # para onde o corpo olha, e a direita dela
quad = V(-.075, .60, .03); esp = un(F * .34 + V(0, 1, 0) + V(-.05, 0, -.10)); bar = quad + esp * .15; pei = quad + esp * .33; pesc = quad + esp * .50
FP = un(V(.55, 0, -.835)); RP = un(np.cross(FP, V(0, 1, 0)))                   # o peito gira um pouco mais para a frente
def joelho(a, b, l1, l2, polo):
    a, b = V(*a), V(*b); d = b - a; L = min(np.linalg.norm(d), (l1 + l2) * .995); u = un(d); t = (l1 * l1 - l2 * l2 + L * L) / (2 * L); h = math.sqrt(max(0, l1 * l1 - t * t)); q = V(*polo); q = un(q - u * (q @ u)); return a + u * t + q * h
ROSA, ROSA2, JEANS, JEANS2 = lin('#ff3f78'), lin('#ff7fa0'), lin('#2f5fa8'), lin('#6f9bd6'); PELE2 = lin('#c98058'); ROXO, ROXO2, LIMA = lin('#3b2a6b'), lin('#6a4fc0'), lin('#b8f02e'); MEIA, TENIS, BORR = lin('#fff8ec'), lin('#ff5a1f'), lin('#fff3dc'); XA, XB = lin('#159c96'), lin('#0a4f63')
pele = lambda p, n: mix(np.repeat(PELE2[None], len(p), 0), lin('#e79a72'), .35 + .35 * n[:, 1])

# pernas
for lado, hip, tor, dirpe, polo in ((-1, quad - R * .088 + V(0, -.01, 0), V(-.045, .235, -.265), un(V(.80, 0, -.60)), (.75, .10, -.72)), (1, quad + R * .088 + V(0, -.01, 0), V(-.055, .235, .25), un(V(.985, 0, -.17)), (.96, .05, .22))):
    joe = joelho(hip, tor, .285, .275, polo); lad = np.cross(un(tor - hip), un(joe - (hip + tor) / 2)); perna = un(tor - joe)
    osso(hip, joe, .092, .066, pele, .02, .3); osso(joe, tor, .062, .040, pele, .02, .3); pant = joe + perna * .10 - un(joe - (hip + tor) / 2) * .022; oval(pant, (.050, .080, .048), pele, .03, .3, base3(un(np.cross(perna, V(1, 0, 0))), perna))
    # short jeans: mais largo que a coxa, com barra desfiada e costura
    fim = hip + (joe - hip) * .52
    def jeans(p, n, a=hip, b=fim): t = (p - a) @ (b - a) / ((b - a) @ (b - a)); c = mix(np.repeat(JEANS[None], len(p), 0), JEANS2, .30 + .30 * ruido(p * 22, 2) + .22 * ruido(p * 90, 5)); return mix(c, MEIA, ss(.98, 1.03, t) * .8)
    corte = lambda p, a=hip, b=fim, g=cano(hip, fim, .112, .108): np.maximum(g(p) - .006 * ruido(p * 22, 9), (p - b) @ un(b - a) - .012 - .005 * ruido(p * 120, 8)); peca(corte, jeans, .035, .1, (hip + fim) / 2, .24)
    # joelheira: almofada, concha e tiras
    fr = un(joe - (hip + tor) / 2); M = base3(fr, -perna); cj = joe + fr * .032
    oval(cj, (.068, .088, .045), ROXO, .004, .25, M); oval(cj + fr * .022, (.052, .068, .038), MEIA, 0, .75, M)
    for q in (-.055, .055): c0 = joe + (perna if q > 0 else un(joe - hip)) * q; peca(lambda p, c=c0, e=perna if q > 0 else un(joe - hip): np.maximum(np.abs(np.linalg.norm((p - c) - ((p - c) @ e)[:, None] * e, axis=1) - (.066 if q else .06)) - .006, np.abs((p - c) @ e) - .013), ROXO, 0, .2, c0, .11)
    # meia até a canela, com duas listras
    def corMeia(p, n, a=joe, b=tor): t, _ = eixo(p, a, b); c = np.repeat(MEIA[None], len(p), 0); return mix(mix(c, ROSA, ((t > .50) & (t < .56)).astype(np.float32)), XA, ((t > .60) & (t < .66)).astype(np.float32))
    osso(joe + perna * .125, tor, .054, .038, corMeia, .004, .1, lambda p, t: -.0016 * np.sin(t * 90) - .004 * (t < .12))
    # tênis de cano médio: sola, biqueira, lona, língua e cadarço
    B = base3(-dirpe, (0, 1, 0)); so = V(tor[0], DECK, tor[2]) + dirpe * .055; loc = lambda p, B=B, so=so: (p - so) @ B          # local: -z = ponta do pé
    def sola(p, L=loc): q = L(p); w = .047 - .010 * ss(.0, .11, q[:, 2]) - .004 * ss(-.05, -.13, q[:, 2]); return np.maximum(np.linalg.norm(np.stack([q[:, 0], np.maximum(np.abs(q[:, 2]) - .083, 0)], 1), axis=1) - w, np.abs(q[:, 1] - .016) - .016)
    peca(sola, lambda p, n, L=loc: mix(np.repeat(BORR[None], len(p), 0), TENIS, (np.abs(L(p)[:, 1] - .019) < .0035).astype(np.float32)), 0, .35, so, .17)
    def lona(p, L=loc): q = L(p); return suave(suave(elipse((0, .035, -.055), (.043, .036, .072))(q), elipse((0, .045, .045), (.040, .052, .062))(q), .04), cano((0, .06, .035), (0, .125, .045), .046, .049)(q), .03)
    def corLona(p, n, L=loc): q = L(p); c = mix(np.repeat(TENIS[None], len(p), 0), lin('#ff8a3c'), .35 + .3 * ruido(p * 60, 3)); c = mix(c, BORR, (q[:, 2] < -.088).astype(np.float32)); la = (np.abs(q[:, 0]) < .022) & (q[:, 2] < -.0) & (np.sin(q[:, 2] * 330) > -.1) & (q[:, 1] > .05); return mix(c, BORR, la.astype(np.float32))
    peca(lona, corLona, 0, .2, so + V(0, .06, 0), .18)
# quadril de jeans, com bolso
def bacia(p, n): q = (p - quad) @ base3(-F, esp); c = mix(np.repeat(JEANS[None], len(p), 0), JEANS2, .30 + .30 * ruido(p * 22, 2) + .22 * ruido(p * 90, 5)); b = np.maximum(np.abs(np.abs(q[:, 0]) - .058) - .036, np.abs(q[:, 1] + .02) - .042); return mix(c, lin('#ffcf5a'), ((np.abs(b) < .003) & (q[:, 2] > 0)).astype(np.float32))
oval(quad + V(0, -.005, 0), (.150, .118, .125), bacia, .05, .1, base3(-F, esp))
# camiseta larga, com um raio nas costas e a barra solta
MB = base3(-FP, esp)
def corCamisa(p, n):
    q = (p - pei) @ MB; c = mix(np.repeat(ROSA[None], len(p), 0), ROSA2, .25 * ruido(p * 14, 3) + .25 * n[:, 1]); at = q[:, 2] > 0; x, y = q[:, 0], q[:, 1]
    raio_ = np.zeros(len(p), bool)
    for (x0, y0), (x1, y1), w0, w1 in (((.045, .075), (-.030, -.012), .024, .020), ((.034, .002), (-.045, -.090), .024, .001)):
        d = V(x1 - x0, y1 - y0); t = np.clip(((x - x0) * d[0] + (y - y0) * d[1]) / (d @ d), 0, 1); raio_ |= np.hypot(x - x0 - d[0] * t, y - y0 - d[1] * t) < w0 + (w1 - w0) * t
    o_ = np.hypot(x, y + .005); disco = o_ < .098; c = mix(c, lin('#ffe04a'), (disco & at).astype(np.float32)); c = mix(c, MEIA, ((np.abs(o_ - .101) < .005) & at).astype(np.float32)); return mix(c, lin('#2b2350'), (raio_ & at).astype(np.float32))
def dobras(p, forca=1): q = (p - pei) @ MB; return forca * (.011 * np.maximum(0, np.sin(q[:, 1] * 62 + q[:, 0] * 30 * np.sign(q[:, 2]) + 3.2 * ruido(q * 7, 21))) ** 2 * ss(.10, -.10, q[:, 1]) + .004 * ruido(q * V(20, 13, 20), 22))
t1, t2, t3 = elipse((0, 0, 0), (.166, .150, .125)), elipse((0, 0, 0), (.160, .150, .128)), 0
peca(lambda p: suave(t1((p - pei) @ MB), t2((p - bar) @ MB), .08) - .006 - dobras(p), corCamisa, .03, .12, (pei + bar) / 2, .33)
# camisa xadrez amarrada na cintura, voando para trás
cin = quad + esp * .085; MQ = base3(-F, esp)
def xadrez(p, n): q = (p - cin) @ MQ; u, v = ang(q) * .15, q[:, 1]; a = (np.sin(u * 125) > 0).astype(np.float32); b = (np.sin(v * 125) > 0).astype(np.float32); c = mix(np.repeat(XA[None], len(p), 0), XB, .5 * a + .5 * b); return mix(c, MEIA, ((np.abs(np.sin(u * 62.5)) < .10) | (np.abs(np.sin(v * 62.5)) < .10)).astype(np.float32) * .8)
peca(lambda p: (lambda q: np.sqrt(((np.sqrt((q[:, 0] / .158) ** 2 + (q[:, 2] / .137) ** 2) - 1) * .147) ** 2 + (q[:, 1] * .75) ** 2) - .021 - .005 * ruido(np.stack([ang(q) * 5, q[:, 1] * 18, q[:, 1] * 0], 1), 31))((p - cin) @ MQ), xadrez, .006, .1, cin, .21)
def pano(p):
    q = (p - cin) @ MQ; s = np.clip(-q[:, 1] / .27, 0, 1); a = np.arctan2(q[:, 0], q[:, 2]); raio = np.hypot(q[:, 0], q[:, 2]); onda = .017 * np.sin(a * 6.5 + s * 2.2) * s + .008 * np.sin(a * 14 - s * 5) * s; R0 = .150 + .115 * s ** 1.25 + onda; d = np.abs(raio - R0) * .72 - .0075; lim = (np.abs(a) - (1.18 - .10 * s)) * .16; return np.maximum(np.maximum(d, lim), np.maximum(-q[:, 1] - .262 - .012 * np.sin(a * 5), q[:, 1] - .004))
peca(pano, xadrez, .012, .1, cin - V(0, .13, 0), .34)
# pescoço e braços
osso(pei + esp * .08, pesc + esp * .05, .050, .046, pele, .015, .3)
peca(lambda p: (lambda q: np.sqrt((np.hypot(q[:, 0], q[:, 2] * 1.05) - .067) ** 2 + q[:, 1] ** 2) - .012)((p - pesc - esp * -.012) @ MB), MEIA, .006, .1, pesc, .1)
def mao(c, d, palma, abre):                                                  # d: para onde os dedos apontam; palma: para onde a palma olha
    B = base3(-un(V(*d)), V(*palma)); L = lambda q: c + B @ V(*q); oval(L((0, 0, -.028)), (.036, .017, .042), pele, .012, .3, B)
    for k in range(4): x = -.027 + k * .018; g = (k - 1.5) * abre; a = L((x, 0, -.055)); m = L((x + g * .030, .004, -.092 - .006 * (k in (1, 2)))); f = L((x + g * .052, .013, -.118 - .010 * (k in (1, 2)))); osso(a, m, .0112, .0102, pele, .008, .3); osso(m, f, .0102, .0088, pele, .004, .3)
    return L
OE, OD = pei + esp * .105 - RP * .150, pei + esp * .105 + RP * .150
for l, om, cot, pu, dedo, palma, pol in ((-1, OE, OE + un(V(-.93, -.20, -.22)) * .215, None, (-.72, .22, -.66), (.1, -1, 0), 1), (1, OD, OD + un(V(.86, -.08, .42)) * .215, None, (.82, .50, .10), (.2, -1, .1), -1)):
    pu = cot + (un(V(-.62, .30, -.72)) if l < 0 else un(V(.62, .72, .20))) * .195
    osso(om, cot, .050, .042, pele, .02, .3); osso(cot, pu, .042, .031, pele, .015, .3)
    fm = om + (cot - om) * .60; osso(om - (cot - om) * .05, fm, .074, .083, lambda p, n, a=om, b=fm: mix(corCamisa(p, n), MEIA, ss(.80, .84, eixo(p, a, b)[0]) - ss(.93, .97, eixo(p, a, b)[0])), .045, .12, lambda p, t: -.004 * ruido(p * 24, 12))
    e1, e2 = un(cot - om), un(pu - cot); tras = un(un(cot - (om + pu) / 2)); M = base3(tras, un(e1 + e2)); oval(cot + tras * .018, (.050, .064, .036), ROXO, .004, .25, M); oval(cot + tras * .034, (.036, .047, .028), MEIA, 0, .75, M)
    for q, e in ((-.05, e1), (.05, e2)): c0 = cot + e * q; peca(lambda p, c=c0, e=e: np.maximum(np.abs(np.linalg.norm((p - c) - ((p - c) @ e)[:, None] * e, axis=1) - .046) - .005, np.abs((p - c) @ e) - .011), ROXO, 0, .2, c0, .09)
    L = mao(pu + e2 * .012, dedo, palma, 1.0); osso(L((pol * .026, 0, -.012)), L((pol * .062, .006, -.045)), .0135, .0115, pele, .010, .3); osso(L((pol * .062, .006, -.045)), L((pol * .070, .012, -.070)), .0115, .0095, pele, .004, .3)
    osso(pu - e2 * .055, pu + e2 * .020, .041, .040, lambda p, n, a=pu - e2 * .055, b=pu + e2 * .02: mix(np.repeat(ROXO[None], len(p), 0), LIMA, (np.abs(eixo(p, a, b)[0] - .5) < .13).astype(np.float32)), .002, .25)
# cabeça: a mesma da esquiadora, de capacete, virada ladeira abaixo; a trança voa para trás
gz = un(V(-.16, .10, 1)); BH = base3(gz, (0.05, 1, 0)); orig, dest = V(0, 1.17, -.02), pesc + esp * .035; H = lambda p: (p - dest) @ BH + orig
hn = lambda c: (lambda p, n: c(H(p), n @ BH)); cab = dest + BH @ (V(0, 1.36, -.045) - orig)
def pecaH(f, c, k=0, liso=.3, r=.36): peca(lambda p: f(H(p)), hn(c) if callable(c) else c, k, liso, cab, r)
def corRosto2(p, n): return corRosto(p, n) * (PELE2 / PELE)
def corCasco(p, n):
    return corCapacete(p, n)
pecaH(elipse((0, 1.32, -.075), (.166, .183, .168)), corRosto2); pecaH(elipse((0, 1.285, -.243), (.02, .018, .02)), PELE2, .02); pecaH(capacete, corCasco, 0, 1.)
for s in (-1, 1): pecaH(elipse((s * .164, 1.285, -.02), (.018, .034, .024)), PELE2, .008); pecaH(cano((s * .168, 1.30, .02), (s * .10, 1.155, -.10), .0075), PRETO, 0)
pecaH(lambda p: np.maximum(elipse((0, 1.27, .03), (.168, .125, .148))(p), p[:, 1] - 1.26) + .002 * np.sin(p[:, 0] * 420), lambda p, n: mix(np.repeat(CAB[None], len(p), 0), CAB2, .3 + .3 * np.sin(p[:, 0] * 420)), .01, .45)
ini = dest + BH @ (V(0, 1.20, .150) - orig); T0, T1, T2 = ini, ini + V(.045, -.095, .13), ini + V(.135, -.190, .205)     # a trança segue uma curva
def tranca2(p):
    d = np.full(len(p), 9., np.float32); m1, m2 = eixo(p, T0, T1), eixo(p, T1, T2); u = np.where(m1[1] < m2[1], m1[0] * .5, .5 + m2[0] * .5); c = ((1 - u) ** 2)[:, None] * T0 + (2 * u * (1 - u))[:, None] * (2 * T1 - (T0 + T2) / 2) + (u ** 2)[:, None] * T2; tg = un(T2 - T0); a = un(np.cross(tg, V(0, 1, 0))); b = np.cross(tg, a); g = .037 * (1.08 - .5 * u)
    for k in range(3): w = u * 6.2832 * 2.0 + k * 2.0944; q = p - c - (np.sin(w) * g * 1.15)[:, None] * a - (np.sin(2 * w) * g * .62)[:, None] * b; d = suave(d, np.linalg.norm(q, axis=1) * .85 - g * .86 + .0016 * np.sin(np.arctan2(q @ a, q @ b) * 9 + u * 60), .004)
    return d, u
peca(lambda p: tranca2(p)[0], lambda p, n: mix(np.repeat(CAB[None], len(p), 0), CAB2, .2 + .5 * (.5 + .5 * np.sin(p[:, 0] * 520 + tranca2(p)[1] * 90)) * ss(-.2, .8, n[:, 1] * .7 + n[:, 2] * .5 + .2)), .012, .45, T1, .26)
fim_ = un(T2 - T1); osso(T2 - fim_ * .012, T2 + fim_ * .012, .029, .029, lin('#b8f02e'), 0, .2); osso(T2 + fim_ * .015, T2 + fim_ * .075, .027, .008, lambda p, n: mix(np.repeat(CAB[None], len(p), 0), CAB2, .3 + .3 * np.sin(p[:, 0] * 600)), .004, .45, lambda p, t: .003 * np.sin(p[:, 0] * 420))
oval(ini, (.036, .036, .030), lin('#b8f02e'), 0, .2)
# o skate: madeira em camadas, lixa, pontas viradas, eixos e rodas
def curva(z): return DECK - .010 + np.maximum(0, np.abs(z) - .33) ** 1.35 * .42
def prancha(p): z, x = p[:, 2], np.abs(p[:, 0]); w = np.linalg.norm(np.stack([x, np.maximum(np.abs(z) - .385, 0)], 1), axis=1) - .122; return np.maximum(w, np.abs(p[:, 1] - curva(z) - .10 * p[:, 0] ** 2) - .0095) * .9
def corPrancha(p, n):
    h = p[:, 1] - curva(p[:, 2]) - .10 * p[:, 0] ** 2; c = mix(np.repeat(lin('#e8b36a')[None], len(p), 0), lin('#ff3f78'), (np.abs(h) < .0028).astype(np.float32)); c = mix(c, lin('#2c2f3a') * (1 + .35 * ruido(p * 260, 3))[:, None], (h > .0062).astype(np.float32)); x, z = p[:, 0], p[:, 2]
    return mix(c, lin('#19b7b0'), (h < -.0062).astype(np.float32))
peca(prancha, corPrancha, 0, .3, (0, .12, 0), .56)
for z in (-.29, .29):
    peca(caixa((0, .098, z), (.030, .012, .042), .006), PRATA, .004, .8, (0, .098, z), .08); osso((-.105, .052, z), (.105, .052, z), .0125, .0125, PRATA, .008, .85); osso((0, .10, z), (0, .055, z), .022, .017, PRATA, .012, .8)
    for s in (-1, 1): peca(lambda p, s=s, z=z: np.linalg.norm(np.stack([np.maximum(np.hypot(p[:, 1] - .044, p[:, 2] - z) - .032, 0), np.maximum(np.abs(p[:, 0] - s * .108) - .017, 0)], 1), axis=1) - .012, lambda p, n, z=z: mix(np.repeat(LIMA[None], len(p), 0), lin('#f4f6fa'), (np.hypot(p[:, 1] - .044, p[:, 2] - z) < .017).astype(np.float32)), 0, .7, (s * .108, .044, z), .09)
    for sx in (-1, 1):
        for dz in (-.026, .026): oval((sx * .022, DECK + .0005, z + dz), (.0065, .003, .0065), PRATA, 0, .9)
esculpe('menina', (-.75, -.01, -.62), (.80, 1.68, .62), FINO_)

# ---------- o vira-lata caramelo, sentado, de lado ----------
P.clear(); CAR, CAR2, CREME, FUC = lin('#c9803a'), lin('#e6a65c'), lin('#f7e2c0'), lin('#2a2024')
def pelo(p, n): c = mix(np.repeat(CAR[None], len(p), 0), CAR2, .4 + .4 * ruido(p * 30, 2)); return mix(c, CREME, ss(.0, .05, .03 - np.abs(p[:, 0])) * (p[:, 2] < -.10) * (p[:, 1] < .50) * .9)
fio = lambda p, t=0: -.0035 * ruido(p * V(70, 28, 70), 5)
osso((0, .17, .13), (0, .43, -.05), .150, .108, pelo, 0, .15, fio); osso((0, .43, -.05), (0, .57, -.11), .088, .070, pelo, .06, .15, fio); oval((0, .635, -.13), (.095, .088, .100), pelo, .03, .15)
osso((0, .610, -.19), (0, .592, -.285), .050, .036, lambda p, n: mix(pelo(p, n), CREME, .7), .03, .2); oval((0, .612, -.318), (.020, .016, .014), FUC, 0, .9); osso((0, .565, -.20), (0, .550, -.275), .030, .022, lambda p, n: mix(pelo(p, n), CREME, .7), .008, .2); oval((.006, .555, -.300), (.016, .006, .030), lin('#ff7f8f'), 0, .6)
for s in (-1, 1):
    oval((s * .042, .660, -.212), (.014, .016, .012), FUC, 0, 1.); oval((s * .046, .666, -.223), (.004, .004, .003), MEIA, 0, 1.); osso((s * .072, .700, -.10), (s * .118, .735, -.09), .030, .022, pelo, .015, .15); osso((s * .118, .735, -.09), (s * .135, .685, -.125), .022, .010, lambda p, n: pelo(p, n) * .6, .012, .15)
    osso((s * .060, .36, -.11), (s * .062, .045, -.15), .046, .032, pelo, .04, .15, fio); oval((s * .062, .030, -.172), (.038, .030, .052), CREME, .015, .15); oval((s * .115, .13, .10), (.066, .125, .115), pelo, .03, .15); osso((s * .125, .035, .10), (s * .125, .030, -.02), .034, .032, CREME, .02, .15)
osso((0, .07, .25), (.05, .10, .40), .036, .034, pelo, .04, .15, fio); osso((.05, .10, .40), (.10, .24, .47), .036, .018, lambda p, n: mix(pelo(p, n), CREME, ss(.16, .22, p[:, 1])), .03, .15, fio)
peca(lambda p: (lambda q: np.sqrt((np.hypot(q[:, 0], q[:, 2]) - .080) ** 2 + (q[:, 1] * .6) ** 2) - .012)((p - V(0, .505, -.082)) @ base3((0, .40, 1), (0, 1, 0))), lin('#e2263c'), 0, .3, (0, .5, -.08), .12)
esculpe('cachorro', (-.24, -.01, -.38), (.24, .80, .54), FINO_ * .9)
