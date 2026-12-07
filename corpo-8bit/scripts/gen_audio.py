# Trilha 8-bit + efeitos sonoros (síntese pura, sem arquivos externos). Saída: public/music.wav (30 s, 44,1 kHz)
import numpy as np, wave
SR = 44100; DUR = 30.0
N = int(SR * DUR)
out = np.zeros(N, dtype=np.float64)
rng = np.random.default_rng(8)

def add(t0, sig, gain=1.0):
    i = int(t0 * SR)
    if i >= N: return
    j = min(N, i + len(sig))
    out[i:j] += sig[: j - i] * gain

def tt(d): return np.arange(int(d * SR)) / SR
def env(n, a=0.005, r=0.08):
    e = np.ones(n); na = max(1, int(a * SR)); nr = max(1, int(r * SR))
    e[:na] = np.linspace(0, 1, na); e[-nr:] = np.minimum(e[-nr:], np.linspace(1, 0, nr)); return e
def square(f, d, duty=0.25):
    t = tt(d); return np.where((t * f) % 1 < duty, 1.0, -1.0) * env(len(t))
def tri(f, d):
    t = tt(d); return (2 * np.abs(2 * ((t * f) % 1) - 1) - 1) * env(len(t), 0.01, 0.05)
def noise(d, decay=20):
    t = tt(d); return rng.uniform(-1, 1, len(t)) * np.exp(-t * decay)
def midi(m): return 440 * 2 ** ((m - 69) / 12)

beat = 60 / 112
bars = int(DUR / (beat * 4)) + 1
chords = [(57, [57, 60, 64]), (53, [53, 57, 60]), (48, [48, 52, 55]), (55, [55, 59, 62])]  # Am F C G
scale = [69, 72, 74, 76, 79, 81, 84]
for b in range(bars):
    root, notes = chords[b % 4]
    t0 = b * beat * 4
    for k in range(8):  # baixo em colcheias
        add(t0 + k * beat / 2, tri(midi(root - 12 + (12 if k % 4 == 3 else 0)), beat / 2 * 0.9), 0.30)
    for k in range(16):  # arpejo
        add(t0 + k * beat / 4, square(midi(notes[k % 3] + 12), beat / 4 * 0.8, 0.125), 0.07)
    for k in range(8):  # melodia
        if rng.random() < 0.7:
            n = scale[int(rng.integers(0, len(scale)))]
            add(t0 + k * beat / 2, square(midi(n), beat / 2 * 0.85, 0.25), 0.13)
    for k in range(8):  # chimbal
        add(t0 + k * beat / 2 + (beat / 4 if k % 2 else 0), noise(0.05, 60), 0.06)
    add(t0, tri(80, 0.14), 0.3); add(t0 + beat * 2, tri(80, 0.14), 0.3)

def sweep(f0, f1, d, duty=0.5):
    t = tt(d); f = f0 + (f1 - f0) * (t / d); ph = np.cumsum(f) / SR
    return np.where(ph % 1 < duty, 1.0, -1.0) * env(len(t), 0.003, 0.05)
def thud(t0, g=1.0):
    t = tt(0.35); add(t0, (np.sin(2 * np.pi * (140 * np.exp(-t * 9)) * t) * np.exp(-t * 10) + noise(0.35, 30) * 0.6), 0.9 * g)
for t in (1.6, 6.5): thud(t)
add(1.62, noise(0.25, 12), 0.35)
for t in (6.0, 9.2, 13.0, 17.0, 20.2, 23.5, 27.0):  # troca de etapa: blip subindo
    add(t, sweep(500, 1400, 0.16), 0.22)
add(3.2, sweep(200, 1600, 0.6), 0.22)  # transição para dentro
for i in range(15): add(9.4 + i * 0.12, sweep(900 + 40 * (i % 5), 1300, 0.06), 0.16)  # plaquetas
add(13.0, sweep(180, 700, 3.8, 0.5), 0.10)  # galo crescendo
for i in range(8): add(17.2 + i * 0.28, sweep(700, 1000, 0.07, 0.25), 0.13)  # glóbulos brancos
for i in range(22): add(20.9 + (i % 11) * 0.2 + (i // 11) * 0.1, sweep(300, 160, 0.09, 0.5), 0.18)  # nhac
for i, n in enumerate([72, 76, 79, 84]): add(26.4 + i * 0.1, square(midi(n), 0.2, 0.5), 0.18)  # brilho de cura
add(27.0, sweep(1600, 300, 0.7), 0.2)  # transição para fora
out = np.tanh(out * 1.2)
out /= max(1e-9, np.max(np.abs(out)))
pcm = (out * 0.8 * 32767).astype(np.int16)
with wave.open('public/music.wav', 'wb') as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
print('ok', len(pcm) / SR, 's')
