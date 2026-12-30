"""A menina na bicicleta do jogo: o modelo leve, com ossos. Ela recebe em textura o detalhe da escultura do ciclista.py (que não muda);
a bicicleta, que na imagem aprovada é montada peça por peça no trilha.py, aqui é feita de canos de poucos lados, com as mesmas medidas, e pintada direto na textura.
Rodar da pasta descida-3d: python estudio/ciclista-jogo.py [passo fino, 0.005] [--ver PASTA]   (precisa de bpy, scikit-image, pillow e xatlas).
Grava estudio/ciclista.json, bicicleta/menina-cor.webp (com transparência: o vão entre os raios das rodas) e bicicleta/menina-relevo.webp. Depois: node estudio/gerar-bicicleta.mjs
Os nomes dos ossos são os que o bicicleta.js e o cena.js usam. Frente = -z, y para cima, metros; as rodas tocam o chão em y = 0. Ficha: FICHA-CAMADA-11.md."""
import bpy, json, sys, os, math
AQUI_ = os.path.dirname(os.path.abspath(__file__)); ARGS = sys.argv[1:]; PASSO_ = float(ARGS[0]) if ARGS and ARGS[0][0] != '-' else .005; VER = ARGS[ARGS.index('--ver') + 1] if '--ver' in ARGS else None; LADO = 1024; TETO = 13000
GUIDAO = .75                                                                 # altura dos punhos no jogo. Na imagem aprovada é .815: com ele ali, agachada ela não cabe debaixo do cipó (ficha, "Pontos apertados")
fonte = open(f'{AQUI_}/ciclista.py').read().split("esculpe('ciclista'")[0]
for a, b in (("joe = joelho(hip, tor, .285, .275, polo);", "joe = joelho(hip, tor, .285, .275, polo); PERNAS[lado] = (hip, joe, tor);"), ("    osso(om, cot, .050, .042, pele, .02, .3);", "    BRACOS[l] = (om, cot, pu, gr)\n    osso(om, cot, .050, .042, pele, .02, .3);"), ("V(.245, .815, -.30)", "V(.245, GUIDAO, -.30)")):
    assert fonte.count(a) == 1, a; fonte = fonte.replace(a, b)
PERNAS, BRACOS = {}, {}; sys.argv = [sys.argv[0], '/tmp']; exec(fonte); PASSO = PASSO_
import xatlas
from PIL import Image
# a trança é uma peça só: vira duas, uma para cada osso do rabo. A camisa também: a de baixo vai com a barriga, a de cima com o peito
def parte(quem, corte, centros):
    it = next(i for i, q in enumerate(P) if quem(q)); f0, c0, k0, l0, ce0, r0 = P[it]
    P[it] = ((lambda p: np.where(corte(p), f0(p), 9.)), c0, 0, l0, V(*centros[0]), r0); P.insert(it + 1, ((lambda p: np.where(corte(p), 9., f0(p))), c0, 0, l0, V(*centros[1]), r0))
parte(lambda q: np.allclose(q[4], T1) and q[5] > .2, lambda p: tranca2(p)[1] < .45, ((T0 + T1) / 2, (T1 + T2) / 2))
parte(lambda q: np.allclose(q[4], (pei + bar) / 2) and q[5] > .3, lambda p: (p - bar) @ esp < .09, (bar, pei + esp * .05))

# ---------- a bicicleta (aro 20): as medidas do trilha.py, com o guidão mais baixo ----------
RR, RP = .232, .034; EIXO_F, EIXO_T, BB, ST, HT1, HT0 = V(0, RR + RP, -.47), V(0, RR + RP, .40), V(0, .258, .03), V(0, .60, .150), V(0, .705, -.300), V(0, .590, -.338); DG = GUIDAO - .815
E_, D_ = -1, 1
OSSOS = [('quadro', -1, BB), ('quadril', 0, quad), ('barriga', 1, bar), ('peito', 2, pei), ('cabeca', 3, pesc), ('nuca', 4, T0), ('rabo1', 5, T0), ('rabo2', 6, T1),
         ('bracoE', 3, BRACOS[E_][0]), ('maoE', 8, BRACOS[E_][1]), ('luvaE', 9, BRACOS[E_][2]), ('bracoD', 3, BRACOS[D_][0]), ('maoD', 11, BRACOS[D_][1]), ('luvaD', 12, BRACOS[D_][2]),
         ('coxaE', 1, PERNAS[E_][0]), ('canelaE', 14, PERNAS[E_][1]), ('peE', 15, PERNAS[E_][2]), ('coxaD', 1, PERNAS[D_][0]), ('canelaD', 17, PERNAS[D_][1]), ('peD', 18, PERNAS[D_][2]),
         ('garfo', 0, HT0), ('rodaF', 20, EIXO_F), ('rodaT', 0, EIXO_T),                                    # o garfo vira em volta da linha garfo -> guidao; cada roda gira em volta do x do seu osso
         ('punhoE', 20, BRACOS[E_][3]), ('punhoD', 20, BRACOS[D_][3]), ('pedalE', 0, PE), ('pedalD', 0, PD), ('selim', 0, SELIM), ('guidao', 20, HT1)]   # só lugares: o meio de cada punho, o topo de cada pedal e do selim, e o alto da caixa de direção
o = {b[0]: i for i, b in enumerate(OSSOS)}
def trecho(nome, a, b): return (o[nome], V(*a), V(*b))
TRECHOS = [trecho('quadril', quad - esp * .06, quad + esp * .05), trecho('barriga', bar - esp * .03, bar + esp * .06), trecho('peito', pei - esp * .03, pei + esp * .16), trecho('cabeca', pesc + esp * .06, cab + V(0, .12, 0)),
           trecho('rabo1', T0, (T0 + T1) / 2), trecho('rabo2', T1, T2 + un(T2 - T1) * .08)]
for s, l in ((E_, 'E'), (D_, 'D')):
    hip, joe, tor = PERNAS[s]; om, cot, pu, gr = BRACOS[s]
    TRECHOS += [trecho('coxa' + l, hip, hip + (joe - hip) * .8), trecho('canela' + l, joe, joe + (tor - joe) * .9), trecho('pe' + l, tor, (tor[0], PEDAL + .01, tor[2])), trecho('braco' + l, om, om + (cot - om) * .85), trecho('mao' + l, cot, cot + (pu - cot) * .8), trecho('luva' + l, gr, gr)]
def dono(c):
    d = [np.linalg.norm(c - a - np.clip((c - a) @ (b - a) / max((b - a) @ (b - a), 1e-9), 0, 1) * (b - a)) for _, a, b in TRECHOS]; return TRECHOS[int(np.argmin(d))][0]
DONO = [dono(q[4]) for q in P]; print({n: DONO.count(i) for n, i in o.items() if DONO.count(i)}, flush=True)

# peças da bicicleta: pontos, triângulos, osso, cor (uma função do lugar; devolve cor e, se quiser, transparência), lisura e se tem as duas faces
PECAS = []
QUADRO, GARFO, BORR, ARO, PRETO_, PUNHO_, PRATA_, LIMA_ = lin('#7a3cf0'), lin('#fff6e6'), lin('#26272c'), lin('#d9dee6'), lin('#1d1e23'), lin('#ff3f78'), lin('#cfd5de'), lin('#b8f02e')
def peca_(v, f, osso_, cor, liso=.5, duas=False): PECAS.append((np.asarray(v, np.float32), np.asarray(f, np.int64).reshape(-1, 3), o[osso_], cor if callable(cor) else (lambda p, q=cor: np.repeat(q[None], len(p), 0)), liso, duas))
def tubo(pts, r0, osso_, cor, liso=.5, lados=6, r1=None, tampas=(True, True)):
    pts = [V(*p) for p in pts]; n = len(pts); r1 = r0 if r1 is None else r1; tg = [un(pts[min(i + 1, n - 1)] - pts[max(i - 1, 0)]) for i in range(n)]
    a = un(np.cross(tg[0], V(0, 1, 0) if abs(tg[0][1]) < .9 else V(1, 0, 0))); v, f = [], []
    for i in range(n):
        a = un(a - tg[i] * (a @ tg[i])); b = np.cross(tg[i], a); r = r0 + (r1 - r0) * i / (n - 1)
        for j in range(lados): w = j * math.tau / lados; v.append(pts[i] + (a * math.cos(w) + b * math.sin(w)) * r)
    for i in range(n - 1):
        for j in range(lados): q, q1 = i * lados + j, i * lados + (j + 1) % lados; f += [(q, q1, q1 + lados), (q, q1 + lados, q + lados)]
    for i, tem, s in ((0, tampas[0], 1), (n - 1, tampas[1], -1)):
        if tem: k = len(v); v += [pts[i] + (x - pts[i]) for x in v[i * lados:(i + 1) * lados]]; f += [(k, k + j + 1, k + j)[::s] for j in range(1, lados - 1)]
    peca_(v, f, osso_, cor, liso)
def bloco(x0, x1, y0, y1, z0, z1, osso_, cor, liso=.5):
    v, f = [], []
    for e, (u, w) in ((0, (1, 2)), (1, (2, 0)), (2, (0, 1))):
        for s in (0, 1):
            k = len(v)
            for a, b in ((0, 0), (1, 0), (1, 1), (0, 1)): q = [0, 0, 0]; q[e] = (x0, y0, z0)[e] if not s else (x1, y1, z1)[e]; q[u] = ((x0, x1), (y0, y1), (z0, z1))[u][a]; q[w] = ((x0, x1), (y0, y1), (z0, z1))[w][b]; v.append(q)
            f += [(k, k + 1, k + 2), (k, k + 2, k + 3)] if s else [(k, k + 2, k + 1), (k, k + 3, k + 2)]
    peca_(v, f, osso_, cor, liso)
def corPneu(c):                                                              # borracha, com os cravos pintados na banda (é o que mostra a roda girando)
    def f(p): q = p - c; a = np.arctan2(q[:, 1], q[:, 2]); fora = np.hypot(q[:, 1], q[:, 2]) - RR; cravo = (fora > RP * .25) & ((np.floor(a / math.tau * 60) + (np.abs(q[:, 0]) > .012)) % 2 < 1); return mix(mix(np.repeat(BORR[None], len(p), 0), BORR * 2.6, cravo.astype(np.float32)), BORR * 1.9, ((fora < -RP * .2) & (np.abs(np.abs(fora + RP * .55)) < .004)).astype(np.float32))
    return f
RAIOS = 14
def corRaios(c):                                                             # o disco da roda: aro, cubo e os raios cruzados (retos, mais grossos que os de verdade para não sumirem de longe); o resto é vão
    def f(p):
        q = p - c; y, z = q[:, 1], q[:, 2]; r = np.hypot(y, z); tem = (r > .176) | (r < .036)
        for k in range(RAIOS):
            a0 = k * math.tau / RAIOS; a1 = a0 + (.5 if k % 2 else -.5); h = V(math.cos(a0), math.sin(a0)) * .030; d = V(math.cos(a1), math.sin(a1)) * .180 - h
            t = np.clip(((y - h[0]) * d[0] + (z - h[1]) * d[1]) / (d @ d), 0, 1); tem |= np.hypot(y - h[0] - t * d[0], z - h[1] - t * d[1]) < .0042
        return np.concatenate([mix(np.repeat(PRATA_[None], len(p), 0), ARO, (r > .176).astype(np.float32)), tem.astype(np.float32)[:, None]], 1)
    return f
def roda(c, osso_):
    n, k = 28, 8; v = [c + V(math.sin(b) * RP * .86, math.cos(a) * (RR + math.cos(b) * RP), math.sin(a) * (RR + math.cos(b) * RP)) for a in (i * math.tau / n for i in range(n)) for b in (j * math.tau / k for j in range(k))]
    peca_(v, [t for i in range(n) for j in range(k) for q, q1, q2, q3 in ((i * k + j, i * k + (j + 1) % k, ((i + 1) % n) * k + (j + 1) % k, ((i + 1) % n) * k + j),) for t in ((q, q1, q2), (q, q2, q3))], osso_, corPneu(c), .12)
    m = 24; v = [c] + [c + V(0, math.cos(i * math.tau / m), math.sin(i * math.tau / m)) * .206 for i in range(m)]; peca_(v, [(0, 1 + i, 1 + (i + 1) % m) for i in range(m)], osso_, corRaios(c), .8, True)
    tubo([c + V(-.050, 0, 0), c + V(.050, 0, 0)], .022, osso_, PRATA_, .8)
roda(EIXO_F, 'rodaF'); roda(EIXO_T, 'rodaT')
for a, b, r in ((BB, ST, .018), (V(0, .575, .14), HT1, .019), (HT0, BB, .022), (HT0, HT1, .026)): tubo([a, b], r, 'quadro', QUADRO, .75)                                       # quadro
for s in (-1, 1): tubo([(s * .022, .258, .04), (s * .058, .266, .40)], .011, 'quadro', QUADRO, .75, 5); tubo([(s * .014, .585, .148), (s * .058, .266, .40)], .0095, 'quadro', QUADRO, .75, 5)   # garfo de trás
tubo([(-.045, .258, .03), (.050, .258, .03)], .024, 'quadro', QUADRO, .75); tubo([(0, .60, .150), (0, .685, .178)], .013, 'quadro', PRATA_, .85, 5)                              # caixa do pedivela e canote
v = [V(math.cos(j * math.tau / 8) * w, .700 + max(-.016, math.sin(j * math.tau / 8) * .020) + .012 * (1 - t) ** 2, .30 - .26 * t + (.018 if i == 0 else -.012 if i == 6 else 0) * (1 - abs(math.cos(j * math.tau / 8)) * .6)) for i in range(7) for t in (i / 6,) for w in (.072 * (1 - t) ** .6 + .018,) for j in range(8)]
peca_(v, [t for i in range(6) for j in range(8) for q, q1 in ((i * 8 + j, i * 8 + (j + 1) % 8),) for t in ((q, q1 + 8, q1), (q, q + 8, q1 + 8))] + [(0, j, j + 1) for j in range(1, 7)] + [(48, 48 + j + 1, 48 + j) for j in range(1, 7)], 'quadro', PRETO_, .45)   # selim
for s in (-1, 1):
    z = .03 - .125 * s; tubo([(s * .050, .258, .03), (s * .072, .258, .03), (s * .072, .258, z)], .011, 'quadro', PRETO_, .5, 5); bloco(s * .125 - .048, s * .125 + .048, .246, .266, z - .040, z + .040, 'quadro', LIMA_, .5)   # pedivela e pedal
m = 14; peca_([V(.047, .258, .03)] + [V(.047, .258 + math.cos(i * math.tau / m) * .078, .03 + math.sin(i * math.tau / m) * .078) for i in range(m)], [(0, 1 + i, 1 + (i + 1) % m) for i in range(m)], 'quadro', lambda p: mix(np.repeat(PRATA_[None], len(p), 0), PRETO_, (np.hypot(p[:, 1] - .258, p[:, 2] - .03) > .066).astype(np.float32)), .8, True)   # coroa, com a corrente em volta
for sy in (1, -1): tubo([(.047, .258 + sy * .074, .03), (.047, .266 + sy * .030, .40)], .006, 'quadro', PRETO_, .4, 4)                                                           # corrente
v = [V(x, .266 + math.sin(a) * (RR + RP + .022 - abs(x) * .25), .40 + math.cos(a) * (RR + RP + .022 - abs(x) * .25)) for a in (math.radians(38 + i * 91 / 8) for i in range(9)) for x in (-.034, 0, .034)]
peca_(v, [t for i in range(8) for j in range(2) for q in (i * 3 + j,) for t in ((q, q + 1, q + 4), (q, q + 4, q + 3))], 'quadro', LIMA_, .6, True)                                # para-lama curto atrás
tubo([(-.062, .565, -.345), (.062, .565, -.345)], .020, 'garfo', GARFO, .8); tubo([(0, .565, -.345), (0, .60, -.334)], .020, 'garfo', GARFO, .8)                                # garfo da frente
for s in (-1, 1): tubo([(s * .060, .575, -.342), (s * .060, .40, -.415), (s * .058, .266, -.47)], .017, 'garfo', GARFO, .8, r1=.013)
tubo([(0, .705, -.300), (0, .722 + DG * 0, -.300 + .004), (0, GUIDAO - .025, -.314)], .017, 'garfo', PRETO_, .5)                                                                 # mesa, curta
tubo([(-.180, GUIDAO, -.301), (-.16, GUIDAO - .003, -.305), (-.05, GUIDAO - .025, -.314), (.05, GUIDAO - .025, -.314), (.16, GUIDAO - .003, -.305), (.180, GUIDAO, -.301)], .0115, 'garfo', PRATA_, .85, tampas=(False, False))   # guidão
for s in (-1, 1):
    tubo([(s * .180, GUIDAO, -.301), (s * .292, GUIDAO, -.30)], .0175, 'garfo', PUNHO_, .35, 8); tubo([(s * .170, GUIDAO - .003, -.318), (s * .215, GUIDAO - .015, -.352), (s * .275, GUIDAO - .019, -.350)], .0055, 'garfo', PRETO_, .5, 4)   # punho e manete
NB = sum(len(q[1]) * (2 if q[5] else 1) for q in PECAS); print('bicicleta', NB, 'triângulos', flush=True)

def grade(passo, mi=(-.52, .20, -.62), ma=(.52, 1.70, .62)):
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
    w = np.exp(-(por - por.min(1, keepdims=True)) / .022); i = np.argsort(-w, 1)[:, :4]; w = np.take_along_axis(w, i, 1); w[w < .02] = 0; w /= w.sum(1, keepdims=True)
    dura = np.isin(i[:, 0], [o['luvaE'], o['luvaD'], o['peE'], o['peD']]) & (w[:, 0] > .6); w[dura] = (1, 0, 0, 0); return i, w   # a luva e o tênis são duros: ficam inteiros no punho e no pedal, e só o cano dobra
def malha(nome, v, f, cor=None, liso=None):
    m = bpy.data.meshes.new(nome); m.from_pydata(np.asarray(v).tolist(), [], [tuple(int(i) for i in t) for t in f]); m.update()
    if cor is not None:
        a = m.color_attributes.new('cor', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.concatenate([cor, liso[:, None]], 1).astype(np.float32).ravel())
    ob = bpy.data.objects.new(nome, m); bpy.context.scene.collection.objects.link(ob); m.polygons.foreach_set('use_smooth', [True] * len(m.polygons)); return ob
def so(ob, *mais): bpy.ops.object.select_all(action='DESELECT'); [x.select_set(True) for x in (*mais, ob)]; bpy.context.view_layer.objects.active = ob
bpy.ops.wm.read_factory_settings(use_empty=True)
v, f, no = grade(PASSO); cor, liso = pinta(v, no); alto = malha('alto', v, f[:, ::-1], cor, liso); print('escultura', len(v), 'pontos', flush=True)
FINO = 0.; vb, fb, _ = grade(.008); FINO = 1.; fb = fb[:, ::-1]
volume = lambda v, f: float(sum(np.dot(v[t[0]], np.cross(v[t[1]], v[t[2]])) for t in f[::50]))
if volume(vb, fb) < 0: fb = fb[:, ::-1]; alto.data.flip_normals() if hasattr(alto.data, 'flip_normals') else None
ela = malha('ela', vb, fb); so(ela); d = ela.modifiers.new('d', 'DECIMATE'); d.ratio = min(1, (TETO - NB - 20) / len(fb)); bpy.ops.object.modifier_apply(modifier='d')
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.quads_convert_to_tris(); bpy.ops.object.mode_set(mode='OBJECT')
# o modelo leve: ela, já com poucos triângulos, e uma cópia de cada peça da bicicleta (a segunda roda e o avesso das peças finas entram no fim, com a mesma pintura)
me = ela.data; me.calc_loop_triangles(); fe = np.array([t.vertices[:] for t in me.loop_triangles], np.int64); ve = np.array([q.co[:] for q in me.vertices], np.float32); NE = len(ve)
UNICAS = [i for i, q in enumerate(PECAS) if q[2] != o['rodaT']]; GEMEA = {i: i - 3 for i, q in enumerate(PECAS) if q[2] == o['rodaT']}; assert all(PECAS[a][2] == o['rodaT'] and PECAS[b][2] == o['rodaF'] and len(PECAS[a][0]) == len(PECAS[b][0]) for a, b in GEMEA.items())
vs, fs, de, comeco = [ve], [fe], [np.full(NE, -1)], {}
for i in UNICAS: comeco[i] = sum(map(len, vs)); vs.append(PECAS[i][0]); fs.append(PECAS[i][1] + comeco[i]); de.append(np.full(len(PECAS[i][0]), i))
vs, fs, de = np.concatenate(vs), np.concatenate(fs), np.concatenate(de); bpy.data.objects.remove(ela)
baixo = malha('baixo', vs, fs); me = baixo.data; at_ = xatlas.Atlas(); at_.add_mesh(vs, fs.astype(np.uint32)); co = xatlas.ChartOptions(); co.max_iterations = 4; co.max_cost = 6.; co.normal_deviation_weight = .9; po = xatlas.PackOptions(); po.resolution = LADO; po.padding = 3; po.bruteForce = False; at_.generate(co, po); vm, fi, uvx = at_[0]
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
# os pontos como vão para o jogo: um para cada par (ponto, lugar na imagem)
m = baixo.data; m.calc_loop_triangles(); uv = m.uv_layers.active.data; ordem, pts, uvs, idx, nn, qual = {}, [], [], [], [], []
for t in m.loop_triangles:
    for q in t.loops:
        k = (m.loops[q].vertex_index, round(uv[q].uv[0], 5), round(uv[q].uv[1], 5))
        if k not in ordem: ordem[k] = len(ordem); pts.append(m.vertices[k[0]].co[:]); uvs.append((k[1], k[2])); nn.append(m.vertices[k[0]].normal[:]); qual.append(int(de[k[0]]))
        idx.append(ordem[k])
pts, uvs, nn, qual, idx = np.array(pts, np.float32), np.array(uvs, np.float32), np.array(nn, np.float32), np.array(qual), np.array(idx).reshape(-1, 3)
# a bicicleta é pintada direto na imagem: cada ponto da imagem dentro de um triângulo dela pergunta a cor à peça, no lugar em que está. Primeiro com 2 pontos de sobra em volta, depois o miolo certo
A_ = np.ones((LADO, LADO), np.float32); tb = idx[qual[idx[:, 0]] >= 0]
for sobra in (2., 0.):
    for t in tb:
        q = PECAS[qual[t[0]]]; xy = np.stack([uvs[t, 0] * LADO - .5, (1 - uvs[t, 1]) * LADO - .5], 1).astype(np.float64); x0, y0 = np.maximum(np.floor(xy.min(0) - sobra).astype(int), 0); x1, y1 = np.minimum(np.ceil(xy.max(0) + sobra).astype(int), LADO - 1)
        gx, gy = np.meshgrid(np.arange(x0, x1 + 1), np.arange(y0, y1 + 1)); T_ = np.array([[xy[1, 0] - xy[0, 0], xy[2, 0] - xy[0, 0]], [xy[1, 1] - xy[0, 1], xy[2, 1] - xy[0, 1]]]); det = np.linalg.det(T_)
        if abs(det) < 1e-9: continue
        w12 = np.linalg.solve(T_, np.stack([gx.ravel() - xy[0, 0], gy.ravel() - xy[0, 1]])); w = np.stack([1 - w12[0] - w12[1], w12[0], w12[1]], 1); alt = abs(det) / np.array([np.linalg.norm(xy[2] - xy[1]), np.linalg.norm(xy[0] - xy[2]), np.linalg.norm(xy[1] - xy[0])])
        dentro = (w * alt >= -sobra - 1e-6).all(1)
        if not dentro.any(): continue
        c = q[3]((w[dentro] @ pts[t]).astype(np.float32)); yy, xx = gy.ravel()[dentro], gx.ravel()[dentro]; C[yy, xx] = c[:, :3]; A_[yy, xx] = c[:, 3] if c.shape[1] > 3 else 1; LI[yy, xx] = q[4]; N[yy, xx, :2] = .5
SAI = VER or f'{AQUI_}/../bicicleta'; os.makedirs(SAI, exist_ok=True)
Image.fromarray((np.clip(np.dstack([srgb(C), A_]), 0, 1) * 255 + .5).astype(np.uint8), 'RGBA').save(f'{SAI}/menina-cor.webp', quality=86, method=6, exact=True); g8(np.dstack([N[:, :, 0], N[:, :, 1], LI])).save(f'{SAI}/menina-relevo.webp', quality=90, method=6)
# ela dobra com os ossos mais perto; cada peça da bicicleta é dura, de um osso só. No fim, a roda de trás (cópia da da frente) e o avesso das peças finas
i4, w4 = pesos(pts); bic = qual >= 0; i4[bic] = 0; w4[bic] = 0; i4[bic, 0] = [PECAS[q][2] for q in qual[bic]]; w4[bic, 0] = 1
pts, uvs, nn, i4, w4, idx, qual = [list(x) for x in (pts, uvs, nn, i4, w4, idx, qual)]
def copia(i, anda, osso_, vira):                                             # mais uma vez os pontos da peça i, andados, de outro osso ou virados do avesso
    quais = [k for k, q in enumerate(qual[:]) if q == i]; novo = {k: len(pts) + j for j, k in enumerate(quais)}
    for k in quais: pts.append(pts[k] + anda); uvs.append(uvs[k]); nn.append(-nn[k] if vira else nn[k]); a = np.zeros(4, int); a[0] = osso_; i4.append(a); w4.append(np.array([1., 0, 0, 0])); qual.append(-2 - i if vira else -99)
    for t in [t for t in idx if qual[t[0]] == i]: idx.append(np.array([novo[k] for k in (t[::-1] if vira else t)]))
    return novo
for a, b_ in GEMEA.items():
    copia(b_, EIXO_T - EIXO_F, o['rodaT'], False)
    if PECAS[b_][5]: n0 = len(pts); copia(b_, V(0, 0, 0), o['rodaF'], True); [qual.__setitem__(k, -3) for k in range(n0, len(pts))]; n1 = len(pts); avesso = [t for t in idx if qual[t[0]] == -3]; novo = {k: len(pts) + j for j, k in enumerate(range(n0, n1))}; [(pts.append(pts[k] + EIXO_T - EIXO_F), uvs.append(uvs[k]), nn.append(nn[k]), i4.append(np.array([o['rodaT'], 0, 0, 0])), w4.append(np.array([1., 0, 0, 0])), qual.append(-99)) for k in range(n0, n1)]; [idx.append(np.array([novo[k] for k in t])) for t in avesso]
for i in UNICAS:
    if PECAS[i][5] and PECAS[i][2] != o['rodaF']: copia(i, V(0, 0, 0), PECAS[i][2], True)
pts, idx = np.array(pts, np.float32), np.array(idx); assert len(idx) <= TETO and len(pts) < 65536, (len(idx), len(pts))
R = lambda a, c=5: np.round(np.asarray(a, dtype=np.float64), c).tolist()
json.dump({'pos': R(pts), 'nor': R(nn, 4), 'uv': R(uvs), 'cor': [[1, 1, 1]] * len(pts), 'idx': idx.ravel().tolist(), 'oss': np.array(i4).astype(int).tolist(), 'pes': R(w4, 4), 'ossos': [{'nome': a, 'pai': b, 'em': R(c)} for a, b, c in OSSOS]}, open(f'{VER}/ciclista.json' if VER else f'{AQUI_}/ciclista.json', 'w'), separators=(',', ':'))
print('pronto', len(pts), 'pontos', len(idx), 'triângulos, dos quais', NB, 'da bicicleta', flush=True)
