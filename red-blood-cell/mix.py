"""mix.py: small-machine foley (tuned blips, ticks, whooshes) keyed to events.json + score + voice, ducking, near-silences → mix.wav
Usage: $LIB/.venv/Scripts/python.exe mix.py   (LIB in the environment)
"""
import os, sys, json, numpy as np, soundfile as sf
from scipy.signal import resample_poly
from scipy.ndimage import uniform_filter1d, maximum_filter1d
LIB = os.environ['LIB']; sys.path.insert(0, LIB)
from core.audio.sfx import SR, t_, env_exp, bp, lp, hp, noise, norm, brown, add, limit

W = os.path.dirname(os.path.abspath(__file__))
os.makedirs(os.path.join(W, 'out'), exist_ok=True)
E = json.load(open(os.path.join(W, 'events.json'))); EV = E['ev']; DUR = E['dur']
N = int(round(DUR * SR)); rng = np.random.default_rng(3)
fol = np.zeros((N, 2)); amb = np.zeros((N, 2)); vox = np.zeros((N, 2))
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
D5, E5, Fs5, Gs5, A5, B5, Cs6, D6 = 74, 76, 78, 80, 81, 83, 85, 86   # D Lydian

def att(x, a=.004):
    n = min(len(x), int(a * SR)); x = x.copy(); x[:n] *= np.linspace(0, 1, n); return x
def sine(f, d, tau): return np.sin(2 * np.pi * f * t_(d)) * env_exp(d, tau)
def blip(m, d=.1, v=1.0): return att(sine(hz(m), d, d * .3) + sine(hz(m) * 2, d, d * .12) * .25) * v
def tick(f=3000, v=1.0): d = .02; return att(norm(bp(noise(d), f * .7, f * 1.5) * env_exp(d, .003))) * v
def sweep(d, f0, f1):
    tt = t_(d); f = f0 * (f1 / f0) ** (tt / d); return att(np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * tt / d) ** .7)
def whoosh(d=.5, lo=300, hi=3500, updown=False):
    n = noise(d); out = np.zeros_like(n); L = len(n); st = 480
    for i in range(0, L, st):
        u = i / L; u = (1 - abs(2 * u - 1)) if updown else u; fc = lo * (hi / lo) ** u; w = min(st, L - i)
        out[i:i + w] = bp(n[max(0, i - 1500):i + w], fc * .7, min(fc * 1.4, SR / 2 - 100))[-w:]
    return norm(out * np.sin(np.pi * t_(d) / d) ** 1.5)
def lock_hit():
    d = .5; tt = t_(d); x = np.sin(2 * np.pi * np.cumsum(90 * np.exp(-tt * 9) + 45) / SR) * env_exp(d, .12)
    c = bp(noise(.04), 2000, 7000) * env_exp(.04, .005); x[:len(c)] += c * .6
    b = blip(A5 + 12, .1, .4); s = int(.06 * SR); x[s:s + len(b)] += b
    return att(norm(x))
def dots(d, n):
    x = np.zeros(int((d + .2) * SR))
    for i in range(n): b = blip([D5, Fs5, A5, Cs6][i % 4] + 12, .05, .5 + .5 * i / n); s = int(d * i / n * SR); x[s:s + len(b)] += b
    return x
def roll(d, rate=18):
    x = np.zeros(int((d + .05) * SR))
    for i in range(int(d * rate)): k = tick(2200 + 1200 * rng.random()); s = int(i / rate * SR); x[s:s + len(k)] += k * (.5 + .5 * rng.random())
    return x
def shimmer(d=1.2):
    tt = t_(d); x = np.zeros(len(tt))
    for k, m in enumerate([D6, Fs5 + 12, A5 + 12, Cs6 + 12, E5 + 24]): x += np.sin(2 * np.pi * hz(m) * tt) * np.exp(-((tt / d - (k + 1) / 6) ** 2) / .01)
    return x
def thump(f=60, d=.6):
    tt = t_(d); return att(np.sin(2 * np.pi * np.cumsum(f * 1.8 * np.exp(-tt * 6) + f) / SR) * env_exp(d, d * .3), .002)
def bubble(d):   # boiling plasma: many small pitched bloops
    x = np.zeros(int((d + .3) * SR))
    for _ in range(int(d * 14)):
        s = int(rng.uniform(0, d) * SR); dd = rng.uniform(.04, .1); tt = t_(dd); f = rng.uniform(180, 420) * (1 + 2 * tt / dd)
        b = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * tt / dd); x[s:s + len(b)] += b * rng.uniform(.3, 1)
    return lp(x, 2500)
def surf(d):
    tt = t_(d); return lp(noise(d), 1200) * (.4 + .6 * np.sin(np.pi * tt / d) * (.6 + .4 * np.sin(2 * np.pi * .7 * tt)))
def wind(d): return bp(noise(d), 300, 1600) * np.sin(np.pi * t_(d) / d) ** 2
def zap(d=.35):
    x = np.zeros(int(d * SR))
    for _ in range(40): s = int(rng.uniform(0, d - .01) * SR); L = int(.003 * SR); x[s:s + L] += rng.uniform(-1, 1) * np.exp(-np.arange(L) / (L / 3))
    return bp(x, 1500, 8000) + sweep(d, 900, 1800) * .4
def snap(): d = .08; return att(norm(bp(noise(d), 1500, 6000) * env_exp(d, .01)) + blip(Gs5 + 12, .08, .6))

# ---------- ambience: a soft warm bed (blood flow: a low rumble with a slow heartbeat swell) ----------
tt = np.arange(N) / SR
_b = brown(DUR + .1); rum = lp(np.pad(_b, (0, max(0, N - len(_b))))[:N], 250); rum /= np.abs(rum).max() + 1e-9
def envseg(a, b, f=.4):
    e = np.zeros(N); e[int(max(0, a) * SR):int(min(DUR, b) * SR)] = 1; return uniform_filter1d(e, int(f * SR) + 1)
TL = json.load(open(os.path.join(W, 'timeline.json'))); SEC = TL['secs']
inside = envseg(SEC['birth'][0], SEC['cta'][0], 1.5) * (1 - .7 * envseg(SEC['re1'][0], SEC['re1'][1], 1.0))
flow = .75 + .25 * np.sin(2 * np.pi * (75 / 60) * tt) ** 8   # the blood surges with each heartbeat (75 bpm)
bed = rum * (.05 + .10 * inside * flow) + np.sin(2 * np.pi * 55 * tt) * .015 * inside
fade_end = np.clip((DUR - .2 - tt) / 3.0, 0, 1); fade_in = np.clip(tt / .3, 0, 1)
amb[:, 0] += bed * fade_end * fade_in; amb[:, 1] += bed * .96 * fade_end * fade_in

for e in EV:
    t, ty, d = e['t'], e['type'], e.get('d', .5)
    if ty == 'blink': add(fol, tick(5000, .6), t, .25)
    elif ty == 'servo': add(fol, sweep(d, 500, 900) * .5, t, .15)
    elif ty == 'pull': add(fol, whoosh(d, 2500, 250), t, .25)
    elif ty == 'zip': add(fol, sweep(.35, 2600, 700) if e.get('back') else sweep(.35, 700, 2600), t, .3, -.3 if e.get('back') else .3)
    elif ty == 'dots': add(fol, dots(d, e.get('n', 10)), t, .22)
    elif ty == 'lock': add(fol, lock_hit() if not e.get('dark') else lp(lock_hit(), 900) * 1.5, t, .6, [-.4, 0, .4][e['i']] if 'i' in e else 0)
    elif ty == 'scribble': add(fol, roll(d, 26), t, .12)
    elif ty == 'count': add(fol, roll(.8, 20), t, .15)
    elif ty == 'cross': add(fol, sweep(.12, 1800, 600), t, .25); add(fol, sweep(.12, 1500, 500), t + .1, .25)
    elif ty == 'tape': add(fol, roll(d, 14), t, .12)
    elif ty == 'ticks': add(fol, roll(d, 24), t, .15)
    elif ty == 'slide': add(fol, whoosh(d, 400, 3000, updown=True), t, .22)
    elif ty == 'fill': add(fol, shimmer(d), t, .2)
    elif ty == 'morph': add(fol, sweep(d, 300, 700) * .5, t, .15)
    elif ty == 'stream': add(fol, surf(min(d, 40)), t, .1)
    elif ty == 'beat': add(fol, thump(50, .5), t, .7); add(fol, thump(45, .5), t + .24, .5)
    elif ty == 'load':
        for i in range(int(d * 6)): add(fol, blip([D5, Fs5, A5, Cs6][i % 4] + 12, .08, .7), t + i / 6, .2, .4 * np.sin(i))
    elif ty == 'unload':
        for i in range(int(d * 5)): add(fol, blip([Cs6, A5, Fs5, D5][i % 4] + 12, .08, .6), t + i / 5, .18, .4 * np.sin(i))
    elif ty == 'full': add(fol, shimmer(1.2), t, .25)
    elif ty == 'squeeze': add(fol, sweep(d, 260, 520 if not e.get('old') else 330) * .6, t, .2); add(fol, bubble(d * .6), t, .06)
    elif ty == 'laps': add(fol, roll(d, 3), t, .1)
    elif ty == 'steps':
        for i in range(int(d * 5)): add(fol, thump(140, .08), t + i / 5, .15, .5)
    elif ty == 'snore': add(fol, lp(noise(.9), 400) * np.sin(np.pi * t_(.9) / .9) ** 2, t, .12, .5)
    elif ty == 'giggle':
        for i in range(5): add(fol, blip(A5 + 12 - i, .07, .6), t + i * .11, .18, .5)
    elif ty == 'creak': add(fol, sweep(d, 180, 140) * .4, t, .1)
    elif ty == 'stuck': add(fol, thump(90, .3), t, .5); add(fol, tick(1500), t, .4)
    elif ty == 'ooze': add(fol, bubble(d) * .6, t, .12, -.3)
    elif ty == 'gulp': add(fol, sweep(.4, 500, 120), t, .5); add(fol, thump(60, .6), t + .1, .5)
    elif ty == 'end': add(fol, blip(D5 + 12, 1.2, .5), t, .2)
    elif ty == 'break':
        for i in range(8): add(fol, tick(2000 + 400 * i), t + i * .05, .3, .3 * np.sin(i))
    elif ty == 'ironping':
        for i in range(4): add(fol, blip(A5 + 12, .25) + blip(E5 + 24, .25, .4), t + i * .15, .2, -.3 + .2 * i)
    elif ty == 'whoosh': add(fol, whoosh(d, 300, 4000), t, .3)
    elif ty == 'pop': add(fol, blip(D6 + 12, .12), t, .4); add(fol, thump(200, .1), t, .12)
    elif ty == 'dive': add(fol, whoosh(d, 200, 5000), t, .35); add(fol, sweep(d, 150, 600) * .5, t, .12)
    elif ty == 'fusion': add(fol, thump(45, 1.2), t, .7); add(fol, shimmer(1.4), t + .05, .18)
    elif ty == 'birth': add(fol, blip(A5 + 12, .3) + blip(D6 + 12, .3, .6), t, .35)
    elif ty == 'wipe': add(fol, whoosh(d, 1500, 6000) * .5, t, .2)
    elif ty == 'step': add(fol, sweep(.12, 900, 1800) * .5, t, .1, .3 * np.sin(e['i']))
    elif ty == 'absorb': add(fol, blip([D5, Fs5, A5, Gs5][e.get('i', 0) % 4], .14), t, .25, .3 * np.sin(e.get('i', 0)))
    elif ty == 'dice': add(fol, roll(d, 30), t, .2, .4); add(fol, tick(1800), t + d, .5, .4)
    elif ty == 'dissolve': add(fol, shimmer(d + .6)[::-1].copy(), t, .25)
    elif ty == 'reform': add(fol, shimmer(d + .4), t, .3)
    elif ty == 'hit': add(fol, blip([D6, A5, Fs5][e['i']], .12), t, .35, [.4, -.4, 0][e['i']])
    elif ty == 'iris': add(fol, sweep(d, 2200, 600) if e.get('close') else sweep(d, 600, 2200), t, .2, .4)
    elif ty == 'wind': add(fol, wind(d), t, .12, .4)
    elif ty == 'surf': add(fol, surf(d), t, .12, .4)
    elif ty == 'boil': add(fol, bubble(d), t, .16)
    elif ty == 'escape': add(fol, whoosh(.6, 400, 7000), t, .45); add(fol, blip(D6 + 12, .3), t + .05, .3)
    elif ty == 'rays': add(fol, shimmer(d), t, .18)
    elif ty == 'triangle': pass   # played by the score
    elif ty == 'travel': add(fol, sweep(min(d, 30), 220, 330) * .2, t, .05)
    elif ty == 'beep': add(fol, blip(B5 + 12, .06) , t, .25); add(fol, blip(B5 + 12, .06), t + .18, .25)
    elif ty == 'push': add(fol, whoosh(d, 250, 2500), t, .25)
    elif ty == 'shimmer': add(fol, shimmer(1.2), t, .22, -.3)
    elif ty == 'zap': add(fol, zap(), t, .3)
    elif ty == 'rustle': add(fol, bp(noise(.5), 2000, 7000) * np.sin(np.pi * t_(.5) / .5) * (.5 + .5 * np.sin(2 * np.pi * 23 * t_(.5))), t, .12, .4)
    elif ty == 'bounce': add(fol, blip(A5 + 12, .1), t, .4, -.4); add(fol, thump(300, .1), t, .12, -.4)
    elif ty == 'snap': add(fol, snap(), t, .45)
    elif ty == 'bell': add(fol, blip(D6 + 12, .9) + blip(A5 + 12, .9, .5), t, .3)
    elif ty == 'chime': add(fol, shimmer(1.6), t, .25)
    elif ty == 'bite': add(fol, norm(bp(noise(.18), 1200, 6000) * env_exp(.18, .03)), t, .35, -.4)
    elif ty == 'sunwipe': add(fol, whoosh(d, 500, 4500), t, .3)
    elif ty == 'room':   # birdsong-ish chirps far off + room tone
        for k in range(int(d / 2.2)):
            for j in range(3): add(fol, sweep(.07, 2600 + 300 * j, 3400 + 200 * j), t + 1 + k * 2.2 + j * .1 + rng.uniform(0, .3), .05, .6)
    elif ty == 'stop': add(fol, tick(2400), t, .4)
    elif ty == 'rings':
        for i in range(9): add(fol, sweep(.4, 1600 - 120 * i, 300), t + i * .16, .12)
    elif ty == 'vo':
        a, sr = sf.read(os.path.join(W, 'voices', e['id'] + '.wav'))
        if a.ndim > 1: a = a.mean(1)
        add(vox, resample_poly(a, SR, sr), t, 1.0)

mus = np.zeros((N, 2))
m, sr = sf.read(os.path.join(W, 'music', 'score.wav'))
if m.ndim == 1: m = np.stack([m, m], 1)
if sr != SR: m = resample_poly(m, SR, sr, axis=0)
L = min(N, len(m)); mus[:L] = m[:L]
# voice: light compression, then duck music (~10 dB) and foley under speech
v = vox[:, 0]; envv = maximum_filter1d(np.abs(v), int(.01 * SR)); g = np.minimum(1, (0.25 / np.maximum(envv, 1e-4)) ** 0.5); g = uniform_filter1d(g, int(.01 * SR))
vox *= g[:, None] * 1.6
vo_env = maximum_filter1d((np.abs(vox).max(1) > .01).astype(float), int(.5 * SR)); vo_env = uniform_filter1d(vo_env, int(.25 * SR))
mus *= (1 - .6 * np.clip(vo_env * 1.6, 0, 1))[:, None] * 2.2
amb *= (1 - .3 * np.clip(vo_env, 0, 1))[:, None]
for e in [e for e in EV if e['type'] == 'silence']:   # near silences: music + foley away, ambience low
    a, b = e['t'], e['t'] + e['d']; g2 = 1 - envseg(a + .03, b - .01, .05)
    mus *= g2[:, None]; fol *= g2[:, None]; amb *= (0.4 + 0.6 * g2)[:, None]
fol *= (1 - .55 * np.clip(vo_env * 1.6, 0, 1))[:, None]
mix = mus + fol + amb + vox
for i in range(2): mix[:, i] = limit(mix[:, i], .95)
sf.write(os.path.join(W, 'mix.wav'), mix.astype(np.float32), SR)
for nm, b in [('music', mus), ('foley', fol), ('amb', amb), ('vox', vox)]: sf.write(os.path.join(W, 'out', f'stem_{nm}.wav'), b.astype(np.float32), SR)
print('mix.wav', round(DUR, 1), 's', len(EV), 'events; peak', float(np.abs(mix).max()))
