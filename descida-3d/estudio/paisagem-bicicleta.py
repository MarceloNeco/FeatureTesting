"""O fundo e o chão da chapada, o primeiro lugar da descida de bicicleta (bicicleta/chao.webp, morros.webp, mata.webp, nuvens.webp, capa.webp), e os da mata, o segundo
(bicicleta/chao-floresta.webp e perto-floresta.webp: fatia 2). Ficha: FICHA-CAMADA-11.md.
Rodar da pasta descida-3d:   python3 estudio/paisagem-bicicleta.py chao|capa|nuvens|morros|mata|chao-floresta|perto-floresta [largura final] [amostras] [saída.png, só para rascunho]
É o irmão do paisagem-skate.py: mesmos tamanhos, mesma fotografia e mesma emenda. As formas (pedra, capim, árvore torta, buriti, mandacaru, cupinzeiro, arara, morro, nuvem...)
são as do trilha.py, a imagem aprovada, e as ferramentas são as do ladeira.py: lidas de lá sem mexer neles e sem rodar a cena deles.
morros e mata: panorama de 130 x 44 graus com a câmera no alto da chapada (z = 0) e o horizonte no meio da imagem, como o cena.js espera.
  mata (a camada de perto): a beirada da chapada. No meio a trilha desce; dos dois lados a chapada continua alta, com morros-testemunho de arenito, árvores tortas, buritis e capim dourado.
  morros (a camada de longe): os paredões das outras chapadas, o vale lá embaixo (a mata, depois a roça e a praia, por onde a descida vai passar) e um pedaço de mar com o farol.
  perto-floresta (a camada de perto da mata, no lugar da "mata" da chapada): de dentro da mata. Árvores altas de raiz em tábua fecham o horizonte dos dois lados, com cipós e vãos de céu no alto;
    no meio a trilha desce, e por cima das copas lá de baixo aparece um pouco do vale e do mar.
A faixa dá a volta: tudo o que há perto de uma ponta existe igual na outra (a cena se repete a cada 130 graus).
A fotografia sai 2,5 graus mais larga de cada lado e a sobra da direita é misturada na ponta esquerda, para a luz também emendar."""
import sys, os, math, random, ast
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
AQUI = os.path.dirname(os.path.abspath(__file__)); DEST = f'{AQUI}/../bicicleta'; QUAL = sys.argv[1]; arg = lambda i, d: type(d)(sys.argv[i]) if len(sys.argv) > i else d
os.makedirs(DEST, exist_ok=True)

# ---------- o que não precisa do Blender ----------
def chao():                                                                  # terra vermelha rachada que se repete: 512 px = 3 m de trilha
    N = 512; r = np.random.default_rng(5)
    def ruido(passo, s):                                                     # ruído macio que dá a volta nas quatro bordas
        k = N // passo; g = np.random.default_rng(s).random((k, k)).astype('f'); g = np.tile(g, (3, 3)); im = Image.fromarray((g * 255).astype('u1')).resize((3 * N, 3 * N), Image.BICUBIC); return np.asarray(im).astype('f')[N:2 * N, N:2 * N] / 255
    def volta(desenha, borra=0.):                                            # desenha nove vezes, para o que cruza a borda sair do outro lado
        im = Image.new('L', (3 * N, 3 * N), 0); d = ImageDraw.Draw(im)
        for i in range(3):
            for j in range(3): desenha(d, i * N, j * N)
        if borra: im = im.filter(ImageFilter.GaussianBlur(borra))
        return np.asarray(im.crop((N, N, 2 * N, 2 * N))).astype('f') / 255
    fino, medio, largo, mancha = ruido(2, 1), ruido(8, 2), ruido(64, 3), ruido(128, 4)
    a = np.full((N, N, 3), (164., 68., 42.)); a *= (.92 + .06 * (fino - .5) * 2 + .10 * (medio - .5) + .14 * (largo - .5) + .10 * (mancha - .5))[:, :, None]; a[:, :, 1] += 14 * (mancha - .45); a[:, :, 2] += 6 * (mancha - .45)
    # as rachaduras da terra seca: as divisas entre as placas (cada ponto do chão pertence à semente mais próxima)
    q = np.random.default_rng(11); sem = q.random((34, 2)) * N; sem = np.concatenate([sem + (i * N, j * N) for i in (-1, 0, 1) for j in (-1, 0, 1)]); y, x = np.mgrid[0:N, 0:N].astype('f')
    x = x + 7 * (ruido(32, 7) - .5); y = y + 7 * (ruido(32, 8) - .5); d = np.sqrt((x[:, :, None] - sem[:, 0]) ** 2 + (y[:, :, None] - sem[:, 1]) ** 2); o = np.argsort(d, 2)[:, :, :2]; d1, d2 = np.take_along_axis(d, o[:, :, :1], 2)[:, :, 0], np.take_along_axis(d, o[:, :, 1:], 2)[:, :, 0]
    placa = np.random.default_rng(12).random(len(sem) // 9)[o[:, :, 0] % (len(sem) // 9)]; racha = np.clip(1 - (d2 - d1) / (2.2 + 2.4 * medio), 0, 1) ** 1.5; beira = np.clip(1 - (d2 - d1) / 9, 0, 1)
    a *= (.97 + .06 * placa)[:, :, None]; a *= (1 + .07 * beira * (1 - racha))[:, :, None]; a = a * (1 - .62 * racha[:, :, None]) + np.array((86., 30., 16.)) * .62 * racha[:, :, None]
    # a marca de um pneu, que serpenteia e emenda de uma ponta à outra
    def pneu(d, x0, y0):
        for t in range(0, N, 9):
            cx = x0 + 150 + 26 * math.sin(t / N * math.tau)
            for s in (-1, 1): d.line([(cx, y0 + t), (cx + s * 7, y0 + t + 6)], fill=255, width=3)
    a *= (1 - .20 * volta(pneu, .9))[:, :, None]; a *= (1 - .07 * volta(lambda d, x0, y0: d.line([(x0 + 150 + 26 * math.sin(t / N * math.tau), y0 + t) for t in range(-4, N + 5, 4)], fill=255, width=19), 2.5))[:, :, None]
    # pedrinhas claras, com a sombra de um lado, e uns grãos soltos
    pd = random.Random(8); ped = [(pd.uniform(0, N), pd.uniform(0, N), pd.uniform(4, 9), pd.uniform(.6, 1)) for _ in range(15)]
    luz = volta(lambda d, x0, y0: [d.ellipse((x0 + px - t, y0 + py - t * k, x0 + px + t, y0 + py + t * k), fill=255) for px, py, t, k in ped], .7); som = volta(lambda d, x0, y0: [d.ellipse((x0 + px - t + 2.5, y0 + py - t * k + 3, x0 + px + t + 2.5, y0 + py + t * k + 3), fill=255) for px, py, t, k in ped], 1.6)
    a *= (1 - .35 * som * (1 - luz))[:, :, None]; a = a * (1 - luz[:, :, None]) + (np.array((224., 170., 124.)) * (.86 + .22 * fino)[:, :, None]) * luz[:, :, None]
    s = r.random((N, N)); a[s > .9935] = a[s > .9935] * .5 + np.array((120., 86., 60.)); a[s < .006] *= .78
    Image.fromarray(np.clip(a, 0, 255).astype('u1')).save(f'{DEST}/chao.webp', quality=arg(2, 72), method=6)
def capa():                                                                  # a tela inicial: recorte 9 por 16 da imagem aprovada, o mesmo das outras capas
    Image.open(f'{AQUI}/bicicleta-proposta.webp').convert('RGB').crop((0, 110, 1080, 2030)).resize((540, 960), Image.LANCZOS).save(f'{DEST}/capa.webp', quality=arg(2, 58), method=6)
def chaoFloresta():                                                          # terra escura e úmida da mata, com folhas caídas, raizinhas e a marca de um pneu: mesmo tamanho e mesma emenda do chão da chapada
    N = 512; r = np.random.default_rng(21); q = random.Random(22)
    def ruido(passo, s): k = N // passo; g = np.random.default_rng(s).random((k, k)).astype('f'); g = np.tile(g, (3, 3)); im = Image.fromarray((g * 255).astype('u1')).resize((3 * N, 3 * N), Image.BICUBIC); return np.asarray(im).astype('f')[N:2 * N, N:2 * N] / 255
    def volta(desenha, borra=0.):
        im = Image.new('L', (3 * N, 3 * N), 0); d = ImageDraw.Draw(im)
        for i in range(3):
            for j in range(3): desenha(d, i * N, j * N)
        if borra: im = im.filter(ImageFilter.GaussianBlur(borra))
        return np.asarray(im.crop((N, N, 2 * N, 2 * N))).astype('f') / 255
    def pinta(a, mascara, cor, forca=1.): m = (mascara * forca)[:, :, None]; return a * (1 - m) + np.array(cor, 'f') * m
    fino, medio, largo, mancha = ruido(2, 31), ruido(8, 32), ruido(64, 33), ruido(128, 34)
    a = np.full((N, N, 3), (104., 70., 46.)); a *= (.94 + .07 * (fino - .5) * 2 + .12 * (medio - .5) + .12 * (largo - .5) + .07 * (mancha - .5))[:, :, None]
    umido = np.clip((ruido(64, 35) * .55 + ruido(32, 38) * .45 - .53) * 6, 0, 1); a = pinta(a, umido, (66., 44., 30.), .55)                                         # manchas de terra molhada, mais escura
    limo = np.clip((ruido(32, 36) * .6 + ruido(16, 37) * .4 - .62) * 7, 0, 1); a = pinta(a, limo, (88., 104., 44.), .40)               # e um pouco de limo
    def pneu(d, x0, y0):                                                     # a marca de um pneu, que serpenteia e emenda de uma ponta à outra
        for t in range(0, N, 9):
            cx = x0 + 330 + 24 * math.sin(t / N * math.tau + 1)
            for s in (-1, 1): d.line([(cx, y0 + t), (cx + s * 7, y0 + t + 6)], fill=255, width=3)
    a *= (1 - .26 * volta(pneu, .9))[:, :, None]; a *= (1 - .09 * volta(lambda d, x0, y0: d.line([(x0 + 330 + 24 * math.sin(t / N * math.tau + 1), y0 + t) for t in range(-4, N + 5, 4)], fill=255, width=19), 2.5))[:, :, None]
    # raizinhas que atravessam a trilha: cada uma é uma linha torta, clara em cima e com a sombra de um lado
    RAIZ = [(q.uniform(0, N), q.uniform(0, N), q.uniform(0, math.tau), q.uniform(70, 150), q.uniform(2.5, 4.5), q.uniform(0, 9)) for _ in range(6)]
    def raizes(dx, dy): return lambda d, x0, y0: [d.line([(x0 + x + dx + t * math.cos(g) + 9 * math.sin(t * .06 + f) * -math.sin(g), y0 + y + dy + t * math.sin(g) + 9 * math.sin(t * .06 + f) * math.cos(g)) for t in np.arange(0, c, 4)], fill=255, width=round(w * (1 if dx == 0 else 1.5)), joint='curve') for x, y, g, c, w, f in RAIZ]
    a = pinta(a, volta(raizes(2, 3), 1.6), (40., 26., 18.), .55); a = pinta(a, volta(raizes(0, 0), .8), (128., 96., 66.), .9)
    # folhas caídas: amarelas, alaranjadas, marrons e umas verdes, cada uma com a sombra e o risco do meio
    FOLHA = [(q.uniform(0, N), q.uniform(0, N), q.uniform(0, math.tau), q.uniform(8, 12.5), q.uniform(.36, .5), q.choice((0, 0, 1, 1, 2, 3, 3, 4))) for _ in range(30)]
    def folha(x, y, g, c, k, dx=0, dy=0): return [(x + dx + c * math.cos(t) * math.cos(g) - c * k * math.sin(t) * (1 - .35 * math.cos(t)) * math.sin(g), y + dy + c * math.cos(t) * math.sin(g) + c * k * math.sin(t) * (1 - .35 * math.cos(t)) * math.cos(g)) for t in np.linspace(0, math.tau, 14)]
    a = pinta(a, volta(lambda d, x0, y0: [d.polygon(folha(x0 + x, y0 + y, g, c, k, 2.5, 3), fill=255) for x, y, g, c, k, _ in FOLHA], 1.8), (34., 22., 16.), .5)
    for n, cor in enumerate(((204., 160., 56.), (186., 104., 46.), (212., 136., 50.), (146., 86., 48.), (98., 140., 60.))):
        m = volta(lambda d, x0, y0: [d.polygon(folha(x0 + x, y0 + y, g, c, k), fill=255) for x, y, g, c, k, i in FOLHA if i == n], .6); a = pinta(a, m, cor, .96)
    a *= (1 - .30 * volta(lambda d, x0, y0: [d.line([(x0 + x - c * .9 * math.cos(g), y0 + y - c * .9 * math.sin(g)), (x0 + x + c * 1.25 * math.cos(g), y0 + y + c * 1.25 * math.sin(g))], fill=255, width=1) for x, y, g, c, k, _ in FOLHA], .5))[:, :, None]
    # pedrinhas e grãos soltos
    ped = [(q.uniform(0, N), q.uniform(0, N), q.uniform(3, 6), q.uniform(.6, 1)) for _ in range(12)]
    luz = volta(lambda d, x0, y0: [d.ellipse((x0 + px - t, y0 + py - t * k, x0 + px + t, y0 + py + t * k), fill=255) for px, py, t, k in ped], .7); som = volta(lambda d, x0, y0: [d.ellipse((x0 + px - t + 2, y0 + py - t * k + 2.5, x0 + px + t + 2, y0 + py + t * k + 2.5), fill=255) for px, py, t, k in ped], 1.5)
    a *= (1 - .4 * som * (1 - luz))[:, :, None]; a = pinta(a, luz, (150., 146., 132.)); s = r.random((N, N)); a[s > .994] = a[s > .994] * .5 + np.array((80., 64., 48.)); a[s < .007] *= .72
    Image.fromarray(np.clip(a, 0, 255).astype('u1')).save(f'{DEST}/chao-floresta.webp', quality=arg(2, 78), method=6)
if QUAL == 'chao': chao(); sys.exit()
if QUAL == 'chao-floresta': chaoFloresta(); sys.exit()
if QUAL == 'capa': capa(); sys.exit()

# ---------- as ferramentas do ladeira.py e as formas do trilha.py, sem rodar a cena de nenhum dos dois ----------
import bpy
from mathutils import Vector, Matrix
LARG = arg(2, {'mata': 2048, 'morros': 1280, 'nuvens': 2048, 'perto-floresta': 2048}[QUAL]); AM = arg(3, 64); SAI = arg(4, ''); PASTA = os.environ.get('TMPDIR', '/tmp')
TAU = math.tau; INC = math.radians(13); rng = random.Random(7); nr = np.random.default_rng(7)
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; col = sc.collection; Q = Matrix.Rotation(-INC, 4, 'X'); MATS = {}
def nomes(n): return {q.id for t in n.targets for q in ast.walk(t) if isinstance(q, ast.Name)}
def formas(arquivo, quero): arv = ast.parse(open(f'{AQUI}/{arquivo}').read()); exec(compile(ast.Module([n for n in arv.body if isinstance(n, ast.FunctionDef) or isinstance(n, ast.Assign) and nomes(n) <= quero], []), arquivo, 'exec'), globals())
formas('ladeira.py', set()); formas('trilha.py', {'hexa', 'sm', 'FOLHA1', 'FOLHA2', 'FOLHA3', 'IPE', 'CASCA', 'CASCA2', 'BRANCO', 'CB'})
VALE = -62.; MAR = VALE - 1.; BX = MAR + .85; ABRE, SOBRA, ALTO = 130., 2.5, 22.; VOLTA = 360 / ABRE; VISTO = ABRE / 2 + SOBRA + 16; BEIRA = 175   # VOLTA: quantas vezes a faixa cabe na volta inteira
def macio(a, b, x): t = min(1, max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t)
def desce(x, y): return macio(.30, .80, .5 + .5 * math.cos(math.atan2(x, y) * VOLTA))      # 1 no meio (a trilha desce por ali), 0 dos dois lados (a chapada continua alta)
def terra(x, y):                                                             # o chão da chapada: 13 graus ladeira abaixo até a beirada, e depois o barranco que cai até o vale
    r = math.hypot(x, y); a = math.atan2(x, y); return -2.2 - (.225 * min(r, 78) + 46 * macio(78, 112, r)) * (.16 + .84 * desce(x, y)) + 1.2 * math.sin(a * VOLTA * 3 + 1) * math.sin(min(1, r / 110) * math.pi) + .5 * math.sin(r * .21) * math.cos(a * VOLTA * 2)
def prumo(x, y, h=0, gira=0, esc=1.): return Matrix.Translation((x, y, terra(x, y) + h)) @ Matrix.Rotation(gira, 4, 'Z') @ Matrix.Scale(esc, 4)     # as formas do trilha.py passam a pisar no chão daqui
lugar = mundo = prumo
def aPrumo(x, y, h=0, gira=0): return Matrix.Translation((x, y, BX + h)) @ Matrix.Rotation(gira, 4, 'Z')
def polar(a, r): return r * math.sin(math.radians(a)), r * math.cos(math.radians(a))
def copias(x, y):                                                            # o ponto e, se couber na fotografia, o mesmo ponto 130 graus para um lado ou para o outro
    a = math.degrees(math.atan2(x, y)); return [(x * math.cos(d) + y * math.sin(d), y * math.cos(d) - x * math.sin(d), d) for d in (math.radians(D) for D in (0, -ABRE, ABRE)) if abs(a + math.degrees(d)) < VISTO]
def semeia(n): global nr; rng.seed(n); nr = np.random.default_rng(n)          # a cópia do outro lado da volta sai igualzinha
def bruma(cor, d0, d1, forca):                                               # o ar entre a câmera e o que está longe, em todo material
    for m in bpy.data.materials:
        if not m.use_nodes: continue
        nt = m.node_tree; o = next((n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL'), None)
        if not o or not o.inputs[0].links: continue
        de = o.inputs[0].links[0].from_socket; c = nt.nodes.new('ShaderNodeCameraData'); r = nt.nodes.new('ShaderNodeMapRange'); r.inputs[1].default_value = d0; r.inputs[2].default_value = d1; r.inputs[3].default_value = 0; r.inputs[4].default_value = forca; nt.links.new(c.outputs['View Distance'], r.inputs[0]); e = nt.nodes.new('ShaderNodeEmission'); e.inputs[0].default_value = (*lin(cor), 1); x = nt.nodes.new('ShaderNodeMixShader'); nt.links.new(r.outputs[0], x.inputs[0]); nt.links.new(de, x.inputs[1]); nt.links.new(e.outputs[0], x.inputs[2]); nt.links.new(x.outputs[0], o.inputs[0])
def luz():                                                                   # o mesmo sol e o mesmo céu da imagem aprovada
    s = bpy.data.objects.new('sol', bpy.data.lights.new('sol', 'SUN')); s.data.energy = 4.6; s.data.color = (1, .87, .66); s.data.angle = .018; col.objects.link(s); s.rotation_euler = Vector((-.62, -.40, .72)).to_track_quat('Z', 'Y').to_euler()
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; nt = w.node_tree; bg = nt.nodes['Background']; tc = nt.nodes.new('ShaderNodeTexCoord'); sp = nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(tc.outputs['Generated'], sp.inputs[0]); cr = nt.nodes.new('ShaderNodeValToRGB'); nt.links.new(sp.outputs[2], cr.inputs[0]); e = cr.color_ramp.elements; e[0].color = (*lin('#ffe9c4'), 1); e[1].color = (*lin('#1c6fd0'), 1); q = e.new(.10); q.color = (*lin('#b5e4f5'), 1); q = e.new(.32); q.color = (*lin('#4fb0ee'), 1); nt.links.new(cr.outputs[0], bg.inputs[0]); bg.inputs[1].default_value = .95
def fotografa(arquivo, w, h):
    sc.render.engine = 'CYCLES'; cy = sc.cycles; cy.device = 'CPU'; cy.samples = AM; cy.use_adaptive_sampling = True; cy.adaptive_threshold = .03; cy.use_denoising = True; cy.max_bounces = 4; cy.diffuse_bounces = 2; cy.sample_clamp_indirect = 4; sc.render.film_transparent = True; sc.view_settings.view_transform = 'Khronos PBR Neutral'
    sc.render.resolution_x, sc.render.resolution_y = w, h; sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'; sc.render.filepath = arquivo
    print('triângulos', sum(len(o.data.polygons) for o in col.objects if o.type == 'MESH'), 'peças', len(col.objects), flush=True); bpy.ops.render.render(write_still=True)
def panorama():                                                              # fotografa, endireita a altura (o jogo estica pela tangente) e emenda as pontas
    c = bpy.data.objects.new('c', bpy.data.cameras.new('c')); col.objects.link(c); sc.camera = c; c.rotation_euler = (math.pi / 2, 0, 0); d = c.data; d.type = 'PANO'; d.panorama_type = 'EQUIRECTANGULAR'; d.latitude_min, d.latitude_max = -math.radians(ALTO), math.radians(ALTO); d.longitude_min, d.longitude_max = -math.radians(ABRE / 2 + SOBRA), math.radians(ABRE / 2 + SOBRA); d.clip_end = 30000
    W, H = LARG, round(LARG / 2.81); wr = round(W * (ABRE + 2 * SOBRA) / ABRE); hr = round(wr * 2 * ALTO / (ABRE + 2 * SOBRA)); f = f'{PASTA}/_{QUAL}.png'; fotografa(f, wr, hr)
    a = np.asarray(Image.open(f).convert('RGBA')).astype('f') / 255; a[:, :, :3] *= a[:, :, 3:]                                    # cor já multiplicada pela transparência, para misturar direito
    t = math.tan(math.radians(ALTO)) * (1 - 2 * (np.arange(H) + .5) / H); y = (ALTO - np.degrees(np.arctan(t))) / (2 * ALTO) * hr - .5; i = np.clip(np.floor(y).astype(int), 0, hr - 2); p = (y - i)[:, None, None]; a = a[i] * (1 - p) + a[i + 1] * p
    s = (a.shape[1] - W) // 2; meio = a[:, s:s + W].copy(); depois = a[:, s + W:s + W + s]; k = (np.arange(s) / s)[None, :, None]; k = k * k * (3 - 2 * k); meio[:, :s] = meio[:, :s] * k + depois * (1 - k)
    al = meio[:, :, 3:]; meio[:, :, :3] = np.where(al > 0, meio[:, :, :3] / np.maximum(al, 1e-6), 0); im = Image.fromarray((np.clip(meio, 0, 1) * 255 + .5).astype('u1'), 'RGBA')
    if SAI: im.save(SAI)
    else: im.save(f'{DEST}/{QUAL}.webp', quality={'mata': 80, 'morros': 70, 'perto-floresta': 78}[QUAL], alpha_quality={'mata': 60, 'morros': 40, 'perto-floresta': 60}[QUAL], method=6)
    os.remove(f)

# ---------- o arenito da chapada ----------
def arenito(passo, capim='#d9a84a'):                                         # as camadas do paredão do trilha.py, com a grossura que eu pedir; o que olha para cima é capim dourado
    m = bpy.data.materials.new('arenito'); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = .92; g = nt.nodes.new('ShaderNodeNewGeometry'); sp = nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(g.outputs['Position'], sp.inputs[0])
    no = nt.nodes.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value = .85 / passo; no.inputs['Detail'].default_value = 3; nt.links.new(g.outputs['Position'], no.inputs[0]); so = nt.nodes.new('ShaderNodeMath'); so.operation = 'MULTIPLY_ADD'; so.inputs[1].default_value = .4 * passo; nt.links.new(no.outputs[0], so.inputs[0]); nt.links.new(sp.outputs[2], so.inputs[2])
    fr = nt.nodes.new('ShaderNodeMath'); fr.operation = 'MULTIPLY'; fr.inputs[1].default_value = 1 / passo; nt.links.new(so.outputs[0], fr.inputs[0]); fa = nt.nodes.new('ShaderNodeMath'); fa.operation = 'FRACT'; nt.links.new(fr.outputs[0], fa.inputs[0]); cr = nt.nodes.new('ShaderNodeValToRGB'); cr.color_ramp.interpolation = 'CONSTANT'; e = cr.color_ramp.elements; e[0].color = (*lin('#c24e2c'), 1); e[1].color = (*lin('#b8432a'), 1)
    for pos, c in ((.16, '#d9643a'), (.30, '#e8935c'), (.38, '#f1c08e'), (.44, '#cf5a33'), (.62, '#a93c27'), (.74, '#dd7a45'), (.86, '#e9a878')): q = e.new(pos); q.color = (*lin(c), 1)
    nt.links.new(fa.outputs[0], cr.inputs[0]); sn = nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(g.outputs['Normal'], sn.inputs[0]); mr = nt.nodes.new('ShaderNodeMapRange'); mr.inputs[1].default_value = .5; mr.inputs[2].default_value = .72; nt.links.new(sn.outputs[2], mr.inputs[0])
    n2 = nt.nodes.new('ShaderNodeTexNoise'); n2.inputs['Scale'].default_value = 2.2 / passo; nt.links.new(g.outputs['Position'], n2.inputs[0]); cc = nt.nodes.new('ShaderNodeValToRGB'); cc.color_ramp.elements[0].position = .38; cc.color_ramp.elements[0].color = (*lin('#8f9648'), 1); cc.color_ramp.elements[1].position = .56; cc.color_ramp.elements[1].color = (*lin(capim), 1); nt.links.new(n2.outputs[0], cc.inputs[0])
    x = nt.nodes.new('ShaderNodeMix'); x.data_type = 'RGBA'; nt.links.new(mr.outputs[0], x.inputs[0]); nt.links.new(cr.outputs[0], x.inputs[6]); nt.links.new(cc.outputs[0], x.inputs[7]); nt.links.new(x.outputs[2], b.inputs['Base Color']); return m
def mesa(x, y, r, h, semente, m, base, larga=1.):                           # morro-testemunho: pé de entulho, dois paredões com um degrau no meio e o topo chato
    q = random.Random(semente); n, ph = 72, q.random() * 9; perfil = ((1.62, -.04), (1.30, .09), (1.10, .20), (1.03, .22), (1.00, .40), (.99, .58), (.86, .60), (.83, .62), (.81, .80), (.80, .985), (.74, 1.), (.4, 1.012), (0, 1.02)); v = []
    for k, t in perfil:
        for i in range(n): a = i * TAU / n; e = 1 + .10 * math.sin(a * 3 + ph) + .07 * math.sin(a * 7 + ph * 2 + t * 3) + .035 * math.sin(a * 13 - ph) + (.02 * math.sin(a * 31 + ph) if .2 < t < .99 else 0); v.append((x + math.cos(a) * r * k * e * larga, y + math.sin(a) * r * k * e, base + h * t))
    return ob('mesa', v, [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(len(perfil) - 1) for i in range(n)], m)
def chaoDe(cores, escala, rug=.95):                                          # chão de manchas: capim dourado, moita verde e terra vermelha
    m = bpy.data.materials.new('chão'); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = rug; g = nt.nodes.new('ShaderNodeNewGeometry'); n = nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = escala; n.inputs['Detail'].default_value = 4; nt.links.new(g.outputs['Position'], n.inputs[0])
    cr = nt.nodes.new('ShaderNodeValToRGB'); e = cr.color_ramp.elements; e[0].position = cores[0][0]; e[0].color = (*lin(cores[0][1]), 1); e[1].position = cores[-1][0]; e[1].color = (*lin(cores[-1][1]), 1)
    for pos, c in cores[1:-1]: k = e.new(pos); k.color = (*lin(c), 1)
    nt.links.new(n.outputs[0], cr.inputs[0]); nt.links.new(cr.outputs[0], b.inputs['Base Color']); return m
def anel(r0, r1, z, m, n=160): A = np.radians(np.linspace(-VISTO, VISTO, n)); return ob('anel', [((r + .012 * r * math.sin(a * VOLTA * 3)) * math.sin(a), (r + .012 * r * math.sin(a * VOLTA * 3)) * math.cos(a), z) for a in A for r in (r0, r1)], [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(n - 1)], m)

# ---------- nuvens gordinhas: fila que se repete, vista de frente ----------
if QUAL == 'nuvens':
    mN = bpy.data.materials.new('nuvem'); mN.use_nodes = True; b = mN.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (1, 1, 1, 1); b.inputs['Roughness'].default_value = 1; b.inputs['Emission Color'].default_value = (.86, .88, 1, 1); b.inputs['Emission Strength'].default_value = .30
    P, A = 90., 15.                                                          # no jogo a faixa é esticada para os lados (1,4 a 1,8 vez): aqui ela é fotografada larga e apertada para 4 por 1
    for k, (x, z, t, semente) in enumerate(((7, -2.8, 3.6, 11), (24, 1.6, 2.1, 12), (41, -4.4, 4.1, 13), (58, .4, 2.4, 14), (71, -3.8, 3.0, 15), (84, 2.2, 1.8, 16))):
        for v in (-1, 0, 1): nuvem(x - P / 2 + v * P, 30 + k * 3, z + .3, t, semente); bpy.data.objects['n%d' % semente].name = f'nuvem{k}_{v}'
    luz(); c = bpy.data.objects.new('c', bpy.data.cameras.new('c')); col.objects.link(c); sc.camera = c; c.rotation_euler = (math.pi / 2, 0, 0); c.location = (0, -50, 0); c.data.type = 'ORTHO'; c.data.ortho_scale = P; c.data.clip_end = 500
    f = f'{PASTA}/_nuvens.png'; fotografa(f, round(LARG * 2 * P / A / 8) , round(LARG * 2 / 8)); im = Image.open(f).convert('RGBA').resize((LARG, LARG // 4), Image.LANCZOS)
    im.save(SAI) if SAI else im.save(f'{DEST}/nuvens.webp', quality=86, alpha_quality=60, method=6); os.remove(f); sys.exit()

# ---------- morros: as outras chapadas, o vale lá embaixo e um pedaço de mar ----------
if QUAL == 'morros':
    m = bpy.data.materials.new('mar'); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = .22; g = nt.nodes.new('ShaderNodeNewGeometry'); cd = nt.nodes.new('ShaderNodeCameraData'); r = nt.nodes.new('ShaderNodeMapRange'); r.inputs[1].default_value = 800; r.inputs[2].default_value = 2600; nt.links.new(cd.outputs['View Distance'], r.inputs[0]); cr = nt.nodes.new('ShaderNodeValToRGB'); cr.color_ramp.elements[0].color = (*lin('#5fdccb'), 1); cr.color_ramp.elements[1].color = (*lin('#2b8fd0'), 1); e = cr.color_ramp.elements.new(.22); e.color = (*lin('#22b4c8'), 1); nt.links.new(r.outputs[0], cr.inputs[0]); nt.links.new(cr.outputs[0], b.inputs['Base Color'])
    ob('mar', [(-20000, 20, MAR), (20000, 20, MAR), (20000, 20000, MAR), (-20000, 20000, MAR)], [(0, 1, 2, 3)], m)
    COSTA = 860; anel(60, 500, VALE, chaoDe(((.35, '#1f6a34'), (.5, '#2f8a3c'), (.65, '#57a83c')), .02)); anel(500, COSTA - 70, VALE + .2, chaoDe(((.35, '#7fc04a'), (.5, '#a8d45a'), (.62, '#e6d26a'), (.7, '#c9a24a')), .012)); anel(COSTA - 70, COSTA, VALE + .4, mat('#ffe6b0', .95, .06, .1)); anel(COSTA - .5, COSTA + 9, VALE + .6, mat('#ffffff', .6, .02))
    for cor, n, r0, r1, t0, t1 in (('#1f6a34', 520, 70, 500, 5, 11), ('#2f8a3c', 420, 70, 500, 5, 10), ('#57a83c', 150, 110, 520, 4, 8), ('#3f8f2c', 110, 520, COSTA - 90, 4, 7), ('#e0b21c', 24, 90, 500, 4, 7)):      # as copas da mata, vistas de cima, e as árvores soltas da roça
        v, f = [], []
        for j in range(n):
            x, y = polar(rng.uniform(-ABRE / 2, ABRE / 2), r0 + (r1 - r0) * rng.random() ** 1.4); t = rng.uniform(t0, t1)
            for x, y, d in copias(x, y): moita(v, f, x, y, VALE + t * .2, t)
        ob('copas', v, f, mat(cor, .95, .25, .1), liso=True)
    for a, d, w, p, cor in ((-30, 600, 50, 34, '#e6d26a'), (-12, 640, 60, 30, '#c98a4a'), (5, 590, 44, 40, '#f0dc7a'), (22, 650, 64, 28, '#b9dc6a'), (38, 610, 46, 36, '#c98a4a'), (-48, 650, 56, 30, '#f0dc7a'), (52, 660, 50, 32, '#e6d26a'), (-2, 700, 70, 26, '#b9dc6a'), (-22, 720, 52, 24, '#c98a4a'), (30, 730, 56, 24, '#f0dc7a')):   # as roças
        for x, y, g in copias(*polar(a, d)): ob('roça', [(-w, -p, 0), (w, -p, 0), (w, p, 0), (-w, p, 0)], [(0, 1, 2, 3)], mat(cor, .95, .12, .05), Matrix.Translation((x, y, VALE + .5)) @ Matrix.Rotation(-math.radians(a) - g + .3 * math.sin(a), 4, 'Z'))
    AR = arenito(38.)                                                        # as chapadas de longe: nenhuma encosta nas pontas da faixa, para a emenda não cortar paredão
    for n, (a, d, r, h, larga) in enumerate(((-42, 600, 115, 190, 1.5), (-23, 1150, 200, 235, 1.7), (28, 980, 150, 215, 1.6), (45, 540, 90, 172, 1.35), (-57, 1400, 150, 250, 1.3), (59, 1500, 160, 240, 1.3), (11, 2100, 250, 230, 1.9))):
        x, y = polar(a, d); mesa(0, 0, r, h, n + 11, AR, 0, larga).matrix_world = Matrix.Translation((x, y, VALE - 2)) @ Matrix.Rotation(-math.radians(a), 4, 'Z')
    for a, d, r, h, cor, forma, sx in ((-9, 1250, 170, 96, '#6aa56c', 2., 1.3), (-4, 1700, 260, 80, '#8fc0c0', 1.8, 1.8), (17, 1500, 150, 70, '#7fb494', 2.1, 1.4)): x, y = polar(a, d); morro(x, y, r, h, cor, forma, sx)      # os morros redondos do litoral
    for o in col.objects:                                                    # malha mais fina, para a sombra não fazer degraus
        if o.name.startswith('morro'): q = o.modifiers.new('s', 'SUBSURF'); q.levels = q.render_levels = 2; o.cycles.shadow_terminator_offset = .3
    FL = Matrix.Translation((*polar(3.5, COSTA + 60), MAR)) @ Matrix.Scale(2.2, 4); pedra(FL @ Matrix.Translation((0, 0, 1.5)), 9, '', 71, (1.5, 1.2, .45), m=mat('#8a8d92', .9, .2, 1., .6, 3))   # o farol do trilha.py, na sua pedra
    for i in range(4): torno([(2.6 - i * .32, 2.5 + i * 4.2), (2.28 - i * .32, 2.5 + (i + 1) * 4.2)], mat('#e8352b' if i % 2 else '#fff6e6', .6, .04), FL, 24)
    torno([(1.9, 19.3), (1.9, 19.7), (1.1, 19.7), (1.1, 21.6), (1.5, 21.7), (0, 23.4)], mat('#2b2f3a', .4, .05), FL, 20)
    for k, (a, d, t) in enumerate(((-9, COSTA + 130, 1.2), (1, COSTA + 260, 1.), (9, COSTA + 170, 1.3), (-3, COSTA + 420, 1.1), (14, COSTA + 330, 1.))):
        x, y = polar(a, d); L = Matrix.Translation((x, y, MAR + .05)) @ Matrix.Rotation(math.radians(-a) + rng.uniform(-.5, .5), 4, 'Z') @ Matrix.Scale(t * 5, 4); ob('vela', [(0, 0, .6), (2.4, 0, .8), (0, 0, 6)], [(0, 1, 2)], BRANCO, L); ob('vela', [(-.2, 0, .8), (-1.6, 0, .9), (-.2, 0, 5)], [(0, 1, 2)], CB[k % 5], L); bloco(-1.8, 2.2, -.5, .5, 0, .55, BRANCO, L, .2)
    bruma('#d6e6f2', 350, 2300, .58); luz(); panorama(); sys.exit()

# ---------- perto-floresta: de dentro da mata ----------
if QUAL == 'perto-floresta':
    BAIXO = 265.                                                             # onde a ladeira do meio chega ao vale
    def terra(x, y): r = math.hypot(x, y); a = math.atan2(x, y); return -2.2 - .225 * min(r, BAIXO) * (.16 + .84 * desce(x, y)) + 1.0 * math.sin(a * VOLTA * 3 + 1) * math.sin(min(1, r / 110) * math.pi) + .4 * math.sin(r * .21) * math.cos(a * VOLTA * 2)
    def meio(r): return 4 * math.sin(r / 24) * macio(16, 50, r)              # a trilha de terra escura, que desce pelo meio fazendo curva
    def bola(c, r, m, lugar_=None, esc=(1, 1, 1), sub=3):                    # a bola do trilha.py, feita sem passar pelos comandos do programa (com milhares de peças na cena, cada comando demora)
        import bmesh; b = bmesh.new(); bmesh.ops.create_icosphere(b, subdivisions=sub, radius=r); me = bpy.data.meshes.new('bola'); b.to_mesh(me); b.free(); me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); me.materials.append(m)
        o = bpy.data.objects.new('bola', me); col.objects.link(o); o.matrix_world = (lugar_ or Matrix()) @ Matrix.Translation(c) @ Matrix.Diagonal((*esc, 1)); return o
    na, nrr = 230, 110; A_ = np.radians(np.linspace(-VISTO, VISTO, na)); R_ = 4 * (330 / 4) ** np.linspace(0, 1, nrr)
    ob('chão da mata', [(r * math.sin(a), r * math.cos(a), terra(r * math.sin(a), r * math.cos(a))) for a in A_ for r in R_], [(i * nrr + j, i * nrr + j + 1, (i + 1) * nrr + j + 1, (i + 1) * nrr + j) for i in range(na - 1) for j in range(nrr - 1)], chaoDe(((.36, '#27431f'), (.48, '#44682a'), (.58, '#5a7a2e'), (.70, '#6b4a30')), .16), liso=True)
    v = []
    for r in np.linspace(8, 250, 200):
        for s in (-1, 1): x = meio(r) + s * (3.4 + .4 * math.sin(r * .4 + s)); v.append((x, r, terra(x, r) + .10))
    ob('trilha', v, [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(199)], mat('#7a5236', .95, .22, .35), liso=True)
    def espalha(n, r0, r1, folga, forca=1.3):                                # n lugares fora da trilha, mais deles perto que longe
        p = []
        while len(p) < n:
            x, y = polar(rng.uniform(-ABRE / 2, ABRE / 2), r0 + (r1 - r0) * rng.random() ** forca)
            if abs(x - meio(math.hypot(x, y))) > folga: p.append((x, y))
        return p
    # as árvores grandes, de raiz em tábua e cipó pendurado: de perto cada folha se vê; de longe, menos folhas e maiores
    CIPO = mat('#4c5a2a', .9, .2)
    for n, (x0, y0) in enumerate(espalha(130, 13, 150, 6.5)):
        d = math.hypot(x0, y0); semeia(500 + n); alt = rng.uniform(11.5, 17); cp = alt * rng.uniform(.28, .34); gira = rng.random() * 6; longe = 1 + d / 45
        for x, y, g in copias(x0, y0):
            semeia(500 + n); L = prumo(x, y, 0, gira - g); topo, cs = arvore(L, alt, (FOLHA2, FOLHA3, FOLHA1, FOLHA2, FOLHA3)[n % 5], round(1100 / longe), .32 * cp / 4.2 * longe ** .5, cp, .044 * alt, CASCA2, '#1f4f25', 5 if d < 80 else 0, 7)
            if d < 90: tubos([[L @ Vector((c[0] * q, c[1] * q, c[2] - r * .5)), L @ Vector((c[0] * q + .2, c[1] * q, c[2] - r * .5 - 2.5 - 4.5 * rng.random()))] for c, r in cs[:5] for q in (.55, .9)], .045, CIPO, None)
    # o fundo escuro, que fecha o horizonte dos dois lados (no meio não: lá a mata desce e deixa ver o vale)
    VERDE_ = mat('#1c4a24', .95, .2, .3)
    for n in range(110):
        semeia(700 + n); a = rng.uniform(-ABRE / 2, ABRE / 2); d = rng.uniform(95, 190)
        if desce(*polar(a, d)) > .55: continue
        t = rng.uniform(6, 10); h = rng.uniform(4, 15)
        for x, y, g in copias(*polar(a, d)): bola((0, 0, 0), t, VERDE_, Matrix.Translation((x, y, terra(x, y) + h)), (1, 1, .85), 2)
    # as copas da mata que desce e as do vale, vistas de cima
    for cor, n, r0, r1, t0, t1 in (('#1f6a34', 520, 120, 330, 5, 9), ('#2f8a3c', 420, 120, 330, 5, 9), ('#1f6a34', 380, 280, 640, 5, 11), ('#2f8a3c', 300, 280, 640, 5, 10), ('#57a83c', 120, 300, 660, 4, 8), ('#e0b21c', 10, 300, 600, 4, 7)):
        v, f = [], []
        for j in range(n):
            x, y = polar(rng.uniform(-ABRE / 2, ABRE / 2), r0 + (r1 - r0) * rng.random() ** 1.3); t = rng.uniform(t0, t1)
            for x, y, d in copias(x, y): moita(v, f, x, y, (terra(x, y) if math.hypot(x, y) < 330 else VALE) + t * .35, t)
        ob('copas', v, f, mat(cor, .95, .25, .1), liso=True)
    # o vale lá embaixo: a mata, a roça, a areia e o mar
    COSTA = 860; anel(BAIXO - 15, 640, VALE, chaoDe(((.35, '#1f6a34'), (.5, '#2f8a3c'), (.65, '#57a83c')), .02)); anel(640, COSTA - 70, VALE + .2, chaoDe(((.35, '#7fc04a'), (.5, '#a8d45a'), (.62, '#e6d26a'), (.7, '#c9a24a')), .012)); anel(COSTA - 70, COSTA, VALE + .4, mat('#ffe6b0', .95, .06, .1)); anel(COSTA - .5, COSTA + 9, VALE + .6, mat('#ffffff', .6, .02))
    ob('mar', [(-20000, 20, MAR), (20000, 20, MAR), (20000, 20000, MAR), (-20000, 20000, MAR)], [(0, 1, 2, 3)], mat('#22aac4', .25, .04, .02))
    # samambaias e capim na beira da trilha e no pé das árvores
    for n, (x0, y0) in enumerate(espalha(70, 7, 45, 4.2, 1.)):
        t = rng.uniform(.9, 1.9); gira = rng.random() * 6
        for x, y, g in copias(x0, y0): semeia(900 + n); samambaia([(prumo(x, y, .05, gira - g), t)], '#2f8a34', '#7fc43a')
    tufos = []
    for n, (x0, y0) in enumerate(espalha(160, 6, 60, 3.8, 1.2)):
        for x, y, g in copias(x0, y0): tufos.append((prumo(x, y, 0, n - g), 1. + math.hypot(x, y) / 40))
    semeia(1000); capim(tufos, '#3f8f2c', '#8fc43a', .5, 12, .05, 1.1)
    bruma('#cfe6d2', 35, 420, .42); luz()
    s = bpy.data.objects.new('clarão', bpy.data.lights.new('clarão', 'SUN')); s.data.energy = 1.1; s.data.color = (.86, 1, .82); s.data.use_shadow = False; col.objects.link(s); s.rotation_euler = Vector((0, -1, .45)).to_track_quat('Z', 'Y').to_euler()   # a claridade que entra pela mata, sem sombra, para o fundo não ficar mais escuro que as peças do jogo
    panorama(); sys.exit()

# ---------- mata: a beirada da chapada ----------
na, nrr = 230, 96; A_ = np.radians(np.linspace(-VISTO, VISTO, na)); R_ = 5 * (BEIRA / 5) ** np.linspace(0, 1, nrr)
ob('chapada', [(r * math.sin(a), r * math.cos(a), terra(r * math.sin(a), r * math.cos(a))) for a in A_ for r in R_], [(i * nrr + j, i * nrr + j + 1, (i + 1) * nrr + j + 1, (i + 1) * nrr + j) for i in range(na - 1) for j in range(nrr - 1)], chaoDe(((.34, '#c0683a'), (.44, '#d99a52'), (.52, '#dcae4c'), (.64, '#e6c060'), (.74, '#8f9648')), .09), liso=True)
def meio(r): return 5 * math.sin(r / 21) * macio(16, 50, r)                   # a trilha de terra vermelha, que desce pelo meio fazendo curva
v = []
for r in np.linspace(9, 112, 120):
    for s in (-1, 1): x = meio(r) + s * (4.6 + .5 * math.sin(r * .4 + s)); v.append((x, r, terra(x, r) + .10))
ob('trilha', v, [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(119)], mat('#c4532a', .95, .22, .35), liso=True)
AR = arenito(3.4); MESAS = ((-40, 92, 17, 25, 1.25), (-56, 138, 24, 31, 1.3), (-27, 150, 15, 20, 1.2), (34, 84, 13, 20, 1.2), (49, 128, 22, 30, 1.35), (24, 158, 14, 19, 1.1), (62, 100, 12, 16, 1.2))   # os morros-testemunho, dos dois lados da descida
for n, (a, d, r, h, larga) in enumerate(MESAS):
    for x, y, g in copias(*polar(a, d)): o = mesa(0, 0, r, h, n + 3, AR, 0, larga); o.matrix_world = Matrix.Translation((x, y, terra(x, y) - 1.5)) @ Matrix.Rotation(-math.radians(a) - g, 4, 'Z')
def livre(x, y, folga=0.):                                                   # fora da trilha e fora dos morros
    r = math.hypot(x, y); a = math.degrees(math.atan2(x, y)); return abs(x - meio(r)) > 7 + folga and all(math.hypot(x - px, y - py) > mr * 1.7 + folga for ma, md, mr, _, _ in MESAS for px, py, _ in copias(*polar(ma, md)))
def espalha(n, r0, r1, folga=0., forca=1.4):                                 # n lugares livres, mais deles perto que longe
    p = []
    while len(p) < n:
        x, y = polar(rng.uniform(-ABRE / 2, ABRE / 2), r0 + (r1 - r0) * rng.random() ** forca)
        if livre(x, y, folga) and all(math.hypot(x - a, y - b) > folga * 2 for a, b in p): p.append((x, y))
    return p
ARV = [(x, y, rng.uniform(3.6, 5.6), (IPE, IPE, FOLHA1, IPE, FOLHA2)[i % 5], rng.random() * 6) for i, (x, y) in enumerate(espalha(38, 27, 120, 2.2))]
BUR = [(x, y, rng.uniform(8.5, 11.5), rng.random() * 6) for x, y in ([polar(a, d) for a, d in ((-13, 30), (-17, 46), (-11, 62), (15, 36), (12, 54), (19, 70), (-31, 60), (36, 52))] + espalha(5, 60, 130, 4))]
MAN = [(x, y, rng.uniform(.9, 1.5)) for x, y in espalha(16, 24, 90, 2.)]; CUP = espalha(12, 24, 70, 1.5); PED = [(x, y, rng.uniform(.7, 2.2), rng.randrange(99)) for x, y in espalha(40, 22, 110, 1.5)]
for n, (x0, y0, alt, m_, gira) in enumerate(ARV):                            # árvores tortas: ipês amarelos e umas verdes
    for x, y, g in copias(x0, y0): semeia(n); arvore(prumo(x, y, 0, gira - g), alt, m_, 520, .30, alt * .42, alt * .045, CASCA2, '#e0a010' if m_ is IPE else '#2f6b28', 0, 5)
for n, (x0, y0, alt, gira) in enumerate(BUR):
    for x, y, g in copias(x0, y0): semeia(100 + n); buriti(x, y, alt, gira - g)
for n, (x0, y0, t) in enumerate(MAN):
    for x, y, g in copias(x0, y0): semeia(200 + n); mandacaru(x, y, t)
for n, (x0, y0) in enumerate(CUP):
    for x, y, g in copias(x0, y0): semeia(300 + n); cupinzeiro(prumo(x, y, 0, -g), 1.5, .5)
for n, (x0, y0, t, s) in enumerate(PED):
    for x, y, g in copias(x0, y0): pedra(prumo(x, y, t * .25, s - g), t, '#d9a273' if s % 2 else '#c98458', s)
tufos = []
for n, (x0, y0) in enumerate(espalha(420, 13, 120, 0., 1.8)):                 # capim dourado por todo lado, maior quanto mais longe (de longe uma touceira é um borrão)
    for x, y, g in copias(x0, y0): tufos.append((prumo(x, y, 0, n - g), 1.3 + math.hypot(x, y) / 30))
semeia(400); capim(tufos, '#e9c452', '#f6e08a', .55, 14, .05)
for x, y, h, gira, t, cores in ((-9, 30, 9.5, 2.6, 2.6, ('#e2262e', '#2a6fe0', '#ffd23f')), (13, 44, 13, 2.2, 2.8, ('#2a8ff0', '#2377e6', '#ffc61e'))):   # duas araras em voo
    passaro(Matrix.Translation((x, y, h)) @ Matrix.Rotation(gira, 4, 'Z') @ Matrix.Rotation(.25, 4, 'Y'), mat(cores[0], .5, .1), mat(cores[1], .5, .1), mat(cores[2], .5, .1), mat('#22232a', .4, .1), t, .7)
bruma('#f2dcb8', 60, 420, .40); luz(); panorama()
