"""A menina de skate do jogo: o modelo leve, com ossos, que recebe em textura o detalhe da escultura do skatista.py (que não muda).
Rodar da pasta descida-3d: python estudio/skatista-jogo.py [passo fino, 0.005] [--ver PASTA]   (precisa de bpy, scikit-image, pillow e xatlas).
Grava estudio/skatista.json, skate/menina-cor.webp e skate/menina-relevo.webp. Os nomes dos ossos são os que o skate.js e o cena.js usam.
Cada peça da escultura fica com o osso mais perto do meio dela. Frente = -z, y para cima, metros. Ficha: FICHA-CAMADA-9.md."""
import bpy, json, sys, os
AQUI_ = os.path.dirname(os.path.abspath(__file__)); ARGS = sys.argv[1:]; PASSO = float(ARGS[0]) if ARGS and ARGS[0][0] != '-' else .005; VER = ARGS[ARGS.index('--ver') + 1] if '--ver' in ARGS else None; LADO = 1024
fonte = open(f'{AQUI_}/skatista.py').read().split("esculpe('menina'")[0]
for a, b in (("joe = joelho(hip, tor, .285, .275, polo);", "joe = joelho(hip, tor, .285, .275, polo); PERNAS[lado] = (hip, joe, tor);"), ("    osso(om, cot, .050, .042, pele, .02, .3);", "    BRACOS[l] = (om, cot, pu)\n    osso(om, cot, .050, .042, pele, .02, .3);")):
    assert fonte.count(a) == 1, a; fonte = fonte.replace(a, b)
PERNAS, BRACOS = {}, {}; sys.argv = [sys.argv[0], '/tmp']; exec(fonte)
import xatlas
from PIL import Image
# a trança é uma peça só: vira duas, uma para cada osso do rabo
it = next(i for i, q in enumerate(P) if np.allclose(q[4], T1) and q[5] > .2); f0, c0, k0, l0, ce0, r0 = P[it]
P[it] = ((lambda p: np.where(tranca2(p)[1] < .45, f0(p), 9.)), c0, 0, l0, (T0 + T1) / 2, r0); P.insert(it + 1, ((lambda p: np.where(tranca2(p)[1] >= .45, f0(p), 9.)), c0, 0, l0, (T1 + T2) / 2, r0))
E_, D_ = -1, 1
OSSOS = [('quadril', -1, quad), ('barriga', 0, bar), ('peito', 1, pei), ('cabeca', 2, pesc), ('rabo1', 3, T0), ('rabo2', 4, T1),
         ('bracoE', 2, BRACOS[E_][0]), ('maoE', 6, BRACOS[E_][1]), ('bracoD', 2, BRACOS[D_][0]), ('maoD', 8, BRACOS[D_][1]),
         ('coxaE', 0, PERNAS[E_][0]), ('canelaE', 10, PERNAS[E_][1]), ('coxaD', 0, PERNAS[D_][0]), ('canelaD', 12, PERNAS[D_][1]), ('peE', 11, PERNAS[E_][2]), ('peD', 13, PERNAS[D_][2]), ('skate', 0, V(0, DECK, 0))]
o = {b[0]: i for i, b in enumerate(OSSOS)}
def trecho(nome, a, b): return (o[nome], V(*a), V(*b))
TRECHOS = [trecho('quadril', quad - esp * .06, quad + esp * .05), trecho('barriga', bar - esp * .03, bar + esp * .06), trecho('peito', pei - esp * .03, pei + esp * .16), trecho('cabeca', pesc + esp * .06, cab + V(0, .12, 0)),
           trecho('rabo1', T0, (T0 + T1) / 2), trecho('rabo2', T1, T2 + un(T2 - T1) * .08), (o['skate'], V(0, .09, -.42), V(0, .09, .42)), (o['skate'], V(0, .045, -.29), V(0, .045, -.29)), (o['skate'], V(0, .045, .29), V(0, .045, .29))]
for s, l in ((E_, 'E'), (D_, 'D')):
    hip, joe, tor = PERNAS[s]; om, cot, pu = BRACOS[s]
    TRECHOS += [trecho('coxa' + l, hip, hip + (joe - hip) * .8), trecho('canela' + l, joe, joe + (tor - joe) * .9), trecho('pe' + l, tor, (tor[0], DECK + .01, tor[2])), trecho('braco' + l, om, om + (cot - om) * .85), trecho('mao' + l, cot, pu + un(pu - cot) * .16)]
def dono(c):
    d = [np.linalg.norm(c - a - np.clip((c - a) @ (b - a) / max((b - a) @ (b - a), 1e-9), 0, 1) * (b - a)) for _, a, b in TRECHOS]; return TRECHOS[int(np.argmin(d))][0]
DONO = [dono(q[4]) for q in P]; print({n: DONO.count(i) for n, i in o.items()}, flush=True)

def grade(passo, mi=(-.75, -.01, -.62), ma=(.80, 1.68, .62)):
    mi, ma = V(*mi), V(*ma); n = np.ceil((ma - mi) / passo).astype(int) + 1; g = np.full(n, 9., np.float32); ax = [np.arange(n[i]) * passo + mi[i] for i in range(3)]
    for f, _, k, _, c, r in P:
        lo = np.clip(np.floor((c - r - mi) / passo).astype(int), 0, n); hi = np.clip(np.ceil((c + r - mi) / passo).astype(int) + 1, 0, n)
        if (hi <= lo).any(): continue
        q = np.stack(np.meshgrid(*[ax[i][lo[i]:hi[i]] for i in range(3)], indexing='ij'), -1).reshape(-1, 3).astype(np.float32); s = tuple(slice(lo[i], hi[i]) for i in range(3)); v = g[s]; g[s] = suave(v.ravel(), f(q).astype(np.float32), k).reshape(v.shape)
    v, f, no, _ = marching_cubes(g, 0, spacing=(passo,) * 3); return (v + mi).astype(np.float32), f, -no.astype(np.float32)
def pinta(v, no):
    melhor = np.full(len(v), 9., np.float32); cor, liso = np.zeros((len(v), 3), np.float32), np.zeros(len(v), np.float32)
    for h, c, _, l, ce, r in P:
        i = np.nonzero(np.linalg.norm(v - ce, axis=1) < r * 1.75)[0]
        if not len(i): continue
        d = h(v[i]); m = d < melhor[i] - 1e-6; i = i[m]
        if len(i): melhor[i] = d[m]; cor[i] = c(v[i], no[i]); liso[i] = l
    return np.clip(cor, 0, 1), liso
def pesos(p):
    por = np.full((len(p), len(OSSOS)), 9., np.float32)
    for (f, _, _, _, ce, r), b in zip(P, DONO):
        i = np.nonzero(np.linalg.norm(p - ce, axis=1) < r * 1.75)[0]
        if len(i): por[i, b] = np.minimum(por[i, b], f(p[i]))
    duro = por[:, o['skate']] < .004; w = np.exp(-(por - por.min(1, keepdims=True)) / .022); w[duro] = 0; w[duro, o['skate']] = 1     # a prancha não amolece
    i = np.argsort(-w, 1)[:, :4]; w = np.take_along_axis(w, i, 1); w[w < .02] = 0; return i, w / w.sum(1, keepdims=True)
def malha(nome, v, f, cor=None, liso=None):
    m = bpy.data.meshes.new(nome); m.from_pydata(v.tolist(), [], [tuple(int(i) for i in t) for t in f]); m.update()
    if cor is not None:
        a = m.color_attributes.new('cor', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.concatenate([cor, liso[:, None]], 1).astype(np.float32).ravel())
    ob = bpy.data.objects.new(nome, m); bpy.context.scene.collection.objects.link(ob); m.polygons.foreach_set('use_smooth', [True] * len(m.polygons)); return ob
def so(ob, *mais): bpy.ops.object.select_all(action='DESELECT'); [x.select_set(True) for x in (*mais, ob)]; bpy.context.view_layer.objects.active = ob
bpy.ops.wm.read_factory_settings(use_empty=True)
v, f, no = grade(PASSO); cor, liso = pinta(v, no); alto = malha('alto', v, f[:, ::-1], cor, liso); print('escultura', len(v), 'pontos', flush=True)
FINO = 0.; vb, fb, _ = grade(.008); FINO = 1.; fb = fb[:, ::-1]
volume = lambda v, f: float(sum(np.dot(v[t[0]], np.cross(v[t[1]], v[t[2]])) for t in f[::50]))
if volume(vb, fb) < 0: fb = fb[:, ::-1]; alto.data.flip_normals() if hasattr(alto.data, 'flip_normals') else None
baixo = malha('baixo', vb, fb); so(baixo); d = baixo.modifiers.new('d', 'DECIMATE'); d.ratio = min(1, 13000 / len(fb)); bpy.ops.object.modifier_apply(modifier='d')
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.quads_convert_to_tris(); bpy.ops.object.mode_set(mode='OBJECT')
me = baixo.data; me.calc_loop_triangles(); fs = np.array([t.vertices[:] for t in me.loop_triangles], np.uint32); vs = np.array([q.co[:] for q in me.vertices], np.float32); at_ = xatlas.Atlas(); at_.add_mesh(vs, fs); co = xatlas.ChartOptions(); co.max_iterations = 4; co.max_cost = 6.; co.normal_deviation_weight = .9; po = xatlas.PackOptions(); po.resolution = LADO; po.padding = 3; po.bruteForce = False; at_.generate(co, po); vm, fi, uvx = at_[0]
nu = me.uv_layers.new(name='uv'); me.uv_layers.active = nu; onde = {tuple(int(vm[q]) for q in t): [uvx[q] for q in t] for t in fi}; falta = 0
for p in me.polygons:
    ks = [me.loops[l].vertex_index for l in p.loop_indices]
    for g in range(3):
        k = tuple(ks[g:] + ks[:g])
        if k in onde:
            for j, u in enumerate(onde[k]): nu.data[p.loop_indices[(g + j) % 3]].uv = (float(u[0]), 1 - float(u[1]))
            break
    else: falta += 1
print('ilhas', at_.chart_count, 'sem uv', falta, 'leve', len(me.vertices), 'pontos', len(me.polygons), 'triângulos', flush=True)
sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = 24; sc.cycles.device = 'CPU'; b = sc.render.bake; b.use_selected_to_active = True; b.cage_extrusion = .012; b.max_ray_distance = .03; b.margin = 6
mat = bpy.data.materials.new('alto'); mat.use_nodes = True; nt = mat.node_tree; nt.nodes.clear(); at, em, sai = nt.nodes.new('ShaderNodeVertexColor'), nt.nodes.new('ShaderNodeEmission'), nt.nodes.new('ShaderNodeOutputMaterial'); at.layer_name = 'cor'; nt.links.new(em.outputs[0], sai.inputs[0]); alto.data.materials.append(mat)
mb = bpy.data.materials.new('baixo'); mb.use_nodes = True; tx = mb.node_tree.nodes.new('ShaderNodeTexImage'); mb.node_tree.nodes.active = tx; baixo.data.materials.clear(); baixo.data.materials.append(mb)
def assa(tipo, nome, saida=None):
    im = bpy.data.images.new(nome, LADO, LADO, float_buffer=True); im.colorspace_settings.name = 'Non-Color'; tx.image = im
    if saida: [nt.links.remove(l) for l in list(em.inputs[0].links)]; nt.links.new(at.outputs[saida], em.inputs[0])
    so(baixo, alto); bpy.ops.object.bake(type=tipo); a = np.empty(LADO * LADO * 4, np.float32); im.pixels.foreach_get(a); print('assado', nome, flush=True); return a.reshape(LADO, LADO, 4)[::-1, :, :3]
C = assa('EMIT', 'cor', 'Color'); LI = assa('EMIT', 'liso', 'Alpha')[:, :, 0]; N = assa('NORMAL', 'normal'); AO = assa('AO', 'ao')[:, :, 0]
C = C * (.42 + .58 * np.clip(AO, 0, 1) ** 1.1)[:, :, None]; srgb = lambda c: np.where(c <= .0031308, c * 12.92, 1.055 * np.maximum(c, 1e-6) ** (1 / 2.4) - .055); g8 = lambda a: Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8))
SAI = VER or f'{AQUI_}/../skate'; os.makedirs(SAI, exist_ok=True)
g8(srgb(C)).save(f'{SAI}/menina-cor.webp', quality=88, method=6); g8(np.dstack([N[:, :, 0], N[:, :, 1], LI])).save(f'{SAI}/menina-relevo.webp', quality=92, method=6)
m = baixo.data; m.calc_loop_triangles(); uv = m.uv_layers.active.data; ordem, pts, uvs, idx, nn = {}, [], [], [], []
for t in m.loop_triangles:
    for q in t.loops:
        k = (m.loops[q].vertex_index, round(uv[q].uv[0], 5), round(uv[q].uv[1], 5))
        if k not in ordem: ordem[k] = len(ordem); pts.append(m.vertices[k[0]].co[:]); uvs.append((k[1], k[2])); nn.append(m.vertices[k[0]].normal[:])
        idx.append(ordem[k])
pts = np.array(pts, np.float32); i4, w4 = pesos(pts)
R = lambda a, c=5: np.round(np.asarray(a, dtype=np.float64), c).tolist()
json.dump({'pos': R(pts), 'nor': R(nn, 4), 'uv': R(uvs), 'cor': [[1, 1, 1]] * len(pts), 'idx': idx, 'oss': i4.tolist(), 'pes': R(w4, 4), 'ossos': [{'nome': a, 'pai': b, 'em': R(c)} for a, b, c in OSSOS]}, open(f'{VER}/skatista.json' if VER else f'{AQUI_}/skatista.json', 'w'), separators=(',', ':'))
print('pronto', len(pts), 'pontos', len(idx) // 3, 'triângulos', flush=True)
