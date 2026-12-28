"""O fundo da neve em duas camadas, montanhas (morros) e floresta com chalés (mata): cena 3D de verdade, fotografada em panorama pelo Blender.
Rodar da pasta descida-3d, depois de: node estudio/gerar-neve.mjs estudio/chale.bin    python estudio/paisagem.py morros|mata [largura] [amostras] [saída.png]"""
import bpy, json, sys, math, os
import numpy as np
from PIL import Image
AQUI = os.path.dirname(os.path.abspath(__file__)); QUAL = sys.argv[1]; LARG = int(sys.argv[2]) if len(sys.argv) > 2 else 3072; AM = int(sys.argv[3]) if len(sys.argv) > 3 else 64; SAI = sys.argv[4] if len(sys.argv) > 4 else None
ABRE, ALTO = math.radians(130), math.radians(22); PERTO = 2.3; rng = np.random.default_rng(11)
lin = lambda h: np.array([(lambda c: c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4)(int(h[i:i + 2], 16) / 255) for i in (1, 3, 5)])
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
T = rng.random((256, 256))
def ru(x, y):
    i, j = np.floor(x).astype(int), np.floor(y).astype(int); f, g = x - i, y - j; f, g = f ** 3 * (f * (f * 6 - 15) + 10), g ** 3 * (g * (g * 6 - 15) + 10); q = lambda a, b: T[(i + a) & 255, (j + b) & 255]
    return (q(0, 0) * (1 - f) + q(1, 0) * f) * (1 - g) + (q(0, 1) * (1 - f) + q(1, 1) * f) * g
def crista(x, y, n=7):                                                       # montanha: cristas afiadas que se ramificam
    s, a, w, f = 0, .5, 1, 1
    for k in range(n): v = (1 - np.abs(ru(x * f + k * 17.3, y * f + k * 9.1) * 2 - 1)) ** 2 * w; w = np.clip(v * 1.9, 0, 1); s = s + v * a; f *= 2.07; a *= .5
    return s
def macio(x, y, n=4): return sum(ru(x * 2 ** k + k * 5, y * 2 ** k) * .5 ** (k + 1) for k in range(n))
def chaoMorros(a, r):
    x, y = r * np.sin(a), r * np.cos(a); pe = 1 + (r - 130) * .055 + 7 * macio(x / 60, y / 60) - 3; g = a / (ABRE / 2)
    pico = .74 + .2 * np.exp(-((g + .13) / .1) ** 2) + .17 * np.exp(-((g - .36) / .13) ** 2) + .14 * np.exp(-((g + .6) / .12) ** 2) - .14 * np.exp(-((g - .1) / .1) ** 2)
    return pe + ss(195, 330, r) * (1 - .35 * ss(360, 470, r)) * pico * (crista(x / 118 + 3.1, y / 118 + 1.7) * 52 + 4)
def chaoMata(a, r): x, y = r * np.sin(a), r * np.cos(a); return -9.6 + (r - 60) * .128 + 5.5 * (macio(x / 45 + 9, y / 45) - .47) * ss(60, 100, r) + 5 * np.exp(-((a - .06) / .28) ** 2) * ss(95, 135, r)
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; col = sc.collection
def material(nome, rug, objeto):                                             # cor do ponto + bruma da distância
    m = bpy.data.materials.new(nome); m.use_nodes = True; n = m.node_tree; n.nodes.clear(); a = n.nodes.new('ShaderNodeVertexColor'); a.layer_name = 'cor'; b = n.nodes.new('ShaderNodeBsdfPrincipled'); b.inputs['Roughness'].default_value = rug; b.inputs['Specular IOR Level'].default_value = .25; e = n.nodes.new('ShaderNodeEmission'); e.inputs[0].default_value = (*lin('#b9d3f2'), 1); e.inputs[1].default_value = .92; x = n.nodes.new('ShaderNodeMixShader'); o = n.nodes.new('ShaderNodeOutputMaterial'); n.links.new(a.outputs['Color'], b.inputs['Base Color'])
    if objeto: q = n.nodes.new('ShaderNodeObjectInfo'); n.links.new(q.outputs['Alpha'], x.inputs[0])
    else: n.links.new(a.outputs['Alpha'], x.inputs[0])
    n.links.new(b.outputs[0], x.inputs[1]); n.links.new(e.outputs[0], x.inputs[2]); n.links.new(x.outputs[0], o.inputs[0]); return m
TERRA, COISA = material('terra', .75, False), material('coisa', .8, True)
def malha(nome, v, f, cor, mat, liso=True):
    m = bpy.data.meshes.new(nome); m.from_pydata(v.tolist(), [], f.tolist()); m.update(); a = m.color_attributes.new('cor', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.concatenate([cor[:, :3], cor[:, 3:] if cor.shape[1] > 3 else np.zeros((len(cor), 1))], 1).astype(np.float32).ravel()); m.polygons.foreach_set('use_smooth', [liso] * len(m.polygons)); m.materials.append(mat); return m
bruma = lambda r: np.clip((r - 90) / 620, 0, .5)
def terreno(fun, r0, r1, na, nr, rocha):
    a = np.linspace(-ABRE / 2 - .12, ABRE / 2 + .12, na); r = r0 * (r1 / r0) ** np.linspace(0, 1, nr); A_, R_ = np.meshgrid(a, r, indexing='ij'); z = fun(A_, R_); X, Y = R_ / PERTO * np.sin(A_), R_ / PERTO * np.cos(A_); P = np.stack([X, Y, z], -1); n = np.cross(np.gradient(P, axis=0), np.gradient(P, axis=1)); n /= np.linalg.norm(n, axis=-1, keepdims=True); n *= np.sign(n[..., 2:]); c = np.ones((*z.shape, 4)); c[..., :3] = lin('#f7faff')
    if rocha:
        estr = .5 + .5 * np.sin(z * 1.5 + 16 * macio(X / 14, Y / 14) + X * .25); pedra = lin('#4d5872') * (1 - estr[..., None] * .3) + lin('#94a1ba') * estr[..., None] * .3 + (macio(X / 6, Y / 6) - .45)[..., None] * .12; q = 1 - ss(.36, .5, n[..., 2] + .34 * (macio(X / 9, Y / 9) - .47) + .12 * (macio(X / 2.5, Y / 2.5) - .47)); q = q * ss(200, 235, R_); c[..., :3] = c[..., :3] * (1 - q[..., None]) + pedra * q[..., None]
    c[..., 3] = bruma(R_); i = np.arange(na * nr).reshape(na, nr); f = np.stack([i[:-1, :-1], i[:-1, 1:], i[1:, 1:], i[1:, :-1]], -1).reshape(-1, 4); col.objects.link(bpy.data.objects.new('terra', malha('terra', P.reshape(-1, 3), f, c.reshape(-1, 4), TERRA)))
B = open(f'{AQUI}/chale.bin', 'rb').read(); n0 = int.from_bytes(B[:4], 'little'); CAB = json.loads(B[4:4 + n0]); num = lambda o, t, n: np.frombuffer(B, t, n, 4 + n0 + o)
def modelo(k): m = CAB[k]; v = num(m['pos'], '<i2', m['n'] * 3).reshape(-1, 3) / 32767 * m['escala']; return malha(k, v[:, [0, 2, 1]] * [1, -1, 1], num(m['idx'], '<u2', m['i']).reshape(-1, 3), (num(m['cor'], 'u1', m['n'] * 3).reshape(-1, 3) / 255) ** 2, COISA)
PINHO, CASA = modelo('pinho'), modelo('casa')
def poe(m, a, r, fun, tam, gira, afunda=0): o = bpy.data.objects.new('o', m); o.location = (r / PERTO * math.sin(a), r / PERTO * math.cos(a), float(fun(np.array([a]), np.array([r]))[0]) - afunda); o.scale = (tam * (1 + .15 * rng.random()),) * 2 + (tam * (.9 + .35 * rng.random()),) if m is PINHO else (tam,) * 3; o.rotation_euler[2] = gira; o.color = (1, 1, 1, float(bruma(np.array([r]))[0])); col.objects.link(o)
if QUAL == 'morros':
    terreno(chaoMorros, 80, 520, 2300, 620, True); k = 0
    while k < 1500:
        a, r = (rng.random() - .5) * (ABRE + .1), 146 + 125 * rng.random() ** 1.3; x, y = r * math.sin(a), r * math.cos(a)
        if macio(np.array([x / 33]), np.array([y / 33 + 40]))[0] < .47 + .10 * ss(190, 265, r): k += .15; continue
        poe(PINHO, a, r, chaoMorros, (.62 + .3 * rng.random()), rng.random() * 6.3, .3); k += 1
else:
    terreno(chaoMata, 38, 172, 1300, 260, False); casas = [(.115, 92, 1.15, .5), (.2, 104, 1., -.3), (-.32, 108, 1.05, .8), (.62, 100, 1.05, .2), (-.74, 98, 1., -.5)]
    for a, r, t, g in casas: poe(CASA, a, r, chaoMata, t * .6, g, .2)
    k = 0
    while k < 620:
        a, r = (rng.random() - .5) * (ABRE + .1), 84 + 78 * rng.random(); x, y = r * math.sin(a), r * math.cos(a); d = macio(np.array([x / 24 + 3]), np.array([y / 24 + 7]))[0]
        if d < .45 or any(abs(a - c[0]) * r / PERTO < 5.2 and r < c[1] + 12 for c in casas): k += .1; continue
        poe(PINHO, a, r, chaoMata, .6 + .42 * rng.random(), rng.random() * 6.3, .25); k += 1
s = bpy.data.objects.new('sol', bpy.data.lights.new('sol', 'SUN')); s.data.energy = 4.1; s.data.color = (1, .80, .54); s.data.angle = .02; col.objects.link(s)
from mathutils import Vector
s.rotation_euler = Vector((-.86, -.30, .42)).to_track_quat('Z', 'Y').to_euler(); w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.33, .55, 1, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .56
c = bpy.data.objects.new('c', bpy.data.cameras.new('c')); col.objects.link(c); sc.camera = c; c.rotation_euler = (math.pi / 2, 0, 0); d = c.data; d.type = 'PANO'; d.panorama_type = 'EQUIRECTANGULAR'; d.latitude_min, d.latitude_max, d.longitude_min, d.longitude_max = -ALTO, ALTO, -ABRE / 2, ABRE / 2; d.clip_end = 2000
sc.render.engine = 'CYCLES'; sc.cycles.samples = AM; sc.cycles.use_denoising = True; sc.cycles.max_bounces = 3; sc.render.film_transparent = True; sc.view_settings.view_transform = 'Standard'; sc.render.resolution_x, sc.render.resolution_y = LARG, round(LARG / 2.81); sc.render.image_settings.color_mode = 'RGBA'; sc.render.filepath = SAI or f'{AQUI}/_{QUAL}.png'
bpy.ops.render.render(write_still=True)
if not SAI: im = Image.open(sc.render.filepath); im.save(f'{AQUI}/../neve/{QUAL}.webp', quality=86, method=6); os.remove(sc.render.filepath)
