"""Música épica original para el short de las Termópilas (documental, sin letra): timbales de guerra, metales graves,
cuerdas en colchón y una caída al final, sintetizada aquí con los instrumentos de la skill shorts-animados-3d (MIT).
Uso: ~/vox/bin/python scripts/musica-termopilas.py -> public/termopilas/musica.mp3
"""
import json, math, subprocess, sys, os
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", ".claude/skills/shorts-animados-3d/plantillas/audio"))
import numpy as np
from dsp import SR, ns, rng, place, make_ir, convolve_st, hp, integrated, dbg, write_wav
import instruments as I

FPS = 60
IDS = ["gancho", "jerjes", "paso", "pasillo", "inmortales", "sendero", "leonidas", "final"]
PRE = dict(gancho=0, jerjes=0.25, paso=0.15, pasillo=0.15, inmortales=0.15, sendero=0.2, leonidas=0.2, final=0.25)
EXTRA = dict(gancho=0.1, leonidas=0.2, final=1.0)
T = json.load(open("src/termopilas/tiempos.json", encoding="utf-8"))["voz"]
dur = [round(PRE[i] * FPS) + math.ceil((T[i]["duracion"] + 0.55 + EXTRA.get(i, 0)) * FPS) for i in IDS]
S0 = {i: sum(dur[:k]) / FPS for k, i in enumerate(IDS)}
TOTAL = sum(dur) / FPS
def palabra(i, p):
    for w in T[i]["palabras"]:
        if w["p"].lower().strip(".,:;¿?¡!") == p:
            return S0[i] + PRE[i] + w["ini"]
    return S0[i] + 1
CHOQUE = palabra("inmortales", "inmortales") + 0.3
QUEDA = palabra("leonidas", "queda")
m2f = lambda m: 440 * 2 ** ((m - 69) / 12)
N = ns(TOTAL + 3)
buf = np.zeros((2, N)); wet = np.zeros((2, N))
r = rng(5)
BPM = 84; Q = 60 / BPM
# re menor modal: Dm - Bb - C - Dm, y en el final Dm - Gm - A
ACORDES = [[38, 50, 53, 57], [34, 46, 50, 53], [36, 48, 52, 55], [38, 50, 53, 57]]
def pad(notas, a, d, vel):
    p = I.pad([m2f(n) for n in notas], d, vel=vel, r=r, att=0.4, rel=0.8, warm=650)
    place(buf, p, a, 1.0); place(wet, p, a, 0.7)
# timbales de guerra: ritmo de marcha (1, 2, 2+, 3) que no para hasta el atardecer
t = 0.0; k = 0
while t < S0["sendero"]:
    paso = k % 8
    if paso in (0, 2, 3, 4, 6):
        place(buf, I.timpani(m2f(38 if paso != 3 else 45), vel=0.75 if paso == 0 else 0.5, r=r, dur=1.4), t, 1.0)
    t += Q / 2; k += 1
# colchón por compases y metales en las notas largas
t = 0.0; c = 0
while t < S0["sendero"]:
    d = min(4 * Q, S0["sendero"] - t)
    pad(ACORDES[c % 4][1:], t, d, 0.2)
    place(buf, I.brass(m2f(ACORDES[c % 4][0]), d * 0.9, vel=0.55, r=r, kind="tuba"), t, 0.8)
    if c % 2 == 1:
        place(buf, I.brass(m2f(ACORDES[c % 4][2] + 12), Q * 1.5, vel=0.5, r=r, kind="horn"), t + 2 * Q, 0.7)
    t += 4 * Q; c += 1
# el choque: timbal fuerte y platillo
for dt, m, v in [(0, 38, 1.0), (0.03, 26, 0.9)]:
    place(buf, I.timpani(m2f(m), vel=v, r=r, dur=3.0), CHOQUE + dt, 1.0)
place(buf, I.cymbal(vel=0.6, r=r, dur=3.0), CHOQUE, 0.7)
# el sendero: silencio de tensión, solo un pedal grave y un tic de caja muy flojo
a, b = S0["sendero"], S0["leonidas"]
pad([38, 45], a, b - a, 0.18)
t = a
while t < b:
    place(buf, I.snare(vel=0.18, r=r, dur=0.2), t, 0.5); t += Q
# Leónidas: subida de metales hasta el grito
a, b = S0["leonidas"], S0["final"]
pad([50, 53, 57, 62], a, b - a, 0.22)
for k2, n in enumerate([62, 65, 69, 74]):
    place(buf, I.brass(m2f(n), 1.2, vel=0.45 + 0.1 * k2, r=r, kind="horn"), a + 0.4 + k2 * (QUEDA - a - 0.4) / 4, 0.8)
place(buf, I.timpani(m2f(38), vel=1.0, r=r, dur=3.0), QUEDA, 1.0); place(buf, I.cymbal(vel=0.6, r=r, dur=3.0), QUEDA, 0.7)
# el final: lamento lento y acorde que se abre al mar
a = S0["final"]
for k2, (notas, d) in enumerate([([38, 50, 53, 57], 2.5), ([43, 50, 55, 58], 2.0), ([45, 52, 57, 61], 3.5)]):
    pad(notas[1:], a, d, 0.24); place(buf, I.brass(m2f(notas[0]), d, vel=0.5, r=r, kind="tuba"), a, 0.8); a += d
pad([50, 57, 62, 66], a, max(1.0, TOTAL - a + 1), 0.24)
hall = make_ir(2.2, 7, pre=0.02, hf=1.1)
out = buf + 0.55 * convolve_st(wet.mean(0), hall)[:, :N]
out = hp(out, 35, 2)
fade = ns(1.5); out[:, -fade:] *= np.linspace(1, 0, fade)[None, :]
out *= dbg(-20 - integrated(out))
pk = np.max(np.abs(out))
if pk > 0.89: out *= 0.89 / pk
write_wav("public/termopilas/musica.wav", out)
subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", "public/termopilas/musica.wav", "-b:a", "192k", "public/termopilas/musica.mp3"], check=True)
os.remove("public/termopilas/musica.wav")
print("musica.mp3", round(TOTAL, 2), "s")
