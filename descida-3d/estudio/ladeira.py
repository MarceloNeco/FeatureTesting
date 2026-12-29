"""Imagem parada da ladeira de skate, para o dono aprovar antes de animar (Blender, sem serviço de fora). Ficha: FICHA-CAMADA-9.md.
Rodar da pasta descida-3d, depois do skatista.py: python estudio/ladeira.py PASTA SAIDA.png [largura 1080] [amostras 96] [x0 x1 y0 y1: só um pedaço]
Aqui z é para cima e a ladeira desce para +y. (x, y, h) = lado, quanto já desceu, altura sobre o asfalto, como nas regras do jogo."""
import bpy, sys, math, random, os
import numpy as np
from mathutils import Vector, Matrix
from PIL import Image, ImageDraw, ImageFilter
PASTA, SAI = sys.argv[1], sys.argv[2]; LARG = int(sys.argv[3]) if len(sys.argv) > 3 else 1080; AM = int(sys.argv[4]) if len(sys.argv) > 4 else 96; CORTE = [float(q) for q in sys.argv[5:9]]
TAU = math.tau; INC = math.radians(13); rng = random.Random(7); nr = np.random.default_rng(7)
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; col = sc.collection
Q = Matrix.Rotation(-INC, 4, 'X')                                            # tudo que anda na rua inclina com ela; casa e poste ficam a prumo
def S(x, y, h=0): return Q @ Vector((x, y, h))
def lin(h): c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]; return [q / 12.92 if q <= .04045 else ((q + .055) / 1.055) ** 2.4 for q in c]
# ---------- materiais ----------
MATS = {}
def mat(cor, rug=.6, var=.10, esc=3., relevo=0., escR=40., verniz=0., metal=0., pe=None, brilha=0.):
    k = (cor, rug, var, esc, relevo, escR, verniz, metal, pe, brilha)
    if k in MATS: return MATS[k]
    m = bpy.data.materials.new(cor); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']; c = lin(cor); b.inputs['Roughness'].default_value = rug; b.inputs['Metallic'].default_value = metal; b.inputs['Coat Weight'].default_value = verniz; b.inputs['Coat Roughness'].default_value = .15
    if brilha: b.inputs['Emission Color'].default_value = (*c, 1); b.inputs['Emission Strength'].default_value = brilha
    co = nt.nodes.new('ShaderNodeTexCoord'); n = nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = esc; n.inputs['Detail'].default_value = 5; nt.links.new(co.outputs['Object'], n.inputs[0]); r = nt.nodes.new('ShaderNodeMapRange'); r.inputs[1].default_value = .3; r.inputs[2].default_value = .7; r.inputs[3].default_value = 1 - var * 1.6; r.inputs[4].default_value = 1 + var; nt.links.new(n.outputs[0], r.inputs[0])
    x = nt.nodes.new('ShaderNodeVectorMath'); x.operation = 'SCALE'; x.inputs[0].default_value = c; nt.links.new(r.outputs[0], x.inputs['Scale']); fim = x.outputs[0]
    if pe:                                                                   # parede suja de chuva perto do chão
        g = nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(co.outputs['Object'], g.inputs[0]); q = nt.nodes.new('ShaderNodeMapRange'); q.inputs[1].default_value = -.2; q.inputs[2].default_value = 1.5; q.inputs[3].default_value = .55; q.inputs[4].default_value = 1; nt.links.new(g.outputs[2], q.inputs[0]); y = nt.nodes.new('ShaderNodeVectorMath'); y.operation = 'SCALE'; nt.links.new(fim, y.inputs[0]); nt.links.new(q.outputs[0], y.inputs['Scale']); fim = y.outputs[0]
    nt.links.new(fim, b.inputs['Base Color'])
    if relevo: n2 = nt.nodes.new('ShaderNodeTexNoise'); n2.inputs['Scale'].default_value = escR; n2.inputs['Detail'].default_value = 3; nt.links.new(co.outputs['Object'], n2.inputs[0]); bu = nt.nodes.new('ShaderNodeBump'); bu.inputs['Strength'].default_value = relevo; bu.inputs['Distance'].default_value = .02; nt.links.new(n2.outputs[0], bu.inputs['Height']); nt.links.new(bu.outputs[0], b.inputs['Normal'])
    MATS[k] = m; return m
def matImagem(im, rug=.8, relevo=0., escR=140, dois=False):
    f = f'{PASTA}/_t{len(bpy.data.images)}.png'; im.save(f); m = bpy.data.materials.new('img'); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']; t = nt.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(f); nt.links.new(t.outputs[0], b.inputs['Base Color']); b.inputs['Roughness'].default_value = rug
    if relevo: co = nt.nodes.new('ShaderNodeTexCoord'); n = nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = escR; n.inputs['Detail'].default_value = 4; nt.links.new(co.outputs['Object'], n.inputs[0]); bu = nt.nodes.new('ShaderNodeBump'); bu.inputs['Strength'].default_value = relevo; bu.inputs['Distance'].default_value = .012; nt.links.new(n.outputs[0], bu.inputs['Height']); nt.links.new(bu.outputs[0], b.inputs['Normal'])
    return m
def matFolha(cor, cor2, rug=.55, passa=.35):                                 # cada folha com um tom, e a luz atravessando
    m = bpy.data.materials.new('folha'); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']; o = nt.nodes.new('ShaderNodeObjectInfo'); g = nt.nodes.new('ShaderNodeNewGeometry'); r = nt.nodes.new('ShaderNodeMix'); r.data_type = 'RGBA'; r.inputs['A'].default_value = (*lin(cor), 1); r.inputs['B'].default_value = (*lin(cor2), 1); nt.links.new(g.outputs['Random Per Island'], r.inputs['Factor']); nt.links.new(r.outputs['Result'], b.inputs['Base Color']); b.inputs['Roughness'].default_value = rug; t = nt.nodes.new('ShaderNodeBsdfTranslucent'); nt.links.new(r.outputs['Result'], t.inputs[0]); mi = nt.nodes.new('ShaderNodeMixShader'); mi.inputs[0].default_value = passa; nt.links.new(b.outputs[0], mi.inputs[1]); nt.links.new(t.outputs[0], mi.inputs[2]); nt.links.new(mi.outputs[0], nt.nodes['Material Output'].inputs[0]); return m
# ---------- formas ----------
def ob(nome, v, f, m, lugar=None, liso=False, arred=0., uv=None):
    me = bpy.data.meshes.new(nome); me.from_pydata([tuple(map(float, q)) for q in v], [], [tuple(map(int, q)) for q in f]); me.update(); o = bpy.data.objects.new(nome, me); col.objects.link(o)
    if m: me.materials.append(m)
    if liso: me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    if uv is not None: u = me.uv_layers.new(name='uv'); [setattr(u.data[l.index], 'uv', uv[l.vertex_index]) for l in me.loops]
    if arred: b = o.modifiers.new('b', 'BEVEL'); b.width = arred; b.segments = 3; b.limit_method = 'ANGLE'; me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); w = o.modifiers.new('w', 'WEIGHTED_NORMAL')
    if lugar is not None: o.matrix_world = lugar
    return o
def bloco(x0, x1, y0, y1, z0, z1, m, lugar=None, arred=.02): return ob('bloco', [(x, y, z) for x in (x0, x1) for y in (y0, y1) for z in (z0, z1)], [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)], m, lugar, arred=min(arred, .45 * min(x1 - x0, y1 - y0, z1 - z0)))
def extruda(pts, y0, y1, m, lugar=None, arred=.015):                         # contorno em x,z, com espessura em y
    n = len(pts); v = [(x, y0, z) for x, z in pts] + [(x, y1, z) for x, z in pts]; return ob('ext', v, [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))] + [(i + n, (i + 1) % n + n, (i + 1) % n, i) for i in range(n)], m, lugar, arred=arred)
def torno(perfil, m, lugar=None, n=40, liso=True):                           # perfil (raio, z)
    k = len(perfil); v = [(r * math.cos(a * TAU / n), r * math.sin(a * TAU / n), z) for r, z in perfil for a in range(n)]; f = [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(k - 1) for i in range(n)]; return ob('torno', v, f, m, lugar, liso)
def tubo(pts, r, m, lugar=None, n=8, r1=None):
    c = bpy.data.curves.new('c', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = r; c.bevel_resolution = 3; c.use_fill_caps = True; s = c.splines.new('POLY'); s.points.add(len(pts) - 1)
    for i, p in enumerate(pts): s.points[i].co = (*p, 1); s.points[i].radius = 1 if r1 is None else 1 + (r1 / r - 1) * i / (len(pts) - 1)
    o = bpy.data.objects.new('t', c); col.objects.link(o); c.materials.append(m); s.use_smooth = True
    if lugar is not None: o.matrix_world = lugar
    return o
def lugarRua(x, y, h=0, gira=0): return Matrix.Translation(S(x, y, h)) @ Q @ Matrix.Rotation(gira, 4, 'Z')
def aPrumo(x, y, h=0, gira=0): return Matrix.Translation(S(x, y, h)) @ Matrix.Rotation(gira, 4, 'Z')
def folhas(nome, centros, tam, m, n):                                        # copa: muitas folhinhas dobradas, viradas para fora
    v, f = [], []; pesos = np.array([r ** 2 for _, r in centros]); pesos = pesos / pesos.sum()
    for _ in range(n):
        c, r = centros[nr.choice(len(centros), p=pesos)]; d = nr.normal(size=3); d /= np.linalg.norm(d); d[2] = d[2] if d[2] > -.55 else -d[2] * .5; p = np.array(c) + d * r * (1 - .22 * nr.random() ** 2) * np.array([1, 1, .82]); q = d + nr.normal(size=3) * .55; q /= np.linalg.norm(q); a = np.cross(q, nr.normal(size=3)); a /= np.linalg.norm(a); b = np.cross(q, a); s = tam * (.7 + .7 * nr.random()); k = len(v)
        v += [p - a * s, p + b * s * .42 + q * s * .12, p + a * s * .55 + b * s * .36 + q * s * .06, p + a * s * 1.1 - q * s * .15, p + a * s * .55 - b * s * .36 + q * s * .06, p - b * s * .42 + q * s * .12, p]; f += [(k, k + 6, k + 1), (k + 6, k + 2, k + 1), (k + 6, k + 3, k + 2), (k + 6, k + 4, k + 3), (k + 6, k + 5, k + 4), (k, k + 5, k + 6)]
    o = ob(nome, v, f, m, liso=True); return o
# ---------- as cores da rua ----------
BRANCO, OSSO = mat('#fff6e6', .7, .05), mat('#efe3cd', .8, .10, 4, .2)
def ruidoIm(w, h, passo, s): r = np.random.default_rng(s).random((h // passo + 2, w // passo + 2)).astype('f'); return np.asarray(Image.fromarray((r * 255).astype('u1')).resize((w, h), Image.BICUBIC)).astype('f') / 255
def asfalto():                                                               # 10,8 m de lado a lado por 21,6 m de descida, pintado para a festa
    W, H, k = 2400, 4800, 2400 / 10.8; im = Image.new('RGB', (W, H), '#98948f'); d = ImageDraw.Draw(im); X = lambda x: (x + 5.4) * k; Y = lambda y: H - y * k   # y = 0 é onde ela está; o que fica atrás dela cai no fim da imagem
    for a, b, c, e in ((-4.6, 2.2, 1.9, 1.5), (2.6, 8.2, 2.1, 2.6), (-3.4, 13.5, 1.5, 2.0), (1.0, 18.2, 2.6, 1.2)): d.rounded_rectangle((X(a), Y(b + e), X(a + c), Y(b)), 20, fill='#7f7c7b')
    for i in range(6): y = i * 3.6 + .5; d.rounded_rectangle((X(-.07), Y(y + 1.9), X(.07), Y(y)), 8, fill='#f3b62c')
    cores = ['#ff4f86', '#ffd23f', '#23b8b0', '#ff7a2f', '#7a5be0', '#7ccf3a']
    def estrela(x, y, r, c): d.polygon([(X(x + math.sin(i * TAU / 10) * r * (1 if i % 2 == 0 else .46)), Y(y + math.cos(i * TAU / 10) * r * (1 if i % 2 == 0 else .46))) for i in range(10)], fill=c)
    def flor(x, y, r, c, c2): [d.ellipse((X(x + math.cos(a * TAU / 6) * r * .62 - r * .4), Y(y + math.sin(a * TAU / 6) * r * .62 + r * .4), X(x + math.cos(a * TAU / 6) * r * .62 + r * .4), Y(y + math.sin(a * TAU / 6) * r * .62 - r * .4)), fill=c) for a in range(6)]; d.ellipse((X(x - r * .32), Y(y + r * .32), X(x + r * .32), Y(y - r * .32)), fill=c2)
    estrela(-2.75, 3.4, .72, '#ffd23f'); flor(1.35, 20.2, .62, '#23b8b0', '#fff1dc'); estrela(-1.5, 20.4, .55, '#ff7a2f'); flor(2.65, 4.6, .78, '#ff4f86', '#ffd23f'); flor(-3.1, 9.6, .8, '#23b8b0', '#fff1dc'); estrela(3.0, 11.6, .75, '#ff7a2f'); estrela(-2.4, 16.4, .8, '#ff4f86'); flor(2.7, 17.6, .8, '#7a5be0', '#ffd23f')
    for lado in (-1, 1):                                                     # barra de bandeirinhas pintada nas beiras
        for i in range(27): y = i * .8; c = cores[(i * 5 + (lado > 0) * 3) % 6]; x = lado * 4.55; d.polygon([(X(x - .26), Y(y + .1)), (X(x + .26), Y(y + .1)), (X(x + .26), Y(y + .72)), (X(x), Y(y + .5)), (X(x - .26), Y(y + .72))], fill=c)
        d.line((X(lado * 4.98), 0, X(lado * 4.98), H), fill='#f6eede', width=16)
    d.ellipse((X(1.25), Y(1.95), X(2.05), Y(1.15)), fill='#3f424b', outline='#8a8d96', width=9); [d.line((X(1.35), Y(1.25 + i * .1), X(1.95), Y(1.25 + i * .1)), fill='#6d717b', width=7) for i in range(1, 6)]
    r = random.Random(3)
    for _ in range(9):                                                       # trincas tapadas com piche
        x, y = r.uniform(-4, 4), r.uniform(0, 20); p = [(X(x), Y(y))]
        for _ in range(9): x += r.uniform(-.25, .25); y += r.uniform(.1, .4); p.append((X(x), Y(y)))
        d.line(p, fill='#56555a', width=7, joint='curve')
    a = np.asarray(im).astype('f'); base = np.abs(a - np.array([152, 148, 143])).sum(2) < 60; g = ruidoIm(W, H, 3, 1); m = ruidoIm(W, H, 40, 2); gg = ruidoIm(W, H, 240, 5); gasto = (g * .55 + m * .55 > .70) & ~base; a[gasto] = a[gasto] * .35 + np.array([152, 148, 143]) * .65; a *= (.80 + .22 * g + .16 * (m - .5) + .22 * (gg - .5))[:, :, None]; pedra = np.random.default_rng(9).random((H, W)) > .985; a[pedra] = a[pedra] * .6 + 95
    return Image.fromarray(np.clip(a, 0, 255).astype('u1'))
def calcada():                                                               # pedra portuguesa em onda, 1,8 m por 3,6 m
    W, H = 900, 1800; y, x = np.mgrid[0:H, 0:W].astype('f'); o = np.sin((y / H * 2 + .16 * np.sin(x / W * TAU)) * TAU) > .1; r = random.Random(4); im = Image.new('RGB', (W, H), '#b9ab95'); d = ImageDraw.Draw(im)
    for j in range(0, H, 25):
        for i in range(0, W, 25): e = o[min(H - 1, j + 12), min(W - 1, i + 12)]; q = r.uniform(.86, 1.08); c = (58, 62, 74) if e else (246, 236, 216); a = [(i + 2 + r.uniform(-2, 2), j + 2 + r.uniform(-2, 2)), (i + 22 + r.uniform(-2, 2), j + 2 + r.uniform(-2, 2)), (i + 22 + r.uniform(-2, 2), j + 22 + r.uniform(-2, 2)), (i + 2 + r.uniform(-2, 2), j + 22 + r.uniform(-2, 2))]; d.polygon(a, fill=tuple(min(255, int(k * q)) for k in c))
    return im
FIM = 112
mAsf = matImagem(asfalto(), .88, .55, 90); mCal = matImagem(calcada(), .75, .3, 60)
def faixa(x0, x1, h, y0, y1, m, larg, comp, n=60, esp=False):
    v, uv, f = [], [], []
    for i in range(n + 1): y = y0 + (y1 - y0) * i / n; v += [S(x0, y, h), S(x1, y, h)]; uv += [((0 if larg else x0), y / comp), ((x1 - x0) / larg if larg else x1, y / comp)]
    for i in range(n): f.append((2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2))
    if esp: uv = [(1 - a, b) for a, b in uv]
    return ob('faixa', v, f, m, uv=uv)
faixa(-5.4, 5.4, 0, -10, FIM, mAsf, 10.8, 21.6)
for s in (-1, 1):
    a, b = sorted((s * 5.6, s * 7.6)); faixa(a, b, .16, -10, FIM, mCal, 2., 3.6)
    for i in range(int((FIM + 10) / 1.2)): bloco(-.12, .12, -.585, .585, -.2, .17, mat('#f7efdf', .8, .16, 5, .3, 60), lugarRua(s * 5.5, -9.4 + i * 1.2), .035)
# ---------- a menina e o cachorro ----------
def escultura(nome, lugar, claro=1.):
    z = np.load(f'{PASTA}/{nome}.npz'); v = z['v']; me = bpy.data.meshes.new(nome); me.from_pydata(np.stack([v[:, 0], -v[:, 2], v[:, 1]], 1).tolist(), [], z['f'].tolist()); me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); a = me.color_attributes.new('cor', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.concatenate([z['cor'], z['liso'][:, None]], 1).astype('f').ravel())
    m = bpy.data.materials.new(nome); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']; c = nt.nodes.new('ShaderNodeVertexColor'); c.layer_name = 'cor'; nt.links.new(c.outputs[0], b.inputs['Base Color']); r = nt.nodes.new('ShaderNodeMapRange'); r.inputs[3].default_value = .85; r.inputs[4].default_value = .2; nt.links.new(c.outputs['Alpha'], r.inputs[0]); nt.links.new(r.outputs[0], b.inputs['Roughness']); b.inputs['Subsurface Weight'].default_value = .06; b.inputs['Subsurface Radius'].default_value = (.02, .01, .006); me.materials.append(m); o = bpy.data.objects.new(nome, me); col.objects.link(o); o.matrix_world = lugar; return o
escultura('menina', lugarRua(0, 0) @ Matrix.Rotation(math.radians(-5), 4, 'Z')); escultura('cachorro', lugarRua(6.15, 11.9, .16, math.radians(58)) @ Matrix.Scale(1.25, 4))
# ---------- obstáculos, com o tamanho das regras ----------
LAR, LARE = mat('#ff6a1f', .45, .06, 3, 0, 40, .3), mat('#fff8ea', .5, .04)
def cone(x, y):
    L = lugarRua(x, y, 0, rng.random()); bloco(-.37, .37, -.37, .37, 0, .07, LAR, L, .03); r = lambda z: .285 - .235 * (z - .07) / 1.08; z = [.07, .40, .58, .76, .90, 1.13]
    for i in range(5): torno([(r(z[i]) + .004 * (i % 2), z[i] + .001), (r(z[i + 1]) + .004 * (i % 2), z[i + 1])], (LARE if i % 2 else LAR), L)
    torno([(.335, .07), (.33, .10), (.29, .125)], LAR, L); torno([(.050, 1.13), (.047, 1.165), (.030, 1.18), (.0, 1.182)], LAR, L)
MAD, MAD2 = mat('#d99a52', .7, .28, 7, .4, 30), mat('#b87436', .7, .28, 7, .4, 30)
def caixote(L, w=.66, p=.62, a=.38, fruta=None):
    for i in range(3): z = .03 + i * a / 3; [bloco(-w / 2, w / 2, y - .012, y + .012, z, z + a / 3 - .03, MAD if (i + (y > 0)) % 2 else MAD2, L, .008) for y in (-p / 2, p / 2)]; [bloco(x - .012, x + .012, -p / 2, p / 2, z, z + a / 3 - .03, MAD2 if i % 2 else MAD, L, .008) for x in (-w / 2, w / 2)]
    for x in (-1, 1):
        for y in (-1, 1): bloco(x * (w / 2 - .035) - .025, x * (w / 2 - .035) + .025, y * (p / 2 - .035) - .025, y * (p / 2 - .035) + .025, 0, a + .015, MAD2, L, .008)
    bloco(-w / 2 + .02, w / 2 - .02, -p / 2 + .02, p / 2 - .02, .02, .05 if not fruta else a * .55, mat('#5b3a1c', .9), L)
    if fruta:
        for i in range(4):
            for j in range(4):
                bpy.ops.mesh.primitive_uv_sphere_add(segments=20, ring_count=12, radius=.082); o = bpy.context.object; o.data.polygons.foreach_set('use_smooth', [True] * len(o.data.polygons)); o.data.materials.append(fruta[(i + j * 3) % len(fruta)]); o.matrix_world = L @ Matrix.Translation((-w / 2 + .10 + i * .153, -p / 2 + .09 + j * .147, a * .62 + .085 * ((i + j) % 2) + .03))
def feira(x, y):                                                             # o "cubo": caixotes de feira, 1,4 m de largura, 1,2 m de altura
    lj = [mat('#ff9a1c', .45, .15, 30, .3, 90), mat('#ffb02e', .45, .15, 30, .3, 90)]; mg = [mat('#f2542d', .4, .3, 6), mat('#ffb02e', .4, .3, 6), mat('#8fbf3c', .4, .3, 6)]
    for i, (dx, dy, dz, g, fr) in enumerate(((-.35, 0, 0, .04, None), (.35, .02, 0, -.05, None), (-.34, .02, .39, -.06, mg), (.35, 0, .39, .05, None), (.33, .01, .78, -.03, lj))): caixote(lugarRua(x, y) @ Matrix.Translation((dx, dy, dz)) @ Matrix.Rotation(g, 4, 'Z'), fruta=fr)
def rampa(x, y):                                                             # 2,6 m por 3 m, borda a 0,9 m
    L = lugarRua(x, y); W, C, A = 1.3, 3., .9; m1, m2 = mat('#e9b56c', .55, .20, 5, .2, 24), mat('#23b8b0', .5, .06); n = 14; g = lambda t: A * (t * .75 + .25 * t * t)
    for k in range(5):
        x0 = -W + k * 2 * W / 5; v = []
        for i in range(n + 1): t = i / n; v += [(x0 + .012, -C / 2 + C * t, g(t)), (x0 + 2 * W / 5 - .012, -C / 2 + C * t, g(t)), (x0 + .012, -C / 2 + C * t, g(t) + .035), (x0 + 2 * W / 5 - .012, -C / 2 + C * t, g(t) + .035)]
        f = [q for i in range(n) for q in ((4 * i + 2, 4 * i + 3, 4 * i + 7, 4 * i + 6), (4 * i, 4 * i + 4, 4 * i + 5, 4 * i + 1), (4 * i, 4 * i + 2, 4 * i + 6, 4 * i + 4), (4 * i + 1, 4 * i + 5, 4 * i + 7, 4 * i + 3))] + [(0, 1, 3, 2), (4 * n, 4 * n + 2, 4 * n + 3, 4 * n + 1)]; ob('tabua', v, f, m1 if k % 2 else mat('#dba155', .55, .20, 5, .2, 24), L)
    for s in (-1, 1):
        for e in range(5): t0, t1 = e / 5, (e + 1) / 5; v = [(s * (W - .02), -C / 2 + C * t0, 0), (s * (W - .02), -C / 2 + C * t1, 0), (s * (W - .02), -C / 2 + C * t1, g(t1)), (s * (W - .02), -C / 2 + C * t0, g(t0))]; ob('lado', v + [(q[0] - s * .04, q[1], q[2]) for q in v], [(0, 1, 2, 3), (7, 6, 5, 4), (3, 2, 6, 7)], m2 if e % 2 else mat('#ffd23f', .5, .06), L)
    amar = mat('#ff4f86', .5, .05)
    for k in range(3):                                                       # setas pintadas na madeira
        t = .16 + k * .27; y0 = -C / 2 + C * t; h = lambda y: g((y + C / 2) / C) + .042; v = [(-.62, y0), (0, y0 + .42), (.62, y0), (.62, y0 + .24), (0, y0 + .66), (-.62, y0 + .24)]; ob('seta', [(a, b, h(b)) for a, b in v], [(0, 1, 4, 5), (1, 2, 3, 4)], amar, L)
def cavalete(y):                                                             # o "tronco": obra na rua, 0,45 m de altura, de lado a lado
    im = Image.new('RGB', (1024, 64), '#fff6e6'); d = ImageDraw.Draw(im); [d.polygon([(i * 128, 64), (i * 128 + 64, 64), (i * 128 + 128, 0), (i * 128 + 64, 0)], fill='#e8352b') for i in range(-1, 9)]; m = matImagem(im, .5)
    for k in range(4): L = lugarRua(-3.75 + k * 2.5, y, 0, .02 * (k % 2 - .5)); v = [(-1.18, -.03, .20), (1.18, -.03, .20), (1.18, -.03, .45), (-1.18, -.03, .45), (-1.18, .03, .20), (1.18, .03, .20), (1.18, .03, .45), (-1.18, .03, .45)]; ob('ripa', v, [(0, 1, 2, 3), (5, 4, 7, 6), (3, 2, 6, 7), (4, 5, 1, 0), (1, 5, 6, 2), (4, 0, 3, 7)], m, L, uv=[(0, 0), (1, 0), (1, 1), (0, 1)] * 2); [tubo([(x, -.22, 0), (x, 0, .33), (x, .22, 0)], .028, MAD2, L) for x in (-.95, .95)]
def varal(y):                                                                # o "galho": roupa no varal, passa quem agacha (vão de 1,02 m)
    for s in (-1, 1): tubo([(s * 5.25, y, -.1), (s * 5.25, y, 2.75)], .055, MAD2, Q, r1=.045); torno([(.20, 0), (.24, .06), (.22, .32), (.17, .36)], mat('#c9552f', .8, .15), lugarRua(s * 5.25, y))
    zz = lambda x: 2.55 - .34 * (1 - (x / 5.25) ** 2); tubo([(x, y, zz(x)) for x in np.linspace(-5.25, 5.25, 40)], .013, BRANCO, Q)
    pe = [('camisa', '#ffd23f', 1.0), ('toalha', '#23b8b0', 1.1), ('short', '#ff5a3c', .7), ('camisa', '#fff6e6', .95), ('lencol', '#f58fb0', 1.7), ('camisa', '#4a7be0', .95), ('toalha', '#ff8a3c', .95), ('short', '#7a5be0', .65), ('camisa', '#7ccf3a', .95)]; x = -4.85
    for q, (t, c, w) in enumerate(pe):
        n, h = 22, {'camisa': 1.0, 'toalha': 1.02, 'short': .62, 'lencol': 1.12}[t]; v, uv, f = [], [], []; ph = rng.random() * 6
        for j in range(n + 1):
            for i in range(n + 1):
                a, b = i / n, j / n; k = 1.
                if t == 'camisa': k = 1. if b < .30 else .70
                if t == 'camisa' and b < .30: caid = abs(a - .5) * .22
                else: caid = 0
                X_ = x + w / 2 + (a - .5) * w * k * (1 + .05 * b); onda = (.05 + .11 * b) * math.sin(a * 9 + ph + b * 1.5) + .16 * b * b; v.append((X_, y + onda, min(zz(X_), 9) - .01 - b * h - caid + .03 * b * math.sin(a * 5 + ph)))
        for j in range(n):
            for i in range(n):
                a = (i + .5) / n; b = (j + .5) / n
                if t == 'camisa' and b < .09 and abs(a - .5) < .13: continue
                if t == 'short' and b > .42 and abs(a - .5) < .035 + .05 * (b - .4): continue
                p = j * (n + 1) + i; f.append((p, p + 1, p + n + 2, p + n + 1))
        m = mat(c, .85, .07, 6); o = ob('roupa', v, f, m, Q, liso=True); s = o.modifiers.new('s', 'SOLIDIFY'); s.thickness = .014
        for a in (.06, .94): X_ = x + w * a; bloco(X_ - .013, X_ + .013, y - .022, y + .022, zz(X_) - .06, zz(X_) + .035, MAD, Q, .004)
        x += w + .13
cone(-2.15, 4.6); cone(-3.35, 5.1); feira(2.75, 8.4); rampa(-1.9, 13.2); cone(3.9, 13.6); feira(3.35, 18.8); varal(21.5); cavalete(31)
# estrela que se pega
def estrela(x, y, h): L = lugarRua(x, y, h, .5); p = [(math.sin(i * TAU / 10) * (.30 if i % 2 == 0 else .155), math.cos(i * TAU / 10) * (.30 if i % 2 == 0 else .155)) for i in range(10)]; extruda(p, -.055, .055, mat('#ffc81e', .25, .03, 3, 0, 40, .8, 0, None, .35), L, .04)
estrela(.55, 6.6, .75); estrela(-1.9, 17.0, 1.75); estrela(.3, 11., .75)
# balão d'água no ar, jogado por ela
def balao(x, y, h, c): e = lugarRua(x, y, h) @ Matrix.Rotation(1.1, 4, 'X') @ Matrix.Rotation(.3, 4, 'Y'); torno([(0, .13), (.05, .124), (.09, .10), (.118, .055), (.125, 0), (.112, -.06), (.08, -.115), (.040, -.155), (.016, -.175), (.014, -.182), (.030, -.20), (.0, -.198)], mat(c, .12, .02, 3, 0, 40, 1.), e)
balao(1.70, 2.5, 1.32, '#2f8bff')
AG = mat('#bfe9ff', .05, 0, 3, 0, 40, 1., 0, None, .25)
for i in range(9): q = 1 + i * .16; bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=3, radius=.030 - .0018 * i); o = bpy.context.object; o.matrix_world = Matrix.Translation(S(1.58 - .10 * i + rng.uniform(-.05, .05), 2.3 - .20 * i, 1.28 - .02 * i * i * .5 + rng.uniform(-.06, .06))); o.data.materials.append(AG); o.data.polygons.foreach_set('use_smooth', [True] * len(o.data.polygons))
# ---------- casas ----------
TELHA = [mat('#d2683a', .75, .30, 6, .3, 30), mat('#c55a30', .75, .30, 6, .3, 30)]; VIDRO = mat('#2b4a63', .08, .10, 2, 0, 40, .6)
def telhado(x0, x1, y0, y1, z, sobe, L):                                     # telha de barro, fileira por fileira; a água cai para a rua (-y)
    comp = math.hypot(y1 - y0, sobe); fil = max(3, int(comp / .36)); nx = int((x1 - x0) / .19) * 8; v, f = [], []; X = np.linspace(x0, x1, nx + 1)
    for r in range(fil):
        k = len(v)
        for e, t in enumerate((r / fil, (r + 1.12) / fil)): v += [(x, y0 + (y1 - y0) * t, z + sobe * t + .058 * abs(math.sin((x - x0) / .19 * math.pi)) ** .8 * (1 if int((x - x0) / .19) % 2 else .5) + (.040 if e == 0 else .0) + .02) for x in X]
        v += [(x, y0 + (y1 - y0) * r / fil, z + sobe * r / fil) for x in X]; f += [(k + i, k + i + 1, k + nx + 2 + i, k + nx + 1 + i) for i in range(nx)] + [(k + 2 * nx + 2 + i, k + 2 * nx + 3 + i, k + i + 1, k + i) for i in range(nx)]
    o = ob('telhas', v, f, TELHA[0], L, liso=False); o.data.materials.append(TELHA[1]); [setattr(p, 'material_index', 1) for p in o.data.polygons if rng.random() < .02]; bloco(x0 + .05, x1 - .05, y0 + .08, y1, z - .10, z + .01, OSSO, L)
def arco(w, h, curva, n=12): return [(-w / 2, 0), (w / 2, 0), (w / 2, h - curva)] + [(w / 2 * math.cos(a), h - curva + curva * math.sin(a)) for a in np.linspace(0, math.pi, n)[1:-1]] + [(-w / 2, h - curva)]
def planta(L, x, y, z, flor='#ff4f86', t=1.):
    M = L @ Matrix.Translation((x, y, z)) @ Matrix.Scale(t, 4); torno([(0, 0), (.11, 0), (.16, .24), (.18, .25), (.18, .30), (.14, .30), (.13, .25), (0, .25)], mat('#c9552f', .8, .15), M); o = folhas('planta', [((0, 0, .45), .23), ((.1, .02, .36), .16)], .075, FOLHA1, 130); o.matrix_world = M; o = folhas('flores', [((0, 0, .47), .26)], .05, matFolha(flor, '#fff1dc'), 34); o.matrix_world = M
FOLHA1, FOLHA2, IPE, BUG = matFolha('#3f8f2c', '#a4cc3e'), matFolha('#2f7a34', '#79b53a'), matFolha('#ffc414', '#ffe45a'), matFolha('#f0338a', '#ff7cc0')
def vao(L, x, z, w, h, tipo, cor, mold, curva=.0):
    M = L @ Matrix.Translation((x, 0, z)); c = max(curva, .001)
    extruda(arco(w + .26, h + .15, c + (.06 if curva else 0)) if curva else [(-w / 2 - .13, -.0), (w / 2 + .13, 0), (w / 2 + .13, h + .14), (-w / 2 - .13, h + .14)], -.055, .02, mold, M, .018); mc = mat(cor, .5, .08, 8)
    dentro = arco(w, h, c) if curva else [(-w / 2, 0), (w / 2, 0), (w / 2, h), (-w / 2, h)]
    if tipo == 'porta':
        extruda(dentro, -.075, -.02, mc, M, .008); m2 = mat(cor, .5, .08, 8.1)
        for s in (-1, 1): [bloco(s * w / 4 - w * .17, s * w / 4 + w * .17, -.095, -.07, z0 * h, z1 * h, m2, M, .02) for z0, z1 in ((.07, .36), (.42, .72))]
        bloco(-.012, .012, -.10, -.07, .02, h * .93, mat('#3a2417', .7), M, .004); o = torno([(0, .03), (.026, .02), (.03, 0), (.02, -.02)], mat('#ffcf5a', .25, 0, 3, 0, 40, 0, 1.), M @ Matrix.Translation((.07, -.10, h * .40)) @ Matrix.Rotation(math.pi / 2, 4, 'X'), 16)
    else:
        extruda(dentro, -.070, -.02, VIDRO, M, .004); [bloco(a, b, -.088, -.06, q, r, BRANCO, M, .006) for a, b, q, r in ((-.022, .022, .02, h * .97), (-w / 2 + .01, w / 2 - .01, h * .52 - .02, h * .52 + .02), (-w / 2, -w / 2 + .045, 0, h - c), (w / 2 - .045, w / 2, 0, h - c), (-w / 2, w / 2, 0, .045))]; bloco(-w / 2 - .2, w / 2 + .2, -.17, 0, -.10, .0, mold, M, .025)
        if tipo == 'folha':                                                   # venezianas abertas
            for s in (-1, 1):
                N = M @ Matrix.Translation((s * (w / 2 + .05), -.06, 0)) @ Matrix.Rotation(s * -.25, 4, 'Z'); a, b = sorted((0, s * w * .5)); bloco(a, b, -.025, .015, .0, h - c * .5, mc, N, .012); [bloco(a + .04, b - .04, -.045, -.02, q, q + .035, mc, N, .008) for q in np.arange(.08, h - c * .5 - .1, .075)]
def casa(lado, y, larg, alt, cor, topo='platibanda', porta='#1f7a6d', jan='#1f7a6d', andares=1, extra='', prof=5.):
    # frente em -y local, virada para a rua
    cx = 7.6 * lado; L = aPrumo(cx, y, .16, -lado * math.pi / 2); desce = math.tan(INC) * larg / 2; mold = BRANCO; pa = mat(cor, .85, .13, 1.6, .35, 22, 0, 0, 'pe'); fundo = -desce - .3
    bloco(-larg / 2, larg / 2, 0, prof, fundo, alt, pa, L, .05); base = mat({'#fff3dc': '#3f7fd0'}.get(cor, '#7d4a3a' if cor in ('#ff9f43', '#ffd45c') else '#f4e6cf'), .85, .16, 3, .4, 20); bloco(-larg / 2 - .04, larg / 2 + .04, -.05, .3, fundo, .62, base, L, .03)
    for s in (-1, 1): bloco(s * larg / 2 - .17, s * larg / 2 + .17, -.07, .25, fundo, alt, mold, L, .03)
    if topo == 'platibanda':                                                 # frontão recortado
        w = larg / 2; p = [(-w - .1, 0), (w + .1, 0), (w + .1, .55), (w * .72, .55)] + [(w * .72 * math.cos(a) ** 1 if False else w * .60 * math.cos(a), .62 + .62 * math.sin(a)) for a in np.linspace(.0, math.pi, 17)] + [(-w * .72, .55), (-w - .1, .55)]; M = L @ Matrix.Translation((0, 0, alt)); extruda(p, -.08, .22, pa, M, .03); extruda([(a * 1.02, b + .09 if b > .1 else b + .02) for a, b in p], -.03, .18, mold, M, .03); bloco(-w - .16, w + .16, -.17, .1, -.13, .06, mold, M, .04); bloco(-w - .12, w + .12, -.12, .1, -.24, -.13, mold, M, .03)
        for s in (-1, 1): torno([(.0, 0), (.10, .0), (.07, .08), (.13, .18), (.12, .28), (.04, .36), (.0, .42)], mold, M @ Matrix.Translation((s * (w - .05), .07, .60)), 20)
        torno([(0, .035), (.18, .035), (.23, .0), (.23, -.04)], mold, M @ Matrix.Translation((0, -.10, .62)) @ Matrix.Rotation(math.pi / 2, 4, 'X'), 28); torno([(0, .05), (.14, .045), (.15, 0)], mat(jan, .5), M @ Matrix.Translation((0, -.10, .62)) @ Matrix.Rotation(math.pi / 2, 4, 'X'), 28)
    else: telhado(-larg / 2 - .28, larg / 2 + .28, -.55, prof * .5, alt - .02, 1.25, L); extruda([(-larg / 2, 0), (larg / 2, 0), (larg / 2, .02), (-larg / 2, .02)], 0, prof, pa, L @ Matrix.Translation((0, 0, alt)))
    n = max(2, round(larg / 1.75)); pos = [(-larg / 2 + larg * (i + .5) / n) for i in range(n)]; ip = (int(y) % n)
    for i, x in enumerate(pos):
        if i == ip: vao(L, x, -.02 - 0 * desce, 1.0, 2.25, 'porta', porta, mold, .22); bloco(x - .72, x + .72, -.34, .05, -.5, -.02 + 0, OSSO, L, .03)
        else: vao(L, x, .95, .82, 1.25, 'folha', jan, mold, .16)
    for a in range(1, andares):
        z = 2.95 * a; bloco(-larg / 2 - .06, larg / 2 + .06, -.09, .1, z - .12, z + .04, mold, L, .03)
        if extra == 'sacada':
            w = larg / 2 - .3; bloco(-w, w, -.85, .05, z - .02, z + .10, mold, L, .03); [vao(L, x, z + .10, .95, 2.1, 'folha', jan, mold, .2) for x in pos]; g = mat('#22343f', .4, .05, 3, 0, 40, .3); [tubo([(-w + .03, -.82, z + h), (w - .03, -.82, z + h)], .026, g, L) for h in (.20, 1.0)]; k = int(2 * w / .13)
            for i in range(k + 1): x = -w + .03 + (2 * w - .06) * i / k; tubo([(x, -.82, z + .10), (x, -.82 - .07 * (1 if i % 2 else 0), z + .5), (x, -.82, z + 1.0)], .011, g, L)
            for x in (-w * .75, 0, w * .7): planta(L, x, -.62, z + .10, rng.choice(['#ff4f86', '#ffd23f', '#ff7a2f']), 1.2)
        else: [vao(L, x, z + .75, .82, 1.3, 'folha', jan, mold, .16) for x in pos]
    if extra == 'toldo':                                                     # vendinha
        for i in range(12):
            x0 = -larg / 2 + .35 + (larg - .7) * i / 12; x1 = x0 + (larg - .7) / 12; m = mat('#e8352b', .8, .05) if i % 2 else BRANCO; v = [(x0, 0, 2.95), (x1, 0, 2.95), (x1, -.6, 2.80), (x0, -.6, 2.80), (x1, -1.15, 2.50), (x0, -1.15, 2.50)] + [((x0 + x1) / 2 + (x1 - x0) / 2 * math.cos(a), -1.16, 2.50 - .17 * math.sin(a)) for a in np.linspace(0, math.pi, 7)]; o = ob('toldo', v, [(0, 1, 2, 3), (3, 2, 4, 5), (6, 7, 8, 9, 10, 11, 12)], m, L); s = o.modifiers.new('s', 'SOLIDIFY'); s.thickness = .02
    if extra != 'nada' and extra != 'toldo': planta(L, pos[(ip + 1) % n] + .1, -.32, -.02 + (math.tan(INC) * -(pos[(ip + 1) % n]) * lado * -1) * 0 - .02, rng.choice(['#ff4f86', '#ffd23f', '#ffffff']), 1.35)
    return L
C = [('#ffd45c', '#1f7a6d', '#1f7a6d'), ('#ff8f7a', '#3b5fb0', '#fff3dc'), ('#4fb3e8', '#b5482a', '#fff3dc'), ('#fff3dc', '#2f6fc0', '#2f6fc0'), ('#b58be6', '#ffcf3f', '#fff3dc'), ('#7ecb9a', '#a83b2a', '#fff3dc'), ('#ff9f43', '#23675f', '#23675f'), ('#f58fb0', '#3f7a3a', '#3f7a3a')]
esq = [(5.2, 'telha', 1, ''), (4.6, 'platibanda', 1, ''), (5.4, 'platibanda', 2, 'sacada'), (4.8, 'telha', 1, ''), (5.0, 'platibanda', 2, ''), (4.6, 'platibanda', 1, ''), (5.6, 'telha', 2, 'sacada')]
dirr = [(4.8, 'platibanda', 1, ''), (5.6, 'telha', 2, 'sacada'), (4.8, 'platibanda', 1, 'toldo'), (5.2, 'platibanda', 1, ''), (4.8, 'telha', 1, ''), (5.2, 'platibanda', 2, 'sacada'), (4.6, 'telha', 1, '')]
for lado, lista, de in ((-1, esq, 0), (1, dirr, 4)):
    y, i = 4., 0
    while y < FIM - 6:
        w, topo, an, ex = lista[i % 7]; c = C[(i * 3 + de) % 8]; casa(lado, y + w / 2, w - .06, 3.35 if an == 1 else 6.1, c[0], topo, c[1], c[2], an, ex if y < 62 else 'nada'); y += w; i += 1
        if i == 3 and lado < 0 or i == 5 and lado > 0: y += 2.6                # beco, com árvore atrás
# ---------- árvores, coqueiros, postes, fios e bandeirinhas ----------
CASCA = mat('#8a6a4c', .9, .3, 9, .8, 25)
def arvore(x, y, alt, m, n, tam=.16, copa=1.6, calc=True):
    L = aPrumo(x, y, .1 if calc else 0); p = [Vector((0, 0, -.6)), Vector((.05, .02, alt * .3)), Vector((-.05, .06, alt * .62))]; tubo(p, .17, CASCA, L, r1=.11); cs = []
    for i in range(6): a = i * TAU / 6 + rng.random(); r = copa * (.55 + .25 * rng.random()); e = Vector((math.cos(a) * r, math.sin(a) * r, alt * (.86 + .16 * rng.random()))); tubo([p[2], p[2].lerp(e, .5) + Vector((0, 0, .15)), e], .075, CASCA, L, r1=.03); cs.append((tuple(e + Vector((0, 0, .25))), copa * (.48 + .16 * rng.random())))
    cs.append(((0, 0, alt * 1.12), copa * .66)); o = folhas('copa', cs, tam, m, n); o.matrix_world = L; mm = o.data.materials[0]
    for c, r in cs: bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=3, radius=r * .80); k = bpy.context.object; k.scale = (1, 1, .8); k.matrix_world = L @ Matrix.Translation(c) @ Matrix.Diagonal((1, 1, .8, 1)); k.data.materials.append(mat('#2f6b28' if m != IPE else '#e0a010', .9, .2)); k.data.polygons.foreach_set('use_smooth', [True] * len(k.data.polygons))
def coqueiro(x, y, alt, h=0, pende=.8):
    L = aPrumo(x, y, h); p = [Vector((pende * (t ** 2), 0, alt * t - .5 * (1 - t))) for t in np.linspace(0, 1, 14)]; tubo(p, .17, mat('#a58a68', .9, .3, 5, .8, 12), L, r1=.10); top = p[-1]; v, f = [], []
    for i in range(15):
        a = i * TAU / 15 + rng.random() * .3; e = rng.uniform(-.1, .75); comp = 2.5 + rng.random() * .6; ant = None
        for j in range(17):
            t = j / 16; pos = top + Vector((math.cos(a) * comp * t * (1 - .15 * t), math.sin(a) * comp * t * (1 - .15 * t), comp * (e * t - 1.05 * t * t) * .8)); w = .52 * math.sin(math.pi * min(1, t * .92 + .1)) ** .7; la = Vector((-math.sin(a), math.cos(a), 0)); fr = Vector((math.cos(a), math.sin(a), -.6)) * .22
            if ant is not None:
                for s in (-1, 1): k = len(v); v += [ant, pos, pos + la * s * w + fr - Vector((0, 0, w * .55)), ant.lerp(pos, .45) + la * s * w + fr - Vector((0, 0, w * .55))]; f += [(k, k + 1, k + 2, k + 3)]
            ant = pos
    o = ob('palma', v, f, matFolha('#4c9a35', '#9cc83c'), L)
arvore(-6.75, 12.2, 4.1, IPE, 6500, .13, 1.7); arvore(6.75, 26.5, 4.3, FOLHA1, 5200, .17, 1.8); arvore(-6.8, 38, 4.6, FOLHA2, 4200, .18, 1.9); arvore(6.8, 47, 4.4, IPE, 3800, .16, 1.8); arvore(-6.8, 58, 4.6, FOLHA1, 2600, .22, 1.9); arvore(6.8, 70, 4.6, FOLHA2, 2200, .22, 2.)
coqueiro(-9.2, 21.6, 8.2, 0, 1.2); coqueiro(9.4, 33.5, 9, 0, -1.2); coqueiro(-9.5, 55, 9.5, 0, 1.); coqueiro(9.5, 66, 10, 0, -.8)
CIM = mat('#b9b3a6', .9, .15, 3, .4, 18); FER = mat('#5a5f69', .5, .1, 5, 0, 40, .2)
postes = [(-6.05, 6.5), (6.05, 18.5), (-6.05, 31), (6.05, 44), (-6.05, 57), (6.05, 70)]
def noPoste(p, h): return aPrumo(p[0], p[1], .1) @ Vector((0, 0, h))
for i, p in enumerate(postes):
    L = aPrumo(*p, .1); tubo([(0, 0, -.5), (0, 0, 8.2)], .15, CIM, L, r1=.10); [bloco(-.75, .75, -.05, .05, z, z + .11, MAD2, L, .01) for z in (7.7, 7.0)]; [torno([(.03, 0), (.055, .03), (.035, .07), (.05, .10), (.0, .13)], mat('#d8efe8', .2, 0, 3, 0, 40, 1.), L @ Matrix.Translation((x, 0, z + .11)), 14) for z in (7.7, 7.0) for x in (-.65, -.25, .3, .65)]
    s = -1 if p[0] > 0 else 1; tubo([(0, 0, 6.2), (s * .7, 0, 6.65), (s * 1.5, 0, 6.72)], .035, FER, L); bloco(s * 1.5 - .28, s * 1.5 + .28, -.11, .11, 6.62, 6.74, FER, L, .04)
    if i % 2: torno([(0, 0), (.24, 0), (.26, .05), (.26, .72), (.22, .78), (0, .80)], mat('#9aa7ad', .45, .1, 4, 0, 40, .2), L @ Matrix.Translation((-s * .34, 0, 5.4)), 26)
def corda(a, b, cai, n=26): return [a.lerp(b, t) - Vector((0, 0, cai * 4 * t * (1 - t))) for t in np.linspace(0, 1, n)]
PRE = mat('#23262e', .6, 0)
for lado in (-1, 1):
    ps = [q for q in postes if q[0] * lado > 0]
    for a, b in zip(ps, ps[1:]): [tubo(corda(noPoste(a, z) + Vector((dx, 0, 0)), noPoste(b, z) + Vector((dx, 0, 0)), .7 + .12 * rng.random()), .014, PRE) for z, dx in ((7.85, -.6), (7.85, .3), (7.15, -.25), (7.15, .6), (5.9, 0), (5.75, .05))]
CB = [mat(c, .8, .04) for c in ('#ff4f86', '#ffd23f', '#23b8b0', '#ff7a2f', '#7a5be0', '#7ccf3a', '#fff6e6', '#3a8dff')]; grupos = {}
def bandeiras(a, b, cai, passo=.36, t=.30, de=0):
    p = corda(a, b, cai, 60); tubo(p, .010, BRANCO); comp = (b - a).length; n = int(comp / passo); u = (b - a).normalized()
    for i in range(n):
        q = (i + .5) / n; c = a.lerp(b, q) - Vector((0, 0, cai * 4 * q * (1 - q))); fr = Vector((-u.y, u.x, 0)); bal = fr * (.10 * math.sin(i * 1.9 + de)) ; g = grupos.setdefault((i * 3 + de) % 8, ([], [])); k = len(g[0]); w = t * .42; g[0].extend([c - u * w, c + u * w, c + u * w - Vector((0, 0, t * 1.25)) + bal, c - Vector((0, 0, t * .92)) + bal * .8, c - u * w - Vector((0, 0, t * 1.25)) + bal]); g[1].append((k, k + 1, k + 2, k + 3, k + 4))
for i, y in enumerate((14.5, 24.5, 34, 46, 60)): bandeiras(S(-7.5, y - 1.4 * (i % 2), 0) + Vector((0, 0, 5.4 - .3 * (i % 3))), S(7.5, y + 1.4 * (i % 2), 0) + Vector((0, 0, 5.2 + .3 * (i % 2))), .75, de=i)
for i, (v, f) in grupos.items(): ob('bandeirinhas', v, f, CB[i])
# ---------- fusca estacionado, meio na calçada ----------
def fusca(x, y, cor):
    L = lugarRua(x, y, .0) @ Matrix.Rotation(math.radians(3.5), 4, 'Y'); T = mat(cor, .28, .03, 2, 0, 40, 1.); CR = mat('#d8dde2', .15, 0, 3, 0, 40, 0, 1.); BOR = mat('#23252b', .8, .1)
    def casco(perf, larg, m, sub=0):                                          # perfil lateral (y, z) com meia largura por ponto
        n = 24; v, f = [], []
        for (yy, z0, z1, w) in perf:
            for i in range(n): a = i * TAU / n; c, s = math.cos(a), math.sin(a); e = .62; v.append((math.copysign(abs(c) ** e, c) * w * larg, yy, (z0 + z1) / 2 + math.copysign(abs(s) ** e, s) * (z1 - z0) / 2))
        k = len(perf)
        for j in range(k - 1): f += [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for i in range(n)]
        f += [tuple(range(n - 1, -1, -1)), tuple(range((k - 1) * n, k * n))]; o = ob('casco', v, f, m, L, liso=True); q = o.modifiers.new('s', 'SUBSURF'); q.levels = q.render_levels = 2; return o
    casco([(-1.98, .40, .50, .30), (-1.93, .34, .66, .62), (-1.7, .30, .86, .84), (-1.2, .27, 1.02, .95), (-.6, .26, 1.02, 1), (.2, .26, .99, 1), (.8, .27, .95, .95), (1.35, .30, .84, .82), (1.75, .34, .68, .62), (1.93, .40, .52, .34)], .68, T)
    casco([(-1.72, .75, .82, .62), (-1.45, .75, 1.10, .84), (-1.05, .75, 1.34, .93), (-.5, .75, 1.46, .96), (.02, .75, 1.45, .96), (.38, .75, 1.28, .92), (.68, .75, .95, .85)], .60, T)
    casco([(-1.60, 1.00, 1.06, .58), (-1.40, .98, 1.12, .66), (-1.18, .98, 1.27, .70), (-1.02, 1.05, 1.32, .60)], .60, VIDRO)
    for s in (-1, 1):
        for a, b in ((-.92, -.42), (-.34, .34)): ob('vidro', [(s * .585, a + .05, 1.02), (s * .585, b - .02, 1.02), (s * .555, b - (.18 if b > 0 else .02), 1.32), (s * .555, a + .10, 1.32)], [(0, 1, 2, 3)], VIDRO, L)
        for yy in (-1.22, 1.18):
            M = L @ Matrix.Translation((s * .66, yy, .31)) @ Matrix.Rotation(math.pi / 2, 4, 'Y'); torno([(.17, -.09), (.30, -.09), (.325, -.05), (.325, .05), (.30, .09), (.17, .09)], BOR, M, 32); torno([(0, s * .10), (.08, s * .095), (.10, s * .075), (.17, s * .085), (.18, s * .06)], CR, M, 28)
            v, f, n = [], [], 18                                             # paralama
            for j in range(9):
                b = -1 + j / 4
                for i in range(n + 1): a = math.pi * (-.08 + 1.16 * i / n); r = .43 - .09 * b * b; v.append((s * (.70 + .15 * b), yy + math.cos(a) * (r + .10 * (1 if math.cos(a) * (1 if yy < 0 else -1) < 0 else 0)), .31 + math.sin(a) * r))
            for j in range(8): f += [(j * (n + 1) + i, j * (n + 1) + i + 1, (j + 1) * (n + 1) + i + 1, (j + 1) * (n + 1) + i) for i in range(n)]
            o = ob('paralama', v, f, T, L, liso=True); q = o.modifiers.new('s', 'SOLIDIFY'); q.thickness = .02
        bpy.ops.mesh.primitive_uv_sphere_add(segments=20, ring_count=12, radius=1); o = bpy.context.object; o.matrix_world = L @ Matrix.Translation((s * .70, -1.60, .60)) @ Matrix.Diagonal((.065, .05, .11, 1)); o.data.materials.append(mat('#e02a20', .2, 0, 3, 0, 40, 1., 0, None, .3)); o.data.polygons.foreach_set('use_smooth', [True] * len(o.data.polygons)); bloco(s * .66 - .13, s * .66 + .13, -.75, .72, .24, .30, BOR, L, .03)
    tubo([(-.74, -1.86, .42), (-.5, -2.06, .42), (.5, -2.06, .42), (.74, -1.86, .42)], .045, CR, L); [tubo([(q, -2.06, .34), (q, -2.06, .60)], .03, CR, L) for q in (-.42, .42)]; bloco(-.20, .20, -2.03, -1.99, .50, .62, mat('#e9e4d8', .5), L, .01); [bloco(-.32 + i * .16, -.20 + i * .16, -1.66, -1.62, .915, .935, BOR, L @ Matrix.Translation((0, 0, -.02 * 0)), .004) for i in range(5)]
fusca(5.55, 16.2, '#37b6c9')
# pipa no céu
def pipa(p, t, c1, c2):
    a, b, c, d, o = Vector((0, 0, t)), Vector((t * .8, 0, t * .15)), Vector((0, .05 * t, -t)), Vector((-t * .8, 0, t * .15)), Vector((0, -.08 * t, .1 * t)); L = Matrix.Translation(p) @ Matrix.Rotation(.35, 4, 'Y'); ob('pipa', [a, b, o], [(0, 1, 2)], c1, L); ob('pipa', [b, c, o], [(0, 1, 2)], c2, L); ob('pipa', [c, d, o], [(0, 1, 2)], c1, L); ob('pipa', [d, a, o], [(0, 1, 2)], c2, L); r = [(math.sin(i * .5) * .35 * t * (i / 10), 0, -t - i * .22 * t) for i in range(24)]; tubo(r, .018 * t, BRANCO, L); [bloco(q[0] - .13 * t, q[0] + .13 * t, -.01, .01, q[2] - .04 * t, q[2] + .04 * t, (c1, c2)[i % 2], L, .001) for i, q in enumerate(r[3::3])]
pipa(Vector((-7.5, 62, 6.8)), 1.25, CB[0], CB[1]); pipa(Vector((9.5, 95, 9)), 1.4, CB[2], CB[6])
# ---------- lá embaixo: a cidade, a praia, o mar e os morros ----------
BX = S(0, FIM).z - 2
def chao(x0, x1, y0, y1, z, m): return ob('chao', [(x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z)], [(0, 1, 2, 3)], m)
v, f = [], []                                                                 # encosta verde dos dois lados
for j in range(61):
    y = -10 + j * 3.4
    for i in range(41):
        x = -100 + i * 5; b = max(S(0, min(y, FIM)).z - .3, BX - 1) if y <= FIM else BX - 1; fora = max(0, abs(x) - 12); v.append((x, y * math.cos(INC), b - 1.2 - fora * .05 + 1.4 * math.sin(x * .13 + y * .07) * min(1, fora / 10)))
for j in range(60): f += [(j * 41 + i, j * 41 + i + 1, (j + 1) * 41 + i + 1, (j + 1) * 41 + i) for i in range(40)]
ob('encosta', v, f, mat('#6aa544', .95, .25, .12), liso=True); chao(-900, 900, FIM - 8, 232, BX - .9, mat('#8fae5a', .95, .25, .05))
CD = [mat(c, .85, .05) for c in ('#ffe2a8', '#ffb9a0', '#bfe3f2', '#fff3dc', '#dcc7f0', '#ffd45c', '#f7a6bd', '#ffffff')]; TD = mat('#cf6a3e', .85, .15, 1.)
casas = {i: ([], []) for i in range(9)}
def casinha(x, y, z, w, p, h, g, c):
    a, b = math.cos(g), math.sin(g); P_ = lambda u, q, t: (x + u * a - q * b, y + u * b + q * a, z + t); v, f = casas[c]; k = len(v); v += [P_(u, q, t) for t in (-3, h) for u, q in ((-w, -p), (w, -p), (w, p), (-w, p))]; f += [(k + i, k + (i + 1) % 4, k + 4 + (i + 1) % 4, k + 4 + i) for i in range(4)]; v, f = casas[8]; k = len(v); W, Pp = w + .4, p + .4; v += [P_(-W, -Pp, h), P_(W, -Pp, h), P_(W, Pp, h), P_(-W, Pp, h), P_(-W, 0, h + p * .62), P_(W, 0, h + p * .62)]; f += [(k, k + 1, k + 5, k + 4), (k + 2, k + 3, k + 4, k + 5), (k + 1, k + 2, k + 5), (k + 3, k, k + 4)]
for _ in range(620):
    x, y = rng.uniform(-150, 150), rng.uniform(40, 196)
    if abs(x) < 15 and y < FIM * .985 + 4: continue
    z = max(S(0, min(y / math.cos(INC), FIM)).z - 1.4 - max(0, abs(x) - 12) * .05, BX - .9) if y < FIM else BX - .9; casinha(x, y, z, rng.uniform(2, 3.6), rng.uniform(2, 3.2), rng.uniform(2.6, 6.5), rng.uniform(-.25, .25) + rng.choice((0, math.pi / 2)), rng.randrange(8))
for c, (v, f) in casas.items(): ob('cidade', v, f, CD[c] if c < 8 else TD)
def moita(v, f, x, y, z, r):                                                 # copas de longe
    k = len(v); n, m = 9, 5
    for j in range(m + 1):
        for i in range(n): a, b = i * TAU / n, j / m * math.pi * .62; q = r * (1 + .12 * math.sin(i * 2.3 + j * 1.7 + x)); v.append((x + math.cos(a) * math.sin(b) * q, y + math.sin(a) * math.sin(b) * q, z + math.cos(b) * q * .95))
    for j in range(m): f += [(k + j * n + i, k + (j + 1) * n + i, k + (j + 1) * n + (i + 1) % n, k + j * n + (i + 1) % n) for i in range(n)]
for cor, qtd in (('#4c8f34', 420), ('#6fae3c', 330), ('#e9b91d', 34), ('#e86aa6', 26)):
    v, f = [], []
    for _ in range(qtd):
        x, y = rng.uniform(-150, 150), rng.uniform(30, 205)
        if abs(x) < 15 and y < FIM: continue
        z = max(S(0, min(y / math.cos(INC), FIM)).z - 1.4 - max(0, abs(x) - 12) * .05, BX - .9) if y < FIM else BX - .9; moita(v, f, x, y, z + 1.6, rng.uniform(1.5, 3.1))
    ob('moitas', v, f, mat(cor, .95, .25, .6), liso=True)
AREIA = mat('#ffe6b0', .95, .06, .1); v = []; n = 80
praia = [(x, 226 + 14 * math.sin(x * .011 + 1) + 5 * math.sin(x * .034)) for x in np.linspace(-700, 700, n)]; ob('areia', [(x, 200, BX - .7) for x, _ in praia] + [(x, y, BX - .75) for x, y in praia], [(i, i + 1, n + i + 1, n + i) for i in range(n - 1)], AREIA); ob('espuma', [(x, y - 1, BX - .70) for x, y in praia] + [(x, y + 2.6 + 1.2 * math.sin(x * .11), BX - .70) for x, y in praia], [(i, i + 1, n + i + 1, n + i) for i in range(n - 1)], mat('#ffffff', .6, .02))
m = bpy.data.materials.new('mar'); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = .22; g = nt.nodes.new('ShaderNodeNewGeometry'); s = nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(g.outputs['Position'], s.inputs[0]); r = nt.nodes.new('ShaderNodeMapRange'); r.inputs[1].default_value = 225; r.inputs[2].default_value = 900; nt.links.new(s.outputs[1], r.inputs[0]); cr = nt.nodes.new('ShaderNodeValToRGB'); cr.color_ramp.elements[0].color = (*lin('#5fdccb'), 1); cr.color_ramp.elements[1].color = (*lin('#2b8fd0'), 1); e = cr.color_ramp.elements.new(.16); e.color = (*lin('#22b4c8'), 1); nt.links.new(r.outputs[0], cr.inputs[0]); nt.links.new(cr.outputs[0], b.inputs['Base Color']); w = nt.nodes.new('ShaderNodeTexNoise'); w.inputs['Scale'].default_value = .16; w.inputs['Detail'].default_value = 5; nt.links.new(g.outputs['Position'], w.inputs[0]); bu = nt.nodes.new('ShaderNodeBump'); bu.inputs['Strength'].default_value = .35; bu.inputs['Distance'].default_value = 1.2; nt.links.new(w.outputs[0], bu.inputs['Height']); nt.links.new(bu.outputs[0], b.inputs['Normal']); chao(-9000, 9000, 215, 12000, BX - .85, m)
def morro(x, y, r, h, cor, forma=2.2, sx=1.):
    n, k = 72, 34; v, f = [], []; ph = rng.random() * 9
    for j in range(k + 1):
        t = j / k; q = (1 - t ** forma) ** (1 / 1.55)
        for i in range(n): a = i * TAU / n; e = 1 + .07 * math.sin(a * 5 + ph + t * 4) + .05 * math.sin(a * 11 + ph * 2 - t * 9) + .03 * math.sin(a * 23 + t * 17); v.append((x + math.cos(a) * r * q * e * sx, y + math.sin(a) * r * q * e, BX - 1 + h * t))
    f = [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(k) for i in range(n)]; ob('morro', v, f, mat(cor, .95, .30, .05, .45, .30), liso=True)
morro(-52, 520, 62, 92, '#5b9a62', 2.6); morro(-135, 560, 105, 58, '#6aa56c', 2., 1.3); morro(120, 700, 120, 70, '#7fb494', 1.9, 1.5); morro(40, 1250, 260, 78, '#8fc0c0', 1.8, 1.9); morro(-420, 1100, 260, 120, '#86b8ac', 2.0, 1.4); morro(420, 900, 200, 105, '#7fb49a', 2.1, 1.3)
for x, y, t in ((-8, 330, 1.), (34, 300, 1.2), (12, 420, 1.1)): L = Matrix.Translation((x, y, BX - .8)) @ Matrix.Rotation(rng.random(), 4, 'Z') @ Matrix.Scale(t * 1.7, 4); ob('vela', [(0, 0, .6), (2.4, 0, .8), (0, 0, 6)], [(0, 1, 2)], BRANCO, L); ob('vela', [(-.2, 0, .8), (-1.6, 0, .9), (-.2, 0, 5)], [(0, 1, 2)], CB[0], L); bloco(-1.8, 2.2, -.5, .5, 0, .55, BRANCO, L, .2)
# nuvens gordinhas
mN = bpy.data.materials.new('nuvem'); mN.use_nodes = True; b = mN.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (1, 1, 1, 1); b.inputs['Roughness'].default_value = 1; b.inputs['Emission Color'].default_value = (.80, .88, 1, 1); b.inputs['Emission Strength'].default_value = .38
def nuvem(x, y, z, t, seed):
    r = random.Random(seed); mb = bpy.data.metaballs.new('n'); mb.resolution = mb.render_resolution = .16; o = bpy.data.objects.new('n%d' % seed, mb); col.objects.link(o)
    for i in range(26): u = r.uniform(-1, 1); e = mb.elements.new(); q = (1 - abs(u) ** 1.6); e.co = (u * 3.0, r.uniform(-.6, .6), r.random() ** 1.3 * 1.55 * q); e.radius = .55 + .55 * q * r.random()
    o.matrix_world = Matrix.Translation((x, y, z)) @ Matrix.Diagonal((t, t, t * .92, 1)); mb.materials.append(mN)
for i, q in enumerate(((-250, 1500, 235, 46), (150, 1700, 330, 58), (330, 1400, 190, 38), (-60, 2100, 130, 30), (-520, 1700, 420, 60), (30, 1500, 470, 40))): nuvem(*q, i + 1)
# ---------- luz, céu e câmera ----------
s = bpy.data.objects.new('sol', bpy.data.lights.new('sol', 'SUN')); s.data.energy = 4.6; s.data.color = (1, .87, .66); s.data.angle = .018; col.objects.link(s); s.rotation_euler = Vector((-.62, -.40, .72)).to_track_quat('Z', 'Y').to_euler()
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; nt = w.node_tree; bg = nt.nodes['Background']; tc = nt.nodes.new('ShaderNodeTexCoord'); sp = nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(tc.outputs['Generated'], sp.inputs[0]); cr = nt.nodes.new('ShaderNodeValToRGB'); nt.links.new(sp.outputs[2], cr.inputs[0]); e = cr.color_ramp.elements; e[0].color = (*lin('#ffe9c4'), 1); e[1].color = (*lin('#1c6fd0'), 1); q = e.new(.10); q.color = (*lin('#b5e4f5'), 1); q = e.new(.32); q.color = (*lin('#4fb0ee'), 1); nt.links.new(cr.outputs[0], bg.inputs[0]); bg.inputs[1].default_value = .95
c = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); col.objects.link(c); sc.camera = c; D = 6 * .76; olho, alvo = S(.0, -D, .95 + D * .38), S(0, 7.2, .75); c.location = olho; c.rotation_euler = (alvo - olho).to_track_quat('-Z', 'Y').to_euler(); c.data.sensor_fit = 'VERTICAL'; c.data.angle = math.radians(78); c.data.clip_end = 20000
sc.render.engine = 'CYCLES'; cy = sc.cycles; cy.device = 'CPU'; cy.samples = AM; cy.use_adaptive_sampling = True; cy.adaptive_threshold = .02; cy.use_denoising = True; cy.max_bounces = 5; cy.diffuse_bounces = 3; cy.sample_clamp_indirect = 4; sc.view_settings.view_transform = 'Khronos PBR Neutral'; sc.view_settings.exposure = 0.0
sc.render.resolution_x, sc.render.resolution_y = LARG, round(LARG * 2); sc.render.filepath = SAI
if CORTE: sc.render.use_border = sc.render.use_crop_to_border = True; sc.render.border_min_x, sc.render.border_max_x, sc.render.border_min_y, sc.render.border_max_y = CORTE
print('triângulos', sum(len(o.data.polygons) for o in col.objects if o.type == 'MESH'), 'peças', len(col.objects), flush=True); bpy.ops.render.render(write_still=True)
