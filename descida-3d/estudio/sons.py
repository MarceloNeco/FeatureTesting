"""Faz os efeitos sonoros da Descida 3D em sons/. Só numpy e ffmpeg; nada gravado nem baixado.
Rodar da pasta descida-3d: python3 estudio/sons.py
Com nomes de arquivo (python3 estudio/sons.py terra lama) grava só esses e o sons.json: os outros são calculados, para o sorteio andar igual, e ficam como estão."""
import json, subprocess, sys, wave, os
import numpy as np
SR, TAU = 22050, 2 * np.pi
R = np.random.default_rng(12)
AQUI = os.path.join(os.path.dirname(__file__), '..', 'sons')
SO = []                                                                     # os arquivos pedidos na linha de comando; vazio = todos
tempo = lambda s: np.arange(int(s * SR)) / SR

def ruido(n, forma):
    """Ruído com o espectro pedido. É circular: emenda com ele mesmo."""
    X = np.fft.rfft(R.standard_normal(n)); f = np.fft.rfftfreq(n, 1 / SR); y = np.fft.irfft(X * forma(np.maximum(f, 1)), n); return y / np.sqrt(np.mean(y ** 2))
def faixa(lo, hi, queda=0.0): return lambda f: 1 / np.sqrt(1 + (lo / f) ** 6) / np.sqrt(1 + (f / hi) ** 6) * (f / 1000) ** -queda
def varre(s, de, ate, larg, meio=None):
    """Sopro cujo tom anda de um lugar a outro (o ar passando)."""
    n = int(s * SR); y = np.zeros(n); J = 1024; w = np.hanning(J); f = np.fft.rfftfreq(J, 1 / SR); x = R.standard_normal(n + J)
    for i in range(0, n, J // 4):
        u = i / n; c = np.interp(u, [0, 0.5, 1], [de, meio or np.sqrt(de * ate), ate]); g = np.exp(-0.5 * (np.log(np.maximum(f, 20) / c) / larg) ** 2) * (c / 1000) ** -0.3
        q = np.fft.irfft(np.fft.rfft(x[i:i + J] * w) * g, J) * w; k = min(J, n - i); y[i:i + k] += q[:k]
    return y / np.max(np.abs(y))
def morro(t, sobe, desce): return np.minimum(t / sobe, 1) ** 1.5 * np.exp(-np.maximum(t - sobe, 0) / desce)
def corda(freq, s, brilho=0.5, cai=0.996, forca=1.0):
    """Corda de violão dedilhada (Karplus-Strong), com o corpo do instrumento."""
    n = int(s * SR); p = SR / freq; N = int(p); fr = p - N - 0.5
    if fr < 0: N -= 1; fr += 1
    a = (1 - fr) / (1 + fr); e = R.uniform(-1, 1, N)
    for _ in range(int(4 - 3 * brilho)): e = (e + np.roll(e, 1)) / 2
    k = max(1, int(N * 0.17)); e = e - np.roll(e, k)                       # onde o dedo puxa a corda
    y = np.zeros(n); b = list(e - e.mean()); u = v = 0.0
    for i in range(n):
        c = b[i % N]; m = cai * (0.5 * c + 0.5 * u); u = c; ap = a * m + v; v = m - a * ap; b[i % N] = ap; y[i] = c
    X = np.fft.rfft(y); f = np.fft.rfftfreq(n, 1 / SR); y = np.fft.irfft(X * (1 + 1.6 * np.exp(-((f - 110) / 45) ** 2) + 1.1 * np.exp(-((f - 220) / 60) ** 2)) / np.sqrt(1 + (f / 5200) ** 4), n)
    q = int(0.06 * SR); y[-q:] *= np.linspace(1, 0, q) ** 2                 # nunca acaba em seco
    return forca * y / np.max(np.abs(y))
def junta(s, *itens):
    y = np.zeros(int(s * SR))
    for em, x, g in itens:
        i = int(em * SR); k = min(len(x), len(y) - i); y[i:i + k] += g * x[:k]
    return y
def sala(y, quanto=0.18, dura=0.35):
    """Um pouco de espaço em volta."""
    n = len(y); h = R.standard_normal(int(dura * SR)) * np.exp(-tempo(dura) / (dura / 5)); h[:200] = 0; h /= np.sqrt(np.sum(h ** 2)); m = n + len(h); w = np.fft.irfft(np.fft.rfft(y, m) * np.fft.rfft(h, m), m)[:n]; return y + quanto * w
def nota(n): return 440 * 2 ** ((n - 69) / 12)
def grava(nome, y, pico=0.8, laco=False, mp3=False):
    if SO and nome not in SO: return nome + ('.mp3' if mp3 else '.wav')
    y = np.asarray(y, float); y = y - y.mean()
    if not laco: k = int(0.003 * SR); q = int(0.02 * SR); y[:k] *= np.linspace(0, 1, k); y[-q:] *= np.linspace(1, 0, q) ** 2
    y = y / np.max(np.abs(y)) * pico; c = os.path.join(AQUI, nome + '.wav')
    with wave.open(c, 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((y * 32767).astype('<i2').tobytes())
    if mp3: subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', c, '-codec:a', 'libmp3lame', '-b:a', '56k', c[:-4] + '.mp3'], check=True); os.remove(c); return nome + '.mp3'
    return nome + '.wav'

def grama():
    n = int(2.0 * SR); t = np.arange(n) / n
    chia = ruido(n, faixa(900, 6500, 0.5)); base = ruido(n, faixa(110, 700, 0.6)); lento = 1 + 0.22 * np.sin(TAU * 3 * t + 1) + 0.14 * np.sin(TAU * 7 * t)
    fio = np.maximum(ruido(n, faixa(8, 60)), 0) ** 1.5                      # fios de capim batendo no papelão
    tapa = np.zeros(n)
    for _ in range(46): i = R.integers(n); k = 260; s = R.standard_normal(k) * np.exp(-np.arange(k) / 45) * R.uniform(0.4, 1.3); tapa[(i + np.arange(k)) % n] += s
    return chia * (0.35 + 0.5 * fio) * lento + 0.75 * base * lento + 0.55 * tapa
def vento():
    n = int(2.2 * SR); t = np.arange(n) / n; a = ruido(n, faixa(180, 620, 0.4)); b = ruido(n, faixa(700, 1900, 0.8))
    return a * (1 + 0.35 * np.sin(TAU * 2 * t)) + 0.45 * b * (1 + 0.6 * np.sin(TAU * 3 * t + 2))
def pancada(s, de, ate, cai): t = tempo(s); return np.sin(TAU * np.cumsum(ate + (de - ate) * np.exp(-t / 0.03)) / SR) * np.exp(-t / cai) * np.minimum(t / 0.002, 1)
def raspa(s, lo, hi, sobe, desce): t = tempo(s); return ruido(len(t), faixa(lo, hi, 0.4)) * morro(t, sobe, desce)
def pulo(): return junta(0.42, (0, varre(0.4, 500, 2300, 0.55) * morro(tempo(0.4), 0.09, 0.1), 1), (0, raspa(0.12, 300, 2600, 0.008, 0.025), 0.22), (0, pancada(0.15, 170, 95, 0.045), 0.5))
def rampa(): return sala(junta(0.95, (0, varre(0.9, 300, 1300, 0.6, 2400) * morro(tempo(0.9), 0.22, 0.2), 1), (0, pancada(0.3, 190, 70, 0.09), 0.8), (0.02, raspa(0.2, 250, 3000, 0.01, 0.05), 0.22)))
def pouso(): return junta(0.5, (0, pancada(0.4, 140, 52, 0.09), 1), (0, raspa(0.12, 400, 2600, 0.002, 0.018), 0.3), (0.015, raspa(0.45, 900, 6000, 0.03, 0.09), 0.16))
def palha(): y = junta(0.75, (0, pancada(0.4, 130, 58, 0.08), 1), (0, raspa(0.7, 700, 5500, 0.012, 0.11), 0.24)); t = tempo(0.75); y += 0.3 * sum(np.where(t > e, np.exp(-(t - e) / 0.012), 0) * ruido(len(t), faixa(1200, 6500)) * 0.3 for e in R.uniform(0.05, 0.4, 14)); return y
def madeira():
    t = tempo(0.6); toco = sum(g * np.sin(TAU * f * t) * np.exp(-t / q) for f, g, q in ((212, 1, 0.07), (388, 0.7, 0.045), (655, 0.4, 0.03), (1130, 0.22, 0.015)))
    return sala(junta(0.7, (0, toco, 1), (0, pancada(0.4, 120, 55, 0.09), 0.9), (0, raspa(0.1, 500, 4000, 0.001, 0.009), 0.35), (0.09, toco * 0.35, 1)), 0.14)
def joga(): return varre(0.26, 700, 2600, 0.5) * morro(tempo(0.26), 0.07, 0.05)
def neve():
    n = int(2.0 * SR); t = np.arange(n) / n; lento = 1 + 0.25 * np.sin(TAU * 2 * t) + 0.12 * np.sin(TAU * 5 * t + 1); grao = np.maximum(ruido(n, faixa(20, 140)), 0) ** 1.3
    return ruido(n, faixa(2200, 8500, 0.2)) * (0.3 + 0.32 * grao) * lento + 0.55 * ruido(n, faixa(160, 900, 0.7)) * lento
def gelo():
    y = junta(0.8, (0, pancada(0.3, 260, 120, 0.05), 0.7), (0, raspa(0.3, 1800, 9000, 0.002, 0.04), 0.4))
    for _ in range(16): em = R.uniform(0, 0.4); f = R.uniform(1900, 5200); q = tempo(0.22); y = y + junta(0.8, (em, np.sin(TAU * f * q) * np.exp(-q / 0.035), R.uniform(0.1, 0.32) * (1 - em)))
    return sala(y, 0.25)
def asfalto():
    n = int(2.0 * SR); t = np.arange(n) / n; gira = 1 + 0.2 * np.sin(TAU * 3 * t) + 0.1 * np.sin(TAU * 7 * t + 1); grao = np.maximum(ruido(n, faixa(30, 220)), 0) ** 1.2   # roda de skate: ronco grave, chiado e os estalinhos do asfalto
    return 0.9 * ruido(n, faixa(110, 520, 0.6)) * gira + 0.4 * ruido(n, faixa(900, 3200, 0.4)) * (0.5 + 0.9 * grao) * gira + 0.12 * ruido(n, faixa(4000, 9000, 0.3)) * grao
def agua():
    y = junta(0.8, (0, pancada(0.2, 320, 110, 0.03), 0.8), (0, raspa(0.5, 500, 7000, 0.004, 0.09), 0.6), (0.03, raspa(0.6, 1500, 9000, 0.02, 0.14), 0.3))
    for _ in range(12): em = R.uniform(0.04, 0.45); q = tempo(0.09); y = y + junta(0.8, (em, np.sin(TAU * np.cumsum(R.uniform(500, 900) + 1400 * q / 0.09) / SR) * np.exp(-q / 0.025), R.uniform(0.08, 0.2)))   # pingos
    return sala(y, 0.12)
def terra():
    n = int(2.0 * SR); t = np.arange(n) / n; anda = 1 + 0.15 * np.sin(TAU * 2 * t + 2) + 0.08 * np.sin(TAU * 5 * t)   # pneu de bicicleta na estrada de terra: ronco grave e áspero, areia moída e pedrinhas que estalam
    aspero = 0.8 + 0.3 * np.maximum(ruido(n, faixa(18, 70)), 0) ** 1.2; areia = np.maximum(ruido(n, faixa(40, 260)) - 0.5, 0) ** 1.4; pedra = np.zeros(n)
    for _ in range(48): i = R.integers(n); k = R.integers(130, 600); pedra[(i + np.arange(k)) % n] += np.exp(-np.arange(k) / (k / 5)) * R.uniform(0.5, 1)
    y = 0.9 * ruido(n, faixa(70, 320, 0.5)) * aspero * anda + 0.8 * ruido(n, faixa(380, 2100, 0.5)) * (0.25 + areia) * anda + 1.4 * ruido(n, faixa(1300, 4500, 0.2)) * pedra
    return 5.4 * np.tanh(y / 5.4)                                           # teto macio: nenhum estalo sozinho manda no volume
def lama():
    y = junta(0.55, (0, pancada(0.3, 180, 70, 0.06) * np.minimum(tempo(0.3) / 0.008, 1), 0.8), (0.04, raspa(0.4, 220, 1800, 0.025, 0.07), 0.75), (0.07, varre(0.32, 1300, 420, 0.4) * morro(tempo(0.32), 0.03, 0.07), 0.5))   # baque mole e, logo depois, o barro espirrando
    for _ in range(7): em = R.uniform(0.08, 0.3); q = tempo(0.08); y = y + junta(0.55, (em, np.sin(TAU * np.cumsum(R.uniform(170, 380) + 260 * q / 0.08) / SR) * np.exp(-q / 0.022) * np.minimum(q / 0.004, 1), R.uniform(0.1, 0.24)))   # bolhas grossas
    return y
def quebra(): return junta(0.42, (0, pancada(0.25, 210, 85, 0.05), 0.9), (0, raspa(0.3, 350, 3200, 0.003, 0.05), 0.5), (0.03, raspa(0.35, 1400, 7000, 0.01, 0.06), 0.2))
def estrela(n): return sala(junta(0.7, (0, corda(nota(n), 0.7, 0.9, 0.992), 1), (0.045, corda(nota(n + 7), 0.6, 0.9, 0.99), 0.55), (0, np.sin(TAU * nota(n + 12) * tempo(0.4)) * np.exp(-tempo(0.4) / 0.09), 0.16)), 0.22)
def toco(f): t = tempo(0.16); return (np.sin(TAU * f * t) + 0.5 * np.sin(TAU * f * 2.71 * t) * np.exp(-t / 0.01)) * np.exp(-t / 0.028) * np.minimum(t / 0.001, 1)
def acorde(notas, s, passo=0.018, forca=1.0): return junta(s, *[(i * passo, corda(nota(n), s - i * passo, 0.75, 0.9975), forca * (0.9 if i else 1)) for i, n in enumerate(notas)])
SOL, RE, DO, MIM = (43, 47, 50, 55, 59, 67), (50, 57, 62, 66), (48, 52, 55, 60, 64), (40, 47, 52, 55, 59, 64)
def sobe(): return sala(junta(0.95, *[(i * 0.07, corda(nota(n), 0.65, 0.85, 0.995), 0.8) for i, n in enumerate((67, 71, 74, 79))]))
def vai(): return sala(junta(1.3, (0, acorde(SOL, 1.3), 1), (0, pancada(0.25, 150, 70, 0.07), 0.5)))
def fim(): return sala(junta(2.4, (0, acorde(DO, 0.8), 0.8), (0.32, acorde(RE, 0.9), 0.85), (0.64, acorde(SOL, 1.7, 0.024), 1)))
def recorde(): return sala(junta(3.6, (0, acorde(SOL, 0.5), 0.8), (0.2, acorde(SOL, 0.5), 0.6), (0.4, acorde(DO, 0.7), 0.85), (0.8, acorde(RE, 0.7), 0.9), (1.2, acorde(SOL, 2.3, 0.03), 1), *[(1.3 + i * 0.09, corda(nota(n), 1.2, 0.9, 0.995), 0.5) for i, n in enumerate((67, 71, 74, 79, 83))]))
def pio(s, trechos):
    """Canto de passarinho: um assobio que sobe e desce depressa."""
    y = np.zeros(int(s * SR))
    for em, d, a, b, g in trechos:
        t = tempo(d); u = t / d; f = a + (b - a) * u + 170 * np.sin(TAU * 27 * t); x = (np.sin(TAU * np.cumsum(f) / SR) + 0.12 * np.sin(2 * TAU * np.cumsum(f) / SR)) * np.sin(np.pi * u) ** 0.8 * g; i = int(em * SR); k = min(len(x), len(y) - i); y[i:i + k] += x[:k]
    return sala(y, 0.3, 0.5)
def revoada():
    t = tempo(1.3); y = np.zeros(len(t))
    for j in range(5):
        em = 0.03 * j; f = 13 + j * 1.3; bat = np.maximum(np.sin(TAU * f * (t - em)), 0) ** 3; y += np.where(t > em, bat * np.exp(-(t - em) / 0.33), 0) * ruido(len(t), faixa(500, 3200, 0.3)) * 0.3
    return y / np.max(np.abs(y)) * 0.55 + 0.4 * pio(1.3, [(0.05, 0.07, 3600, 4300, 1), (0.16, 0.06, 4200, 3500, 0.8), (0.3, 0.07, 3700, 4500, 0.7), (0.5, 0.06, 4300, 3600, 0.5)])

if __name__ == '__main__':
    S = {}; SO += sys.argv[1:]
    def som(id, *arquivos, volume=1, laco=False): S[id] = {'arquivos': list(arquivos), 'volume': volume, **({'laco': True} if laco else {})}
    som('grama', grava('grama', grama(), 0.6, laco=True), volume=0.6, laco=True); som('vento', grava('vento', vento(), 0.6, laco=True), volume=0.4, laco=True)
    som('pulo', grava('pulo', pulo()), volume=0.6); som('rampa', grava('rampa', rampa()), volume=0.75); som('pouso', grava('pouso', pouso()), volume=0.85); som('palha', grava('palha', palha()), volume=0.95); som('madeira', grava('madeira', madeira()), volume=0.95)
    for i, n in enumerate((67, 69, 71, 74, 76, 79)): som('estrela%d' % (i + 1), grava('estrela%d' % (i + 1), estrela(n), mp3=True), volume=0.8)
    som('conta', grava('conta', toco(620)), volume=0.6); som('pule', grava('pule', junta(0.3, (0, toco(560), 0.8), (0.1, toco(840), 1))), volume=0.6); som('agache', grava('agache', junta(0.3, (0, toco(700), 0.8), (0.1, toco(430), 1))), volume=0.6)
    som('sobe', grava('sobe', sobe(), mp3=True), volume=0.75); som('vai', grava('vai', vai(), mp3=True), volume=0.85); som('fim', grava('fim', fim(), mp3=True), volume=0.85); som('recorde', grava('recorde', recorde(), mp3=True), volume=0.9)
    som('passaro', grava('passaro1', pio(0.9, [(0, 0.1, 2700, 3500, 1), (0.14, 0.09, 3400, 2900, 0.9), (0.27, 0.18, 3100, 2500, 1)]), mp3=True), grava('passaro2', pio(0.9, [(i * 0.1, 0.06, 4100, 3600, 0.9 - i * 0.09) for i in range(6)]), mp3=True), grava('passaro3', pio(1.0, [(0, 0.2, 2300, 2700, 1), (0.28, 0.12, 3000, 2400, 0.9), (0.45, 0.25, 2400, 2100, 0.8)]), mp3=True), volume=0.16)
    som('neve', grava('neve', neve(), 0.6, laco=True), volume=0.5, laco=True); som('gelo', grava('gelo', gelo(), mp3=True), volume=0.9)
    som('joga', grava('joga', joga(), mp3=True), volume=0.7); som('quebra', grava('quebra', quebra(), mp3=True), volume=1)
    som('revoada', grava('revoada', revoada(), mp3=True), volume=0.5)
    som('asfalto', grava('asfalto', asfalto(), 0.6, laco=True), volume=0.5, laco=True); som('agua', grava('agua', agua(), mp3=True), volume=0.9)
    som('terra', grava('terra', terra(), 0.6, laco=True), volume=0.5, laco=True); som('lama', grava('lama', lama(), 0.7, mp3=True), volume=0.9)
    falta = set(SO) - {a[:-4] for s in S.values() for a in s['arquivos']}
    if falta: sys.exit('Não existe: ' + ', '.join(sorted(falta)))
    json.dump({'sons': S}, open(os.path.join(AQUI, 'sons.json'), 'w'), indent=1)
