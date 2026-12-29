"""O fundo e o chão da ladeira de skate (skate/chao.webp, morros.webp, mata.webp, nuvens.webp, capa.webp). Ficha: FICHA-CAMADA-9.md.
Rodar da pasta descida-3d:   python3 estudio/paisagem-skate.py chao|capa|nuvens|morros|mata [largura final] [amostras] [saída.png, só para rascunho]
As formas (casa, telhado, árvore, coqueiro, morro, nuvem, bandeirinhas...) são as do ladeira.py, lidas de lá sem mexer nele e sem rodar a cena dele.
morros e mata: panorama de 130 x 44 graus com a câmera no alto da ladeira (z = 0), o mar 30 m abaixo e o horizonte no meio da imagem, como o cena.js espera.
A faixa dá a volta: na mata, tudo o que há perto de uma ponta existe igual na outra (a cena se repete a cada 130 graus); nos morros, as duas pontas são só mar.
A fotografia sai 2,5 graus mais larga de cada lado e a sobra da direita é misturada na ponta esquerda, para a luz também emendar."""
import sys, os, math, random, ast
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
AQUI = os.path.dirname(os.path.abspath(__file__)); DEST = f'{AQUI}/../skate'; QUAL = sys.argv[1]; arg = lambda i, d: type(d)(sys.argv[i]) if len(sys.argv) > i else d
os.makedirs(DEST, exist_ok=True)

# ---------- o que não precisa do Blender ----------
def chao():                                                                  # asfalto que se repete: 512 px = 3 m de rua
    N = 512; r = np.random.default_rng(5)
    def ruido(passo, s):                                                     # ruído macio que dá a volta nas quatro bordas
        k = N // passo; g = np.random.default_rng(s).random((k, k)).astype('f'); g = np.tile(g, (3, 3)); im = Image.fromarray((g * 255).astype('u1')).resize((3 * N, 3 * N), Image.BICUBIC); return np.asarray(im).astype('f')[N:2 * N, N:2 * N] / 255
    def volta(desenha):                                                      # desenha nove vezes, para o que cruza a borda sair do outro lado
        im = Image.new('L', (3 * N, 3 * N), 0); d = ImageDraw.Draw(im)
        for i in range(3):
            for j in range(3): desenha(d, i * N, j * N)
        return im.crop((N, N, 2 * N, 2 * N))
    a = np.full((N, N, 3), (168., 166., 164.)); fino, medio, largo, mancha = ruido(2, 1), ruido(8, 2), ruido(64, 3), ruido(128, 4)
    a *= (.90 + .09 * (fino - .5) * 2 + .10 * (medio - .5) + .12 * (largo - .5) + .10 * (mancha - .5))[:, :, None]
    remendo = np.asarray(volta(lambda d, x, y: [d.rounded_rectangle((x + p, y + q, x + p + w, y + q + h), 14, fill=255) for p, q, w, h in ((300, 90, 150, 200),)]).filter(ImageFilter.GaussianBlur(2.5))).astype('f') / 255
    borda = np.asarray(volta(lambda d, x, y: [d.rounded_rectangle((x + p, y + q, x + p + w, y + q + h), 14, outline=255, width=3) for p, q, w, h in ((300, 90, 150, 200),)]).filter(ImageFilter.GaussianBlur(1.2))).astype('f') / 255
    a *= (1 - .05 * remendo * (.8 + .4 * medio) - .06 * borda)[:, :, None]; a[:, :, 2] += 2 * remendo
    def trinca(d, x, y):
        q = random.Random(8)
        for x0, y0, n in ((110, 60, 9), (150, 330, 7)):
            p = [(x + x0, y + y0)]
            for _ in range(n): x0 += q.uniform(-14, 14); y0 += q.uniform(6, 22); p.append((x + x0, y + y0))
            d.line(p, fill=255, width=2, joint='curve')
    a *= (1 - .22 * np.asarray(volta(trinca).filter(ImageFilter.GaussianBlur(.8))).astype('f') / 255)[:, :, None]
    s = r.random((N, N)); a[s > .988] = a[s > .988] * .55 + 100; a[s < .010] *= .80                # pedrinhas claras e furinhos
    brita = ruido(1, 6); a *= (.965 + .07 * brita)[:, :, None]
    Image.fromarray(np.clip(a, 0, 255).astype('u1')).save(f'{DEST}/chao.webp', quality=72, method=6)
def capa():                                                                  # a tela inicial: recorte 9 por 16 da imagem aprovada
    Image.open(f'{AQUI}/skate-proposta.webp').convert('RGB').crop((0, 110, 1080, 2030)).resize((540, 960), Image.LANCZOS).save(f'{DEST}/capa.webp', quality=62, method=6)
if QUAL == 'chao': chao(); sys.exit()
if QUAL == 'capa': capa(); sys.exit()

# ---------- as formas do ladeira.py, sem rodar a cena dele ----------
import bpy
from mathutils import Vector, Matrix
LARG = arg(2, {'mata': 2816, 'morros': 2304, 'nuvens': 2048}[QUAL]); AM = arg(3, 64); SAI = arg(4, ''); PASTA = os.environ.get('TMPDIR', '/tmp')
TAU = math.tau; INC = math.radians(13); rng = random.Random(7); nr = np.random.default_rng(7)
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; col = sc.collection; Q = Matrix.Rotation(-INC, 4, 'X'); MATS = {}
QUERO = {'BRANCO', 'OSSO', 'TELHA', 'VIDRO', 'FOLHA1', 'FOLHA2', 'IPE', 'BUG', 'CASCA', 'CB', 'grupos', 'CD', 'TD', 'casas', 'MAD', 'MAD2'}
def nomes(n): return {q.id for t in n.targets for q in ast.walk(t) if isinstance(q, ast.Name)}
arv = ast.parse(open(f'{AQUI}/ladeira.py').read()); exec(compile(ast.Module([n for n in arv.body if isinstance(n, ast.FunctionDef) or isinstance(n, ast.Assign) and nomes(n) <= QUERO], []), 'ladeira.py', 'exec'), globals())
MAR = -30.; BX = MAR + .85; ABRE, SOBRA, ALTO = 130., 2.5, 22.; LUGAR = None; GIRO = 0.; VOLTA = 360 / ABRE   # VOLTA: quantas vezes a faixa cabe na volta inteira
def terra(x, y):                                                             # a encosta que desce da câmera até a cidade baixa, quase no nível do mar
    r = math.hypot(x, y); a = math.atan2(x, y); t = min(1, max(0, (r - 60) / 55)); return (-3 - .30 * min(r, 60) - 8 * (t * (2 - t))) + 1.1 * math.sin(a * VOLTA * 3 + 1) * math.sin(min(1, r / 115) * math.pi)
def aPrumo(x, y, h=0, gira=0): return LUGAR if LUGAR is not None else Matrix.Translation((x, y, terra(x, y) + h)) @ Matrix.Rotation(gira + GIRO, 4, 'Z')
def polar(a, r): return r * math.sin(math.radians(a)), r * math.cos(math.radians(a))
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
    else: im.save(f'{DEST}/{QUAL}.webp', quality={'mata': 86, 'morros': 82}[QUAL], method=6)
    os.remove(f)

# ---------- nuvens gordinhas: fila que se repete, vista de frente ----------
if QUAL == 'nuvens':
    mN = bpy.data.materials.new('nuvem'); mN.use_nodes = True; b = mN.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (1, 1, 1, 1); b.inputs['Roughness'].default_value = 1; b.inputs['Emission Color'].default_value = (.80, .88, 1, 1); b.inputs['Emission Strength'].default_value = .30
    P, A = 90., 15.                                                          # no jogo a faixa é esticada para os lados (1,4 a 1,8 vez): aqui ela é fotografada larga e apertada para 4 por 1
    for k, (x, z, t, semente) in enumerate(((10, -3.6, 4.0, 1), (31, 1.2, 2.3, 2), (47, -4.6, 3.4, 3), (64, -.6, 2.6, 6), (80, -4.2, 3.7, 4), (88, 2.6, 1.6, 7))):
        for v in (-1, 0, 1): nuvem(x - P / 2 + v * P, 30 + k * 3, z + .3, t, semente); bpy.data.objects['n%d' % semente].name = f'nuvem{k}_{v}'
    luz(); c = bpy.data.objects.new('c', bpy.data.cameras.new('c')); col.objects.link(c); sc.camera = c; c.rotation_euler = (math.pi / 2, 0, 0); c.location = (0, -50, 0); c.data.type = 'ORTHO'; c.data.ortho_scale = P; c.data.clip_end = 500
    f = f'{PASTA}/_nuvens.png'; fotografa(f, round(LARG * 2 * P / A / 8) , round(LARG * 2 / 8)); im = Image.open(f).convert('RGBA').resize((LARG, LARG // 4), Image.LANCZOS)
    im.save(SAI) if SAI else im.save(f'{DEST}/nuvens.webp', quality=80, method=6); os.remove(f); sys.exit()

# ---------- morros: o mar, os barquinhos e os morros redondos ----------
if QUAL == 'morros':
    m = bpy.data.materials.new('mar'); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = .22; g = nt.nodes.new('ShaderNodeNewGeometry'); cd = nt.nodes.new('ShaderNodeCameraData'); r = nt.nodes.new('ShaderNodeMapRange'); r.inputs[1].default_value = 180; r.inputs[2].default_value = 1100; nt.links.new(cd.outputs['View Distance'], r.inputs[0]); cr = nt.nodes.new('ShaderNodeValToRGB'); cr.color_ramp.elements[0].color = (*lin('#5fdccb'), 1); cr.color_ramp.elements[1].color = (*lin('#2b8fd0'), 1); e = cr.color_ramp.elements.new(.22); e.color = (*lin('#22b4c8'), 1); nt.links.new(r.outputs[0], cr.inputs[0]); nt.links.new(cr.outputs[0], b.inputs['Base Color']); w = nt.nodes.new('ShaderNodeTexNoise'); w.inputs['Scale'].default_value = .16; w.inputs['Detail'].default_value = 5; nt.links.new(g.outputs['Position'], w.inputs[0]); bu = nt.nodes.new('ShaderNodeBump'); bu.inputs['Strength'].default_value = .35; bu.inputs['Distance'].default_value = 1.2; nt.links.new(w.outputs[0], bu.inputs['Height']); nt.links.new(bu.outputs[0], b.inputs['Normal'])
    ob('mar', [(-20000, 20, MAR), (20000, 20, MAR), (20000, 20000, MAR), (-20000, 20000, MAR)], [(0, 1, 2, 3)], m)
    for a, d, r, h, cor, forma, sx in ((-10, 500, 82, 168, '#5b9a62', 2.8, 1.), (-23, 600, 115, 76, '#6aa56c', 2., 1.3), (13, 720, 125, 92, '#7fb494', 1.9, 1.5), (3, 1350, 270, 110, '#8fc0c0', 1.8, 1.9), (-43, 900, 220, 140, '#86b8ac', 2., 1.3), (36, 840, 180, 128, '#7fb49a', 2.1, 1.2),
                                      (51, 640, 100, 104, '#6aa56c', 2.3, 1.1), (-54, 680, 100, 96, '#63a068', 2.3, 1.1), (27, 450, 26, 24, '#5b9a62', 2.4, 1.2), (-33, 480, 20, 17, '#63a068', 2.4, 1.3), (-55, 1500, 100, 60, '#8fc0c0', 2., 1.3), (55, 1500, 95, 56, '#8fc0c0', 2., 1.3)):   # nas duas pontas da faixa só há mar, para a emenda não cortar morro
        x, y = polar(a, d); morro(x, y, r, h, cor, forma, sx)
    for o in col.objects:                                                    # malha mais fina, para a sombra não fazer degraus
        if o.name.startswith('morro'): q = o.modifiers.new('s', 'SUBSURF'); q.levels = q.render_levels = 2; o.cycles.shadow_terminator_offset = .3
    velas = [CB[0], CB[2], CB[3], CB[7], CB[1]]
    for k, (a, d, t) in enumerate(((-52, 430, 1.1), (-38, 360, 1.3), (-20, 400, 1.), (-2, 345, 1.25), (8, 470, 1.1), (21, 380, 1.35), (41, 440, 1.15), (53, 370, 1.3), (-60, 400, 1.2), (59, 450, 1.1))):
        x, y = polar(a, d); L = Matrix.Translation((x, y, MAR + .05)) @ Matrix.Rotation(math.radians(-a) + rng.uniform(-.5, .5), 4, 'Z') @ Matrix.Scale(t * 2.3, 4); ob('vela', [(0, 0, .6), (2.4, 0, .8), (0, 0, 6)], [(0, 1, 2)], BRANCO, L); ob('vela', [(-.2, 0, .8), (-1.6, 0, .9), (-.2, 0, 5)], [(0, 1, 2)], velas[k % 5], L); bloco(-1.8, 2.2, -.5, .5, 0, .55, BRANCO, L, .2)
    bruma('#bfe6f5', 350, 1800, .42); luz(); panorama(); sys.exit()

# ---------- mata: os sobrados nas ladeiras vizinhas, as árvores, as bandeirinhas e a cidade lá embaixo ----------
RUAS = (-52, -26, 0, 26, 52); COMECA = dict(zip(RUAS, (28, 46, 56, 28, 46))); BEIRA = 285; VISTO = ABRE / 2 + SOBRA + 16      # vizinhas nunca começam as duas de perto: as casas se atropelariam
def perto(a): q = min(RUAS, key=lambda q: abs((a - q + ABRE / 2) % ABRE - ABRE / 2)); return q, math.radians((a - q + ABRE / 2) % ABRE - ABRE / 2)
def naRua(x, y, folga=17):                                                   # este ponto cai em cima de uma das ladeiras (rua mais casas dos dois lados)?
    r = math.hypot(x, y); q, d = perto(math.degrees(math.atan2(x, y))); return abs(d) * r < (folga if r < 116 else 5.5) and r > COMECA[q] - 9
def copias(x, y):                                                            # o ponto e, se couber na fotografia, o mesmo ponto 130 graus para um lado ou para o outro
    a = math.degrees(math.atan2(x, y)); return [(x * math.cos(d) + y * math.sin(d), y * math.cos(d) - x * math.sin(d), d) for d in (math.radians(D) for D in (0, -ABRE, ABRE)) if abs(a + math.degrees(d)) < VISTO]
na, nrr = 220, 110; A_ = np.radians(np.linspace(-VISTO, VISTO, na)); R_ = 6 * (BEIRA / 6) ** np.linspace(0, 1, nrr)
ob('encosta', [(r * math.sin(a), r * math.cos(a), terra(r * math.sin(a), r * math.cos(a))) for a in A_ for r in R_], [(i * nrr + j, i * nrr + j + 1, (i + 1) * nrr + j + 1, (i + 1) * nrr + j) for i in range(na - 1) for j in range(nrr - 1)], mat('#74aa48', .95, .30, .09), liso=True)
def anel(r0, r1, z, m): ob('anel', [((r + 5 * math.sin(a * VOLTA * 3)) * math.sin(a), (r + 5 * math.sin(a * VOLTA * 3)) * math.cos(a), z) for a in A_ for r in (r0, r1)], [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(na - 1)], m)
anel(BEIRA - 52, BEIRA + 6, terra(0, 200) + .12, mat('#ffe6b0', .95, .06, .1)); anel(BEIRA + 5.5, BEIRA + 9, terra(0, 200) + .14, mat('#ffffff', .6, .02))
ASF, CALC = mat('#8f8c8a', .9, .12, .4), mat('#e6dcc8', .85, .12, .8)
for q in [q + D for q in RUAS for D in (-ABRE, 0, ABRE) if abs(q + D) < VISTO + 10]:      # o asfalto e as calçadas de cada ladeira, deitados na encosta
    u, la = Vector((math.sin(math.radians(q)), math.cos(math.radians(q)), 0)), Vector((math.cos(math.radians(q)), -math.sin(math.radians(q)), 0)); rs = np.linspace(COMECA[perto(q)[0]] - 7, BEIRA - 30, 90)
    for x0, x1, h, m in ((-3.6, 3.6, .12, ASF), (-5.6, -3.6, .26, CALC), (3.6, 5.6, .26, CALC)):
        v = []
        for r in rs: p = u * r; v += [(p.x + la.x * x0, p.y + la.y * x0, terra(p.x + la.x * x0, p.y + la.y * x0) + h), (p.x + la.x * x1, p.y + la.y * x1, terra(p.x + la.x * x1, p.y + la.y * x1) + h)]
        ob('rua', v, [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(len(rs) - 1)], m)
C = [('#ffd45c', '#1f7a6d', '#1f7a6d'), ('#ff8f7a', '#3b5fb0', '#fff3dc'), ('#4fb3e8', '#b5482a', '#fff3dc'), ('#fff3dc', '#2f6fc0', '#2f6fc0'), ('#b58be6', '#ffcf3f', '#fff3dc'), ('#7ecb9a', '#a83b2a', '#fff3dc'), ('#ff9f43', '#23675f', '#23675f'), ('#f58fb0', '#3f7a3a', '#3f7a3a')]
TIPOS = [(5.2, 'telha', 1, ''), (4.6, 'platibanda', 1, ''), (5.4, 'platibanda', 2, 'sacada'), (4.8, 'telha', 1, ''), (5.0, 'telha', 2, ''), (4.6, 'platibanda', 1, 'toldo'), (5.6, 'telha', 2, 'sacada')]
def sobrado(x, y, giro, larg, topo, andares, extra, cores, semente):         # a casa do ladeira.py, posta onde eu quiser, com telhado também atrás
    global LUGAR; alt = 3.35 if andares == 1 else 6.1; prof = 5.; LUGAR = Matrix.Translation((x, y, terra(x, y) + .2)) @ Matrix.Rotation(giro, 4, 'Z'); L = LUGAR
    casa(1, semente, larg, alt, cores[0], topo, cores[1], cores[2], andares, extra, prof); LUGAR = None; T = L @ Matrix.Translation((0, prof, 0)) @ Matrix.Rotation(math.pi, 4, 'Z'); w = larg / 2 + .28
    if topo == 'platibanda': telhado(-w + .3, w - .3, .32, prof * .5, alt - .02, 1.0, L); telhado(-w + .3, w - .3, -.3, prof * .5, alt - .02, 1.0, T); s = 1.0
    else: telhado(-w, w, -.55, prof * .5, alt - .02, 1.25, T); s = 1.25
    for q in (-1, 1): ob('oitao', [(q * larg / 2, 0, alt), (q * larg / 2, prof, alt), (q * larg / 2, prof / 2, alt + s)], [(0, 1, 2)], mat(cores[0], .85, .13, 1.6), L)
k = 0; CASAS, ARV, COQ, FAIXAS = [], [], [], []                              # primeiro só o lugar de cada coisa: árvore feita com a cena cheia demora muito
for q in RUAS:
    u, la = Vector((math.sin(math.radians(q)), math.cos(math.radians(q)), 0)), Vector((math.cos(math.radians(q)), -math.sin(math.radians(q)), 0))
    for s in (-1, 1):
        r = COMECA[q] + rng.uniform(0, 2); i = rng.randrange(7); w, topo, an, ex = TIPOS[(2, 6, 5, 4)[(k + (s > 0)) % 4]]; p = u * (r - 5.3) + la * s * 8.3   # a casa da esquina, de frente para quem olha
        CASAS.append((p.x, p.y, -math.atan2(p.x, p.y), w - .06, topo, an, ex, C[(k + 2 + (s > 0) * 3) % 8], rng.randrange(9)))
        while r < 106:
            w, topo, an, ex = TIPOS[i % 7]; p = u * (r + w / 2) + la * s * 5.7; fr = la * s
            CASAS.append((p.x, p.y, math.atan2(-fr.x, fr.y), w - .06, topo, an, ex if r < 80 else ('' if ex != 'toldo' else 'toldo'), C[(i * 3 + k) % 8], rng.randrange(9)))
            r += w; i += 1; k += 1
            if rng.random() < .16: p = u * (r + 1.6) + la * s * 8.5; ARV.append((p.x, p.y, 4.4, rng.choice([IPE, FOLHA1, FOLHA2, IPE]), 900, .30, 1.9, False)); r += 3.2      # beco com árvore
        for j, r in enumerate(np.arange(COMECA[q] + 5, 104, 9.5)):           # bandeirinhas de um lado ao outro, e uma árvore na calçada de vez em quando
            if s > 0: FAIXAS.append((u * r - la * 5.6, u * r + la * 5.6, k + j))
            p = u * (r + 4) + la * s * 4.7
            if j % 3 == (0 if s > 0 else 1): ARV.append((p.x, p.y, 4.3, IPE if (j + k) % 2 else FOLHA1, 800, .30, 1.6, False))
postos = []                                                                  # coqueiros e ipês atrás das casas, onde couber
while len(postos) < 44:
    x, y = polar(rng.uniform(-ABRE / 2, ABRE / 2), rng.uniform(25, 112))
    if naRua(x, y, 11.8) or not (naRua(x, y, 17.5) or math.hypot(x, y) < 46) or any(math.hypot(x - a, y - b) < 8 for a, b in postos): continue
    postos.append((x, y)); COQ.append((x, y, rng.uniform(10, 13.5), 0, rng.choice((-1.2, -.9, .9, 1.2)))) if len(postos) % 5 < 3 else ARV.append((x, y, 4.6, IPE if len(postos) % 5 == 3 else FOLHA1, 900, .32, 2., False))
def semeia(n): global nr; rng.seed(n); nr = np.random.default_rng(n)          # a cópia do outro lado da volta sai igualzinha
for lista, faz in ((ARV, arvore), (COQ, coqueiro)):
    for n, q in enumerate(lista):
        for x, y, d in copias(q[0], q[1]): semeia(n); GIRO = -d; faz(x, y, *q[2:]); GIRO = 0.
for n, q in enumerate(CASAS):
    for x, y, d in copias(q[0], q[1]): semeia(n); sobrado(x, y, q[2] - d, *q[3:])
for a, b, de in FAIXAS:
    for (ax, ay, d), (bx, by, _) in zip(copias(a.x, a.y), copias(b.x, b.y)): bandeiras(Vector((ax, ay, terra(ax, ay) + 5.6)), Vector((bx, by, terra(bx, by) + 5.4)), .8, .42, .42, de=de)
for i, v_f in grupos.items(): ob('bandeirinhas', v_f[0], v_f[1], CB[i])
semeia(77); qtd = 0                                                          # a cidade baixa
while qtd < 1500:
    a, r = rng.uniform(-ABRE / 2, ABRE / 2), rng.uniform(122, BEIRA - 46); x, y = polar(a, r)
    if naRua(x, y): qtd += .2; continue
    q = (rng.uniform(2, 3.6), rng.uniform(2, 3.2), rng.uniform(2.6, 6.5) if rng.random() < .8 else rng.uniform(7, 11), math.radians(-a) + rng.choice((0, math.pi / 2)) + rng.uniform(-.2, .2), rng.randrange(8)); qtd += 1
    for x, y, d in copias(x, y): casinha(x, y, terra(x, y), q[0], q[1], q[2], q[3] - d, q[4])
for c, (v, f) in casas.items(): ob('cidade', v, f, CD[c] if c < 8 else TD)
for cor, n in (('#4c8f34', 520), ('#6fae3c', 440), ('#e9b91d', 60), ('#e86aa6', 38)):
    v, f = [], []; j = 0
    while j < n:
        a, r = rng.uniform(-ABRE / 2, ABRE / 2), rng.uniform(22, BEIRA - 44) if rng.random() < .6 else rng.uniform(22, 125); x, y = polar(a, r)
        if naRua(x, y, 14): j += .2; continue
        t = rng.uniform(1.5, 3.1) * (.4 if r < 36 else .6 if r < 60 else 1); j += 1
        for x, y, d in copias(x, y): moita(v, f, x, y, terra(x, y) + 1.4, t)
    o = ob('moitas', v, f, mat(cor, .95, .25, .6), liso=True); q = o.modifiers.new('s', 'SUBSURF'); q.levels = q.render_levels = 2   # redondas, sem quinas
bruma('#c4e6f2', 110, 700, .38); luz(); panorama()
