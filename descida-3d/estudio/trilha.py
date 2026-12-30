"""Imagem parada da descida de bicicleta, "da chapada até a praia", para o dono aprovar antes de animar (Blender, sem serviço de fora). Ficha: FICHA-CAMADA-11.md.
Rodar da pasta descida-3d, depois do ciclista.py: python estudio/trilha.py PASTA SAIDA.png [largura 1080] [amostras 96] [x0 x1 y0 y1: só um pedaço]
Usa as ferramentas do ladeira.py (que não muda). Aqui z é para cima e a trilha desce para +y. (x, y, h) = lado a partir do meio da trilha, quanto já andou (na horizontal), altura sobre o chão."""
import os, sys
AQUI = os.path.dirname(os.path.abspath(__file__)); FONTE = open(f'{AQUI}/ladeira.py').read()
exec(FONTE.split('# ---------- as cores da rua')[0])                          # materiais e formas do ladeira.py
def pega(*nomes):                                                            # traz de lá uma função inteira, sem copiar
    for n in nomes:
        i = FONTE.index(f'\ndef {n}(') + 1; j = FONTE.index('\n', i) + 1
        while FONTE[j] in ' \t': j = FONTE.index('\n', j) + 1
        exec(FONTE[i:j], globals())
pega('escultura', 'coqueiro', 'corda', 'morro', 'nuvem')
ESC = LARG / 1080; PERTO = os.environ.get('PERTO', '')                        # rascunho pequeno pinta o chão com menos pontos; PERTO = "x,y,h,dist" olha um lugar de perto
hexa = lambda h: np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], 'f4')
sm = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((np.asarray(x, 'f4') - a) / (b - a), 0, 1))
def rn(x, y, s=0):                                                           # ruído liso entre -1 e 1; depende só do lugar, então duas imagens vizinhas emendam
    x, y = np.asarray(x, 'f4'), np.asarray(y, 'f4'); x, y = np.broadcast_arrays(x, y); i, j = np.floor(x).astype(np.int64), np.floor(y).astype(np.int64); fx, fy = x - i, y - j; fx, fy = fx * fx * (3 - 2 * fx), fy * fy * (3 - 2 * fy)
    def h(a, b): n = a * 374761393 + b * 668265263 + s * 974711; n = ((n ^ (n >> 13)) & 0xffffffff) * 1274126177 & 0xffffffff; return (((n ^ (n >> 16)) & 0xffff) / 65535.).astype('f4')
    return ((h(i, j) * (1 - fx) + h(i + 1, j) * fx) * (1 - fy) + (h(i, j + 1) * (1 - fx) + h(i + 1, j + 1) * fx) * fy) * 2 - 1
# ---------- o caminho: desce 13 graus, entra na mata fazendo curva, sai na roça e chega à praia ----------
T13 = math.tan(INC); Y0, Y1, MAR_Y = 60., 76., 135.; ZB = -T13 * (Y0 + Y1) / 2      # do Y0 ao Y1 a ladeira vai deitando; depois é o vale, plano
def AL(Y): Y = np.asarray(Y, 'f8'); d = np.clip(Y - Y0, 0, Y1 - Y0); return -T13 * (np.minimum(Y, Y0) + d - d * d / (2 * (Y1 - Y0)))
def CX(Y): return 9 * sm(22, 52, Y) - 19 * sm(52, 80, Y) - 8 * sm(80, 102, Y) + 12 * sm(102, 134, Y)   # o meio da trilha: reta onde ela está; depois entra na mata pela direita, sai na roça pela esquerda e serpenteia até a praia
def lugar(x, y, h=0, gira=0):
    d = float(CX(y + .5) - CX(y - .5)); q = math.atan(float(AL(y - .5) - AL(y + .5))); return Matrix.Translation((float(CX(y)) + x, y, float(AL(y)))) @ Matrix.Rotation(-math.atan(d), 4, 'Z') @ Matrix.Rotation(-q, 4, 'X') @ Matrix.Translation((0, 0, h)) @ Matrix.Rotation(gira, 4, 'Z')
def prumo(x, y, h=0, gira=0, esc=1.): return Matrix.Translation((float(CX(y)) + x, y, float(AL(y)) + float(barranco(x, y)) + h)) @ Matrix.Rotation(gira, 4, 'Z') @ Matrix.Scale(esc, 4)
def mundo(X, Y, h=0, gira=0, esc=1.): return Matrix.Translation((X, Y, float(AL(Y)) + float(barranco(X - float(CX(Y)), Y)) + h)) @ Matrix.Rotation(gira, 4, 'Z') @ Matrix.Scale(esc, 4)
def zonas(X, Y): wc = 1 - sm(21, 27, Y); wr = sm(64, 72, Y); wm = 1 - wc - wr; fm = sm(-11, -5, X); k = sm(36, 56, Y); return wc + wm * (1 - fm) * (1 - k), wm * fm, wr + wm * (1 - fm) * k   # quanto de chapada, de mata e de roça há em cada lugar (a mata fica à direita)
def costa(X): return 148 - 34 * sm(-20, -85, X) + 3 * np.sin(np.asarray(X) * .05)                     # onde a areia encontra o mar; a ciclovia corre 12 m antes
def barranco(U, Y): return (.75 - .6 * sm(64, 80, Y)) * sm(5.3, 8.6, np.abs(U)) + .22 * sm(5.6, 9, np.abs(U)) * rn(np.asarray(U) * .45 + 50, np.asarray(Y) * .45, 31)
# ---------- o chão pintado: uma função só para a trilha e para o terreno, do começo ao fim ----------
def mixc(a, b, t): a = hexa(a) if isinstance(a, str) else a; b = hexa(b) if isinstance(b, str) else b; return a + (b - a) * np.asarray(t, 'f4')[..., None]
def campos(X, Y):                                                            # roça: canteiros de cores diferentes, com as fileiras do plantio
    a, b = X * .94 - Y * .34, X * .34 + Y * .94; i = np.floor(a / 34); j = np.floor(b / 27 + .5 * (i % 2)); k = ((i * 7 + j * 13) % 5).astype(int); pal = np.stack([hexa(c) for c in ('#6fa83a', '#a7cc55', '#86b84a', '#e3c860', '#a8744a')]); c = pal[k]
    fil = np.where(k % 2 == 0, np.sin(b * 5.2), np.sin(a * 5.2)); c = c * (1 + .13 * fil * (k != 2))[..., None]; da, db = np.abs((a / 34) % 1 - .5), np.abs((b / 27 + .5 * (i % 2)) % 1 - .5); cerca = (np.maximum(da * 34, db * 27) > np.minimum(34, 27) * 0 + 12.6) & (np.maximum(da, db) > .46); return mixc(c, '#4f8a34', cerca * .8)
def terra(X, Y):
    wc, wm, wr = zonas(X, Y); g, m, f = rn(X * .22, Y * .22, 1), rn(X * 1.3, Y * 1.3, 2), rn(X * 7, Y * 7, 3)
    cha = mixc('#c0683a', '#dcae4c', sm(-.15, .45, g * .7 + .5 * m)); cha = mixc(cha, '#8f9648', sm(.30, .55, rn(X * .6, Y * .6, 4)) * .8)                     # terra vermelha, capim dourado e moita
    mt = mixc('#27431f', '#44682a', sm(-.4, .5, m + .5 * g)); mt = mixc(mt, '#8a5f2e', sm(.1, .6, f) * .6)                                          # chão da mata
    c = (cha * wc[..., None] + mt * wm[..., None] + campos(X, Y) * wr[..., None]) * (.93 + .09 * f)[..., None]; return mixc(c, mixc('#ffe6b0', '#f6d596', sm(-.3, .3, m)), sm(-9.5, -8.5, Y - costa(X)))
def pinta(U, Y, fino):
    X = CX(Y) + U; c = terra(X, Y); wc, wm, wr = zonas(X, Y); lado = np.sign(U) * 10
    larg = 5.2 + .32 * rn(Y * .35, lado, 5) + .12 * rn(Y * 2.1, lado + 3, 6) - .5 * wm; d = np.abs(U) - larg + .22 * rn(X * 3, Y * 3, 7); msk = 1 - sm(-.22, .22, d)
    tc = hexa('#c4532a') * wc[..., None] + hexa('#a37247') * wm[..., None] + hexa('#cf9d62') * wr[..., None]; tom = 1 + .11 * rn(X * .5, Y * .5, 8) + .07 * rn(X * 2.3, Y * 2.3, 9) + .05 * rn(X * 11, Y * 11, 10)
    marca = np.exp(-((np.abs(U) - 1.55) / .40) ** 2) * (.6 + .4 * rn(X * .8, Y * 4, 15)); t = tc * (tom * (1 - .13 * marca))[..., None]
    t = mixc(t, hexa('#7fb040') * (.9 + .2 * rn(X * 9, Y * 9, 16))[..., None], wr * np.exp(-(U / .55) ** 2) * sm(-.3, .3, rn(X * 2.2, Y * 2.2, 11)) * .9)               # na roça nasce capim no meio da estrada
    folha = sm(.45, .62, rn(X * 8, Y * 8, 14)) * wm * (.35 + .65 * sm(2., 5., np.abs(U))); t = mixc(t, mixc('#c9a23a', '#b5652a', sm(-.3, .3, rn(X * 3.1, Y * 3.1, 17))), folha * .85)   # folhas caídas na mata
    if fino:
        ped = rn(X * 21, Y * 21, 12); t = mixc(t, t * 1.32 + 14, sm(.62, .74, ped) * .6); t = mixc(t, t * .66, sm(.66, .78, -ped) * .55)                      # pedrinhas claras e escuras
        t = mixc(t, t * .70, (1 - sm(.012, .034, np.abs(rn(X * 2.3, Y * 2.3, 13) + .35 * rn(X * 6, Y * 6, 18)))) * wc * .85)                               # terra seca rachada, na chapada
        t = mixc(t, t * .74, (1 - sm(.016, .034, np.abs(U - .04 - .30 * np.sin(Y * .8 + .9) * sm(-.4, -3., Y)))) * (Y < -.42) * .8)                        # o risco do pneu, atrás dela
    c = mixc(c, c * .72, sm(.0, .5, d) * (1 - sm(.5, 1.3, d)) * .5)                                                                                   # beira da trilha mais escura
    return np.clip(c * (1 - msk)[..., None] + t * msk[..., None], 0, 255)
def tira(y0, y1, passo, porM, nome):                                         # um pedaço da trilha com o seu barranco, 24 m de lado a lado
    W, H = int(24 * porM), int((y1 - y0) * porM); U, Y = np.meshgrid((np.arange(W) + .5) / porM - 12, y1 - (np.arange(H) + .5) / porM); im = Image.fromarray(pinta(U, Y, porM > 90).astype('u1')); us = np.arange(-12, 12.01, .3); ys = np.arange(y0, y1 + passo / 2, passo); v, uv, f = [], [], []; n = len(us)
    for y in ys:
        cx, al = float(CX(y)), float(AL(y)); b = barranco(us, np.full(n, y))
        for i, u in enumerate(us): v.append((cx + u, y, al + float(b[i]) - (.35 if abs(u) > 11.9 else 0))); uv.append(((u + 12) / 24, (y - y0) / (y1 - y0)))
    for j in range(len(ys) - 1): f += [(j * n + i, j * n + i + 1, (j + 1) * n + i + 1, (j + 1) * n + i) for i in range(n - 1)]
    return ob(nome, v, f, matImagem(im, .95, .55, 70), liso=True, uv=uv)
tira(-12, 20, .3, 170 * min(1, ESC * 1.3), 'trilha perto'); tira(20, 72, .3, 60 * min(1, ESC * 1.5), 'trilha mata'); tira(72, MAR_Y, 1., 16, 'estrada da roça')
def terreno():                                                               # tudo o que fica para os lados e lá embaixo, pintado de cima
    x0, x1, y0, y1, k = -330., 330., -40., 200., 3.; W, H = int((x1 - x0) * k), int((y1 - y0) * k); X, Y = np.meshgrid(x0 + (np.arange(W) + .5) / k, y1 - (np.arange(H) + .5) / k); im = Image.fromarray(np.clip(terra(X, Y), 0, 255).astype('u1'))
    xs, ys = np.arange(x0, x1 + .1, 3.), np.arange(y0, y1 + .1, 3.); v, uv, f = [], [], []; n = len(xs)
    for y in ys:
        cx, al = float(CX(y)), float(AL(y)); b = barranco(xs - cx, np.full(n, y)); longe = np.maximum(0, np.abs(xs - cx) - 14)
        for i, x in enumerate(xs): v.append((x, y, al + float(b[i]) - (.6 if abs(x - cx) < 10.5 else 0) + float(altos(x, y, longe[i])))); uv.append(((x - x0) / (x1 - x0), (y - y0) / (y1 - y0)))
    for j in range(len(ys) - 1): f += [(j * n + i, j * n + i + 1, (j + 1) * n + i + 1, (j + 1) * n + i) for i in range(n - 1)]
    return ob('terreno', v, f, matImagem(im, .95, .5, 8), liso=True, uv=uv)
def altos(x, y, longe): return (longe * (.10 * (y < Y0) + .012) + 1.6 * math.sin(x * .05 + y * .031) * min(1, longe / 30) * (1 if y > Y1 else .3) + max(0, abs(x) - 150) * .22) * float(1 - sm(-34, -14, y - costa(x))) - 2.4 * float(sm(-4, 5, y - costa(x)))   # ondulado suave, e os morros que fecham o vale
terreno()
# ---------- a bicicleta (aro 20), peça por peça; as medidas de selim, pedais e punhos são as do ciclista.py ----------
def G(x, y, z): return Vector((x, -z, y))                                    # do jeito do jogo (frente = -z, y para cima) para o daqui
def tubos(listas, r, m, lugar_=None):                                        # várias varetas num desenho só
    c = bpy.data.curves.new('c', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = r; c.bevel_resolution = 2; c.use_fill_caps = True
    for pts in listas: s = c.splines.new('POLY'); s.points.add(len(pts) - 1); [setattr(s.points[i], 'co', (*p, 1)) for i, p in enumerate(pts)]
    o = bpy.data.objects.new('t', c); col.objects.link(o); c.materials.append(m)
    if lugar_ is not None: o.matrix_world = lugar_
    return o
def bola(c, r, m, lugar_=None, esc=(1, 1, 1), sub=3):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=sub, radius=r); o = bpy.context.object; o.data.polygons.foreach_set('use_smooth', [True] * len(o.data.polygons)); o.data.materials.append(m); o.matrix_world = (lugar_ or Matrix()) @ Matrix.Translation(c) @ Matrix.Diagonal((*esc, 1)); return o
def bicicleta(L):
    QUADRO, GARFO, BORR, ARO, PRETO_, PUNHO_ = mat('#7a3cf0', .28, .04, 3, 0, 40, 1.), mat('#fff6e6', .3, .02, 3, 0, 40, 1.), mat('#26272c', .85, .12, 30, .5, 160), mat('#d9dee6', .25, .02, 3, 0, 40, .3, 1.), mat('#1d1e23', .45, .05), mat('#ff3f78', .6, .08, 40, .4, 300)
    PRATA_, LIMA_ = mat('#cfd5de', .22, .02, 3, 0, 40, .2, 1.), mat('#b8f02e', .4, .04, 3, 0, 40, .6); RR, RP = .232, .034
    for ey in (-.40, .47):                                                   # rodas: pneu de cravos, aro, cubo e 24 raios
        W = L @ Matrix.Translation((0, ey, RR + RP)); n, k = 120, 18; v, f = [], []
        for i in range(n):
            a = i * TAU / n
            for j in range(k): b = j * TAU / k; cravo = .0055 * (math.cos(b) > .25) * ((i // 2 + (abs(math.sin(b)) > .45)) % 2); r = RP + cravo; v.append((math.sin(b) * r * .86, math.cos(a) * (RR + math.cos(b) * r), math.sin(a) * (RR + math.cos(b) * r)))
        f = [(i * k + j, i * k + (j + 1) % k, ((i + 1) % n) * k + (j + 1) % k, ((i + 1) % n) * k + j) for i in range(n) for j in range(k)]; ob('pneu', v, f, BORR, W, liso=True)
        E = W @ Matrix.Rotation(math.pi / 2, 4, 'Y'); torno([(.186, -.016), (.207, -.019), (.212, -.012), (.203, 0), (.212, .012), (.207, .019), (.186, .016), (.182, 0), (.186, -.016)], ARO, E, 72); torno([(0, -.052), (.012, -.052), (.012, -.040), (.030, -.036), (.030, -.030), (.017, -.026), (.017, .026), (.030, .030), (.030, .036), (.012, .040), (.012, .052), (0, .052)], PRATA_, E, 24)
        tubos([[(s * .033, math.cos(a) * .028, math.sin(a) * .028), (s * .004, math.cos(a + s * .55) * .186, math.sin(a + s * .55) * .186)] for q in range(24) for a, s in ((q * TAU / 24, 1 if q % 2 else -1),)], .0024, PRATA_, W)
    P_ = lambda *q: G(*q); A_r, A_f, BB, ST, HT1, HT0 = (0, .266, .40), (0, .266, -.47), (0, .258, .03), (0, .60, .150), (0, .705, -.300), (0, .590, -.338)
    for a, b, r in ((BB, ST, .018), ((0, .575, .14), HT1, .019), (HT0, BB, .022), (HT0, HT1, .026)): tubo([P_(*a), P_(*b)], r, QUADRO, L)       # quadro
    for s in (-1, 1): tubo([P_(s * .022, .258, .04), P_(s * .058, .266, .40)], .011, QUADRO, L); tubo([P_(s * .014, .585, .148), P_(s * .058, .266, .40)], .0095, QUADRO, L)   # garfo de trás
    tubo([P_(-.062, .565, -.345), P_(.062, .565, -.345)], .020, GARFO, L); [tubo([P_(s * .060, .575, -.342), P_(s * .060, .40, -.415), P_(s * .058, .266, -.47)], .017, GARFO, L, r1=.013) for s in (-1, 1)]; tubo([P_(0, .565, -.345), P_(0, .60, -.334)], .020, GARFO, L)   # garfo da frente
    tubo([P_(0, .60, .150), P_(0, .685, .178)], .013, PRATA_, L); v, f = [], []                                                                  # canote e selim
    for i in range(25):
        t = i / 24; z = .30 - .26 * t; w = .072 * (1 - t) ** .6 + .018
        for j in range(12): b = j * TAU / 12; v.append(P_(math.cos(b) * w, .700 + max(-.016, math.sin(b) * .020) + .012 * (1 - t) ** 2, z + (.018 if i == 0 else -.012 if i == 24 else 0) * (1 - abs(math.cos(b)) * .6)))
    ob('selim', v, [(i * 12 + j, i * 12 + (j + 1) % 12, (i + 1) * 12 + (j + 1) % 12, (i + 1) * 12 + j) for i in range(24) for j in range(12)] + [tuple(range(11, -1, -1)), tuple(range(24 * 12, 25 * 12))], PRETO_, L, liso=True)
    torno([(0, -.004), (.026, -.004), (.026, .004), (0, .004)], mat('#ff2a2a', .2, .02, 3, 0, 40, 1., 0, None, .5), L @ Matrix.Translation(P_(0, .655, .185)) @ Matrix.Rotation(math.pi / 2 + .25, 4, 'X'), 20)   # olho de gato
    tubo([P_(0, .705, -.300), P_(0, .745, -.288), P_(0, .790, -.312)], .017, PRETO_, L); tubo([P_(-.285, .815, -.30), P_(-.16, .812, -.305), P_(-.05, .790, -.314), P_(.05, .790, -.314), P_(.16, .812, -.305), P_(.285, .815, -.30)], .0115, PRATA_, L)   # mesa e guidão
    for s in (-1, 1):
        tubo([P_(s * .180, .815, -.301), P_(s * .292, .815, -.30)], .0175, PUNHO_, L); torno([(0, 0), (.024, 0), (.024, .008), (0, .008)], PRETO_, L @ Matrix.Translation(P_(s * .292, .815, -.30)) @ Matrix.Rotation(s * math.pi / 2, 4, 'Y'), 16)
        tubo([P_(s * .170, .812, -.318), P_(s * .215, .800, -.352), P_(s * .275, .796, -.350)], .0055, PRETO_, L); tubo([P_(s * .150, .810, -.316), P_(s * .10, .74, -.345), P_(s * .035, .66, -.335)], .0035, PRETO_, L)       # manete e cabo de freio
        x, z = s * .072, (.03 - .125 if s > 0 else .03 + .125); tubo([P_(s * .050, .258, .03), P_(x, .258, .03), P_(x, .258, z)], .011, PRETO_, L); tubo([P_(x, .258, z), P_(s * .175, .258, z)], .007, PRATA_, L)                  # pedivela
        bloco(s * .125 - .048, s * .125 + .048, -z - .040, -z + .040, .246, .266, LIMA_, L, .006)                                               # pedal
    tubo([P_(-.045, .258, .03), P_(.050, .258, .03)], .024, QUADRO, L); E = L @ Matrix.Translation(P_(.047, .258, .03)) @ Matrix.Rotation(math.pi / 2, 4, 'Y')
    torno([(.030, -.002), (.078, -.002), (.078, .002), (.030, .002), (.030, -.002)], PRATA_, E, 44); torno([(.012, -.004), (.034, -.004), (.034, .004), (.012, .004)], PRATA_, L @ Matrix.Translation(P_(.047, .266, .40)) @ Matrix.Rotation(math.pi / 2, 4, 'Y'), 20)   # coroa e catraca
    tubos([[P_(.047, .258 + .078, .03), P_(.047, .266 + .034, .40)], [P_(.047, .258 - .078, .03), P_(.047, .266 - .034, .40)]], .0045, PRETO_, L)   # corrente
    v = []                                                                                                                                       # para-lama curto atrás, cor de limão
    for i in range(15): a = math.radians(38 + i * 6.5); [v.append(P_(x, .266 + math.sin(a) * (RR + RP + .022 - abs(x) * .25), .40 + math.cos(a) * (RR + RP + .022 - abs(x) * .25))) for x in (-.034, -.017, 0, .017, .034)]
    o = ob('paralama', v, [(i * 5 + j, i * 5 + j + 1, (i + 1) * 5 + j + 1, (i + 1) * 5 + j) for i in range(14) for j in range(4)], LIMA_, L, liso=True); s = o.modifiers.new('s', 'SOLIDIFY'); s.thickness = .005; tubos([[P_(sx * .034, .266 + math.sin(1.05) * .288, .40 + math.cos(1.05) * .288), P_(sx * .058, .266, .40)] for sx in (-1, 1)], .003, PRATA_, L)
ELA = lugar(0, 0) @ Matrix.Rotation(math.radians(-17), 4, 'Z') @ Matrix.Rotation(math.radians(5), 4, 'Y')
escultura('ciclista', ELA); bicicleta(ELA)
# ---------- pedras, capim e bichos pequenos: formas que se repetem ----------
def pedra(L, r, cor, seed, esc=(1, 1, .78), p=9, m=None):                    # bloco de arenito: uma bola cortada por planos, com as quinas gastas
    q = np.random.default_rng(seed); pl = q.normal(size=(15, 3)); pl /= np.linalg.norm(pl, axis=1)[:, None]; h = q.uniform(.62, 1., 15); bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=4, radius=1); o = bpy.context.object; me = o.data; v = np.zeros(len(me.vertices) * 3, 'f4'); me.vertices.foreach_get('co', v); v = v.reshape(-1, 3)
    d = np.maximum(v @ pl.T, 1e-3) / h; v = v * ((d ** p).sum(1) ** (-1 / p))[:, None] * r * np.array(esc); me.vertices.foreach_set('co', v.ravel()); me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); me.materials.append(m or mat(cor, .9, .22, 2.5, .7, 14)); o.matrix_world = L; return o
def capim(lugares, cor, cor2, alt=.55, n=16, larg=.035, abre=.9):            # tufos: cada folha é uma tirinha dobrada
    v, f = [], []
    for (L, t) in lugares:
        for _ in range(n):
            a = rng.random() * TAU; ab = abre * (.15 + rng.random()); c = alt * t * (.6 + .7 * rng.random()); w = larg * t * (.7 + .6 * rng.random()); la = Vector((-math.sin(a), math.cos(a), 0)); k = len(v)
            for i in range(4): u = i / 3; p = Vector((math.cos(a) * ab * c * u * u, math.sin(a) * ab * c * u * u, c * u * (1 - .25 * ab * u))); ww = w * (1 - u * .85); v += [L @ (p - la * ww), L @ (p + la * ww)]
            f += [(k + 2 * i, k + 2 * i + 1, k + 2 * i + 3, k + 2 * i + 2) for i in range(3)]
    return ob('capim', v, f, matFolha(cor, cor2, .6, .3))
FOLHA1, FOLHA2, FOLHA3, IPE = matFolha('#3f8f2c', '#a4cc3e'), matFolha('#256b2c', '#5fa436'), matFolha('#1f5a2a', '#3f8a34'), matFolha('#ffc414', '#ffe45a'); CASCA, CASCA2 = mat('#8a6a4c', .9, .3, 9, .8, 25), mat('#5d4634', .9, .3, 7, .9, 18)
def arvore(L, alt, m, n, tam=.16, copa=1.6, tronco=.17, casca=None, escuro='#2f6b28', raiz=0, galhos=6):
    casca = casca or CASCA; p = [Vector((0, 0, -.8)), Vector((.05 * alt / 4, .02, alt * .3)), Vector((-.05 * alt / 4, .06, alt * .62))]; tubo(p, tronco, casca, L, r1=tronco * .62); cs = []
    for i in range(raiz):                                                    # raízes em tábua, como nas árvores grandes da mata
        a = i * TAU / raiz + rng.random() * .5; d = Vector((math.cos(a), math.sin(a), 0)); e = tronco * (2.6 + rng.random() * 1.4); ob('raiz', [d * tronco * .5, d * e - Vector((0, 0, .15)), d * tronco * .55 + Vector((0, 0, tronco * (3.2 + rng.random() * 1.6)))], [(0, 1, 2)], casca, L).modifiers.new('s', 'SOLIDIFY').thickness = tronco * .30
    for i in range(galhos): a = i * TAU / galhos + rng.random(); r = copa * (.55 + .25 * rng.random()); e = Vector((math.cos(a) * r, math.sin(a) * r, alt * (.86 + .16 * rng.random()))); tubo([p[2], p[2].lerp(e, .5) + Vector((0, 0, .15 * alt / 4)), e], tronco * .45, casca, L, r1=tronco * .18); cs.append((tuple(e + Vector((0, 0, .25))), copa * (.48 + .16 * rng.random())))
    cs.append(((0, 0, alt * 1.12), copa * .66)); o = folhas('copa', cs, tam, m, n); o.matrix_world = L
    for c, r in cs: bola(c, r * .80, mat(escuro, .9, .2), L, (1, 1, .8))
    return p[2], cs
def passaro(L, corpo, asa, peito, bico, t=1., abre=.5):                      # arara ou tucano, simples: corpo, peito, cabeça, bico, asas e rabo
    M = L @ Matrix.Scale(t, 4); bola((0, 0, 0), .11, corpo, M, (.8, 1.7, .8)); bola((0, .05, -.03), .09, peito, M, (.75, 1.4, .7)); bola((0, .20, .06), .075, corpo, M); tubo([(0, .25, .07), (0, .33, .06), (0, .37, .01)], .034, bico, M, r1=.012); tubo([(0, -.15, -.01), (0, -.50, -.06)], .03, asa, M, r1=.012)
    for s in (-1, 1): bola((s * .035, .245, .085), .017, mat('#fff8ec', .3), M); bola((s * .043, .252, .087), .009, mat('#15161a', .2), M); ob('asa', [(s * .05, .10, .04), (s * .50, .02, .04 + abre * .34), (s * .56, -.16, .02 + abre * .30), (s * .30, -.20, .03 + abre * .1), (s * .05, -.14, .02)], [(0, 1, 2, 3, 4)], asa, M).modifiers.new('s', 'SOLIDIFY').thickness = .012 * t
# ---------- a chapada: paredão de arenito vermelho à direita, buritis, cupinzeiros e capim dourado ----------
def paredao():
    ys = np.arange(4, 31.01, .4); ts = np.linspace(0, 1, 46); v, f = [], []; n = len(ts)
    for y in ys:
        topo = (12.5 + 2.4 * float(rn(y * .11, 3.3, 41))) * float(1 - sm(21, 30, y)) ** .8 + .2; cx, al = float(CX(y)), float(AL(y)); col_ = 1.5 * float(rn(y * .20, 7.7, 42)) + .55 * float(rn(y * .7, 1.1, 43))
        for t in ts:
            z = topo * t; deg = .55 * math.floor(z / 2.7) + .55 * float(sm(.80, 1., (z / 2.7) % 1)); x = 6.9 + col_ * (1 - .5 * t) + deg + .30 * float(rn(y * 1.3, z * 1.3, 44)) + .12 * float(rn(y * 4, z * 4, 45)) + (1 - min(1, t * 6)) ** 2 * -1.2; v.append((cx + x, y, al + z - .4))
        v.append((cx + 60, y, al + topo + 2.5))
    n += 1; f = [(j * n + i, j * n + i + 1, (j + 1) * n + i + 1, (j + 1) * n + i) for j in range(len(ys) - 1) for i in range(n - 1)]
    m = bpy.data.materials.new('arenito'); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = .92; g = nt.nodes.new('ShaderNodeNewGeometry'); sp = nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(g.outputs['Position'], sp.inputs[0])
    no = nt.nodes.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value = .16; no.inputs['Detail'].default_value = 3; nt.links.new(g.outputs['Position'], no.inputs[0]); so = nt.nodes.new('ShaderNodeMath'); so.operation = 'MULTIPLY_ADD'; so.inputs[1].default_value = 2.2; nt.links.new(no.outputs[0], so.inputs[0]); nt.links.new(sp.outputs[2], so.inputs[2])
    fr = nt.nodes.new('ShaderNodeMath'); fr.operation = 'MULTIPLY'; fr.inputs[1].default_value = .185; nt.links.new(so.outputs[0], fr.inputs[0]); fa = nt.nodes.new('ShaderNodeMath'); fa.operation = 'FRACT'; nt.links.new(fr.outputs[0], fa.inputs[0]); cr = nt.nodes.new('ShaderNodeValToRGB'); e = cr.color_ramp.elements; e[0].color = (*lin('#c24e2c'), 1); e[1].color = (*lin('#b8432a'), 1)
    for pos, c in ((.16, '#d9643a'), (.30, '#e8935c'), (.38, '#f1c08e'), (.44, '#cf5a33'), (.62, '#a93c27'), (.74, '#dd7a45'), (.86, '#e9a878')): q = e.new(pos); q.color = (*lin(c), 1)
    n2 = nt.nodes.new('ShaderNodeTexNoise'); n2.inputs['Scale'].default_value = 1.1; n2.inputs['Detail'].default_value = 5; nt.links.new(g.outputs['Position'], n2.inputs[0]); mr = nt.nodes.new('ShaderNodeMapRange'); mr.inputs[1].default_value = .3; mr.inputs[2].default_value = .7; mr.inputs[3].default_value = .78; mr.inputs[4].default_value = 1.12; nt.links.new(n2.outputs[0], mr.inputs[0]); x = nt.nodes.new('ShaderNodeVectorMath'); x.operation = 'SCALE'; nt.links.new(cr.outputs[0], x.inputs[0]); nt.links.new(mr.outputs[0], x.inputs['Scale']); nt.links.new(fa.outputs[0], cr.inputs[0]); nt.links.new(x.outputs[0], b.inputs['Base Color'])
    n3 = nt.nodes.new('ShaderNodeTexNoise'); n3.inputs['Scale'].default_value = 5; n3.inputs['Detail'].default_value = 6; mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1, 1, 5); nt.links.new(g.outputs['Position'], mp.inputs[0]); nt.links.new(mp.outputs[0], n3.inputs[0]); bu = nt.nodes.new('ShaderNodeBump'); bu.inputs['Strength'].default_value = .8; bu.inputs['Distance'].default_value = .12; nt.links.new(n3.outputs[0], bu.inputs['Height']); nt.links.new(bu.outputs[0], b.inputs['Normal'])
    ob('paredão', v, f, m, liso=True); return m
ARENITO = paredao()
for i, (x, y, r, s) in enumerate(((6.5, 11.5, .55, 1), (6.3, 14.2, .8, 2), (6.2, 17.6, .4, 3), (6.6, 21.5, .7, 4), (6.2, 24.2, .35, 5), (-6.3, 11.2, .5, 8), (-7.3, 13.4, .85, 9), (-6.4, 17.5, .45, 10), (-8.4, 21.5, 1.1, 11), (-10.5, 16.5, .9, 13), (-12.5, 24, 1.3, 14))): pedra(prumo(x, y, r * .25, s * 1.7), r, '', 20 + s, m=ARENITO)
def cupinzeiro(L, alt=1.18, base=.37):                                       # o "cone": 1,2 m de altura
    v = []; n, k = 28, 22; ph = rng.random() * 9
    for j in range(k + 1):
        t = j / k
        for i in range(n): a = i * TAU / n; r = base * (1 - t) ** .62 * (1 + .16 * math.sin(a * 3 + ph + t * 5) + .10 * math.sin(a * 7 - t * 11 + ph * 2)) + .035 * (1 - t); v.append((math.cos(a) * r + .05 * math.sin(t * 4 + ph), math.sin(a) * r, alt * t ** .92))
    ob('cupinzeiro', v, [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(k) for i in range(n)], mat('#9c4f2c', .95, .25, 5, .9, 22), L, liso=True)
tufos = []
def cone(x, y): L = lugar(x, y, 0, rng.random() * 6); cupinzeiro(L); tufos.extend([(lugar(x + math.cos(a) * .42, y + math.sin(a) * .42), .6) for a in (.5, 2.4, 4.4)])
def pedras(x, y):                                                            # o "cubo": pedras empilhadas, 1,4 m de largura e 1,2 m de altura
    L = lugar(x, y); P1, P2 = mat('#d9a273', .9, .2, 2.5, .7, 14), mat('#c98458', .9, .2, 2.5, .7, 14)
    pedra(L @ Matrix.Translation((-.33, 0, .30)) @ Matrix.Rotation(.4, 4, 'Z'), .40, '', 51, (.92, .95, .78), m=P1); pedra(L @ Matrix.Translation((.34, .03, .27)) @ Matrix.Rotation(1.9, 4, 'Z'), .39, '', 52, (.92, 1., .72), m=P2); pedra(L @ Matrix.Translation((.02, .0, .74)) @ Matrix.Rotation(2.9, 4, 'Z'), .38, '', 53, (1.05, .95, .62), m=P2); pedra(L @ Matrix.Translation((-.08, -.02, 1.05)) @ Matrix.Rotation(.9, 4, 'Z'), .22, '', 54, (1., 1., .72), m=P1)
    pedra(L @ Matrix.Translation((-.60, -.30, .07)), .11, '', 55, m=P2); pedra(L @ Matrix.Translation((.55, -.33, .06)), .10, '', 56, m=P1); tufos.extend([(lugar(x - .62, y + .2), .7), (lugar(x + .66, y + .12), .6)])
def rampa(x, y):                                                             # monte de terra batida com tábuas por cima: 2,6 m por 3 m, borda a 0,9 m
    L = lugar(x, y); W, C, A = 1.3, 3., .9; n = 14; g = lambda t: A * (t * .75 + .25 * t * t); m1, m2, TER = mat('#e9b56c', .55, .20, 5, .2, 24), mat('#dba155', .55, .20, 5, .2, 24), mat('#a8552d', .95, .22, 4, .8, 20)
    for k in range(5):
        x0 = -W + k * 2 * W / 5; v = []
        for i in range(n + 1): t = i / n; v += [(x0 + .012, -C / 2 + C * t, g(t)), (x0 + 2 * W / 5 - .012, -C / 2 + C * t, g(t)), (x0 + .012, -C / 2 + C * t, g(t) + .035), (x0 + 2 * W / 5 - .012, -C / 2 + C * t, g(t) + .035)]
        ob('tabua', v, [q for i in range(n) for q in ((4 * i + 2, 4 * i + 3, 4 * i + 7, 4 * i + 6), (4 * i, 4 * i + 4, 4 * i + 5, 4 * i + 1), (4 * i, 4 * i + 2, 4 * i + 6, 4 * i + 4), (4 * i + 1, 4 * i + 5, 4 * i + 7, 4 * i + 3))] + [(0, 1, 3, 2), (4 * n, 4 * n + 2, 4 * n + 3, 4 * n + 1)], m1 if k % 2 else m2, L)
    v, f = [], []                                                            # o monte: desce para os lados e para a frente
    for i in range(n + 1):
        t = i / n; y_ = -C / 2 + C * t
        for s in (-1, 1): v += [(s * (W - .03), y_, g(t) - .01), (s * (W + .25 + .5 * g(t) + .08 * math.sin(i * 1.7 + s)), y_, -.05)]
    for i in range(n): f += [(4 * i, 4 * i + 1, 4 * i + 5, 4 * i + 4), (4 * i + 3, 4 * i + 2, 4 * i + 6, 4 * i + 7)]
    k = len(v); v += [(-W + .03, C / 2, A - .01), (W - .03, C / 2, A - .01), (W + .7, C / 2 + .1, -.05), (-W - .7, C / 2 + .1, -.05), (-W * .9, C / 2 + .75, -.05), (W * .9, C / 2 + .75, -.05)]; f += [(k, k + 3, k + 4, k + 5, k + 2, k + 1)]; ob('monte', v, f, TER, L, liso=True)
    for kk in range(3): t = .16 + kk * .27; y0 = -C / 2 + C * t; h = lambda yy: g((yy + C / 2) / C) + .042; q = [(-.62, y0), (0, y0 + .42), (.62, y0), (.62, y0 + .24), (0, y0 + .66), (-.62, y0 + .24)]; ob('seta', [(a, b, h(b)) for a, b in q], [(0, 1, 4, 5), (1, 2, 3, 4)], mat('#ff4f86', .5, .05), L)
def buriti(x, y, alt, gira=0):                                               # palmeira de leque, a cara da vereda
    L = prumo(x, y, 0, gira); p = [Vector((.35 * math.sin(t * 2.2) * t, 0, alt * t - .6 * (1 - t))) for t in np.linspace(0, 1, 12)]; tubo(p, .19, mat('#9c8e7c', .9, .25, 4, .9, 9), L, r1=.14); top = p[-1]; v, f, pec = [], [], []
    for i in range(17):
        a = i * TAU / 17 + rng.random() * .3; sobe = rng.uniform(-.75, .95) if i < 13 else rng.uniform(-1.3, -1.0); comp = 1.5 + rng.random() * .4; d = Vector((math.cos(a) * math.cos(sobe), math.sin(a) * math.cos(sobe), math.sin(sobe))); c = top + d * comp; pec.append([top, top + d * comp * .5 + Vector((0, 0, .12)), c]); la = Vector((-math.sin(a), math.cos(a), 0)); up = d.cross(la); k = len(v); v.append(c); R_ = 1.25 + rng.random() * .3; m_ = 22
        for j in range(m_ + 1): b = (j / m_ - .5) * 4.6; q = c + (d * math.cos(b) + la * math.sin(b)) * R_ * (.78 + .22 * (j % 2)) + up * (.10 * (j % 2) - .16 * (1 - math.cos(b))) * R_ - Vector((0, 0, .30 * R_ * (.3 + abs(b) / 2.3) ** 2)); v.append(q)
        f += [(k, k + j + 1, k + j + 2) for j in range(m_)]
    ob('leque', v, f, matFolha('#3f8a2e', '#86bb3c', .5, .3), L); tubos(pec, .035, mat('#7f9a3a', .7, .1), L)
    for i in range(34): a, b = rng.random() * TAU, rng.random(); bola(top + Vector((math.cos(a) * .16 * b + .32, math.sin(a) * .16 * b, -.5 - b * .9)), .075, mat('#a8402a', .35, .15, 20), L, sub=2)
    tubo([top, top + Vector((.3, 0, -.3)), top + Vector((.32, 0, -1.3))], .03, mat('#7f9a3a', .7, .1), L)
def mandacaru(x, y, t=1.):
    L = prumo(x, y, 0, rng.random() * 6, t); V_ = mat('#4f8f4a', .6, .15, 30, .6, 60); tubo([(0, 0, -.2), (0, 0, 2.6)], .17, V_, L, r1=.15); bola((0, 0, 2.62), .15, V_, L)
    for a, h0, r, h1 in ((0, 1.0, .55, 1.3), (2.4, 1.35, .5, .95), (4.3, .7, .5, .9)): c, s = math.cos(a), math.sin(a); tubo([(0, 0, h0), (c * r * .8, s * r * .8, h0 + .05), (c * r, s * r, h0 + .45), (c * r, s * r, h0 + h1)], .125, V_, L, r1=.11); bola((c * r, s * r, h0 + h1 + .02), .11, V_, L); bola((c * r, s * r, h0 + h1 + .14), .06, mat('#ff6fa3', .5), L)
    bola((0, 0, 2.80), .07, mat('#fff3dc', .5), L)
cone(-2.15, 4.6); cone(-3.35, 5.1); pedras(2.75, 8.4); rampa(-1.9, 13.2); cone(3.9, 13.6); pedras(3.35, 18.8)
buriti(6.6, 16.2, 10.4, .4); buriti(-7.4, 20.5, 9.4, 4.); mandacaru(-6.8, 15.4); mandacaru(-9.6, 22.5, .85); mandacaru(-12.2, 14.5, .7)
arvore(prumo(-8.8, 18.2), 2.9, IPE, 1500, .11, 1.25, .10, CASCA2, '#e0a010')                                                               # árvore torta do cerrado, florida
for _ in range(170):
    s = rng.choice((-1, 1)); y = rng.uniform(8, 25); x = s * rng.uniform(5.5, 16)
    if s > 0 and x > 6.6: continue
    tufos.append((prumo(x, y, 0, rng.random() * 6), .7 + rng.random() * .8))
capim(tufos, '#e9c452', '#f6e08a')
# estrelas que se pegam, bola de lama no ar, bandeirinhas da trilha e duas araras
lugarRua = lugar; pega('estrela', 'bandeiras'); estrela(.55, 6.6, .75); estrela(-1.9, 17.0, 1.75); estrela(.3, 11., .75)
LAMA = mat('#4f2f1b', .30, .25, 9, .6, 30, .6); BL = lugar(1.25, .8, 1.30); pedra(BL, .17, '', 91, (1.15, 1, .95), 3, LAMA)
for i in range(6): bola((-.22 - .13 * i + rng.uniform(-.04, .04), rng.uniform(-.1, .1), -.015 * i - .012 * i * i + rng.uniform(-.05, .05)), (.062 - .008 * i) * rng.uniform(.8, 1.1), LAMA, BL, (1.6, 1, 1), 2)             # os pingos que a bola vai largando
def poca(x, y, r, seed):                                                     # poça de lama: a borda molhada e o espelho d'água barrenta
    q = np.random.default_rng(seed); f1, f2 = q.random() * 6, q.random() * 6; c = [(math.cos(a) * r * (1 + .22 * math.sin(a * 2 + f1) + .12 * math.sin(a * 5 + f2)), math.sin(a) * r * .8 * (1 + .22 * math.sin(a * 2 + f1) + .12 * math.sin(a * 5 + f2))) for a in np.linspace(0, TAU, 40, endpoint=False)]
    ob('beira da poça', [(a * 1.3, b * 1.3, .006) for a, b in c], [tuple(range(40))], mat('#8a3a20', .6, .12, 6), lugar(x, y)); ob('poça', [(a, b, .012) for a, b in c], [tuple(range(40))], mat('#7a4c2a', .32, .2, 5, 0, 40, 1.), lugar(x, y))
poca(-1.25, -.7, .27, 1); poca(1.75, 3.6, .40, 3); poca(-2.9, 8.2, .6, 4)
PEDRINHA = mat('#dba77a', .9, .2, 2.5, .7, 14)
for i in range(22):
    x, y = rng.uniform(-2.6, 2.6), rng.uniform(-2.8, 6.5)
    if abs(x) > .35: r = rng.uniform(.03, .075); pedra(lugar(x, y, r * .45, rng.random() * 6), r, '', 100 + i, m=PEDRINHA)
BRANCO = mat('#fff6e6', .7, .05); CB = [mat(c, .8, .04) for c in ('#ff4f86', '#ffd23f', '#23b8b0', '#ff7a2f', '#7a5be0', '#7ccf3a', '#fff6e6', '#3a8dff')]; grupos = {}
bandeiras(prumo(-7.4, 20.5).translation + Vector((0, 0, 8.6)), prumo(6.6, 16.2).translation + Vector((0, 0, 9.4)), 1.1)
for i, (v, f) in grupos.items(): ob('bandeirinhas', v, f, CB[i])
passaro(prumo(-4.6, 17, 5.0, 2.6) @ Matrix.Rotation(-.3, 4, 'Y'), mat('#e2262e', .5, .1), mat('#2a6fe0', .5, .1), mat('#ffd23f', .5), mat('#f4ead8', .4), 2.0, .9)
passaro(prumo(-8.5, 26, 6.6, 2.2) @ Matrix.Rotation(.25, 4, 'Y'), mat('#2a8ff0', .5, .1), mat('#2377e6', .5, .1), mat('#ffc61e', .5), mat('#2a2a2e', .4), 1.9, .3)
# ---------- a mata: árvores grandes à direita, portal de cipó, tronco caído, samambaias e um tucano ----------
VERDE_ = mat('#1c4a24', .95, .2, .3)
for x, y, alt, cp, m_, nf in ((7.2, 29.5, 13.5, 4.2, FOLHA2, 4200), (8.2, 36, 15, 4.6, FOLHA3, 3800), (7.0, 43, 13, 4.2, FOLHA1, 3200), (8.4, 50, 15.5, 4.8, FOLHA2, 2800), (7.4, 58, 13, 4.2, FOLHA3, 2400), (14.5, 33, 16, 5, FOLHA3, 2800), (15, 42, 17, 5.2, FOLHA2, 2400), (16, 51, 16, 5, FOLHA1, 2000), (13.5, 62, 14, 4.6, FOLHA2, 1800), (7.5, 66, 14, 4.6, FOLHA2, 2000), (12, 72, 13, 4.4, FOLHA3, 1600)):
    topo, cs = arvore(prumo(x, y, 0, rng.random() * 6), alt, m_, nf, .30 * cp / 4.2, cp, .055 * alt * .8, CASCA2, '#1f4f25', 5, 7); L = prumo(x, y)
    tubos([[L @ Vector((c[0] * q, c[1] * q, c[2] - r * .5)), L @ Vector((c[0] * q + .2, c[1] * q, c[2] - r * .5 - 2.5 - 4 * rng.random()))] for c, r in cs[:5] for q in (.55, .9)], .028, mat('#4c5a2a', .9, .2), None)   # cipós pendurados
for _ in range(60): Y = rng.uniform(34, 80); X = rng.uniform(float(CX(Y)) + 20, 80); bola((0, 0, 0), rng.uniform(4, 7), VERDE_, mundo(X, Y, rng.uniform(6, 12)), (1, 1, .85), 2)          # o fundo escuro da mata
def samambaia(lugares, cor, cor2, comp=1.1, n=9):                            # folhas compridas com folhinhas dos dois lados
    v, f = [], []
    for L, t in lugares:
        for i in range(n):
            a = i * TAU / n + rng.random() * .5; d = Vector((math.cos(a), math.sin(a), 0)); la = Vector((-math.sin(a), math.cos(a), 0)); c = comp * t * (.7 + .5 * rng.random()); cai = .5 + .5 * rng.random()
            for j in range(11):
                u = j / 10; p = d * c * u + Vector((0, 0, c * (.75 * u - cai * u * u))); w = c * .26 * math.sin(math.pi * min(1, u * .9 + .08)) ** .8; k = len(v)
                for s in (-1, 1): v += [L @ p, L @ (p + d * c * .085), L @ (p + la * s * w + d * c * .10 - Vector((0, 0, w * .35)))]
                f += [(k, k + 1, k + 2), (k + 3, k + 5, k + 4)]
    return ob('samambaia', v, f, matFolha(cor, cor2, .5, .35))
XAX = ((6.0, 27.6), (-6.2, 31.2), (5.9, 39.5), (-6.4, 45)); sam = [(prumo(s * rng.uniform(5.3, 9.5), y, .05, rng.random() * 6), .8 + rng.random() * .9) for y in np.arange(27.5, 66, .8) for s in (-1, 1)] + [(prumo(x, y, 2.6, 0), 1.9) for x, y in XAX]
samambaia(sam, '#2f8a34', '#7fc43a'); [tubo([(0, 0, -.3), (.08, 0, 1.4), (0, 0, 2.6)], .13, mat('#4a3a2c', .95, .3, 12, .9, 30), prumo(x, y), r1=.10) for x, y in XAX]
capim([(prumo(s * rng.uniform(5.2, 8), rng.uniform(27.5, 66), 0, rng.random() * 6), 1.) for s in (-1, 1) for _ in range(40)], '#3f8f2c', '#8fc43a', .5, 12, .05, 1.1)
def portal(y):                                                               # o "galho": cipó de uma árvore à outra, com fios pendurados; passa quem agacha (vão de 1,02 m)
    a, b = prumo(-6.3, y).translation + Vector((0, 0, 3.9)), prumo(7.2, y + 3.7).translation + Vector((0, 0, 3.9)); pedra(prumo(-6.5, y, 1.7), .66, '', 61, (1, 1.1, 3.6), m=ARENITO); pedra(prumo(-6.0, y + .9, .3), .7, '', 62, m=ARENITO); capim([(prumo(-6.5, y, 3.9), 1.3)], '#b5462a', '#6fb53a', .5, 14, .06, 1.2); CIPO, FL = mat('#5a4a2c', .9, .25, 8, .8, 30), matFolha('#3c9a34', '#9fd43e', .5, .35); p = corda(a, b, .45, 40); tubo(p, .10, CIPO); tubo([q + Vector((0, .07 * math.sin(i * .9), .13 * math.cos(i * .9))) for i, q in enumerate(p)], .045, CIPO); v, f, fios, flores = [], [], [], []
    for i in range(19):
        t = (i + .5) / 19; c = a.lerp(b, t) - Vector((0, 0, .45 * 4 * t * (1 - t))); chao_ = float(AL(c.y)); fim = chao_ + 1.02 + (0 if i % 3 == 1 else rng.uniform(.7, 2.2)) + .04; pts = [c + Vector((.06 * math.sin(k * 1.3 + i), .05 * math.cos(k * 1.7 + i), -(c.z - fim) * k / 9)) for k in range(10)]; fios.append(pts)
        for k in range(1, 10):
            for s in (-1, 1)[:1 + (k + i) % 2]: q = pts[k].lerp(pts[k - 1], rng.random()); w = .22 + .12 * rng.random(); a_ = rng.random() * TAU; d = Vector((s * math.cos(a_), s * math.sin(a_) * .6, -.55)).normalized(); la = d.cross(Vector((0, 0, 1))).normalized(); n0 = len(v); v += [q, q + d * w * .5 + la * w * .45, q + d * w * 1.25, q + d * w * .5 - la * w * .45]; f.append((n0, n0 + 1, n0 + 2, n0 + 3))
        if i % 3 == 1: flores.append(pts[-1])
    tubos(fios, .024, CIPO); ob('folhas do cipó', v, f, FL); [bola(q, .12, mat('#ff5fa0' if i % 2 else '#ffb21e', .5, .1), None, (1, 1, .8), 2) for i, q in enumerate(flores)]
    return a.lerp(b, .80) - Vector((0, 0, .45 * 4 * .8 * .2))
pouso = portal(25.8); passaro(Matrix.Translation(pouso + Vector((0, 0, .21))) @ Matrix.Rotation(2.6, 4, 'Z') @ Matrix.Rotation(.35, 4, 'X'), mat('#17181c', .5, .05), mat('#17181c', .5, .05), mat('#fff3c8', .5), mat('#ff9a1e', .35, .1, 3, 0, 40, .6), 2.2, -.9)
def tronco(y):                                                               # o "tronco": árvore caída de lado a lado, 0,45 m de altura, com musgo e cogumelos
    L = lugar(0, y, .225) @ Matrix.Rotation(.03, 4, 'Z'); CAS, MUS = mat('#6e4d34', .95, .3, 9, 1., 16), mat('#5fa23a', .95, .25, 12, .6, 40); v = []; n = 26
    for i in range(45):
        x = -6.6 + i * .3; r = .225 * (1 + .05 * math.sin(i * .9))
        for j in range(n): a = j * TAU / n; v.append((x, math.cos(a) * r * (1 + .06 * math.sin(a * 5 + i * .4)), math.sin(a) * r * (1 + .06 * math.sin(a * 5 + i * .4))))
    ob('tronco', v, [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(44) for j in range(n)], CAS, L, liso=True)
    for s in (-1, 1): torno([(0, 0), (.20, 0), (.215, .012)], mat('#d9b27c', .8, .15, 30, .3, 60), L @ Matrix.Translation((s * 6.6, 0, 0)) @ Matrix.Rotation(s * math.pi / 2, 4, 'Y'), 26)
    for x, a, c in ((-3.2, .9, .7), (1.4, 2.2, .6), (4.3, .6, .5)): tubo([(x, 0, 0), (x + .1, math.cos(a) * c, math.sin(a) * c)], .07, CAS, L, r1=.04)
    for i in range(16): x = rng.uniform(-5.4, 5.4); bola((x, rng.uniform(-.06, .06), .19), rng.uniform(.10, .2), MUS, L, (1.6, .9, .35), 2)
    for x, t in ((-4.1, 1.), (-3.85, .7), (-.7, .9), (2.6, 1.1), (2.9, .65), (5.0, .8)): tubo([(x, -.16, .12), (x, -.25, .30 * t + .1)], .028 * t, BRANCO, L); bola((x, -.25, .30 * t + .11), .085 * t, mat('#e8322e', .35, .05, 3, 0, 40, .7), L, (1, 1, .62)); [bola((x + .05 * t * math.cos(q), -.25 + .05 * t * math.sin(q), .30 * t + .145), .014 * t, BRANCO, L, sub=1) for q in (0, 2.1, 4.2)]
tronco(33.5)
# ---------- a roça: porteira, cerca, milharal, vacas, fardos de feno, a casa da fazenda e o cata-vento ----------
MAD, MAD2 = mat('#b98a5a', .85, .28, 7, .6, 30), mat('#8a6240', .85, .28, 7, .6, 30)
def caixas(lista, m, nome='caixas'):                                         # muitas tábuas num desenho só: (lugar, x0, x1, y0, y1, z0, z1)
    v, f = [], []
    for L, x0, x1, y0, y1, z0, z1 in lista: k = len(v); v += [L @ Vector((x, y, z)) for x in (x0, x1) for y in (y0, y1) for z in (z0, z1)]; f += [(k, k + 1, k + 3, k + 2), (k + 4, k + 6, k + 7, k + 5), (k, k + 4, k + 5, k + 1), (k + 2, k + 3, k + 7, k + 6), (k, k + 2, k + 6, k + 4), (k + 1, k + 5, k + 7, k + 3)]
    return ob(nome, v, f, m)
def porteira(y):
    L = lugar(0, y); P = []; [P.append((L, s * 5.75 - .16, s * 5.75 + .16, -.16, .16, -.3, 4.3)) for s in (-1, 1)]; P.append((L, -6.3, 6.3, -.13, .13, 4.05, 4.35)); P.append((L, -6.0, 6.0, -.09, .09, 3.55, 3.75)); caixas(P, MAD2, 'porteira')
    for s, g in ((-1, -1.15), (1, 1.25)):                                    # as duas folhas, abertas para a descida
        F = L @ Matrix.Translation((s * 5.55, 0, 0)) @ Matrix.Rotation(g, 4, 'Z'); T = [(F, -s * 5.2 if s > 0 else 0, 0 if s > 0 else 5.2, -.04, .04, z, z + .16) for z in (.25, .58, .91, 1.24)] + [(F, x - .07, x + .07, -.06, .06, .15, 1.5) for x in ((-5.2, -2.6, -.07) if s > 0 else (.07, 2.6, 5.2))]; caixas(T, MAD, 'folha da porteira')
    for s in (-1, 1): bola((s * 5.75, 0, 4.55), .22, mat('#ffd23f', .4, .05, 3, 0, 40, .6), L)
porteira(75)
C1, C2 = [], []
for s in (-1, 1):
    for y in np.arange(78, 132, 3.): L = lugar(s * 6.1, y); C1.append((L, -.09, .09, -.09, .09, -.3, 1.35)); C2 += [(L, -.04, .04, -.1, 3.1, z, z + .13) for z in (.55, 1.0)]
for y in np.arange(75, 76, 1.):
    for s in (-1,):
        for x in np.arange(6.1, 45, 3.): L = lugar(s * x, y); C1.append((L, -.09, .09, -.09, .09, -.3, 1.35)); C2 += [(L, -.1, 3.1, -.04, .04, z, z + .13) for z in (.55, 1.0)]
caixas(C1, MAD2, 'mourões'); caixas(C2, MAD, 'cerca')
v, f, v2, f2 = [], [], [], []                                                # milharal: pés em fileiras, com pendão
for y in np.arange(78, 100, 1.5):
    for x in np.arange(-24, -7.5, 1.1):
        L = lugar(x + rng.uniform(-.12, .12), y + rng.uniform(-.2, .2), 0, rng.random() * 3); h = 1.9 + rng.random() * .5
        for a in (0, 1.05, 2.1): d = Vector((math.cos(a), math.sin(a), 0)); k = len(v); v += [L @ (d * -.05), L @ (d * .05), L @ (d * .04 + Vector((0, 0, h))), L @ (d * -.04 + Vector((0, 0, h)))] + [L @ (d * (s * .55) + Vector((0, 0, h * q))) for s in (-1, 1) for q in (.55, .42)]; f += [(k, k + 1, k + 2, k + 3), (k, k + 4, k + 5), (k + 1, k + 6, k + 7)]
        k = len(v2); v2 += [L @ Vector((-.07, 0, h)), L @ Vector((.07, 0, h)), L @ Vector((0, 0, h + .38)), L @ Vector((0, -.07, h)), L @ Vector((0, .07, h))]; f2 += [(k, k + 1, k + 2), (k + 3, k + 4, k + 2)]
ob('milho', v, f, matFolha('#3f8f2c', '#8fc43a', .6, .3)); ob('pendão', v2, f2, mat('#f0d25a', .7, .1))
def vaca(L, mancha):
    B, M_, R_ = mat('#fff6e6', .7, .05), mat(mancha, .7, .1), mat('#f2a0a0', .6); bola((0, 0, 1.0), .5, B, L, (.78, 1.55, .78)); bola((0, .95, 1.25), .27, B, L, (.85, 1.25, .9)); bola((0, 1.22, 1.16), .15, R_, L, (1, .8, .75)); [bola(c, r, M_, L, e, 2) for c, r, e in (((.26, .2, 1.15), .3, (.5, 1, .8)), ((-.28, -.35, 1.1), .28, (.5, 1.1, .9)), ((.1, -.55, 1.32), .22, (1, 1, .5)), ((0, .9, 1.42), .16, (1.1, 1, .6)))]
    for sx in (-1, 1): tubo([(sx * .25, .5, .8), (sx * .25, .52, 0)], .085, B, L, r1=.07); tubo([(sx * .25, -.5, .8), (sx * .25, -.52, 0)], .085, B, L, r1=.07); tubo([(sx * .16, 1.0, 1.42), (sx * .3, 1.02, 1.56)], .035, mat('#e8dcc0', .4), L, r1=.012); bola((sx * .26, .86, 1.36), .08, M_, L, (1.3, .5, .8), 2); bola((sx * .11, 1.1, 1.33), .03, mat('#15161a', .2), L, sub=1)
    tubo([(0, -.75, 1.2), (0, -.92, .9), (0, -.9, .5)], .03, B, L); bola((0, -.9, .46), .06, M_, L, sub=1)
for i, (x, y, g) in enumerate(((-9, 104, .6), (-13.5, 108, 2.4), (-9.5, 114, 4.), (9, 96, 1.4), (12, 104, 2.), (-20, 111, 5.))): vaca(lugar(x, y, 0, g) @ Matrix.Scale(1.5, 4), ('#6b3f24', '#26221f', '#b56a34')[i % 3])
FENO = mat('#e8c65a', .9, .2, 20, .8, 60)
for x, y, g in ((-9, 121, .3), (-13.5, 124, 1.1), (-18, 120, .7), (-11.5, 128, 1.9), (9, 112, .2), (13, 118, .5), (-23, 125, 1.4)): torno([(0, -.8), (.95, -.8), (1., -.72), (1., .72), (.95, .8), (0, .8)], FENO, lugar(x, y, 1., g) @ Matrix.Rotation(math.pi / 2, 4, 'Y'), 28)
def casa(X, Y, g):
    L = mundo(X, Y, 0, g); PAR, TEL, AZ = mat('#fff6e6', .8, .06), mat('#cf5a34', .8, .2, 6, .4, 30), mat('#2f7fd0', .6, .05); caixas([(L, -5, 5, -3.5, 3.5, -.5, 3.4)], PAR, 'casa'); caixas([(L, -5.05, 5.05, -3.55, 3.55, -.5, .5)], mat('#3a8dd0', .7, .05), 'barra')
    ob('telhado', [L @ Vector(q) for q in ((-5.7, -4.4, 3.2), (5.7, -4.4, 3.2), (5.7, 4.4, 3.2), (-5.7, 4.4, 3.2), (-5.7, 0, 5.6), (5.7, 0, 5.6))], [(0, 1, 5, 4), (2, 3, 4, 5), (1, 2, 5), (3, 0, 4)], TEL); caixas([(L, -.6, .6, -3.6, -3.45, .0, 2.3)] + [(L, x - .65, x + .65, -3.6, -3.45, 1.2, 2.4) for x in (-3., 3.)] + [(L, -5.08, -4.95, y - .6, y + .6, 1.2, 2.4) for y in (-1.6, 1.6)], AZ, 'porta e janelas')
    caixas([(L, x - .1, x + .1, -6.1, -5.9, -.5, 2.9) for x in (-5, -1.7, 1.7, 5)], MAD2, 'esteios'); ob('varanda', [L @ Vector(q) for q in ((-5.7, -6.5, 2.8), (5.7, -6.5, 2.8), (5.7, -3.5, 3.5), (-5.7, -3.5, 3.5))], [(0, 1, 2, 3)], TEL).modifiers.new('s', 'SOLIDIFY').thickness = .12; caixas([(L, 2.6, 3.4, 1.2, 2., 4.2, 6.6)], mat('#c98458', .9, .2), 'chaminé')
casa(-33, 110, -.45); arvore(mundo(-43, 104), 8, FOLHA2, 2600, .42, 4.4, .45, CASCA2, '#1f4f25', 0, 7); arvore(mundo(-24, 124, 0), 6.5, FOLHA1, 1800, .4, 3.4, .35, CASCA2); arvore(mundo(-28, 97), 6, IPE, 2000, .4, 3.6, .38, CASCA2, '#e0a010')
def catavento(X, Y):
    L = mundo(X, Y); FE = mat('#c9d0d8', .35, .05, 3, 0, 40, .2, 1.); tubos([[(sx * 1.1, sy * 1.1, 0), (sx * .2, sy * .2, 9.5)] for sx in (-1, 1) for sy in (-1, 1)] + [[(sx * (1.1 - .9 * t), -(1.1 - .9 * t), 9.5 * t), (-sx * (1.1 - .9 * t2), -(1.1 - .9 * t2), 9.5 * t2)] for sx in (-1, 1) for t, t2 in ((0, .25), (.25, .5), (.5, .75))], .06, FE, L)
    C = L @ Matrix.Translation((0, -.5, 9.8)); v, f = [], []
    for i in range(14): a = i * TAU / 14; k = len(v); v += [(math.cos(a) * .35, 0, math.sin(a) * .35), (math.cos(a - .16) * 1.9, .12, math.sin(a - .16) * 1.9), (math.cos(a + .16) * 1.9, -.12, math.sin(a + .16) * 1.9)]; f.append((k, k + 1, k + 2))
    ob('roda', v, f, FE, C).modifiers.new('s', 'SOLIDIFY').thickness = .04; ob('leme', [(0, .4, 0), (0, 2.6, .55), (0, 2.6, -.55)], [(0, 1, 2)], mat('#e8352b', .5, .05), C).modifiers.new('s', 'SOLIDIFY').thickness = .04
catavento(-40, 118)
# ---------- a praia: ciclovia vermelha ao longo da areia, coqueiros, guarda-sóis, mar, ilhas e um farol ----------
aPrumo = lambda x, y, h=0, gira=0: Matrix.Translation((x, y, ZB + h)) @ Matrix.Rotation(gira, 4, 'Z')
def ciclovia():
    W, H = 4096, 256; im = Image.new('RGB', (W, H), '#e0523a'); d = ImageDraw.Draw(im); d.rectangle((0, 0, W, 22), fill='#fff6e6'); d.rectangle((0, H - 22, W, H), fill='#fff6e6'); [d.rectangle((x, H // 2 - 10, x + 70, H // 2 + 10), fill='#fff6e6') for x in range(0, W, 128)]; xs = np.arange(-160, 121, 2.); v, uv = [], []
    for x in xs: y = float(costa(x)) - 12; t = Vector((2., float(costa(x + 1) - costa(x - 1)), 0)).normalized(); n = Vector((-t.y, t.x, 0)); v += [(x - n.x * 3.5, y - n.y * 3.5, ZB + .12), (x + n.x * 3.5, y + n.y * 3.5, ZB + .12)]; uv += [((x + 160) / 72, 0), ((x + 160) / 72, 1)]
    ob('ciclovia', v, [(2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1) for i in range(len(xs) - 1)], matImagem(im, .8), uv=uv)
    v = []; [v.extend([(x, float(costa(x)) - 8.6, ZB + .10), (x, float(costa(x)) - 7.2, ZB + .10)]) for x in xs]; ob('calçadão', v, [(2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1) for i in range(len(xs) - 1)], mat('#fff6e6', .7, .12, .8))
ciclovia()
for i, x in enumerate(np.arange(-150, 60, 8.5)): coqueiro(x, float(costa(x)) - 6. + rng.uniform(-.6, .6), 8.5 + rng.random() * 2.5, 0, rng.uniform(-1.2, 1.2))
for i, x in enumerate(np.arange(-140, 40, 5.3)):
    y = float(costa(x)) - rng.uniform(.8, 4.6); L = aPrumo(x, y, -.25); c = ('#ff4f86', '#ffd23f', '#23b8b0', '#ff7a2f', '#7a5be0', '#fff6e6')[i % 6]; tubo([(0, 0, 0), (0, 0, 2.3)], .05, BRANCO, L); torno([(0, 2.75), (.7, 2.55), (1.75, 2.15), (1.72, 2.08)], mat(c, .7, .05), L, 16)
espuma = [(x, float(costa(x))) for x in np.arange(-400, 400, 4.)]; n = len(espuma); ob('espuma', [(x, y + .6, ZB - .78) for x, y in espuma] + [(x, y + 3.8 + 1.2 * math.sin(x * .11), ZB - .78) for x, y in espuma], [(i, i + 1, n + i + 1, n + i) for i in range(n - 1)], mat('#ffffff', .6, .02))
BX = ZB; pega('chao'); exec([l for l in FONTE.split('\n') if l.startswith("m = bpy.data.materials.new('mar')")][0].replace('= 225', '= 140').replace('chao(-9000, 9000, 215,', 'chao(-9000, 9000, 100,'))
for i, (x, y, t) in enumerate(((-38, 230, 1.), (-14, 212, 1.2), (-70, 280, 1.1), (-48, 330, 1.))): L = Matrix.Translation((x, y, ZB - .8)) @ Matrix.Rotation(rng.random(), 4, 'Z') @ Matrix.Scale(t * 1.7, 4); ob('vela', [(0, 0, .6), (2.4, 0, .8), (0, 0, 6)], [(0, 1, 2)], BRANCO, L); ob('vela', [(-.2, 0, .8), (-1.6, 0, .9), (-.2, 0, 5)], [(0, 1, 2)], CB[i % 4], L); bloco(-1.8, 2.2, -.5, .5, 0, .55, BRANCO, L, .2)
morro(-150, 620, 70, 85, '#5b9a62', 2.6); morro(-330, 560, 150, 70, '#6aa56c', 2., 1.3); morro(60, 900, 150, 80, '#7fb494', 1.9, 1.5); morro(-80, 1400, 260, 78, '#8fc0c0', 1.8, 1.9); morro(-600, 1100, 260, 120, '#86b8ac', 2.0, 1.4)
FL_ = Matrix.Translation((-52, 420, ZB - .9)); pedra(FL_ @ Matrix.Translation((0, 0, 1.5)), 9, '', 71, (1.5, 1.2, .45), m=mat('#8a8d92', .9, .2, 1., .6, 3)); [torno([(2.6 - i * .32, 2.5 + i * 4.2), (2.28 - i * .32, 2.5 + (i + 1) * 4.2)], mat('#e8352b' if i % 2 else '#fff6e6', .6, .04), FL_, 24) for i in range(4)]; torno([(1.9, 19.3), (1.9, 19.7), (1.1, 19.7), (1.1, 21.6), (1.5, 21.7), (0, 23.4)], mat('#2b2f3a', .4, .05), FL_, 20); bola((0, 0, 20.6), .9, mat('#fff2b0', .3, 0, 3, 0, 40, 0, 0, None, 6.), FL_)
exec([l for l in FONTE.split('\n') if l.startswith('mN = ')][0])
for i, q in enumerate(((-250, 1500, 235, 46), (150, 1700, 330, 58), (330, 1400, 190, 38), (-60, 2100, 130, 30), (-520, 1700, 420, 60), (30, 1500, 470, 40))): nuvem(*q, i + 1)
# ---------- luz, céu e câmera: os mesmos da ladeira de skate ----------
BX = ZB; FIM_ = FONTE.split('# ---------- luz, céu e câmera ----------')[1].rstrip().split('\n'); exec('\n'.join(FIM_[:-1]))
if PERTO: x, y, h, dist = [float(q) for q in PERTO.split(',')]; alvo = lugar(x, y, h).translation; olho = alvo + Vector((dist * .25, -dist * .85, dist * .42)); c.location = olho; c.rotation_euler = (alvo - olho).to_track_quat('-Z', 'Y').to_euler(); c.data.angle = math.radians(40); sc.render.resolution_y = LARG
DEITADO = float(os.environ.get('DEITADO', 0))                                  # tela deitada (largura / altura): a câmera do jogo abre 60 graus, fica um pouco mais longe e olha mais alto (cena.js)
if DEITADO and not PERTO: D = 6 * .86; olho, alvo = S(.0, -D, .95 + D * .38), S(0, 7.2, 1.7); c.location = olho; c.rotation_euler = (alvo - olho).to_track_quat('-Z', 'Y').to_euler(); c.data.angle = math.radians(60); sc.render.resolution_y = round(LARG / DEITADO)
exec(FIM_[-1])
