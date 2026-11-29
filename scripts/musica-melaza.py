"""Música original para el short de la ola de melaza (documental, intriga, sin letra), sintetizada aquí con los
instrumentos de la skill shorts-animados-3d (plantillas/audio, MIT). Se ajusta a la línea de tiempo de la voz.
Uso: ~/vox/bin/python scripts/musica-melaza.py   (necesita numpy y scipy) -> public/melaza/musica.mp3
"""
import json, math, subprocess, sys, os
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", ".claude/skills/shorts-animados-3d/plantillas/audio"))
import numpy as np
from dsp import SR, ns, rng, place, make_ir, convolve_st, hp, lp, integrated, dbg, write_wav, colored, ramp
import instruments as I

FPS = 60
IDS = ["gancho", "tanque", "fugas", "revienta", "ola", "frio", "victimas", "pregunta"]
PRE = dict(gancho=0, tanque=0.35, fugas=0.15, revienta=0.15, ola=0.1, frio=0.2, victimas=0.3, pregunta=0.3)
EXTRA = dict(gancho=0.05, revienta=0.1, victimas=0.4, pregunta=2.2)
T = json.load(open("src/melaza/tiempos.json", encoding="utf-8"))["voz"]
dur = [round(PRE[i] * FPS) + math.ceil((T[i]["duracion"] + 0.55 + EXTRA.get(i, 0)) * FPS) for i in IDS]
S0 = {i: sum(dur[:k]) / FPS for k, i in enumerate(IDS)}
TOTAL = sum(dur) / FPS
def palabra(i, p):
    for w in T[i]["palabras"]:
        if w["p"].lower().strip(".,:;¿?¡!") == p:
            return S0[i] + PRE[i] + w["ini"]
    return S0[i] + 1
REV = palabra("revienta", "reventó")

m2f = lambda m: 440 * 2 ** ((m - 69) / 12)
N = ns(TOTAL + 2)
buf = np.zeros((2, N)); wet = np.zeros((2, N))
r = rng(3)
BPM = 92; Q = 60 / BPM
# re menor: ostinato de pizzicato (intriga), notas graves del arpegio
ARP = [50, 57, 62, 57, 53, 57, 62, 65]
ACORDES = [[38, 50, 53, 57], [34, 46, 50, 53], [36, 48, 52, 55], [33, 45, 49, 52]]  # Dm Bb C A
t = S0["tanque"]; k = 0
while t < REV - 0.05:
    nota = ARP[k % 8] + (12 if (k // 16) % 2 and k % 8 in (2, 6) else 0)
    tens = min(1, max(0, (t - S0["revienta"]) / max(0.5, REV - S0["revienta"])))
    place(buf, I.pluck(m2f(nota), vel=0.5 + 0.25 * tens, r=r, dur=0.8), t, 1.0)
    if tens > 0:  # se acelera la tensión: corcheas dobles antes del reventón
        place(buf, I.pluck(m2f(nota + 12), vel=0.3 * tens, r=r, dur=0.5), t + Q / 4, 1.0)
    t += Q / 2; k += 1
# colchón grave por compases
t = S0["tanque"]; c = 0
while t < REV:
    d = min(4 * Q, REV - t)
    p = I.pad([m2f(n) for n in ACORDES[c % 4][1:]], d, vel=0.22, r=r, att=0.8, rel=0.6, warm=700)
    place(buf, p, t, 1.0); place(wet, p, t, 0.6)
    t += 4 * Q; c += 1
# melodía de vibráfono en las fugas (la curiosidad)
MEL = [(0, 69), (1, 72), (1.5, 70), (2, 69), (3, 65), (4, 67), (5, 69), (6, 62)]
for b, n in MEL:
    tt_ = S0["fugas"] + b * Q
    if tt_ < REV - 0.3:
        v = I.vibes(m2f(n), vel=0.35, r=r, dur=1.4); place(buf, v, tt_, 1.0); place(wet, v, tt_, 0.8)
# el reventón: timbal y golpe grave
for dt, m, v in [(0, 38, 1.0), (0.02, 26, 0.9)]:
    place(buf, I.timpani(m2f(m), vel=v, r=r, dur=2.8), REV + dt, 1.0)
# la ola: trémolo grave que sube y se apaga en el frío
t = REV + 0.1
while t < S0["frio"] + 1.0:
    u = (t - REV) / max(1, S0["frio"] - REV)
    place(buf, I.pluck(m2f(38 + (3 if int(t / Q) % 4 == 3 else 0)), vel=0.6 * (1 - 0.5 * u), r=r, dur=0.4), t, 1.0)
    t += Q / 4
# el frío y las víctimas: pad frío, lento, y unas notas de caja de música
for i0, ac, dd, v in [("frio", [50, 53, 57, 60], None, 0.2), ("victimas", [46, 50, 53, 57], None, 0.18), ("pregunta", [50, 53, 57, 62], None, 0.16)]:
    a = S0[i0]; b = S0[IDS[IDS.index(i0) + 1]] if i0 != "pregunta" else TOTAL
    p = I.pad([m2f(n) for n in ac], b - a, vel=v, r=r, att=1.2, rel=1.5, warm=600)
    place(buf, p, a, 1.0); place(wet, p, a, 0.8)
for k2, n in enumerate([74, 72, 69, 65, 69, 62]):
    tt_ = S0["victimas"] + 0.3 + k2 * 0.62
    m = I.musicbox(m2f(n), vel=0.3, r=r, dur=1.6); place(buf, m, tt_, 1.0); place(wet, m, tt_, 1.0)
# el gancho: un golpe grave y un acorde suspendido
place(buf, I.timpani(m2f(38), vel=0.9, r=r, dur=2.0), 0.0, 1.0)
g = I.pad([m2f(n) for n in [50, 55, 57, 62]], S0["tanque"], vel=0.25, r=r, att=0.02, rel=0.4, warm=900)
place(buf, g, 0.0, 1.0)

hall = make_ir(1.8, 7, pre=0.02, hf=1.2)
out = buf + 0.5 * convolve_st(wet.mean(0), hall)[:, :N]
out = hp(out, 35, 2)
n_fin = ns(TOTAL + 2); fade = ns(1.5)
out[:, n_fin - fade:] *= np.linspace(1, 0, fade)[None, :]
out *= dbg(-20 - integrated(out))
pk = np.max(np.abs(out))
if pk > 0.89: out *= 0.89 / pk
write_wav("public/melaza/musica.wav", out)
subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", "public/melaza/musica.wav", "-b:a", "192k", "public/melaza/musica.mp3"], check=True)
os.remove("public/melaza/musica.wav")
print("musica.mp3", round(TOTAL, 2), "s; reventón en", round(REV, 2))
