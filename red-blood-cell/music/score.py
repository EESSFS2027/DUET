"""score.py: original score, 90 BPM, sampled instruments (VSCO2 CE, VCSL, FreePats, Salamander piano; see CREDITS).
D Lydian for the working life, D minor for ageing and the spleen, back to D Lydian for the rebirth.
A soft timpani "lub-dub" is the heart: on every heartbeat cue and under the laps.
Usage: $LIB/.venv/Scripts/python.exe music/score.py   (LIB in the environment) → music/score.wav
"""
import os, sys, json, numpy as np, soundfile as sf
LIB = os.environ['LIB']; sys.path.insert(0, LIB)
from core.audio import sampler as S
from core.audio.sfx import SR

W = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TL = json.load(open(os.path.join(W, 'timeline.json'))); SEC = TL['secs']; K = TL['K']; DUR = TL['dur']
BEAT = 60 / 90; BAR = BEAT * 4
S.seed(7)
EV = []
def n(t, inst, p, d, v, pan=0, g=1.0, **kw):
    if 0 <= t < DUR: EV.append(dict(t=t, inst=inst, pitch=p, dur=d, vel=v, pan=pan, gain=g, **kw))
grid = lambda t: round(t / (BEAT / 2)) * (BEAT / 2)

CH = {'I': ['D3', 'A3', 'F#4', 'A4'], 'II': ['E3', 'B3', 'G#4', 'B4'], 'vi': ['B2', 'F#3', 'D4', 'F#4'], 'IV': ['G2', 'D3', 'B3', 'D4'],
      'Imaj7': ['D3', 'A3', 'C#4', 'F#4'], 'V': ['A2', 'E3', 'C#4', 'E4'],
      'i': ['D3', 'A3', 'F4', 'A4'], 'bVI': ['A#2', 'F3', 'D4', 'F4'], 'bVII': ['C3', 'G3', 'E4', 'G4'], 'iv': ['G2', 'D3', 'A#3', 'D4']}

def pad(t0, t1, prog, inst='violas', v=.32, g=.6, atk=.8):
    t, i = t0, 0
    while t < t1 - .5:
        ch = CH[prog[i % len(prog)]]; d = min(BAR * 2, t1 - t)
        for k, p in enumerate(ch[:3]): n(t, inst, p, d, v, pan=(k - 1) * .3, g=g, attack=atk, release=1.2)
        t += BAR * 2; i += 1
def arp(t0, t1, prog, inst, v=.5, g=.5, step=BEAT / 2, pat=(0, 1, 2, 3, 2, 1), octv=1):
    t, i = grid(t0), 0
    while t < t1:
        ch = CH[prog[int((t - t0) // (BAR * 2)) % len(prog)]]
        p = ch[pat[i % len(pat)] % len(ch)]; p = p[:-1] + str(int(p[-1]) + octv)
        n(t, inst, p, step * 1.5, v * (1 if i % 4 == 0 else .8), pan=.35 * np.sin(i * .9), g=g); t += step; i += 1
def lubdub(t, v=.6, g=.7):
    n(t, 'timpani', 'D2', 1.0, v, g=g); n(t + .24, 'timpani', 'D2', 1.0, v * .7, g=g)
def pulse(t0, t1, every=BAR, v=.35, g=.5):
    t = grid(t0)
    while t < t1 - .4: lubdub(t, v, g); t += every

s = SEC
# HOOK: born with a harp + glock bloom; pizzicato countdown ticks under "120 days"
n(K['born'] - .05, 'harp', 'D3', 2, .8, g=.7)
for k, p in enumerate(['D5', 'F#5', 'A5', 'C#6']): n(K['born'] + k * .08, 'glockenspiel', p, 2, .55, .3, .45)
pad(K['born'] + .5, s['hook'][1], ['I', 'II'], 'violas', .25, .4)
t = grid(s['hook'][1] - 5.5)
while t < s['hook'][1]: n(t, 'violins_pizz', 'A5', .2, .45, .3, .35); t += BEAT / 2
# LOCK-IN: vibraphone + cellos; the heart is first heard on the body map
arp(s['lock'][0], s['lock'][1], ['I', 'vi', 'IV', 'II'], 'vibraphone', .45, .45, step=BEAT, pat=(1, 2, 3, 2))
pad(s['lock'][0], s['lock'][1], ['I', 'vi', 'IV', 'II'], 'cellos', .3, .45)
pulse(s['lock'][1] - BAR * 4, s['lock'][1], v=.3)
# BIRTH: marimba + pizzicato, curious; the nucleus pop = timpani + glock
arp(s['birth'][0] + 1.6, s['birth'][1], ['I', 'II', 'vi', 'IV'], 'marimba', .5, .45, step=BEAT / 2)
t = grid(s['birth'][0] + 1.6)
while t < s['birth'][1]: n(t, 'violins_pizz', CH[['I', 'II', 'vi', 'IV'][int((t - s['birth'][0]) // (BAR * 2)) % 4]][0][:-1] + '3', .3, .5, -.3, .5); t += BEAT
n(K['eject'], 'timpani', 'D2', 2.0, .7, g=.7); n(K['eject'], 'glockenspiel', 'A6', 2, .6, .2, .45)
# FLOW: the current; kalimba runs + cellos, then the right heart beats
arp(s['flow'][0] + .4, K['heart1'] - .4, ['I', 'IV', 'vi', 'II'], 'kalimba', .5, .45, step=BEAT / 2, pat=(0, 2, 1, 3))
pad(s['flow'][0] + .4, s['flow'][1], ['I', 'IV', 'vi', 'II'], 'cellos', .25, .4)
pulse(K['heart1'] - BAR * 2, K['heart1'] - .2, v=.35)
lubdub(K['heart1'], .85, .85)
for k, p in enumerate(['D4', 'A4', 'E5', 'G#5']): n(K['heart1'] + .3 + k * .08, 'harp', p, 2, .6, -.2 + k * .1, .5)
# REHOOK 1: near-silence, a bowed vibraphone held
n(s['re1'][0] + 1.0, 'vibraphone_bowed', 'F#4', 6, .45, g=.5)
n(s['re1'][0] + 5.0, 'vibraphone_bowed', 'C#4', 5, .4, g=.45)
# LUNGS: airy — flute-like glock + high violins; "fully loaded" bloom
pad(s['lungs'][0] + .4, s['lungs'][1], ['Imaj7', 'II'], 'violins', .25, .4, atk=1.2)
arp(s['lungs'][0] + .4, s['lungs'][1], ['Imaj7', 'II'], 'glockenspiel', .35, .3, step=BEAT, pat=(3, 1, 2, 0))
for k, p in enumerate(['D3', 'A3', 'D4', 'F#4', 'A4', 'C#5', 'E5']): n(K['full'] + k * .05, 'harp', p, 3, .7, -.3 + k * .1, .5)
# TO THE BRAIN: left heart beat, then marimba drive; the squeeze = cellos spiccato climbing; delivered = vibraphone
lubdub(K['heart2'], .85, .85)
arp(K['heart2'] + .6, K['squeeze'] - .3, ['I', 'II', 'vi', 'IV'], 'marimba', .5, .45, step=BEAT / 2)
t = grid(K['squeeze'] - .3)
while t < K['squeeze'] + 2.4:
    u = (t - K['squeeze']) / 2.4; n(t, 'cellos_spic', ['D3', 'E3', 'F#3', 'A3'][int(max(0, u) * 4) % 4], .25, .45 + .2 * max(0, u), -.2, .5); t += BEAT / 2
pad(K['squeeze'] + 2.4, s['brain'][1], ['vi', 'IV', 'I'], 'violas', .3, .5)
for i in range(4): n(K['delivered'] + .3 * i, 'vibraphone', ['D5', 'F#5', 'A5', 'D6'][i], 1.5, .55, -.3 + .2 * i, .45)
# LOOP: the heart under every lap, piano turning in circles; the colour drains toward D minor
pulse(s['loop'][0] + .6, s['loop'][1], every=BAR, v=.3, g=.45)
arp(s['loop'][0] + .6, s['loop'][1] - BAR * 4, ['I', 'IV', 'vi', 'II'], 'piano', .4, .4, step=BEAT, pat=(0, 2, 3, 1))
arp(s['loop'][1] - BAR * 4, s['loop'][1], ['i', 'bVI'], 'piano', .35, .4, step=BEAT, pat=(0, 2, 3, 1))
pad(s['loop'][0] + .6, s['loop'][1], ['I', 'IV', 'vi', 'II'], 'violas', .22, .35)
# REHOOK 2: near-silence, then a low minor chord as the spleen appears
n(s['re2'][0] + 1.0, 'vibraphone_bowed', 'F4', 5, .4, g=.45)
for p in CH['i'][:3]: n(s['re2'][1] - 2.0, 'cellos', p, 4, .4, g=.5, attack=.6, release=1.5)
# SPLEEN: D minor, slow; stuck = a cello sforzando; engulf = everything stops, then one low timpani
pad(s['spleen'][0] + .8, K['engulf'] - .5, ['i', 'bVI', 'iv', 'bVII'], 'cellos', .3, .5, atk=1.0)
arp(s['spleen'][0] + .8, K['trapped'] - .3, ['i', 'bVI', 'iv', 'bVII'], 'harp', .4, .4, step=BEAT, pat=(0, 2, 1, 3))
n(K['trapped'], 'cellos', 'D2', 2.5, .75, g=.7, attack=.02, release=1.2)
t = grid(K['trapped'] + 1)
while t < K['engulf'] - .5: n(t, 'violins_pizz', ['D4', 'F4', 'A3', 'F4'][int(t / BEAT) % 4], .3, .4, .2, .4); t += BEAT
n(K['engulf'], 'timpani', 'D2', 3, .75, g=.8)
n(K['end'] - .2, 'vibraphone_bowed', 'A4', 5, .4, g=.45)
# IRON: what survives — glockenspiel + harp, back toward major; the new cell = harp bloom; heart = lub-dub
arp(s['iron'][0] + 1.2, K['newcell'] - .5, ['vi', 'IV', 'I', 'II'], 'harp', .45, .45, step=BEAT / 2)
pad(s['iron'][0] + 1.2, s['iron'][1], ['vi', 'IV', 'I', 'II'], 'violins', .22, .35, atk=1.2)
for k, p in enumerate(['D5', 'A5', 'F#6']): n(K['newcell'] + .2 + k * .1, 'glockenspiel', p, 2, .6, -.2 + .2 * k, .5)
for k, p in enumerate(['D3', 'A3', 'D4', 'F#4', 'A4', 'C#5', 'E5', 'G#5']): n(K['newcell'] + k * .05, 'harp', p, 3, .65, -.4 + k * .1, .5)
lubdub(K['heart3'], .9, .9)
arp(K['heart3'] + .5, s['iron'][1], ['I', 'II'], 'marimba', .5, .45, step=BEAT / 2)
# CLOSE: piano, warm, the heart soft underneath; the pull-back opens up
arp(s['close'][0] + .5, s['close'][1], ['I', 'vi', 'IV', 'II'], 'piano', .4, .45, step=BEAT, pat=(0, 2, 3, 1))
pad(s['close'][0] + .5, s['close'][1], ['I', 'vi', 'IV', 'II'], 'cellos', .25, .4)
pulse(s['close'][0] + .5, K['mapPull'], every=BAR * 2, v=.25, g=.4)
for p in CH['Imaj7']: n(K['mapPull'], 'violins', p[:-1] + str(int(p[-1]) + 1), 5, .45, g=.45, attack=.4, release=2)
# CTA: pizzicato + glock, last chord rings out with the rings
t = grid(s['cta'][0])
while t < K['rings']:
    n(t, 'violins_pizz', ['D4', 'A4', 'F#4', 'E4'][int(t / BEAT) % 4], .3, .5, .2, .45); t += BEAT
for p in ['D3', 'A3', 'F#4', 'C#5', 'E5']: n(K['rings'], 'harp', p, 4, .6, g=.5); n(K['rings'], 'violins', p, 5, .3, g=.35, attack=.4, release=2.5)
n(K['rings'] + .2, 'glockenspiel', 'D6', 3, .5, g=.4)

mix = S.render(EV, DUR + 1)
mix = S.room(mix, size=.45, mix=.18)
mix = mix[:int(DUR * SR)]
mix /= max(1e-6, np.abs(mix).max()) / .8
sf.write(os.path.join(W, 'music', 'score.wav'), mix.astype(np.float32), SR)
print('score.wav', round(DUR, 1), 's,', len(EV), 'notes')
print('instruments:', sorted({e['inst'] for e in EV}))
