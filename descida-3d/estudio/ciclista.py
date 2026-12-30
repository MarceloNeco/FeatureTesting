"""Escultura da menina de bicicleta (só ela: a bicicleta é montada peça por peça no trilha.py, com as mesmas medidas daqui). Usa as ferramentas do skatista.py e do esquiadora.py (que não mudam).
Rodar da pasta descida-3d: python estudio/ciclista.py SAIDA [passo, 0.007]   Grava SAIDA/ciclista.npz (pontos, faces, cor, lisura).
Frente = -z, y para cima, metros, como no jogo. As rodas tocam o chão em y = 0. Ficha: FICHA-CAMADA-11.md."""
import sys, os
exec(open(f'{os.path.dirname(os.path.abspath(__file__))}/skatista.py').read().split('# ---------- a pose')[0])
# ---------- a bicicleta (aro 20), só os pontos em que ela encosta: os mesmos números estão no trilha.py ----------
SELIM, PEDAL, PUNHO = V(0, .715, .18), .268, V(.245, .815, -.30)             # topo do selim, altura do topo do pedal, meio do punho direito
PD, PE = V(.125, PEDAL, -.095), V(-.125, PEDAL, .155)                        # pedal da direita na frente, o da esquerda atrás (pedais nivelados, como quem desce)
# ---------- a pose: sentada, tronco deitado para a frente, cotovelos abertos, olhando ladeira abaixo ----------
R = V(1, 0, 0); quad = V(0, .812, .165); esp = un(V(0, .75, -.66)); bar = quad + esp * .15; pei = quad + esp * .33; pesc = quad + esp * .50; costas = un(np.cross(R, esp))
def joelho(a, b, l1, l2, polo):
    a, b = V(*a), V(*b); d = b - a; L = min(np.linalg.norm(d), (l1 + l2) * .995); u = un(d); t = (l1 * l1 - l2 * l2 + L * L) / (2 * L); h = math.sqrt(max(0, l1 * l1 - t * t)); q = V(*polo); q = un(q - u * (q @ u)); return a + u * t + q * h
AGUA, AGUA2, LAR, LAR2 = lin('#12b5ae'), lin('#5fe0d2'), lin('#ff7a2f'), lin('#ffb066'); MAR, MAR2 = lin('#27306f'), lin('#4c5ab8'); PELE2 = lin('#c98058'); ROXO, ROXO2, LIMA = lin('#3b2a6b'), lin('#6a4fc0'), lin('#b8f02e'); MEIA, TENIS, BORR = lin('#fff8ec'), lin('#ff3f78'), lin('#fff3dc'); SOL = lin('#ffd23f')
pele = lambda p, n: mix(np.repeat(PELE2[None], len(p), 0), lin('#e79a72'), .35 + .35 * n[:, 1])
cor1 = lambda c: (lambda p, n: np.repeat(c[None], len(p), 0))

# pernas: coxa, joelheira, meia e tênis no pedal
for lado, hip, tor, polo in ((1, quad + R * .088 + V(0, -.01, 0), V(.118, PEDAL + .11, -.085), (.10, .25, -1)), (-1, quad - R * .088 + V(0, -.01, 0), V(-.118, PEDAL + .11, .195), (-.16, .10, -1))):
    dirpe = un(V(.06 * lado, 0, -1)); joe = joelho(hip, tor, .285, .275, polo); perna = un(tor - joe)
    osso(hip, joe, .092, .066, pele, .02, .3); osso(joe, tor, .062, .040, pele, .02, .3); pant = joe + perna * .10 - un(joe - (hip + tor) / 2) * .022; oval(pant, (.050, .080, .048), pele, .03, .3, base3(un(np.cross(perna, V(1, 0, 0))), perna))
    # bermuda de ciclista: até perto do joelho, com faixa na barra
    fim = hip + (joe - hip) * .62
    def berm(p, n, a=hip, b=fim): t = (p - a) @ (b - a) / ((b - a) @ (b - a)); c = mix(np.repeat(MAR[None], len(p), 0), MAR2, .25 + .25 * ruido(p * 22, 2) + .15 * ruido(p * 90, 5)); return mix(c, LIMA, (ss(.86, .88, t) - ss(.96, .98, t)) * .95)
    corte = lambda p, a=hip, b=fim, g=cano(hip, fim, .108, .094): np.maximum(g(p) - .004 * ruido(p * 22, 9), (p - b) @ un(b - a) - .010); peca(corte, berm, .035, .12, (hip + fim) / 2, .26)
    # joelheira: almofada, concha e tiras
    fr = un(joe - (hip + tor) / 2); M = base3(fr, -perna); cj = joe + fr * .032
    oval(cj, (.068, .088, .045), ROXO, .004, .25, M); oval(cj + fr * .022, (.052, .068, .038), MEIA, 0, .75, M)
    for q in (-.055, .055): c0 = joe + (perna if q > 0 else un(joe - hip)) * q; peca(lambda p, c=c0, e=perna if q > 0 else un(joe - hip): np.maximum(np.abs(np.linalg.norm((p - c) - ((p - c) @ e)[:, None] * e, axis=1) - (.066 if q else .06)) - .006, np.abs((p - c) @ e) - .013), ROXO, 0, .2, c0, .11)
    # meia até a canela, com duas listras
    def corMeia(p, n, a=joe, b=tor): t, _ = eixo(p, a, b); c = np.repeat(MEIA[None], len(p), 0); return mix(mix(c, LAR, ((t > .50) & (t < .56)).astype(np.float32)), AGUA, ((t > .60) & (t < .66)).astype(np.float32))
    osso(joe + perna * .125, tor, .054, .038, corMeia, .004, .1, lambda p, t: -.0016 * np.sin(t * 90) - .004 * (t < .12))
    # tênis de cano médio: sola, biqueira, lona, língua e cadarço, com a sola no pedal
    B = base3(-dirpe, (0, 1, 0)); so = V(tor[0], PEDAL, tor[2]) + dirpe * .055; loc = lambda p, B=B, so=so: (p - so) @ B          # local: -z = ponta do pé
    def sola(p, L=loc): q = L(p); w = .047 - .010 * ss(.0, .11, q[:, 2]) - .004 * ss(-.05, -.13, q[:, 2]); return np.maximum(np.linalg.norm(np.stack([q[:, 0], np.maximum(np.abs(q[:, 2]) - .083, 0)], 1), axis=1) - w, np.abs(q[:, 1] - .016) - .016)
    peca(sola, lambda p, n, L=loc: mix(np.repeat(BORR[None], len(p), 0), TENIS, (np.abs(L(p)[:, 1] - .019) < .0035).astype(np.float32)), 0, .35, so, .17)
    def lona(p, L=loc): q = L(p); return suave(suave(elipse((0, .035, -.055), (.043, .036, .072))(q), elipse((0, .045, .045), (.040, .052, .062))(q), .04), cano((0, .06, .035), (0, .125, .045), .046, .049)(q), .03)
    def corLona(p, n, L=loc): q = L(p); c = mix(np.repeat(TENIS[None], len(p), 0), lin('#ff7fa0'), .35 + .3 * ruido(p * 60, 3)); c = mix(c, BORR, (q[:, 2] < -.088).astype(np.float32)); la = (np.abs(q[:, 0]) < .022) & (q[:, 2] < -.0) & (np.sin(q[:, 2] * 330) > -.1) & (q[:, 1] > .05); return mix(c, BORR, la.astype(np.float32))
    peca(lona, corLona, 0, .2, so + V(0, .06, 0), .18)
# quadril, sentado no selim
MQ = base3(costas, esp)
oval(quad + V(0, -.004, 0), (.150, .116, .128), lambda p, n: mix(np.repeat(MAR[None], len(p), 0), MAR2, .25 + .25 * ruido(p * 22, 2) + .15 * ruido(p * 90, 5)), .05, .12, MQ)
# camisa de ciclista: verde-água, com um sol nas costas, bolso atrás e barra laranja
MB = base3(costas, esp)
def estrela(x, y, r1, r2, n=8):                                              # distância (com sinal) até uma estrela de n pontas
    a = np.abs(((np.arctan2(x, y) / (math.tau / n)) % 1) - .5) * (math.tau / n); r = np.hypot(x, y); f = math.pi / n - a; return r - r1 * r2 * math.sin(math.pi / n) / (r2 * np.sin(f) + r1 * np.sin(math.pi / n - f) + 1e-9)
def corCamisa(p, n):
    q = (p - pei) @ MB; c = mix(np.repeat(AGUA[None], len(p), 0), AGUA2, .25 * ruido(p * 14, 3) + .30 * np.clip(n[:, 1], 0, 1)); at = q[:, 2] > .01; x, y = q[:, 0], q[:, 1] + .012
    c = mix(c, MEIA, ((np.abs(np.abs(x) - .118) < .009) & (y < .12)).astype(np.float32))                                             # dois frisos brancos nos lados
    c = mix(c, LAR, (y < -.215).astype(np.float32)); c = mix(c, MEIA, (np.abs(y + .212) < .005).astype(np.float32))                   # barra
    s = estrela(x, y, .098, .058); o_ = np.hypot(x, y); c = mix(c, SOL, ((s < 0) & at).astype(np.float32)); c = mix(c, MEIA, ((np.abs(s) < .0045) & at).astype(np.float32)); c = mix(c, LAR, ((o_ < .040) & at).astype(np.float32)); c = mix(c, MEIA, ((np.abs(o_ - .041) < .004) & at).astype(np.float32))
    return mix(c, AGUA * .72, ((np.abs(y + .135) < .0035) & (np.abs(x) < .105) & at).astype(np.float32))                             # costura do bolso de trás
def dobras(p): q = (p - pei) @ MB; return .008 * np.maximum(0, np.sin(q[:, 1] * 58 + q[:, 0] * 26 * np.sign(q[:, 2]) + 3.2 * ruido(q * 7, 21))) ** 2 * ss(.02, -.16, q[:, 1]) * ss(-.02, .06, -q[:, 2] + .04 + np.abs(q[:, 0]) * .5) + .003 * ruido(q * V(20, 13, 20), 22)
t1, t2 = elipse((0, 0, 0), (.166, .150, .125)), elipse((0, 0, 0), (.158, .150, .128))
peca(lambda p: suave(suave(t1((p - pei) @ MB), t2((p - bar) @ MB), .08), elipse((0, 0, 0), (.150, .10, .126))((p - quad - esp * .06) @ MB), .05) - .006 - dobras(p), corCamisa, .03, .12, (pei + bar) / 2, .36)
# pescoço e gola
dest = pesc + esp * .02 + V(0, .040, .030)
osso(pei + esp * .09, dest + V(0, .03, 0), .050, .046, pele, .015, .3)
peca(lambda p: (lambda q: np.sqrt((np.hypot(q[:, 0], q[:, 2] * 1.05) - .066) ** 2 + q[:, 1] ** 2) - .012)((p - pesc + esp * .012) @ MB), MEIA, .006, .1, pesc, .1)
# braços: ombro, cotovelo aberto para fora, cotoveleira, luva fechada no punho da bicicleta
for l in (-1, 1):
    om = pei + esp * .105 + R * (l * .150); gr = PUNHO * V(l, 1, 1); pu = gr + V(l * .004, .050, .072); cot = joelho(om, pu, .215, .195, (l * 1., .05, .30))
    osso(om, cot, .050, .042, pele, .02, .3); osso(cot, pu, .042, .031, pele, .015, .3)
    fm = om + (cot - om) * .62; osso(om - (cot - om) * .05, fm, .074, .080, lambda p, n, a=om, b=fm: mix(mix(np.repeat(LAR[None], len(p), 0), LAR2, .3 * ruido(p * 14, 3) + .3 * np.clip(n[:, 1], 0, 1)), MEIA, ss(.80, .84, eixo(p, a, b)[0]) - ss(.93, .97, eixo(p, a, b)[0])), .045, .12, lambda p, t: -.004 * ruido(p * 24, 12))
    e1, e2 = un(cot - om), un(pu - cot); tras = un(un(cot - (om + pu) / 2)); M = base3(tras, un(e1 + e2)); oval(cot + tras * .018, (.050, .064, .036), ROXO, .004, .25, M); oval(cot + tras * .034, (.036, .047, .028), MEIA, 0, .75, M)
    for q, e in ((-.05, e1), (.05, e2)): c0 = cot + e * q; peca(lambda p, c=c0, e=e: np.maximum(np.abs(np.linalg.norm((p - c) - ((p - c) @ e)[:, None] * e, axis=1) - .046) - .005, np.abs((p - c) @ e) - .011), ROXO, 0, .2, c0, .09)
    # luva: dorso por cima do punho, quatro dedos que dão a volta por baixo e o polegar por dentro
    luva = lambda p, n, g=gr: mix(np.repeat(ROXO2[None], len(p), 0), LIMA, ((np.abs(p[:, 0] - g[0]) < .012) & (p[:, 1] > g[1] + .028)).astype(np.float32))
    oval(gr + V(0, .033, .026), (.040, .018, .040), luva, .012, .3, base3(un(V(0, .45, 1)), (0, 1, -.45)))
    for k in range(4):
        x = gr[0] + (k - 1.5) * .0185; a = V(x, gr[1] + .030, gr[2] - .004); b = V(x, gr[1] + .016, gr[2] - .034); c = V(x, gr[1] - .020, gr[2] - .036); d = V(x, gr[1] - .036, gr[2] - .010)
        osso(a, b, .0118, .0112, cor1(ROXO2), .008, .3); osso(b, c, .0112, .0104, cor1(ROXO2), .006, .3); osso(c, d, .0104, .0092, cor1(ROXO2), .004, .3)
    osso(gr + V(-l * .030, .026, .030), gr + V(-l * .046, -.004, .012), .0135, .0118, cor1(ROXO2), .010, .3); osso(gr + V(-l * .046, -.004, .012), gr + V(-l * .040, -.030, -.012), .0118, .0098, cor1(ROXO2), .004, .3)
    osso(pu - e2 * .040, pu + e2 * .028, .040, .041, lambda p, n, a=pu - e2 * .04, b=pu + e2 * .028: mix(np.repeat(ROXO[None], len(p), 0), LIMA, (np.abs(eixo(p, a, b)[0] - .5) < .13).astype(np.float32)), .002, .25)
# cabeça: a mesma da esquiadora, de capacete, olhando a descida; a trança voa para trás
gz = un(V(.04, .02, 1)); BH = base3(gz, (0, 1, 0)); orig = V(0, 1.17, -.02); H = lambda p: (p - dest) @ BH + orig
hn = lambda c: (lambda p, n: c(H(p), n @ BH)); cab = dest + BH @ (V(0, 1.36, -.045) - orig)
def pecaH(f, c, k=0, liso=.3, r=.36): peca(lambda p: f(H(p)), hn(c) if callable(c) else c, k, liso, cab, r)
def corRosto2(p, n): return corRosto(p, n) * (PELE2 / PELE)
pecaH(elipse((0, 1.32, -.075), (.166, .183, .168)), corRosto2); pecaH(elipse((0, 1.285, -.243), (.02, .018, .02)), PELE2, .02); pecaH(capacete, corCapacete, 0, 1.)
pecaH(lambda p: np.maximum(np.maximum(elipse((0, 1.375, -.20), (.150, .022, .135))(p), -casco(p) - .004), -p[:, 2] - .345), lambda p, n: np.repeat(PRETO[None], len(p), 0), .006, .5)      # aba do capacete de trilha
for s in (-1, 1): pecaH(elipse((s * .164, 1.285, -.02), (.018, .034, .024)), PELE2, .008); pecaH(cano((s * .168, 1.30, .02), (s * .10, 1.155, -.10), .0075), PRETO, 0)
pecaH(lambda p: np.maximum(elipse((0, 1.27, .03), (.168, .125, .148))(p), p[:, 1] - 1.26) + .002 * np.sin(p[:, 0] * 420), lambda p, n: mix(np.repeat(CAB[None], len(p), 0), CAB2, .3 + .3 * np.sin(p[:, 0] * 420)), .01, .45)
ini = dest + BH @ (V(0, 1.20, .150) - orig); T0, T1, T2 = ini, ini + V(.090, -.040, .120), ini + V(.235, -.105, .215)     # a trança segue uma curva
def tranca2(p):
    d = np.full(len(p), 9., np.float32); m1, m2 = eixo(p, T0, T1), eixo(p, T1, T2); u = np.where(m1[1] < m2[1], m1[0] * .5, .5 + m2[0] * .5); c = ((1 - u) ** 2)[:, None] * T0 + (2 * u * (1 - u))[:, None] * (2 * T1 - (T0 + T2) / 2) + (u ** 2)[:, None] * T2; tg = un(T2 - T0); a = un(np.cross(tg, V(0, 1, 0))); b = np.cross(tg, a); g = .037 * (1.08 - .5 * u)
    for k in range(3): w = u * 6.2832 * 2.0 + k * 2.0944; q = p - c - (np.sin(w) * g * 1.15)[:, None] * a - (np.sin(2 * w) * g * .62)[:, None] * b; d = suave(d, np.linalg.norm(q, axis=1) * .85 - g * .86 + .0016 * np.sin(np.arctan2(q @ a, q @ b) * 9 + u * 60), .004)
    return d, u
peca(lambda p: tranca2(p)[0], lambda p, n: mix(np.repeat(CAB[None], len(p), 0), CAB2, .2 + .5 * (.5 + .5 * np.sin(p[:, 0] * 520 + tranca2(p)[1] * 90)) * ss(-.2, .8, n[:, 1] * .7 + n[:, 2] * .5 + .2)), .012, .45, T1, .30)
fim_ = un(T2 - T1); osso(T2 - fim_ * .012, T2 + fim_ * .012, .029, .029, LIMA, 0, .2); osso(T2 + fim_ * .015, T2 + fim_ * .075, .027, .008, lambda p, n: mix(np.repeat(CAB[None], len(p), 0), CAB2, .3 + .3 * np.sin(p[:, 0] * 600)), .004, .45, lambda p, t: .003 * np.sin(p[:, 0] * 420))
oval(ini, (.036, .036, .030), LIMA, 0, .2)
esculpe('ciclista', (-.52, .20, -.62), (.52, 1.70, .62), FINO_)
