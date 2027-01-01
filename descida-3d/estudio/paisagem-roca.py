"""O chão e o fundo de perto da roça, o terceiro lugar da descida de bicicleta (bicicleta/chao-roca.webp e perto-roca.webp). Ficha: FICHA-CAMADA-11.md, fatia 3.
Rodar da pasta descida-3d:   python3 estudio/paisagem-roca.py chao-roca|perto-roca [largura final] [amostras] [saída.png, só para rascunho]
É o irmão do paisagem-bicicleta.py, sem mexer nele: mesmo tamanho, mesma fotografia e mesma emenda. As funções (fotografia, emenda, bruma, luz, chão) são lidas de lá, as formas
(árvore, casa, vaca, cata-vento, morro) do trilha.py e do ladeira.py, sem rodar a cena de nenhum deles.
chao-roca: terra batida clara, pedrinhas, palha seca e duas marcas macias de roda de carroça; o jogo multiplica por uma cor em cada faixa (fora da pista, pista, trilha gasta).
perto-roca: de dentro da fazenda, olhando estrada abaixo: no meio a estrada desce entre cercas até o mar (velas e farol, com morros verdes atrás); dos dois lados morros mansos com
roças de milho, terra arada e pasto, vacas brancas, a casa de telha vermelha, árvores redondas e um cata-vento. O céu é transparente."""
import sys, os, math, random, ast
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
AQUI = os.path.dirname(os.path.abspath(__file__)); DEST = f'{AQUI}/../bicicleta'; QUAL = sys.argv[1]; arg = lambda i, d: type(d)(sys.argv[i]) if len(sys.argv) > i else d

# ---------- o chão: não precisa do Blender ----------
def chaoRoca():                                                              # 512 px = 3 m, emenda nas quatro bordas
    N = 512; r = np.random.default_rng(41); q = random.Random(42)
    def ruido(passo, s): k = N // passo; g = np.random.default_rng(s).random((k, k)).astype('f'); g = np.tile(g, (3, 3)); im = Image.fromarray((g * 255).astype('u1')).resize((3 * N, 3 * N), Image.BICUBIC); return np.asarray(im).astype('f')[N:2 * N, N:2 * N] / 255
    def volta(desenha, borra=0.):                                            # desenha nove vezes, para o que cruza a borda sair do outro lado
        im = Image.new('L', (3 * N, 3 * N), 0); d = ImageDraw.Draw(im)
        for i in range(3):
            for j in range(3): desenha(d, i * N, j * N)
        if borra: im = im.filter(ImageFilter.GaussianBlur(borra))
        return np.asarray(im.crop((N, N, 2 * N, 2 * N))).astype('f') / 255
    def pinta(a, mascara, cor, forca=1.): m = (mascara * forca)[:, :, None]; return a * (1 - m) + np.array(cor, 'f') * m
    fino, medio, largo, mancha = ruido(2, 51), ruido(8, 52), ruido(64, 53), ruido(128, 54)
    a = np.full((N, N, 3), (216., 180., 137.)); a *= (.97 + .05 * (fino - .5) * 2 + .07 * (medio - .5) + .08 * (largo - .5) + .05 * (mancha - .5))[:, :, None]
    # as duas marcas de roda: uma faixa macia, um pouco mais escura e lisa, com a beirada de terra solta mais clara
    def roda(x, larg): return lambda d, x0, y0: d.line([(x0 + x + 9 * math.sin(t / N * math.tau + x), y0 + t) for t in range(-8, N + 9, 8)], fill=255, width=larg)
    for x in (140, 372):
        beira = volta(roda(x, 92), 9); meio = volta(roda(x, 56), 8)
        a *= (1 + .045 * np.clip(beira - meio, 0, 1))[:, :, None]; a = pinta(a, meio, (188., 148., 108.), .42)
    # palha seca: risquinhos claros e compridos, com a sombra ao lado
    PALHA = [(q.uniform(0, N), q.uniform(0, N), q.uniform(0, math.pi), q.uniform(10, 26)) for _ in range(62)]
    def palha(dx, dy): return lambda d, x0, y0: [d.line([(x0 + x + dx, y0 + y + dy), (x0 + x + dx + c * math.cos(g), y0 + y + dy + c * math.sin(g))], fill=255, width=2) for x, y, g, c in PALHA]
    a = pinta(a, volta(palha(1.5, 2.5), .8), (140., 104., 70.), .5); a = pinta(a, volta(palha(0, 0), .4), (246., 222., 156.), .9)
    # pedrinhas claras, com a sombra de um lado, e grãos soltos
    ped = [(q.uniform(0, N), q.uniform(0, N), q.uniform(3, 7.5), q.uniform(.6, 1)) for _ in range(20)]
    luz = volta(lambda d, x0, y0: [d.ellipse((x0 + px - t, y0 + py - t * k, x0 + px + t, y0 + py + t * k), fill=255) for px, py, t, k in ped], .7); som = volta(lambda d, x0, y0: [d.ellipse((x0 + px - t + 2, y0 + py - t * k + 3, x0 + px + t + 2, y0 + py + t * k + 3), fill=255) for px, py, t, k in ped], 1.6)
    a *= (1 - .26 * som * (1 - luz))[:, :, None]; a = a * (1 - luz[:, :, None]) + (np.array((232., 214., 184.)) * (.9 + .18 * fino)[:, :, None]) * luz[:, :, None]
    s = r.random((N, N)); a[s > .993] = a[s > .993] * .5 + np.array((124., 110., 88.)); a[s < .008] *= .84
    a *= np.array((214., 178., 134.)) / a.reshape(-1, 3).mean(0)
    Image.fromarray(np.clip(a, 0, 255).astype('u1')).save(f'{DEST}/chao-roca.webp', quality=arg(2, 66), method=6)
if QUAL == 'chao-roca': chaoRoca(); sys.exit()

# ---------- as ferramentas dos outros estúdios, sem rodar a cena de nenhum ----------
import bpy
from mathutils import Vector, Matrix
LARG = arg(2, 2048); AM = arg(3, 64); SAI = arg(4, ''); PASTA = os.environ.get('TMPDIR', '/tmp')
TAU = math.tau; INC = math.radians(13); rng = random.Random(17); nr = np.random.default_rng(17)
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; col = sc.collection; Q = Matrix.Rotation(-INC, 4, 'X'); MATS = {}
sc.render.threads_mode = 'FIXED'; sc.render.threads = 2
def nomes(n): return {q.id for t in n.targets for q in ast.walk(t) if isinstance(q, ast.Name)}
def formas(arquivo, quero): arv = ast.parse(open(f'{AQUI}/{arquivo}').read()); exec(compile(ast.Module([n for n in arv.body if isinstance(n, ast.FunctionDef) or isinstance(n, ast.Assign) and nomes(n) <= quero], []), arquivo, 'exec'), globals())
formas('ladeira.py', set()); formas('trilha.py', {'hexa', 'sm', 'FOLHA1', 'FOLHA2', 'FOLHA3', 'IPE', 'CASCA', 'CASCA2', 'BRANCO', 'CB', 'MAD', 'MAD2'})
meu_chao = chaoRoca
formas('paisagem-bicicleta.py', {'lugar', 'mundo'})                          # desce, prumo, polar, copias, semeia, bruma, luz, fotografa, panorama, chaoDe, anel
VALE = -62.; MAR = VALE - 1.; BX = MAR + .85; ABRE, SOBRA, ALTO = 130., 2.5, 22.; VOLTA = 360 / ABRE; VISTO = ABRE / 2 + SOBRA + 16
lugar = mundo = prumo
BAIXO = 255.; COSTA = 820                                                    # BAIXO: onde a estrada chega ao vale

# os morros mansos dos dois lados: (ângulo, distância, raio, altura)
MORROS = ((-24, 150, 46, 17), (-47, 105, 34, 11), (-52, 200, 60, 27), (-15, 235, 40, 16), (19, 170, 48, 20), (40, 118, 36, 13), (55, 210, 62, 28), (13, 290, 46, 17))
PONTOS = [(px, py, mr, mh) for a, d, mr, mh in MORROS for px, py, _ in copias(*polar(a, d))]
def meio(r): return 3.5 * math.sin(r / 27) * macio(18, 60, r)                # a estrada, que desce pelo meio fazendo curva
def terra(x, y):
    r = math.hypot(x, y); a = math.atan2(x, y); z = -2.2 - .225 * min(r, BAIXO) * (.30 + .70 * desce(x, y)) + .5 * math.sin(a * VOLTA * 3 + 1) * math.sin(min(1, r / 110) * math.pi)
    for px, py, mr, mh in PONTOS: z += mh * math.exp(-((x - px) ** 2 + (y - py) ** 2) / (mr * mr))
    return z

# ---------- o terreno em retalhos: milho, terra arada, pasto e palha ----------
RET = [mat(c, .95, .16, .12) for c in ('#6fae34', '#8cc63f', '#4f9030', '#b4743f', '#94582e', '#e6c65a', '#cfae46', '#59a232', '#a9d152')]
#          0 pasto    1 pasto    2 milho    3,4 arado             5,6 palha             7 milho     8 pasto claro
def retalho(x, y):                                                           # que pedaço de chão é este: (tipo, risco)
    u = x * .94 + y * .34 + 9 * math.sin(y / 61); v = -x * .34 + y * .94 + 8 * math.sin(x / 47)
    i, j = math.floor(u / 34), math.floor(v / 52); h = random.Random(i * 7919 + j * 104729 + 5).random()
    risco = int((u if (i + j) % 2 else v) / 3.4) % 2
    if math.hypot(x, y) < 34: return (0 if h < .5 else 1)
    if h < .22: return 1 if risco else 2                                     # milharal visto de longe: fileiras
    if h < .42: return 3 if risco else 4                                     # terra arada
    if h < .55: return 5 if risco else 6                                     # palha
    return (0, 8, 7, 1)[int(h * 97) % 4]
na, nrr = 300, 230; A_ = np.radians(np.linspace(-VISTO, VISTO, na)); R_ = 4 * (BAIXO * 1.7 / 4) ** np.linspace(0, 1, nrr)
V_ = [(r * math.sin(a), r * math.cos(a), terra(r * math.sin(a), r * math.cos(a))) for a in A_ for r in R_]
F_ = [(i * nrr + j, i * nrr + j + 1, (i + 1) * nrr + j + 1, (i + 1) * nrr + j) for i in range(na - 1) for j in range(nrr - 1)]
chaoO = ob('fazenda', V_, F_, None)
for m in RET: chaoO.data.materials.append(m)
for p in chaoO.data.polygons: c = p.center; p.material_index = retalho(c.x, c.y)

def fora(x, y, folga): return abs(x - meio(math.hypot(x, y))) > folga
def espalha(n, r0, r1, folga, forca=1.3, serve=None):
    p = []; t = 0
    while len(p) < n and t < n * 60:
        t += 1; x, y = polar(rng.uniform(-ABRE / 2, ABRE / 2), r0 + (r1 - r0) * rng.random() ** forca)
        if fora(x, y, folga) and (serve is None or serve(x, y)): p.append((x, y))
    return p

# a estrada de terra clara e as cercas dos dois lados dela
ESTRADA = mat('#dcb07a', .95, .14, .3)
v = []
rs = np.linspace(6, BAIXO + 40, 260)
for r in rs:
    for s in range(7): x = meio(r) + (s - 3) * 1.55; v.append((x, r, terra(x, r) + .5))
ob('estrada', v, [(7 * i + j, 7 * i + j + 1, 7 * i + j + 8, 7 * i + j + 7) for i in range(len(rs) - 1) for j in range(6)], ESTRADA, liso=True)
POSTES, RIPAS = [], []
for s in (-1, 1):
    for r in np.arange(9, 200, 3.2):
        a, b = Vector((meio(r) + s * 6.2, r, 0)), Vector((meio(r + 3.2) + s * 6.2, r + 3.2, 0)); a.z, b.z = terra(a.x, a.y), terra(b.x, b.y)
        POSTES.append([a + Vector((0, 0, -.3)), a + Vector((0, 0, 1.5))])
        for h in (.65, 1.15): RIPAS.append([a + Vector((0, 0, h)), b + Vector((0, 0, h))])
tubos(POSTES, .16, MAD2); tubos(RIPAS, .085, MAD)

# milharais de pé nos retalhos de milho que estão perto
v, f, v2, f2 = [], [], [], []
for r in np.arange(30, 125, 2.4):
    n = int(r * math.radians(2 * VISTO) / 1.25)
    for k in range(n):
        a = math.radians(-VISTO + 2 * VISTO * (k + .3 * math.sin(k * 3.7 + r)) / n); x, y = r * math.sin(a), r * math.cos(a)
        g = math.degrees(a); g = (g + ABRE / 2) % ABRE - ABRE / 2; x0, y0 = polar(g, r)     # a mesma semente do outro lado da volta
        if retalho(x0, y0) not in (1, 2) or not fora(x, y, 9.5): continue
        z = terra(x, y); h = 2.0 + .5 * math.sin(k * 1.3 + r); base = len(v)
        for q in (0, 1.05, 2.1):
            d = Vector((math.cos(q), math.sin(q), 0)); b = len(v); v += [(x - d.x * .1, y - d.y * .1, z), (x + d.x * .1, y + d.y * .1, z), (x + d.x * .75, y + d.y * .75, z + h * .62), (x + d.x * .05, y + d.y * .05, z + h), (x - d.x * .75, y - d.y * .75, z + h * .55)]
            f += [(b, b + 1, b + 2, b + 3, b + 4)]
        b = len(v2); v2 += [(x - .2, y, z + h), (x + .2, y, z + h), (x, y, z + h + .55)]; f2 += [(b, b + 1, b + 2)]
ob('milho', v, f, matFolha('#5a9e2a', '#b4d048', .6, .3)); ob('pendão', v2, f2, mat('#f4da68', .7, .1))

# árvores redondas: as de perto com folhas, as de longe em tufos, e as matas no alto dos morros
for n, (x0, y0) in enumerate(espalha(26, 20, 110, 12, 1.0)):
    semeia(500 + n); alt = rng.uniform(4.2, 6.6); g0 = rng.random() * 6; m_ = (FOLHA1, FOLHA2, FOLHA3)[n % 3]
    for x, y, g in copias(x0, y0): semeia(500 + n); arvore(prumo(x, y, 0, g0 - g), alt, m_, 620, .34 * (1 + math.hypot(x, y) / 140), alt * .5, alt * .06, CASCA2, '#1f5a28', 0, 5)
for cor, n, r0, r1, t0, t1 in (('#2f7a2c', 90, 90, 300, 2.0, 3.6), ('#4a9a34', 80, 90, 300, 1.8, 3.2), ('#1f6a34', 260, 250, 560, 4, 9), ('#3f8f3a', 200, 250, 640, 4, 8)):
    v, f = [], []
    for j, (x0, y0) in enumerate(espalha(n, r0, r1, 14)):
        t = rng.uniform(t0, t1)
        for x, y, d in copias(x0, y0): moita(v, f, x, y, (terra(x, y) if math.hypot(x, y) < BAIXO * 1.6 else VALE) + t * .5, t)
    ob('copas', v, f, mat(cor, .95, .25, .1), liso=True)

# a casa da fazenda, de telha vermelha, com a árvore ao lado; o cata-vento no alto de um morrinho; fardos de palha
for x, y, g in copias(*polar(-15.5, 70)): casa(x, y, .5 - g)
for x, y, g in copias(*polar(33, 118)): casa(x, y, -.6 - g)
for x, y, g in copias(*polar(-22, 80)): semeia(41); arvore(prumo(x, y), 7.5, FOLHA2, 1400, .45, 3.8, .4, CASCA2, '#1f4f25', 0, 6)
FE = mat('#3c4a63', .4, .05)
def moinho(x, y, alt):                                                       # cata-vento grosso, para se ler de longe
    z = terra(x, y); L = Matrix.Translation((x, y, z)) @ Matrix.Rotation(math.atan2(-x, y), 4, 'Z')
    tubos([[(sx * 1.6, sy * 1.6, -.5), (sx * .25, sy * .25, alt)] for sx in (-1, 1) for sy in (-1, 1)] + [[(sx * (1.6 - 1.35 * t), -(1.6 - 1.35 * t), alt * t), (-sx * (1.6 - 1.35 * u), -(1.6 - 1.35 * u), alt * u)] for sx in (-1, 1) for t, u in ((0, .3), (.3, .6), (.6, .9))], .17, FE, L)
    C = L @ Matrix.Translation((0, -.6, alt + .2)); v, f = [], []
    for i in range(12): a = i * TAU / 12; k = len(v); v += [(math.cos(a) * .5, 0, math.sin(a) * .5), (math.cos(a - .2) * 3.3, 0, math.sin(a - .2) * 3.3), (math.cos(a + .2) * 3.3, 0, math.sin(a + .2) * 3.3)]; f.append((k, k + 1, k + 2))
    ob('roda', v, f, mat('#f4f7fb', .4, .03, 3, 0, 40, .3), C); ob('leme', [(0, .4, -.2), (0, 3.8, -1.), (0, 3.8, 1.)], [(0, 1, 2)], mat('#e8352b', .5, .05), C).modifiers.new('s', 'SOLIDIFY').thickness = .1
for x, y, g in copias(*polar(16.5, 88)): moinho(x, y, 14.)
FENO = mat('#f0cc55', .9, .2, 20, .8, 60)
for n, (x0, y0) in enumerate(espalha(14, 34, 120, 10, 1., lambda x, y: retalho(x, y) in (5, 6))):
    for x, y, g in copias(x0, y0): torno([(0, -.8), (.95, -.8), (1., -.72), (1., .72), (.95, .8), (0, .8)], FENO, prumo(x, y, 1., n - g) @ Matrix.Rotation(math.pi / 2, 4, 'Y'), 24)
# as vacas brancas malhadas, no pasto
pasto = lambda x, y: retalho(x, y) in (0, 7, 8)
for n, (x0, y0) in enumerate([polar(-11, 42), polar(10, 50), polar(12.5, 57), polar(-18, 55)] + espalha(22, 30, 120, 10, 1., pasto)):
    for x, y, g in copias(x0, y0): semeia(300 + n); vaca(prumo(x, y, 0, n * 2.3 - g) @ Matrix.Scale(1.55, 4), ('#26221f', '#3a2a22', '#26221f')[n % 3])

# o vale lá embaixo, a praia e o mar, com as velas, o farol e os morros do litoral
anel(BAIXO * 1.6, COSTA - 60, VALE + .2, chaoDe(((.35, '#5cae3c'), (.5, '#98cc50'), (.62, '#e6d26a'), (.7, '#c9a24a')), .012)); anel(COSTA - 60, COSTA, VALE + .4, mat('#ffe6b0', .95, .06, .1)); anel(COSTA - .5, COSTA + 10, VALE + .6, mat('#ffffff', .6, .02))
ob('mar', [(-20000, 20, MAR), (20000, 20, MAR), (20000, 20000, MAR), (-20000, 20000, MAR)], [(0, 1, 2, 3)], mat('#1f9fd0', .5, .03, .002))
FL = Matrix.Translation((*polar(5.2, COSTA + 70), MAR)) @ Matrix.Scale(2.6, 4); bola((0, 0, .5), 6, mat('#8a8d92', .9, .2), FL, (1.4, 1.1, .45))
for i in range(4): torno([(3.0 - i * .36, 2.5 + i * 4.2), (2.64 - i * .36, 2.5 + (i + 1) * 4.2)], mat('#e8352b' if i % 2 else '#fff6e6', .6, .04), FL, 20)
torno([(2.1, 19.3), (2.1, 19.7), (1.2, 19.7), (1.2, 21.6), (1.6, 21.7), (0, 23.6)], mat('#2b2f3a', .4, .05), FL, 16)
for k, (a, d, t) in enumerate(((-9, COSTA + 90, 1.4), (-2.5, COSTA + 210, 1.2), (10, COSTA + 120, 1.5), (-5.5, COSTA + 380, 1.3), (14, COSTA + 300, 1.2))):
    x, y = polar(a, d); L = Matrix.Translation((x, y, MAR + .05)) @ Matrix.Rotation(math.radians(-a) + .35 * math.sin(k * 2), 4, 'Z') @ Matrix.Scale(t * 6, 4)
    ob('vela', [(0, 0, .6), (2.6, 0, .8), (0, 0, 6)], [(0, 1, 2)], BRANCO, L); ob('vela', [(-.2, 0, .8), (-1.8, 0, .9), (-.2, 0, 5)], [(0, 1, 2)], mat(('#ff4f86', '#ffd23f', '#ff7a2f')[k % 3], .7, .04), L); bloco(-2, 2.4, -.5, .5, 0, .6, mat('#e8352b', .6, .04), L, .2)
for a, d, r, h, cor, forma, sx in ((-10, 1500, 210, 98, '#6aa56c', 2., 1.4), (12, 1350, 170, 86, '#7fb494', 2.1, 1.3), (1, 2300, 330, 105, '#8fc0c0', 1.8, 1.9)): x, y = polar(a, d); morro(x, y, r, h, cor, forma, sx)
for o in col.objects:
    if o.name.startswith('morro'): q = o.modifiers.new('s', 'SUBSURF'); q.levels = q.render_levels = 1; o.cycles.shadow_terminator_offset = .3

bruma('#cfe4ee', 140, 2400, .50); luz()
f = f'{PASTA}/_perto-roca-cheio.png'; SAI_, SAI = SAI, f; panorama(); im = Image.open(f); os.remove(f)
if SAI_: im.save(SAI_)
else: im.save(f'{DEST}/perto-roca.webp', quality=76, alpha_quality=60, method=6)
