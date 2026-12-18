# "This stove stops pasta boiling over": own synthesized SFX + ElevenLabs score + ElevenLabs voice -> mix.wav.
# usage: python3 mix_boil.py <day_dir>   (reads voice/voice.wav, voice/words.json, audio/music.wav; writes audio/mix.wav)
# Standard mix (skill): music +3 dB, SFX -6 dB, voice unchanged; music ducks -3 dB under speech; -15 LUFS, -1.2 dBTP.
# Times mirror studio/src/videos/boil/story.ts (W, SHOTS).
import json, os, sys
import numpy as np
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "audio"))
from dsp import SR, ns, tt, rng, lp, hp, bp, pan, place, st, fades, dbg, modal, colored, widen, integrated, momentary_max, true_peak, read_wav, write_wav, phase
import sfx_gen as X
from scipy import signal, ndimage

DAY = sys.argv[1]
TOTAL = 1020
DUR = TOTAL / 30
N = ns(DUR)
F = lambda s: round(s * 30) / 30
W = dict(this=0.41, stopped=1.12, pasta=1.48, boiling=2.09, over=2.5, all=3.0, itself=3.6, samsung=4.58, ces=8.26, boil=9.44, sensor=9.83, watch=10.98, feels=12.29, water=13.8, starts=15.26, senses=17.25, turns=19.47, no=20.92, no2=21.96, fine=22.83, print=23.15, boiling2=23.61, only=24.6, soup=25.88, still=26.66, own=27.27, would=28.07, send=30.21, burns=31.86)
CUTS = [0, 131 / 30, 314 / 30, 390 / 30, 578 / 30, 678 / 30, 771 / 30, 836 / 30, DUR]
PL = ['kitchen'] * 8
SHOT = {i + 1: (CUTS[i], CUTS[i + 1], PL[i]) for i in range(8)}
SPAN = {k: (F(a), F(b)) for k, (a, b, _) in SHOT.items()}
CUES = []


def ev(buf, x, t, gain=1.0, p=0.0, name=""):
    x = np.asarray(x, float)
    if x.ndim == 1: x = pan(x, p)
    place(buf, x, t, gain)
    if name: CUES.append((t, name))


def env_seg(x, fade=0.08):
    n = x.shape[-1]; e = np.ones(n); k = min(n // 3, ns(fade)); e[:k] = np.linspace(0, 1, k); e[-k:] = np.linspace(1, 0, k)
    return x * e


# ---------------------------------------------------------------- own one-shots
def chime(r, f0=1320, dur=1.4, n=3):
    y = np.zeros(ns(dur + 0.3))
    for i in range(n):
        c = modal(dur, [(f0 * (1.5 ** i), 1.0, 0.5), (f0 * (1.5 ** i) * 2.76, 0.3, 0.2), (f0 * (1.5 ** i) * 5.4, 0.12, 0.08)], r)
        X._place_mono(y, c * (0.8 ** i), i * 0.07)
    return y * 0.5

def beep(f, dur=0.12, amp=0.5):
    t = tt(dur)
    return fades(np.sign(np.sin(phase(f + 0 * t))) * 0.25 * amp + np.sin(phase(f + 0 * t)) * amp, 0.004, 0.02)

def sweep(f0, f1, dur, amp=0.5, r=None):
    t = tt(dur); f = f0 * (f1 / f0) ** (t / dur)
    y = np.sin(phase(f)) + 0.3 * np.sin(phase(2 * f))
    return fades(y * amp * np.sin(np.pi * t / dur) ** 0.5, 0.01, 0.05)

def hum(dur, r, f=110, amp=0.15):
    t = tt(dur)
    y = sum(np.sin(phase(f * k + 0 * t)) / k for k in (1, 2, 3, 4)) + 0.4 * lp(colored(len(t), r, 0.5), 500)
    return y * amp

def rumble(dur, r, amp=1.0):
    t = tt(dur)
    y = lp(colored(len(t), r, 1.0), 260) * 3 + bp(r.standard_normal(len(t)), 300, 2500, 1) * 0.35 * (np.abs(np.sin(phase(9 + 0 * t))) ** 4 + 0.5)
    e = np.minimum(1, t / 0.35) * np.minimum(1, (dur - t) / 0.3)
    return y * e * amp

def zap(r, dur=0.25):
    t = tt(dur)
    y = bp(r.standard_normal(len(t)), 1500, 7000, 1) * (np.random.default_rng(int(r.integers(1e6))).random(len(t)) > 0.6) * 0.9
    y += np.sin(phase(900 + 600 * np.sin(phase(37 + 0 * t)))) * 0.4
    return fades(y * np.exp(-t / (dur / 2.5)), 0.002, 0.03)

def beam_whine(dur, r):
    t = tt(dur); f = 180 + 40 * np.sin(phase(0.7 + 0 * t))
    y = signal.sawtooth(phase(f)) * 0.25 + np.sin(phase(f * 8)) * 0.12 + bp(r.standard_normal(len(t)), 2000, 6000, 1) * 0.12
    return y * np.minimum(1, t / 0.08) * np.minimum(1, (dur - t) / 0.2)

def pop(r):
    t = tt(0.3)
    return fades(bp(r.standard_normal(len(t)), 300, 4000, 1) * np.exp(-t / 0.01) * 1.4 + np.sin(phase(220 * np.exp(-t / 0.05) + 60)) * np.exp(-t / 0.06), 0.001, 0.05)

def tick(r, f=2600):
    t = tt(0.06)
    return np.sin(phase(f + 0 * t)) * np.exp(-t / 0.008) + hp(r.standard_normal(len(t)), 4000) * np.exp(-t / 0.002) * 0.3

def keys(r, dur, rate=9):
    y = np.zeros(ns(dur)); tm = 0
    while tm < dur - 0.05:
        c = modal(0.05, [(r.uniform(1800, 2600), 1.0, 0.01), (r.uniform(3500, 4500), 0.4, 0.005)], r)
        X._place_mono(y, c * r.uniform(0.4, 1.0), tm); tm += r.uniform(0.6, 1.4) / rate
    return y

def warble(r, dur=1.2):
    t = tt(dur); f = 600 + 250 * np.sin(phase(7 + 0 * t)) * (1 - t / dur) - 300 * t / dur
    return fades(np.sin(phase(f)) * 0.5 * (1 - t / dur), 0.01, 0.1)

def room(dur, r, level=0.03):
    return lp(colored(ns(dur), r, 1.0), 400) * level


def jet(dur, r, f0=95, drop=0.82, tpass=0.5, amp=1.0, bright=1800):
    """a jet passing: broadband roar swelling to the pass then fading, its whine and hum falling in pitch (Doppler)"""
    t = tt(dur); u = (t / dur - tpass) * 6
    fac = 1 + (1 - drop) / 2 - (1 - drop) * (np.tanh(u) + 1) / 2
    e = np.exp(-((t / dur - tpass) / 0.28) ** 2)
    y = lp(colored(len(t), r, 1.0), bright) * 1.6 + bp(r.standard_normal(len(t)), 600, 3000, 1) * 0.25
    y = y + np.sin(phase(f0 * fac)) * 0.5 + np.sin(phase(f0 * 2.02 * fac)) * 0.25 + np.sin(phase(2600 * fac)) * 0.05
    return fades(y * e * amp, 0.05, 0.2)

def siren(dur, r, tpass, v=13.0, d0=8.0):
    """hi-lo siren passing at tpass (s into the clip): Doppler pitch drop + distance swell, panned left to right"""
    t = tt(dur); x = (t - tpass) * v; dist = np.sqrt(x ** 2 + d0 ** 2); vr = v * x / dist
    dop = 343 / (343 + vr)
    base = np.where((t * 1.6) % 1 < 0.5, 950.0, 720.0); base = ndimage.uniform_filter1d(base, ns(0.03))
    y = signal.square(phase(base * dop)) * 0.25 + np.sin(phase(base * dop)) * 0.6 + np.sin(phase(2 * base * dop)) * 0.2
    y = lp(y, 5000) * (d0 / dist) ** 1.2
    pn = np.clip(x / 25, -1, 1)
    return np.stack([y * np.sqrt((1 - pn) / 2), y * np.sqrt((1 + pn) / 2)])

def clatter(r, n=10, dur=1.4):
    y = np.zeros(ns(dur + 0.3))
    for i in range(n):
        t0, g = max(0, i * dur / n + r.uniform(-0.02, 0.02)), r.uniform(0.5, 1.0)
        X._place_mono(y, X.clink(r, r.uniform(700, 1600), 0.1, 0.7) * g, t0)
        X._place_mono(y, modal(0.08, [(r.uniform(150, 260), 1.0, 0.03)], r) * 0.8 * g, t0)
    return y

def printer(dur, r):
    t = tt(dur); f = 220 + 30 * np.sin(phase(11 + 0 * t))
    y = signal.sawtooth(phase(f)) * 0.18 + bp(r.standard_normal(len(t)), 1500, 5000, 1) * 0.2 * (np.sin(phase(14 + 0 * t)) > 0)
    return fades(y, 0.03, 0.1)

def static(dur, r):
    return fades(bp(r.standard_normal(ns(dur)), 800, 9000, 1) * 0.8, 0.01, 0.06)

def flutter(r, dur=0.6, rate=16):
    y = np.zeros(ns(dur + 0.1))
    for i in range(int(dur * rate)):
        X._place_mono(y, bp(r.standard_normal(ns(0.04)), 400, 2500, 1) * np.exp(-np.arange(ns(0.04)) / ns(0.012)) * 0.6, i / rate)
    return y

def popcloud(r, dur, n):
    y = np.zeros(ns(dur + 0.2))
    for i in range(n): X._place_mono(y, beep(r.uniform(1400, 2600), 0.03, 0.25), dur * (i / n) + r.uniform(0, 0.03))
    return y


# ---------------------------------------------------------------- event table
def servo(r, dur=0.35, f0=420, f1=680):
    t = tt(dur); f = f0 + (f1 - f0) * np.sin(np.pi * t / dur)
    return fades((signal.sawtooth(phase(f)) * 0.2 + np.sin(phase(f * 2)) * 0.2) * (0.6 + 0.4 * np.sin(phase(30 + 0 * t))), 0.01, 0.05)

def robo_steps(dur, r, rate=6.0, n=1):
    y = np.zeros(ns(dur + 0.2)); tm = 0
    while tm < dur:
        for _ in range(n): X._place_mono(y, modal(0.06, [(r.uniform(500, 800), 1.0, 0.02), (r.uniform(1800, 2400), 0.3, 0.008)], r) * r.uniform(0.3, 0.7), tm + r.uniform(0, 0.05))
        tm += 1 / rate
    return y

def bloop(r, f0=700, f1=1400, dur=0.12):
    return sweep(f0, f1, dur, 0.4)

def boing(r, f0=180, dur=0.6):
    t = tt(dur); f = f0 * (1 + 0.5 * np.exp(-t / 0.05)) * (1 + 0.12 * np.sin(phase(14 + 0 * t)) * np.exp(-t / 0.3))
    return fades(np.sin(phase(f)) * np.exp(-t / 0.25) * 0.8, 0.002, 0.05)

def accordion_squeeze(dur, r):
    t = tt(dur); f = 440
    y = sum(signal.sawtooth(phase(f * k * (1 + 0.003 * np.sin(phase(5 + 0 * t))))) / k for k in (1, 1.5, 2))
    return fades(lp(y, 2500) * 0.15 * np.sin(np.pi * t / dur), 0.05, 0.1)



def clunk(r, f=180):
    t = tt(0.25)
    return fades(modal(0.25, [(f, 1.0, 0.06), (f * 2.7, 0.4, 0.03), (f * 5.1, 0.15, 0.015)], r) + bp(r.standard_normal(len(t)), 800, 5000, 1) * np.exp(-t / 0.006) * 0.6, 0.001, 0.05)
def drive_whir(r, dur=0.9):
    t = tt(dur); f = 90 + 25 * np.sin(phase(3 + 0 * t))
    y = signal.sawtooth(phase(f)) * 0.15 + bp(r.standard_normal(len(t)), 1200, 4000, 1) * 0.15 * (np.sin(phase(18 + 0 * t)) > 0.3)
    for i in range(5): X._place_mono(y, tick(r, 1400) * 0.5, 0.15 + i * 0.12)
    return fades(y, 0.02, 0.1)
def crt_on(r):
    t = tt(0.5); y = np.sin(phase(15700 * np.ones_like(t))) * 0.04 + lp(r.standard_normal(len(t)), 300) * np.exp(-t / 0.05) * 1.2
    return fades(y, 0.002, 0.1)
def sputter(r, dur=1.2):
    y = np.zeros(ns(dur + 0.2))
    for i in range(14): X._place_mono(y, zap(r, 0.08) * r.uniform(0.3, 1.0), r.uniform(0, dur))
    return y
def tyre_bounce(r):
    y = np.zeros(ns(1.6))
    for i, g in enumerate([1.0, 0.6, 0.35, 0.2]): X._place_mono(y, modal(0.2, [(95, 1.0, 0.05), (210, 0.4, 0.03)], r) * g, [0, 0.45, 0.8, 1.05][i])
    return y
def click(r):
    t = tt(0.05); return np.sin(phase(3200 + 0 * t)) * np.exp(-t / 0.004) + hp(r.standard_normal(len(t)), 5000) * np.exp(-t / 0.0015) * 0.4

def servo(r, dur=0.25, f0=380, f1=620, amp=0.4):
    t = tt(dur); f = f0 + (f1 - f0) * np.sin(np.pi * t / dur * 0.5)
    y = signal.sawtooth(phase(f)) * 0.3 + np.sin(phase(f * 2)) * 0.3 + bp(r.standard_normal(len(t)), 1500, 5000, 1) * 0.08
    return fades(y * amp, 0.01, 0.04)

def coin(r, f0=2400):
    return modal(0.5, [(f0, 1.0, 0.25), (f0 * 2.4, 0.5, 0.15), (f0 * 3.9, 0.25, 0.08)], r) * 0.5

def squeak(r, f=1700, dur=0.1):
    t = tt(dur); return fades(np.sin(phase(f + 500 * np.sin(np.pi * t / dur))) * 0.5 * np.sin(np.pi * t / dur), 0.005, 0.02)

def boing(r, f0=180, dur=0.45):
    t = tt(dur); f = f0 * (1 + 0.6 * np.exp(-t / 0.08)) * (1 + 0.15 * np.sin(phase(18 + 0 * t)) * np.exp(-t / 0.2))
    return fades(np.sin(phase(f)) * np.exp(-t / 0.15) * 0.8, 0.002, 0.05)

def drip(r):
    t = tt(0.12); f = 900 + 1400 * (t / 0.12)
    return fades(np.sin(phase(f)) * np.exp(-t / 0.03) * 0.5, 0.002, 0.03)

def rotor(dur, r, f=190, amp=1.0, wob=0.0):
    """quadcopter buzz: a rich sawtooth blade-pass tone + band noise, slight pitch wander"""
    t = tt(dur); ff = f * (1 + 0.03 * np.sin(phase(1.3 + 0 * t)) + wob * 0.12 * np.sin(phase(9 + 0 * t)))
    y = signal.sawtooth(phase(ff)) * 0.35 + signal.sawtooth(phase(ff * 2.01)) * 0.18 + np.sin(phase(ff * 0.5)) * 0.2
    y = lp(y, 3500) + bp(r.standard_normal(len(t)), 800, 6000, 1) * 0.18
    return fades(y * amp, 0.12, 0.15)

def spin_down(r, dur=0.7, f0=190):
    t = tt(dur); f = f0 * (1 - 0.8 * t / dur)
    return fades((signal.sawtooth(phase(f)) * 0.3 + bp(r.standard_normal(len(t)), 600, 4000, 1) * 0.1) * (1 - t / dur), 0.01, 0.1)

def alarm_beeps(r, dur, rate=3.0):
    y = np.zeros(ns(dur + 0.3)); tm = 0
    while tm < dur: X._place_mono(y, beep(1800, 0.12, 0.35), tm); X._place_mono(y, beep(1350, 0.12, 0.35), tm + 0.17); tm += 1 / rate
    return y

def doorbell(r):
    y = np.zeros(ns(1.6)); X._place_mono(y, modal(1.0, [(659, 1.0, 0.5), (659 * 2.76, 0.2, 0.2)], r) * 0.6, 0); X._place_mono(y, modal(1.2, [(523, 1.0, 0.6), (523 * 2.76, 0.2, 0.2)], r) * 0.6, 0.45)
    return y

def flap_rotor(dur, r, f=150, amp=1.0):
    """the wounded hexacopter: lower, wobbling buzz with a flapping amplitude (one rotor missing)"""
    y = rotor(dur, r, f, amp, wob=1.0); t = tt(dur)
    return y * (0.55 + 0.45 * np.abs(np.sin(phase(2.6 + 0 * t))))

def crash(r):
    y = np.zeros(ns(1.6))
    X._place_mono(y, X.push_thump(r) * 1.2, 0)
    X._place_mono(y, clunk(r, 140), 0.0)
    X._place_mono(y, clatter(r, 8, 0.6) * 0.8, 0.03)
    X._place_mono(y, spin_down(r, 0.8, 150) * 0.7, 0.05)
    return y

def crack(r, dur=0.5):
    """glass panel cracking: a sharp snap + a crackle of tiny ticks + a glassy ring"""
    y = np.zeros(ns(dur + 0.3))
    X._place_mono(y, hp(r.standard_normal(ns(0.03)), 2500) * np.exp(-np.arange(ns(0.03)) / ns(0.004)) * 1.4, 0)
    X._place_mono(y, clunk(r, 1200) * 0.6, 0)
    for i in range(18): X._place_mono(y, tick(r, r.uniform(2500, 6000)) * r.uniform(0.2, 0.7), r.uniform(0.01, dur * 0.8) ** 1.3)
    X._place_mono(y, modal(0.6, [(3100, 1.0, 0.25), (4700, 0.5, 0.15)], r) * 0.15, 0.02)
    return y

def hinge_creak(r, dur=0.4):
    return X.creak(dur, r, 380, 620)

def fizz(dur, r):
    """an electric screen buzz for the bright line"""
    t = tt(dur)
    y = signal.sawtooth(phase(120 + 0 * t)) * 0.2 + bp(r.standard_normal(len(t)), 3000, 9000, 1) * 0.25 * (np.sin(phase(23 + 0 * t)) > 0.2)
    return fades(y, 0.01, 0.08)

def glitchy(dur, r, amp=1.0):
    """digital meltdown bed: stuttering static gates + warbling bit-crushed squeals sweeping up and down"""
    t = tt(dur)
    gate = (np.sin(phase(13 + 7 * np.sin(phase(0.9 + 0 * t)))) > 0.1).astype(float)
    y = bp(r.standard_normal(len(t)), 1200, 8000, 1) * 0.35 * gate
    f = 500 * 2 ** (1.6 * np.sin(phase(3.1 + 0 * t)) + 0.8 * np.sin(phase(7.3 + 0 * t)))
    sq = signal.square(phase(f)) * 0.22
    y = y + np.round(sq * 6) / 6 * (1 - 0.6 * gate)
    return fades(y * amp, 0.02, 0.08)

def cackle_chirps(r, dur, rate=7.0):
    """robotic 'ha-ha-ha' chirps: falling square-wave chirps with a formant-ish band"""
    y = np.zeros(ns(dur + 0.2)); tm = 0; i = 0
    while tm < dur:
        d = 0.09; t = tt(d); f0 = r.uniform(700, 1100) * (1.15 if i % 2 else 1.0)
        c = bp(signal.square(phase(f0 * (1 - 0.35 * t / d))), 500, 3500, 1) * np.sin(np.pi * t / d) * 0.5
        X._place_mono(y, c, tm); tm += 1 / rate; i += 1
    return y

def applause(r, dur, n=240):
    """outdoor clapping: many short band-passed noise claps + a soft cheer bed"""
    y = np.zeros(ns(dur + 0.2))
    for _ in range(int(n * dur)):
        f = r.uniform(900, 2200); c = bp(r.standard_normal(ns(0.03)), f * 0.7, f * 1.5, 1) * np.exp(-np.arange(ns(0.03)) / ns(0.006))
        X._place_mono(y, c * r.uniform(0.15, 0.7), r.uniform(0, dur))
    t = tt(dur + 0.2)[: len(y)]
    return fades(y[: len(t)] + bp(r.standard_normal(len(t)), 400, 1400, 1) * 0.12, 0.08, 0.35)

def book(r, i):
    return modal(0.12, [(150 + 9 * i, 1.0, 0.03), (380 + 12 * i, 0.4, 0.015)], r) + lp(r.standard_normal(ns(0.12)), 1800) * np.exp(-np.arange(ns(0.12)) / ns(0.012)) * 0.5

def scribble(r, dur):
    t = tt(dur)
    return fades(bp(r.standard_normal(len(t)), 1800, 6000, 1) * (0.4 + 0.6 * np.abs(np.sin(phase(6.5 + 0 * t)))) * 0.5, 0.02, 0.05)

def crunch(r):
    y = np.zeros(ns(0.2))
    for i in range(5): X._place_mono(y, bp(r.standard_normal(ns(0.025)), 1500, 6500, 1) * np.exp(-np.arange(ns(0.025)) / ns(0.006)) * r.uniform(0.4, 1), 0.02 * i)
    return y

def holo_hum(dur, r):
    t = tt(dur); f = 330 + 8 * np.sin(phase(5 + 0 * t))
    y = sum(np.sin(phase(f * k)) / k for k in (1, 1.5, 2, 3)) * 0.25 * (0.7 + 0.3 * np.sin(phase(11 + 0 * t)))
    return fades(y, 0.08, 0.2)

def shutter(r):
    y = np.zeros(ns(0.3)); X._place_mono(y, clunk(r, 900) * 0.7, 0); X._place_mono(y, clunk(r, 700) * 0.6, 0.09); return y

def boil_bed(dur, r, k0, k1):
    """pot bubbling: dense low bubbles whose rate goes from k0 to k1 (0..1)"""
    t = tt(dur); y = np.zeros(ns(dur + 0.3)); tm = 0.0
    while tm < dur:
        k = k0 + (k1 - k0) * tm / max(dur, 1e-3)
        X._place_mono(y, X.bubbles(0.09, r, 18, 200, 1400) * r.uniform(0.3, 0.9) * (0.3 + 0.7 * k), tm)
        tm += 0.07 / (0.3 + 1.7 * k)
    return fades(y[: ns(dur)], 0.05, 0.15)

def rattle_lid(dur, r, amp=1.0):
    y = np.zeros(ns(dur + 0.2)); tm = 0
    while tm < dur: X._place_mono(y, clunk(r, r.uniform(520, 760)) * r.uniform(0.25, 0.6) * amp, tm); tm += r.uniform(0.045, 0.08)
    return fades(y[: ns(dur)], 0.02, 0.08)

def sfx():
    r = rng(119)
    S = np.zeros((2, N))
    for k, (a, b) in SPAN.items(): ev(S, env_seg(st(room(b - a, r, 0.022))), a, 1.0, 0, "bed")
    # hook: pot rattling + foaming, the heat drops, foam sinks, sparkle
    ev(S, boil_bed(1.3, r, 1.0, 1.0), 0.0, 0.9, 0.2, "BOILING OVER"); ev(S, boil_bed(2.0, r, 0.9, 0.25), 1.25, 0.8, 0.2, "settling")
    ev(S, rattle_lid(1.15, r), 0.0, 0.5, 0.2, "pot rattle")
    ev(S, sweep(900, 250, 0.45, 0.6), W["stopped"] - 0.02, 0.5, 0.2, "HEAT DOWN slide"); ev(S, beep(1500, 0.08, 0.5), W["stopped"] - 0.05, 0.35, 0.3, "panel beep")
    ev(S, sweep(500, 220, 0.8, 0.35), W["boiling"], 0.35, 0.2, "foam sinks")
    ev(S, chime(r, 1568, 0.9, 3), W["all"], 0.45, 0.3, "ta-da sparkle"); ev(S, squeak(r, 1300, 0.12), W["itself"], 0.3, 0.3, "wink")
    # reveal
    ev(S, X.whoosh(0.4, r), 4.38, 0.45, 0, "cut whoosh"); ev(S, boil_bed(6.0, r, 0.3, 0.3), 4.4, 0.35, 0.2)
    ev(S, applause(r, 1.4) * 0.7, W["ces"] - 0.05, 0.35, 0, "CES confetti"); ev(S, pop(r), W["ces"] - 0.03, 0.6, 0, "confetti pop")
    ev(S, bloop(r, 700, 1500, 0.14), W["sensor"] - 0.1, 0.5, 0.3, "sensor badge"); ev(S, chime(r, 1760, 0.6, 2), W["boil"], 0.3, 0.3)
    # feel
    ev(S, boil_bed(2.6, r, 0.35, 0.35), 10.45, 0.4, 0.2); ev(S, sweep(700, 350, 0.4, 0.3), W["watch"], 0.3, 0.2, "eyes close")
    for i in range(3): ev(S, sweep(300, 520, 0.25, 0.3), W["feels"] + 0.3 * i, 0.3, 0.1, "feel waves" if i == 0 else "")
    # tremble: bubbles build, rattle, sensor ping
    ev(S, boil_bed(6.3, r, 0.35, 1.0), 13.0, 0.9, 0.1, "BUBBLES build")
    ev(S, rattle_lid(19.47 - W["starts"], r, 0.8), W["starts"], 0.5, 0.1, "POT TREMBLES")
    ev(S, beep(1800, 0.1, 0.5), W["senses"] - 0.03, 0.45, 0.2, "SENSE ping"); ev(S, beep(2200, 0.1, 0.5), W["senses"] + 0.15, 0.4, 0.2)
    # calm
    ev(S, sweep(1000, 260, 0.7, 0.6), W["turns"] - 0.02, 0.5, 0.1, "HEAT DOWN"); ev(S, boil_bed(3.3, r, 0.9, 0.2), 19.3, 0.7, 0.1)
    ev(S, chime(r, 1320, 0.9, 3), W["no2"], 0.4, 0.2, "clean sparkle")
    # fine print
    ev(S, X.whoosh(0.3, r), W["fine"] - 0.1, 0.4, 0.3, "paper pops"); ev(S, scribble(r, 0.3) * 0.7, W["print"], 0.35, 0.3, "paper rustle")
    ev(S, X.whoosh(0.25, r), W["boiling2"] - 0.1, 0.35, 0.3, "lens slide"); ev(S, coin(r, 2600), W["only"] - 0.02, 0.4, 0.3, "check ding")
    # soup
    ev(S, boil_bed(2.3, r, 1.0, 1.0), 25.7, 0.4, 0.4, "SOUP boils over"); ev(S, X.bubbles(1.2, r, 10, 150, 700), 26.6, 0.35, 0.4)
    ev(S, sweep(600, 200, 0.5, 0.5), W["still"], 0.4, 0.2, "uh-oh slide"); ev(S, drip(r), W["own"], 0.35, 0.3, "sweat drip")
    # ending
    ev(S, pop(r), W["would"] - 0.03, 0.5, 0, "? pop"); ev(S, X.whoosh(0.6, r), W["send"], 0.45, 0.3, "send whoosh"); ev(S, chime(r, 1568, 0.9, 3), W["send"] + 0.2, 0.4, 0.2, "send ding")
    ev(S, boing(r, 200), W["burns"], 0.35, -0.2, "laugh boing")
    return S


def speech_spans(words, merge=0.3):
    sp = []
    for w in words:
        if sp and w["s"] - sp[-1][1] < merge: sp[-1][1] = w["e"]
        else: sp.append([w["s"], w["e"]])
    return sp


def duck(spans, depth=-3.0, pre=0.08, post=0.12, att=0.07, rel=0.45):
    g = np.zeros(N)
    for a, b in spans: g[max(0, ns(a - pre)):min(N, ns(b + post))] = 1
    k = np.exp(-np.arange(ns(rel * 3)) / ns(rel)); k /= k.sum()
    g = np.minimum(1, np.convolve(g, k, mode="full")[:N] + ndimage.maximum_filter1d(g, ns(att)))
    return dbg(depth * np.clip(g, 0, 1))


def limiter(x, ceil_db=-1.2, look=0.003, rel=0.08):
    c = dbg(ceil_db); n = x.shape[1]
    up = np.abs(signal.resample_poly(x, 4, 1, axis=-1)).max(0)
    pk = np.pad(up, (0, max(0, 4 * n - len(up))))[: 4 * n].reshape(n, 4).max(1)
    gr = np.minimum(1.0, c / np.maximum(pk, 1e-12)); La = max(1, ns(look))
    g1 = ndimage.minimum_filter1d(gr, 2 * La + 1, mode="nearest")
    red = -np.log(g1); kr = np.exp(-1 / (rel * SR))
    red = np.maximum(red, signal.lfilter([1 - kr], [1, -kr], red))
    g = np.exp(-ndimage.uniform_filter1d(red, 2 * La + 1, mode="nearest"))
    return x * np.minimum(g, 1)[None, :]


def main():
    v, sr = read_wav(f"{DAY}/voice/voice.wav"); assert sr == SR
    v = st(v)[:, :N]; v = np.pad(v, ((0, 0), (0, N - v.shape[1])))
    words = json.load(open(f"{DAY}/voice/words.json"))
    mus, _ = read_wav(f"{DAY}/audio/music.wav"); mus = st(mus)[:, :N]; mus = np.pad(mus, ((0, 0), (0, N - mus.shape[1])))
    fo = ns(1.2); mus[:, -fo:] *= np.linspace(1, 0, fo)[None, :]
    S = sfx()
    Lv = integrated(v)
    mus = mus * dbg(Lv - 14 - integrated(mus)) * dbg(+3.0)
    S = S * dbg(momentary_max(v) - momentary_max(S)) * dbg(-6.0)
    mus = mus * duck(speech_spans(words))[None, :]
    mix = v + mus + S
    for _ in range(2):
        mix = mix * dbg(-15.0 - integrated(mix)); mix = limiter(mix, -1.2)
    os.makedirs(f"{DAY}/audio", exist_ok=True)
    write_wav(f"{DAY}/audio/mix.wav", mix)
    k = dbg(-15.0 - integrated(v + mus + S))
    for nm, x in [("stem_voice", v), ("stem_music", mus), ("stem_sfx", S)]: write_wav(f"{DAY}/audio/{nm}.wav", x * k)
    with open(f"{DAY}/audio/cues.md", "w") as f:
        f.write(f"# Cues\n\nLUFS mix {integrated(mix):.1f}, TP {true_peak(mix):.1f} dBTP, voice {Lv:.1f}\n\n")
        for t, nm in sorted(CUES): f.write(f"- {t:7.3f}  f{round(t * 30):4d}  {nm}\n")
    print("mix", round(integrated(mix), 2), round(true_peak(mix), 2), mix.shape, N)


if __name__ == "__main__":
    main()
