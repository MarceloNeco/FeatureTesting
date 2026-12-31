"""O fundo de perto e o chão da praia, o quarto lugar da descida de bicicleta (bicicleta/perto-praia.webp e chao-praia.webp). Ficha: FICHA-CAMADA-11.md, fatia 3.
Rodar da pasta descida-3d:   python3 estudio/paisagem-praia.py chao|perto [largura] [amostras] [saída.png, só para rascunho]
É o irmão do paisagem-bicicleta.py: mesmo tamanho, mesma fotografia e mesma emenda (130 x 44 graus, horizonte no meio). As ferramentas e a fotografia são lidas de lá, do
ladeira.py e do trilha.py, sem mexer neles e sem rodar a cena deles.
perto: a areia com coqueiros e guarda-sóis dos dois lados, a ciclovia vermelha que desce pelo meio, o mar turquesa com a espuma, os veleiros, o farol na pedra e os morros verdes.
O chão é quase branco, de grão fino: o jogo multiplica a imagem pelo vermelho da ciclovia e pela cor da areia."""
import sys, os, math, random, ast
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
AQUI = os.path.dirname(os.path.abspath(__file__)); DEST = f'{AQUI}/../bicicleta'; QUAL = sys.argv[1]; arg = lambda i, d: type(d)(sys.argv[i]) if len(sys.argv) > i else d

def chao():                                                                  # areia fina quase branca, com ondinhas fracas e conchinhas raras: 512 px = 3 m
    N = 512; r = np.random.default_rng(41); q = random.Random(42)
    def ruido(passo, s): k = N // passo; g = np.random.default_rng(s).random((k, k)).astype('f'); g = np.tile(g, (3, 3)); im = Image.fromarray((g * 255).astype('u1')).resize((3 * N, 3 * N), Image.BICUBIC); return np.asarray(im).astype('f')[N:2 * N, N:2 * N] / 255
    def volta(desenha, borra=0.):                                            # desenha nove vezes, para o que cruza a borda sair do outro lado
        im = Image.new('L', (3 * N, 3 * N), 0); d = ImageDraw.Draw(im)
        for i in range(3):
            for j in range(3): desenha(d, i * N, j * N)
        if borra: im = im.filter(ImageFilter.GaussianBlur(borra))
        return np.asarray(im.crop((N, N, 2 * N, 2 * N))).astype('f') / 255
    fino, medio, largo = ruido(4, 43), ruido(16, 44), ruido(128, 45); y, x = np.mgrid[0:N, 0:N].astype('f')
    a = np.full((N, N, 3), (228., 222., 212.)); a *= (1 + .045 * (fino - .5) + .035 * (medio - .5) + .05 * (largo - .5))[:, :, None]
    onda = np.sin((y / N * 7 + .55 * np.sin(x / N * math.tau * 2) + 1.3 * ruido(64, 46)) * math.tau); a *= (1 + .028 * np.clip(onda, -.6, 1) )[:, :, None]
    s = r.random((N // 2, N // 2)).repeat(2, 0).repeat(2, 1); a[s > .992] *= 1.07; a[s < .008] *= .9
    CON = [(q.uniform(0, N), q.uniform(0, N), q.uniform(0, math.tau), q.uniform(6, 9)) for _ in range(9)]
    def leque(x, y, g, t, dx=0, dy=0): return [(x + dx - math.cos(g) * t * .6, y + dy - math.sin(g) * t * .6)] + [(x + dx + math.cos(g + u) * t * .7, y + dy + math.sin(g + u) * t * .7) for u in np.linspace(-1.2, 1.2, 9)]
    som = volta(lambda d, x0, y0: [d.polygon(leque(x0 + x, y0 + y, g, t, 2, 2.5), fill=255) for x, y, g, t in CON], 1.2); luz = volta(lambda d, x0, y0: [d.polygon(leque(x0 + x, y0 + y, g, t), fill=255) for x, y, g, t in CON], .6)
    a *= (1 - .16 * som * (1 - luz))[:, :, None]; a = a * (1 - luz[:, :, None]) + np.array((250., 244., 236.)) * luz[:, :, None]
    Image.fromarray(np.clip(a, 0, 255).astype('u1')).save(f'{DEST}/chao-praia.webp', quality=arg(2, 62), method=6)
if QUAL == 'chao': chao(); sys.exit()

# ---------- as ferramentas e a fotografia do paisagem-bicicleta.py, as formas do ladeira.py e do trilha.py ----------
import bpy
from mathutils import Vector, Matrix
LARG = arg(2, 2048); AM = arg(3, 48); SAIDA = arg(4, ''); PASTA = os.environ.get('TMPDIR', '/tmp'); SAI = f'{PASTA}/_perto-praia-pronta.png'
TAU = math.tau; INC = math.radians(13); rng = random.Random(7); nr = np.random.default_rng(7)
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; col = sc.collection; Q = Matrix.Rotation(-INC, 4, 'X'); MATS = {}
def nomes(n): return {q.id for t in n.targets for q in ast.walk(t) if isinstance(q, ast.Name)}
def formas(arquivo, quero): arv = ast.parse(open(f'{AQUI}/{arquivo}').read()); exec(compile(ast.Module([n for n in arv.body if isinstance(n, ast.FunctionDef) or isinstance(n, ast.Assign) and nomes(n) <= quero], []), arquivo, 'exec'), globals())
formas('ladeira.py', set()); formas('trilha.py', {'hexa', 'sm'})
minha_chao = chao; formas('paisagem-bicicleta.py', set()); ABRE, SOBRA, ALTO = 130., 2.5, 22.; VOLTA = 360 / ABRE; VISTO = ABRE / 2 + SOBRA + 16
sc.render.threads_mode = 'FIXED'; sc.render.threads = 2
Z0 = -15.; BX = Z0; COSTA = 112.; MAR = Z0 - .2; GIRO_ = 0.
def aPrumo(x, y, h=0, gira=0): return Matrix.Translation((x, y, Z0 + h)) @ Matrix.Rotation(gira + GIRO_, 4, 'Z')
def em(a, r, z=0.):                                                          # os lugares (e as cópias da volta) de quem está no ângulo a, a r metros; z acima da areia
    for x, y, d in copias(*polar(a, r)): yield Matrix.Translation((x, y, Z0 + z)) @ Matrix.Rotation(-d, 4, 'Z'), x, y, d

# o mar: turquesa claro na beira, azul fundo lá longe
m = bpy.data.materials.new('mar'); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = .3; cd = nt.nodes.new('ShaderNodeCameraData'); r = nt.nodes.new('ShaderNodeMapRange'); r.inputs[1].default_value = COSTA; r.inputs[2].default_value = 1100; nt.links.new(cd.outputs['View Distance'], r.inputs[0])
cr = nt.nodes.new('ShaderNodeValToRGB'); e = cr.color_ramp.elements; e[0].color = (*lin('#52e0cc'), 1); e[1].color = (*lin('#1673c4'), 1); k = e.new(.12); k.color = (*lin('#14bccb'), 1); k = e.new(.4); k.color = (*lin('#139fd0'), 1); nt.links.new(r.outputs[0], cr.inputs[0]); nt.links.new(cr.outputs[0], b.inputs['Base Color'])
ob('mar', [(-20000, 20, MAR), (20000, 20, MAR), (20000, 20000, MAR), (-20000, 20000, MAR)], [(0, 1, 2, 3)], m)
# a areia, a areia molhada e as duas linhas de espuma
anel(3, COSTA - 5, Z0, chaoDe(((.35, '#f2d189'), (.5, '#f9df9c'), (.65, '#fce8b4')), .05)); anel(COSTA - 5, COSTA, Z0 + .02, mat('#d9b06c', .8, .05)); anel(COSTA - .8, COSTA + 2.2, Z0 + .06, mat('#ffffff', .6, .0)); anel(COSTA + 7, COSTA + 8.2, Z0 - .12, mat('#ffffff', .6, .0))
for k in range(26):                                                          # riscos brancos de onda no mar
    a, d, t = -65 + k * 5 + rng.uniform(-2, 2), rng.uniform(COSTA + 16, COSTA + 90), rng.uniform(1.5, 4)
    for L, x, y, g in em(a, d, -.1): ob('onda', [(-t, -.25, 0), (t, -.25, 0), (t * .7, .25, 0), (-t * .7, .25, 0)], [(0, 1, 2, 3)], mat('#e8fbff', .6, .0), L)

# a ciclovia vermelha com as duas faixas brancas, que desce pelo meio até a beira
def meio(r): return 5 * math.sin(r / 21) * min(1, r / 60)
def fita(x0, x1, z, cor, r0=8, r1=COSTA - 9):
    rs = np.linspace(r0, r1, 60); v = [(meio(r) + x, r, Z0 + z) for r in rs for x in (x0, x1)]; ob('ciclovia', v, [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(len(rs) - 1)], mat(cor, .85, .04))
fita(-4.2, 4.2, .12, '#e0472e'); fita(-4.2, -3.4, .16, '#fff6e6'); fita(3.4, 4.2, .16, '#fff6e6')

# os coqueiros: fecham os dois lados, sem tapar o meio
for n, (a, d, alt, pende) in enumerate(((-13.5, 72, 11.5, 1.4), (13, 80, 12, -1.6), (-19, 56, 10.5, -1.0), (19.5, 60, 11, 1.2), (-26, 76, 12, 1.0), (27, 92, 11, -.8), (-33, 48, 10, 1.3), (34, 50, 10.5, -1.4), (-43, 66, 11.5, -1.1), (44, 70, 11, 1.0), (-52, 52, 10, .9), (53, 58, 10.5, -.9), (-60, 84, 11, 1.2), (61, 80, 11.5, -1.2), (-9.5, 101, 9, .9), (9, 104, 8.5, -.8))):
    for i, (x, y, dg) in enumerate(copias(*polar(a, d))): semeia(100 + n); GIRO_ = -dg; coqueiro(x, y, alt, 0, pende)
GIRO_ = 0.
# os guarda-sóis pela areia, com uma toalha ao lado
CORES = ('#ff3f6e', '#ffd23f', '#11b4c0', '#ff7a1f', '#8a55e0', '#2f8dff')
for n in range(34):
    rng.seed(300 + n); a = -65 + 130 * n / 34 + rng.uniform(-1.4, 1.4); d = rng.uniform(62, COSTA - 11)
    if abs(polar(a, d)[0] - meio(d)) < 8: d = COSTA - 10; a = math.copysign(max(abs(a), 6.5), a or 1)
    for L, x, y, g in em(a, d):
        tubo([(0, 0, 0), (0, 0, 2.4)], .09, mat('#fff6e6', .6, .02), L); torno([(0, 3.1), (1.0, 2.85), (2.1, 2.3), (2.05, 2.2)], mat(CORES[n % 6], .7, .03), L, 10); ob('toalha', [(.8, -1.6, .08), (2.4, -1.6, .08), (2.4, 1.2, .08), (.8, 1.2, .08)], [(0, 1, 2, 3)], mat(CORES[(n + 3) % 6], .8, .03), L)
# os veleiros
for n, (a, d, t, c) in enumerate(((-12.5, 150, 1.9, 1), (6.5, 135, 2.2, 0), (12.5, 215, 2.0, 2), (-4, 290, 2.3, 2), (-28, 170, 2.0, 0), (25, 160, 1.8, 1), (-47, 230, 2.2, 2), (46, 200, 2.0, 0), (60, 150, 1.6, 1), (-61, 160, 1.7, 1))):
    cor = mat(('#ff3b30', '#ffc81f', '#fff6e6')[c], .6, .02)
    for L, x, y, g in em(a, d):
        V_ = L @ Matrix.Scale(t, 4); ob('vela', [(.1, 0, 1.0), (2.8, 0, 1.2), (.1, 0, 7)], [(0, 1, 2)], cor, V_); ob('vela', [(-.2, 0, 1.1), (-2.0, 0, 1.2), (-.2, 0, 5.6)], [(0, 1, 2)], mat('#fff6e6', .6, .02), V_); bloco(-2.3, 2.9, -.6, .6, 0, .8, mat('#e8352b' if c != 0 else '#1f5fae', .6, .02), V_, .3)
# o farol vermelho e branco em cima da pedra
for L, x, y, g in em(-4.5, 190):
    FL = L @ Matrix.Scale(1.25, 4); semeia(71); pedra(FL @ Matrix.Translation((0, 0, 1.2)), 9, '', 71, (1.5, 1.2, .5), m=mat('#8a8d92', .9, .2, 1., .6, 3))
    for i in range(4): torno([(3.1 - i * .34, 3.0 + i * 4.4), (2.76 - i * .34, 3.0 + (i + 1) * 4.4)], mat('#e8352b' if i % 2 == 0 else '#fff6e6', .6, .03), FL, 24)
    torno([(2.3, 20.6), (2.3, 21.2), (1.3, 21.2), (1.3, 23.4), (1.9, 23.5), (0, 25.6)], mat('#2b2f3a', .4, .05), FL, 20); torno([(1.36, 21.5), (1.36, 23.1)], mat('#fff2b0', .3, 0, 3, 0, 40, 0, 0, None, 4.), FL, 20)
# os morros verdes e redondos atrás do mar
for n, (a, d, rr, h, cor, forma, sx) in enumerate(((-17, 620, 85, 76, '#3f9455', 2.4, 1.2), (13, 800, 150, 92, '#62ad82', 2.0, 1.4), (1, 1250, 240, 96, '#93c8c4', 1.9, 1.8), (32, 560, 110, 66, '#4a9a58', 2.2, 1.3), (-38, 700, 160, 100, '#5aa66a', 2.1, 1.3), (52, 900, 190, 105, '#72b494', 2.0, 1.4), (-58, 850, 180, 80, '#7cbc9c', 2.0, 1.5))):
    for i, (x, y, dg) in enumerate(copias(*polar(a, d))):
        antes = set(col.objects); semeia(500 + n); morro(0, 0, rr, h, cor, forma, sx)
        for o in set(col.objects) - antes: o.matrix_world = Matrix.Translation((x, y, 0)) @ Matrix.Rotation(-math.radians(a) - dg, 4, 'Z')
# tufos de capim de praia na areia de perto
for n in range(46):
    rng.seed(700 + n); a = rng.uniform(-65, 65); d = rng.uniform(40, 78)
    if abs(polar(a, d)[0] - meio(d)) < 7: continue
    for L, x, y, g in em(a, d):
        rng.seed(900 + n); v, f = [], []
        for i in range(16):
            u = rng.uniform(0, TAU); h = rng.uniform(.9, 1.9); k = len(v); v += [(math.cos(u) * .2 - .1, math.sin(u) * .2, 0), (math.cos(u) * .2 + .1, math.sin(u) * .2, 0), (math.cos(u) * (.4 + h * .5), math.sin(u) * (.4 + h * .5), h)]; f.append((k, k + 1, k + 2))
        ob('capim', v, f, mat('#7fae3a' if n % 3 else '#b9c558', .9, .1), L)
bruma('#d4ecf8', 150, 1600, .5); luz(); panorama()
im = Image.open(SAI); os.remove(SAI)
if SAIDA: im.save(SAIDA)
else: im.save(f'{DEST}/perto-praia.webp', quality=arg(5, 84), alpha_quality=70, method=6)
