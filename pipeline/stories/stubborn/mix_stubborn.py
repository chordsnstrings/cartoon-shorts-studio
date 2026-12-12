# "He knocked it down. It kept getting up": own synthesized SFX + ElevenLabs score + ElevenLabs voice -> mix.wav.
# usage: python3 mix_stubborn.py <day_dir>   (reads voice/voice.wav, voice/words.json, audio/music.wav; writes audio/mix.wav)
# Standard mix (skill): music +3 dB, SFX -6 dB, voice unchanged; music ducks -3 dB under speech; -15 LUFS, -1.2 dBTP.
# Times mirror studio/src/videos/stubborn/story.ts (W, SHOTS).
import json, os, sys
import numpy as np
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "audio"))
from dsp import SR, ns, tt, rng, lp, hp, bp, pan, place, st, fades, dbg, modal, colored, widen, integrated, momentary_max, true_peak, read_wav, write_wav, phase
import sfx_gen as X
from scipy import signal, ndimage

DAY = sys.argv[1]
TOTAL = 1074
DUR = TOTAL / 30
N = ns(DUR)
F = lambda s: round(s * 30) / 30
W = {"he": 0.387, "knocked": 0.448, "this": 0.846, "robot": 1.105, "down": 1.534, "it": 2.041, "got": 2.288, "back": 2.516, "up": 2.815, "again": 3.279, "and": 3.817, "again2": 4.18, "shenzhen": 5.038, "china": 5.745, "i": 6.43, "show": 6.571, "speed": 6.907, "live": 7.691, "to": 8.0, "millions": 8.169, "first": 8.947, "a": 9.387, "sprint": 9.484, "with": 9.859, "chinas": 10.054, "fastest": 10.537, "robot2": 11.094, "runner": 11.484, "he2": 12.793, "won": 13.126, "fans": 13.277, "say": 14.169, "the": 14.369, "track": 14.482, "was": 14.789, "short": 14.989, "and2": 15.802, "the2": 15.872, "robot3": 16.059, "was2": 16.432, "polite": 16.621, "then": 17.847, "robot4": 18.167, "boxing": 18.647, "a2": 19.422, "robot5": 19.569, "copying": 19.962, "his": 20.422, "every": 20.595, "move": 20.974, "last": 21.93, "test": 22.064, "knock": 22.648, "a3": 22.97, "humanoid": 23.081, "over": 23.73, "down2": 24.312, "it2": 24.525, "went": 24.696, "back2": 25.192, "up2": 25.448, "in": 25.608, "seconds": 25.785, "every2": 26.138, "time": 26.901, "he3": 27.751, "outran": 27.842, "the3": 28.362, "fastest2": 28.542, "robot6": 29.042, "and3": 29.715, "gave": 29.883, "up3": 30.128, "on": 30.262, "the4": 30.335, "most": 30.475, "stubborn": 30.839, "one": 31.275, "would": 31.943, "you": 31.99, "keep": 32.098, "trying": 32.359, "send": 33.086, "this2": 33.39, "to2": 33.609, "your": 33.694, "most2": 33.902, "stubborn2": 34.275, "friend": 34.771}
CUTS = [0, 148, 268, 384, 436, 474, 535, 658, 830, 955, TOTAL]
SHOT = {i + 1: (CUTS[i] / 30, CUTS[i + 1] / 30, "plaza") for i in range(10)}
SPAN = {k: (F(a), F(b)) for k, (a, b, _) in SHOT.items()}
GO = W["sprint"] - 0.08; TAPE_T = GO + 3.45; FALL = 0.36
K1 = [(-0.05, -0.15, 1.95), (3.12, 3.18, 3.82)]
K8 = [(W["over"] + 0.2, W["down2"] - 0.2, W["back2"] - 0.06), (W["every2"] - 0.12, W["every2"] - 0.06, W["time"] - 0.25)]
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

def shut_times(t0, t1, P, ph):
    """fold-cycle shut moments (open minimum) of rigAt's cyc(t, P, ph) inside [t0, t1)"""
    import math
    k = math.ceil((t0 + ph) / P); out = []
    while k * P - ph < t1: out.append(k * P - ph); k += 1
    return out

def motor(dur, r, f=140, amp=0.35):
    t = tt(dur); ff = f * (1 + 0.02 * np.sin(phase(2.1 + 0 * t)))
    y = signal.sawtooth(phase(ff)) * 0.25 + np.sin(phase(ff * 0.5)) * 0.3 + bp(r.standard_normal(len(t)), 900, 4000, 1) * 0.08
    return fades(lp(y, 3000) * amp, 0.08, 0.1)

def clack(r, g=1.0):
    """two halves of a phone meeting: a plasticky tap + a tiny servo click"""
    y = clunk(r, r.uniform(520, 640)) * 0.7; c = click(r); y[:len(c)] += c * 0.4
    return y * g

def press(r):
    """a rubbery remote button press: soft click + tiny thump"""
    y = click(r) * 0.6; t = tt(0.06); y2 = modal(0.06, [(r.uniform(320, 420), 1.0, 0.012)], r) * 0.6
    y = np.pad(y, (0, max(0, len(y2) - len(y)))); y[:len(y2)] += y2
    return y

def ice(r, dur=0.6):
    """freezing: a glassy crackle up + a cold shimmer"""
    y = np.zeros(ns(dur + 0.3))
    for i in range(16): X._place_mono(y, tick(r, r.uniform(3000, 7000)) * r.uniform(0.2, 0.6), (i / 16) * dur * 0.6)
    X._place_mono(y, modal(0.8, [(2637, 1.0, 0.35), (3951, 0.5, 0.25), (5274, 0.3, 0.15)], r) * 0.25, 0.05)
    return y

def powerdown(r, dur=0.9):
    t = tt(dur); f = 600 * (1 - 0.85 * (t / dur) ** 0.7)
    return fades((np.sin(phase(f)) * 0.5 + signal.sawtooth(phase(f * 0.5)) * 0.15) * (1 - t / dur) ** 0.5, 0.005, 0.1)

def powerup(r, dur=0.7):
    t = tt(dur); f = 180 + 900 * (t / dur) ** 1.5
    return fades((np.sin(phase(f)) * 0.45 + np.sin(phase(f * 2)) * 0.12), 0.02, 0.08)

def chan_flip(r):
    """a TV channel change: a short static burst + a bloop"""
    y = np.zeros(ns(0.3)); X._place_mono(y, static(0.06, r) * 0.4, 0); X._place_mono(y, sweep(800, 1300, 0.08, 0.35), 0.05)
    return y

def knock_fx(S, r, push, fall, rise, tag=""):
    if push > 0: ev(S, X.whoosh(0.3, r), push - 0.2, 0.35, -0.1, f"push whoosh {tag}")
    ev(S, X.push_thump(r), max(0, push), 0.55, -0.1, f"PUSH thump {tag}")
    land = fall + FALL
    if land > 0:
        ev(S, clunk(r, 170), land, 0.75, 0.15, f"LAND clunk {tag}")
        ev(S, clatter(r, 6, 0.35) * 0.6, land + 0.02, 0.5, 0.15, "")
        ev(S, X.push_thump(r) * 0.8, land, 0.5, 0.15, "")
    ev(S, servo(r, 0.55, 320, 760, 0.45), rise + 0.05, 0.55, 0.15, f"rise servo {tag}")
    ev(S, boing(r, 200, 0.45), rise + 0.62, 0.5, 0.15, f"BOING back up {tag}")


def sfx():
    r = rng(91)
    S = np.zeros((2, N))
    # one long crowd bed: babble + applause, swelling on the big moments
    bed = st(X.applause(DUR, r, 40) * 0.35 + X.breeze(DUR, r, 0.2))
    ev(S, env_seg(bed, 0.2), 0, 0.8, 0, "crowd bed")
    def cheer(t, g=0.6, d=1.6, name="crowd cheer"):
        e = np.sin(np.pi * np.minimum(1, tt(d) / d)) ** 0.6
        ev(S, st(X.applause(d, r, 50) * e), t, g, 0, name)
    # hook
    for i, (p, f, rs) in enumerate(K1): knock_fx(S, r, p, f, rs, f"hook {i + 1}")
    ev(S, X.whoa(r), 0.35, 0.35, 0.3, "crowd whoa"); cheer(2.6, 0.5, 1.4); cheer(4.3, 0.6, 1.4)
    # plaza: flash whoosh, live bleeps, heart pops
    ev(S, X.whoosh(0.5, r), 4.85, 0.45, 0, "flash whoosh")
    ev(S, sweep(900, 1500, 0.1, 0.35), W["live"] - 0.05, 0.4, 0.3, "LIVE bleep")
    ev(S, popcloud(r, 1.6, 10), W["millions"], 0.3, 0.0, "heart pops")
    cheer(W["millions"], 0.7, 1.8, "millions cheer")
    # sprint: three start beeps + go beep, footsteps, robot steps, bolt zap
    for i in range(3): ev(S, beep(880, 0.1, 0.35), GO - 0.9 + i * 0.3, 0.45, 0, "start beeps" if i == 0 else "")
    ev(S, beep(1760, 0.25, 0.4), GO, 0.5, 0, "GO beep")
    for i in range(14): ev(S, X.stroll_step(r, 0.2), GO + 0.15 + i * (0.27 - i * 0.008), 0.45, 0.2, "runner steps" if i == 0 else "")
    ev(S, robo_steps(3.3, r, 7.0), GO + 0.1, 0.4, -0.2, "robot steps")
    ev(S, zap(r, 0.3), W["fastest"] - 0.05, 0.4, -0.2, "bolt zap")
    cheer(GO + 1.0, 0.5, 2.6)
    # finish: tape snap, medal ding, big cheer
    ev(S, pop(r), TAPE_T, 0.6, 0.0, "TAPE snap")
    ev(S, flutter(r, 0.5, 20) * 0.6, TAPE_T + 0.03, 0.35, 0, "")
    ev(S, coin(r, 2400), W["won"], 0.5, 0.2, "MEDAL ding")
    cheer(TAPE_T, 0.85, 2.2, "WIN cheer")
    # short: tape measure zip + ? pop
    ev(S, sweep(1800, 900, 0.25, 0.3), W["short"] - 0.08, 0.4, 0.0, "tape measure zip")
    ev(S, pop(r), W["short"] + 0.1, 0.35, 0.2, "? pop")
    # polite bow
    ev(S, servo(r, 0.4, 500, 380, 0.35), W["polite"] - 0.15, 0.4, 0.2, "bow servo")
    ev(S, chime(r, 1568, 0.9, 3), W["polite"] + 0.2, 0.35, 0.2, "bow chime")
    # boxing: a whoosh for each move, the robot's servo copy right after
    for t0 in [W["boxing"] - 0.1, W["copying"], W["his"], W["every"] + 0.2, W["move"] - 0.05]:
        ev(S, X.whoosh(0.22, r), t0 - 0.05, 0.35, -0.2, "move whoosh")
        ev(S, servo(r, 0.2, 520, 820, 0.35), t0 + 0.08, 0.4, 0.2, "copy servo")
    ev(S, chime(r, 1320, 1.0, 3), W["move"], 0.35, 0.2, "arms-up chime")
    # last test
    for i, (p, f, rs) in enumerate(K8): knock_fx(S, r, p, f, rs, f"test {i + 1}")
    ev(S, X.whoa(r), W["down2"] + 0.1, 0.35, 0.3, "crowd whoa"); cheer(W["seconds"], 0.6, 1.5); cheer(W["time"] + 0.3, 0.7, 1.6)
    # gives up: puff, towel whoosh, crowd aww
    ev(S, X.whoosh(0.6, r), W["gave"] - 0.05, 0.4, 0.2, "TOWEL whoosh")
    ev(S, flutter(r, 0.7, 14) * 0.6, W["gave"] + 0.05, 0.3, 0.2, "")
    ev(S, X.push_thump(r) * 0.5, W["gave"] + 0.85, 0.3, 0.2, "towel lands")
    ev(S, X.whoa(r), W["stubborn"] - 0.2, 0.3, 0, "crowd aww")
    ev(S, servo(r, 0.3, 500, 700, 0.3), W["stubborn"] - 0.05, 0.35, 0.3, "wave servo")
    # ending: beckon servo ticks, send ding
    for i in range(4): ev(S, servo(r, 0.18, 600, 760, 0.25), 32.0 + i * 0.7, 0.3, 0.2, "beckon servos" if i == 0 else "")
    ev(S, chime(r, 1568, 0.9, 3), W["send"], 0.35, 0.2, "send ding")
    cheer(W["send"], 0.5, 2.0)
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
