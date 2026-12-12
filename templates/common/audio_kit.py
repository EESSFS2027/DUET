"""Shared sound kit for Lemo-Opuscar projects: score helpers, a standard foley table, voice bus, ducking, master.

A film's mix.py does:   from audio_kit import *;  K = Kit(HERE)   then writes its score with K.pad/K.vib/K.chordbar/K.note,
and calls K.finish(). events.json / timeline.json come from tools/export.mjs; voices/<id>.wav from core/tts/tts.py.
Run from the library root with LIB set:  LIB=<lib> <lib>/.venv/bin/python <project>/mix.py
Kept fast on purpose: every filter here is O(N) (the old direct np.convolve duck took >10 min on a 90 s film).
"""
import json, os, sys
import numpy as np, soundfile as sf, soxr
from scipy.ndimage import uniform_filter1d
LIB = os.environ.get('LIB') or os.getcwd()
sys.path.insert(0, LIB)
from core.audio import sampler as S
from core.audio.sfx import SR, bp, lp, hp, add, compress, limit, click, whoosh, pop, thump

INST_USED = set()

class Kit:
    def __init__(self, here, voice_dir='voices', seed=7):
        self.here = here
        D = json.load(open(os.path.join(here, 'events.json')))
        self.TL = json.load(open(os.path.join(here, 'timeline.json'))) if os.path.exists(os.path.join(here, 'timeline.json')) else {}
        self.DUR = float(D['dur']); self.N = int(round(self.DUR * SR)); self.EV = D['ev']
        self.beat = self.TL.get('beat', .5); self.BAR = self.beat * 4
        self.ev = []; self.voice_dir = voice_dir; self.rng = np.random.default_rng(seed); self.silences = []

    # ---- events ----
    def of(self, typ): return [e for e in self.EV if e['type'] == typ]
    def bar(self, t): return float(np.ceil(t / self.BAR - 1e-6) * self.BAR)

    # ---- score helpers (pitches are MIDI numbers) ----
    def note(self, t, inst, p, d=1.0, vel=.4, pan=0, gain=.5): INST_USED.add(inst); self.ev.append((t, inst, p, d, vel, pan, gain))
    def pad(self, t0, t1, notes, vel=.26, gain=.22, attack=.8):
        for i, p in enumerate(notes):
            inst = 'cellos' if p < 55 else ('violas' if p < 64 else 'violins'); INST_USED.add(inst)
            self.ev.append(dict(t=t0, inst=inst, pitch=p, dur=t1 - t0 + .4, vel=vel, pan=-.3 + .2 * i, gain=gain, attack=attack))
    def vib(self, t, notes, vel=.34, gain=.38, d=2.4):
        for i, p in enumerate(notes): self.note(t + i * .03, 'vibraphone', p, d, vel, -.2 + .13 * i, gain)
    def arp(self, t, inst, notes, step, vel=.3, gain=.4, d=.8, pan0=-.4):
        for i, p in enumerate(notes): self.note(t + i * step, inst, p, d, vel, pan0 + .8 * i / max(1, len(notes) - 1), gain)
    def chordbar(self, t0, root, tri, vel=.16, walk=False, pat=True):
        b = self.beat; self.note(t0, 'contrabass_pizz', root, .8, .5, -.05, .85)
        if walk:
            for i, st in enumerate([3, 7, 10]): self.note(t0 + b * (i + 1), 'contrabass_pizz', root + st, .5, .4, -.05, .7)
        else: self.note(t0 + 2 * b, 'contrabass_pizz', root + 7, .8, .42, -.05, .75)
        if pat:
            for i, k in enumerate([0, 1, 2, 1, 0, 2, 1, 2]): self.note(t0 + i * b / 2, 'marimba', tri[k] + (12 if i % 4 == 2 else 0), .3, vel + .04 * (i % 2 == 0), .2, .45)
    def bars(self, t0, t1, prog, fn):
        """call fn(t, chord, i) on every bar between t0 and t1"""
        t = self.bar(t0); i = 0
        while t < t1 - .3: fn(t, prog[i % len(prog)], i); t += self.BAR; i += 1
    def silence(self, t0, t1): self.silences.append((t0, t1))     # music fades to room tone in [t0, t1]

    # ---- foley: standard table for the stick-explainer event vocabulary (unknown types are ignored) ----
    def foley(self, extra=None):
        N, rng = self.N, self.rng; fx = np.zeros((N, 2))
        def noise(d, lo, hi, env='sin', g=.02):
            n = int(d * SR); x = bp(rng.standard_normal(n), lo, hi); a = np.arange(n) / n
            return x * {'sin': np.sin(np.pi * a), 'exp': np.exp(-a * 6), 'up': a ** 3, 'down': 1 - a}[env] * g
        for e in self.EV:
            t, typ, pn = e['t'], e['type'], e.get('pan', 0) * .7
            if extra and typ in extra: extra[typ](fx, e); continue
            if typ == 'pop': add(fx, lp(pop(1.0), 3500) * (.05 if e.get('soft') else .10), t, 1.0, pn); add(fx, hp(click(pitch=.7), 1200) * .02, t + .03, 1.0, pn)
            elif typ == 'line': add(fx, noise(e['d'], 2500, 7000, g=.012), t, 1.0, -.3)
            elif typ == 'strings':
                for i in range(3): add(fx, lp(whoosh(.3), 2500) * .04, t + i * .05, 1.0, -.3 + .3 * i)
            elif typ == 'taut': add(fx, lp(click(pitch=.3), 1500) * .1, t, 1.0, 0)
            elif typ == 'snap':
                for i in range(3): add(fx, hp(click(pitch=1.1 + .1 * i), 2000) * .06, t + i * .03, 1.0, -.4 + .4 * i)
                add(fx, lp(whoosh(.35), 3000) * .06, t, 1.0, 0)
            elif typ == 'reach': add(fx, lp(whoosh(.28), 2200) * .035, t, 1.0, pn)
            elif typ == 'clasp': add(fx, lp(click(pitch=.42), 2600) * .12, t, 1.0, pn)
            elif typ == 'release': add(fx, lp(whoosh(.3), 1800) * .05, t, 1.0, 0); add(fx, lp(thump(1.0, 90), 700) * .07, t + .15, 1.0, 0)
            elif typ == 'run': add(fx, noise(e['d'] + .1, 3000, 7000, g=.015), t, 1.0, .2)
            elif typ in ('pushin', 'pullback', 'walk'): add(fx, lp(whoosh(e['d']), 1800) * (.05 if typ != 'walk' else .025), t, 1.0, 0)
            elif typ in ('panel', 'card'): add(fx, noise(.6, 4000, 9000, 'exp', .02), t, 1.0, -.2)
            elif typ == 'whoosh': add(fx, noise(e['d'] + .1, 600, 5000, 'up', .07), t, 1.0, 0)
            elif typ == 'title': add(fx, lp(thump(1.0, 55), 400) * .18, t, 1.0, 0)
            elif typ == 'shake':
                for i in range(4): add(fx, lp(whoosh(.12), 2000) * .02, t + i * .21, 1.0, .4 * (-1) ** i)
            elif typ == 'deny':
                add(fx, lp(thump(1.0, 70), 500) * .13, t, 1.0, .3)
                n = int(.45 * SR); add(fx, bp(rng.standard_normal(n), 1500, 5000) * (rng.random(n) > .985) * np.linspace(1, 0, n) * .2, t + .05, 1.0, -.2)
            elif typ in ('slump', 'squeeze'): add(fx, lp(whoosh(.8), 900) * .05, t, 1.0, -.2)
            elif typ in ('shrug', 'turn', 'step', 'throw', 'move'): add(fx, lp(whoosh(.25), 2200) * .03, t, 1.0, pn)
            elif typ == 'draw': add(fx, noise(e['d'], 2000, 6000, 'sin', .012), t, 1.0, -.2)
            elif typ == 'check': add(fx, noise(.12, 2500, 7000, 'down', .03), t, 1.0, .3)
            elif typ == 'bubble': add(fx, lp(pop(1.2), 3000) * .06, t, 1.0, pn)
            elif typ == 'weight': add(fx, lp(whoosh(.3), 1500) * .05, t, 1.0, 0); add(fx, lp(thump(1.0, 60), 500) * .2, t + .32, 1.0, 0)
            elif typ in ('lift', 'drop'): add(fx, lp(whoosh(.5), 2000) * .05, t, 1.0, 0)
            elif typ == 'wall': add(fx, lp(thump(1.0, 48), 400) * .2, t, 1.0, .1); add(fx, noise(.4, 300, 2000, 'exp', .05), t, 1.0, .1)
            elif typ == 'tick':
                n = e.get('n', 6)
                for i in range(n): add(fx, hp(click(pitch=1.3), 2500) * .03, t + e['d'] * (i / n) ** .8, 1.0, 0)
            elif typ == 'hop': add(fx, lp(pop(.8), 2500) * .06, t, 1.0, pn)
            elif typ in ('turnred', 'break'): add(fx, noise(.5, 1500, 6000, 'exp', .05), t, 1.0, 0)
            elif typ == 'fade': add(fx, noise(.6, 2000, 6000, 'down', .015), t, 1.0, -.5)
        room = lp(rng.standard_normal(N), 400, 2) * .003
        return fx + np.stack([room, np.roll(room, 977)], 1)

    # ---- voice + master ----
    def finish(self, music_gain=.9, voice_over_db=10.0, room=(.34, .18), fade_out=1.6, out='mix.wav', extra_foley=None):
        N, DUR = self.N, self.DUR
        music = S.render(self.ev, dur=DUR + 3, master=False)[:N]
        music = S.room(music, size=room[0], mix=room[1])
        tt = np.arange(N) / SR
        for t0, t1 in self.silences:
            m = np.clip((tt - t0) / .35, 0, 1) * (tt < t1); music *= (1 - m)[:, None]
        fx = self.foley(extra_foley)
        voice = np.zeros((N, 2)); vmask = np.zeros(N)
        for e in self.of('vo'):
            x, sr = sf.read(os.path.join(self.here, self.voice_dir, e['id'] + '.wav'), dtype='float32')
            if x.ndim > 1: x = x.mean(1)
            if sr != SR: x = soxr.resample(x, sr, SR)
            x = compress(hp(x, 80) / (np.abs(x).max() + 1e-9) * .8, thr=.25, ratio=3.0, att=.003, rel=.12)
            s = int(round(e['t'] * SR)); e_ = min(N, s + len(x)); voice[s:e_] += x[:e_ - s, None]; vmask[s:e_] = 1
        bus = music * music_gain + fx
        dip = np.stack([bp(bus[:, 0], 300, 4000), bp(bus[:, 1], 300, 4000)], 1)
        duck = uniform_filter1d(vmask, int(.25 * SR))
        bus = bus - dip * (.3 + .3 * duck[:, None]); bus *= (1 - .3 * duck[:, None])
        rv = np.sqrt(np.mean(voice[vmask > 0] ** 2)); rm = np.sqrt(np.mean(bus[vmask > 0] ** 2)) + 1e-9
        voice *= rm * 10 ** (voice_over_db / 20) / (rv + 1e-9)
        mix = (bus + voice) * (np.clip((DUR - tt) / fade_out, 0, 1) ** 1.3)[:, None]
        mix = np.stack([limit(compress(mix[:, c], thr=.35, ratio=2.2)) for c in (0, 1)], 1)
        sf.write(os.path.join(self.here, out), mix.astype(np.float32), SR)
        os.makedirs(os.path.join(self.here, 'out'), exist_ok=True)
        cr = S.credits(sorted(INST_USED | {'sus_cymbal'}))
        open(os.path.join(self.here, 'out', 'instruments.txt'), 'w').write('\n'.join(cr) if isinstance(cr, list) else str(cr))
        print('voice over music (RMS): %.1f dB' % (20 * np.log10(np.sqrt(np.mean(voice[vmask > 0] ** 2)) / rm)), 'peak', round(float(np.abs(mix).max()), 3))
