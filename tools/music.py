"""Три стелс-трека для карт: синтез в numpy, без сэмплов.
night_bells  — по мотивам «Щедрика» (Леонтович, 1916), соль минор, 3/4
sneak_carol  — «God Rest Ye Merry Gentlemen» (народная), ми минор, крадущийся шпионский бас
jingle_minor — «Jingle Bells» (Пирпонт, 1857) в ля миноре, стаккато
"""
import numpy as np, subprocess, sys
from scipy.signal import fftconvolve, butter, sosfilt

SR = 44100
rng = np.random.default_rng(7)
NAMES = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}


def midi(n):
    pc = NAMES[n[0]]; i = 1
    while i < len(n) and n[i] in '#b':
        pc += 1 if n[i] == '#' else -1; i += 1
    return 12 * (int(n[i:]) + 1) + pc


def hz(n):
    m = midi(n) if isinstance(n, str) else n
    return 440.0 * 2 ** ((m - 69) / 12)


def tt(L):
    return np.arange(int(L * SR)) / SR


# ---------- инструменты ----------
def celesta(f, dur, v):
    t = tt(dur + 1.8)
    s = (np.sin(2*np.pi*f*t)*np.exp(-t*2.0) + 0.3*np.sin(2*np.pi*2*f*t)*np.exp(-t*3.8)
         + 0.12*np.sin(2*np.pi*4*f*t+0.4)*np.exp(-t*7) + 0.05*np.sin(2*np.pi*5.93*f*t)*np.exp(-t*11))
    rel = np.where(t > dur + 0.3, np.exp(-(t - dur - 0.3) * 2.5), 1.0)
    return v * s * (1 - np.exp(-t*700)) * rel


def musicbox(f, dur, v):
    t = tt(max(1.6, dur + 0.8))
    s = (np.sin(2*np.pi*f*t)*np.exp(-t*2.6) + 0.35*np.sin(2*np.pi*2*f*t)*np.exp(-t*4.5)
         + 0.16*np.sin(2*np.pi*3.01*f*t)*np.exp(-t*7.5) + 0.07*np.sin(2*np.pi*4.17*f*t)*np.exp(-t*12))
    return v * s * (1 - np.exp(-t*900))


def pizz(f, dur, v, dec=1.0):
    t = tt(min(1.4, dur + 0.7))
    s = np.zeros_like(t)
    for k in range(1, 11):
        if k*f > 9000: break
        s += (1/k**1.25) * np.sin(2*np.pi*k*f*t + 0.7*k) * np.exp(-t*(4.5 + 2.1*k)*dec)
    return v * s * (1 - np.exp(-t*1100))


def bass(f, dur, v):
    t = tt(min(1.6, dur + 0.5))
    s = 0.9*np.sin(2*np.pi*f*t)*np.exp(-t*3.2)
    for k in range(2, 8):
        s += (0.55/k**1.4) * np.sin(2*np.pi*k*f*t + k) * np.exp(-t*(3.5 + 1.6*k))
    rel = np.where(t > dur, np.exp(-(t - dur) * 14), 1.0)
    return v * s * (1 - np.exp(-t*500)) * rel


def pad(f, dur, v):
    L = dur + 1.2; t = tt(L)
    s = np.zeros_like(t)
    for c in (-7, 0, 7):
        ff = f * 2 ** (c / 1200)
        for k in range(1, 16):
            if k*ff > 4200: break
            s += (1/k**1.7) * np.sin(2*np.pi*k*ff*t + rng.uniform(0, 6.28))
    a = np.clip(t / 0.45, 0, 1); a = a*a*(3 - 2*a)
    rel = np.where(t > dur, np.exp(-(t - dur) * 3.2), 1.0)
    return v * s * a * rel / 3


def jingle(v):
    t = tt(0.32)
    s = sum(np.sin(2*np.pi*fr*t + rng.uniform(0, 6)) for fr in (5300, 6870, 8150, 9420)) * 0.25
    s += rng.standard_normal(len(t)) * 0.35
    return v * s * np.exp(-t*22) * (1 - np.exp(-t*2000))


def tick(v):
    t = tt(0.08)
    n = rng.standard_normal(len(t))
    sos = butter(2, [1500, 4200], btype='band', fs=SR, output='sos')
    return v * sosfilt(sos, n) * np.exp(-t*90) * 2.2


def drum(v):
    t = tt(0.7)
    ph = 2*np.pi*np.cumsum(45 + 70*np.exp(-t*18)) / SR
    return v * (np.sin(ph)*np.exp(-t*6.5) + 0.12*rng.standard_normal(len(t))*np.exp(-t*45))


# ---------- сведение ----------
class Mix:
    def __init__(self, secs):
        self.n = int(SR * (secs + 5))
        self.dry = np.zeros((2, self.n)); self.send = np.zeros((2, self.n))

    def add(self, sig, t, pan=0.0, g=1.0, rev=0.25):
        i = int(t * SR)
        if i >= self.n: return
        k = min(len(sig), self.n - i)
        l, r = np.cos((pan + 1)*np.pi/4), np.sin((pan + 1)*np.pi/4)
        for ch, w in ((0, l), (1, r)):
            self.dry[ch, i:i+k] += sig[:k] * w * g
            self.send[ch, i:i+k] += sig[:k] * w * g * rev

    def render(self, end, path):
        t = tt(2.6)
        sos = butter(1, 3800, btype='low', fs=SR, output='sos')
        out = self.dry.copy()
        for ch in (0, 1):
            ir = sosfilt(sos, rng.standard_normal(len(t))) * np.exp(-t*2.4)
            ir /= np.sqrt(np.sum(ir**2))
            out[ch] += fftconvolve(self.send[ch], ir)[:self.n] * 0.9
        L = int((end + 2.4) * SR); out = out[:, :L]
        fade = np.ones(L); fl = int(2.0*SR); fade[-fl:] = np.linspace(1, 0, fl)**2; fade[:200] = np.linspace(0, 1, 200)
        out *= fade
        act = out[:, :int(end*SR)]
        rms = np.sqrt(np.mean(act**2))
        out *= 10 ** (-13.6/20) / rms
        out = np.tanh(out / 0.95) * 0.95
        pk = np.max(np.abs(out))
        if pk > 0.93: out *= 0.93 / pk
        wav = path.replace('.mp3', '.wav')
        import wave
        with wave.open(wav, 'w') as w:
            w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
            w.writeframes((out.T * 32767).astype('<i2').tobytes())
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', wav, '-codec:a', 'libmp3lame', '-b:a', '160k', path], check=True)
        print(path, round(L/SR, 1), 's')


# ---------- 1. «Щедрик»: ночные колокольчики ----------
def night_bells(path):
    bpm = 150; B = 60 / bpm; BAR = 3 * B; bars = 48
    m = Mix(bars * BAR)
    T = lambda bar, beat: (bar*3 + beat) * B
    OST = [('Bb4', 0, 1), ('A4', 1, .5), ('Bb4', 1.5, .5), ('G4', 2, 1)]
    CNT = [('D5', 0, 1), ('C5', 1, .5), ('D5', 1.5, .5), ('Bb4', 2, 1)]
    BASS = ['G2', 'F2', 'Eb2', 'D2']
    CH = [['G3', 'Bb3', 'D4'], ['F3', 'A3', 'C4'], ['Eb3', 'G3', 'Bb3'], ['D3', 'F#3', 'A3']]
    HIGH = ['G5', 'F5', 'Eb5', 'D5']
    MEL = ['D5', 'C5', 'Bb4', 'A4', 'Bb4', 'A4', 'G4', 'F#4']
    for bar in range(bars - 1):
        c = bar % 4
        sv = .5 if bar < 44 else .5 - (bar - 43) * .08
        if bar < 47:
            for n, b, d in OST:
                m.add(pizz(hz(n), d*B, sv), T(bar, b), -.25, rev=.3)
        if 4 <= bar < 46:
            m.add(bass(hz(BASS[c]), 2.6*B, .7), T(bar, 0), 0, rev=.12)
        if 8 <= bar < 44:
            for n in CH[c]:
                m.add(pad(hz(n), BAR*0.98, .11 if bar < 32 else .15), T(bar, 0), .1, rev=.5)
            m.add(tick(.25), T(bar, 1), .5); m.add(tick(.18), T(bar, 2), .5)
        if 16 <= bar < 24 or 36 <= bar < 40:
            for n, b, d in CNT:
                m.add(celesta(hz(n), d*B, .32), T(bar, b), .35, rev=.4)
        if 24 <= bar < 32:
            m.add(celesta(hz(HIGH[c]), 2.8*B, .42), T(bar, 0), .2, rev=.5)
            for e in range(6): m.add(jingle(.10 if e % 2 else .14), T(bar, e*.5), .6, rev=.2)
            if bar % 2 == 0: m.add(drum(.55), T(bar, 0), 0, rev=.15)
        if 32 <= bar < 40:
            for n, b, d in OST:
                m.add(celesta(hz(midi(n) + 12), d*B, .2), T(bar, b), -.4, rev=.4)
            m.add(pad(hz(MEL[bar - 32]), BAR*.98, .26), T(bar, 0), 0, rev=.5)
            m.add(pad(hz(midi(MEL[bar - 32]) + 12), BAR*.98, .1), T(bar, 0), 0, rev=.5)
            m.add(bass(hz(midi(BASS[c]) - 12), 2.6*B, .45), T(bar, 0), 0, rev=.1)
            m.add(drum(.6), T(bar, 0), 0, rev=.15); m.add(drum(.3), T(bar, 2), 0, rev=.15)
            for e in range(6): m.add(jingle(.09 if e % 2 else .13), T(bar, e*.5), .6, rev=.2)
    last = bars - 1
    m.add(bass(hz('G2'), 3*BAR, .7), T(last, 0), 0, rev=.2)
    for n in ['G3', 'Bb3', 'D4', 'G4']: m.add(pad(hz(n), 1.6*BAR, .14), T(last, 0), 0, rev=.6)
    m.add(celesta(hz('G5'), 2*BAR, .4), T(last, 0), .2, rev=.6)
    m.render(bars * BAR + 1.0, path)


# ---------- 2. «God Rest Ye Merry Gentlemen»: крадущаяся версия ----------
def sneak_carol(path):
    bpm = 108; B = 60 / bpm; BAR = 4 * B
    T = lambda bar, beat: (bar*4 + beat) * B
    A = [['E4', 'B4', 'B4', 'A4'], ['G4', 'F#4', 'E4', 'D4'], ['E4', 'F#4', 'G4', 'A4'], [('B4', 2)]]
    Bp = [['C5', 'A4', 'B4', 'C5'], ['D5', 'E5', 'B4', 'A4'], ['G4', 'E4', 'F#4', 'G4'], [('A4', 2)],
          ['B4', 'A4', 'G4', 'F#4'], [('E4', 2), 'G4', 'F#4'], ['E4', 'D4', 'E4', 'F#4'], [('E4', 3)]]
    song = A + A + Bp                        # такты 1..16 одного прохода
    pick = {0: 'E4', 4: 'E4', 8: 'B4'}       # затакт на 4-й доле перед фразой
    CH = [('Em', 'Em'), ('Em', 'D'), ('C', 'Am'), ('B7', 'B7')] * 2 + \
         [('Am', 'Am'), ('G', 'Em'), ('C', 'D'), ('D', 'D'), ('G', 'D'), ('Em', 'D'), ('Am', 'B7'), ('Em', 'Em')]
    CHN = {'Em': ['E3', 'G3', 'B3'], 'D': ['D3', 'F#3', 'A3'], 'C': ['C3', 'E3', 'G3'], 'Am': ['A2', 'C3', 'E3'],
           'B7': ['B2', 'D#3', 'A3'], 'G': ['G2', 'B2', 'D3']}
    ROOT = {'Em': ('E2', 'B2'), 'D': ('D2', 'A2'), 'C': ('C2', 'G2'), 'Am': ('A1', 'E2'), 'B7': ('B1', 'F#2'), 'G': ('G1', 'D2')}
    total = 1 + 16 * 2 + 1
    m = Mix(total * BAR)
    # бас-шаги и щелчки с первого такта
    for bar in range(total - 1):
        if bar == 0:
            cs = ('Em', 'Em')
        else:
            cs = CH[(bar - 1) % 16]
        for beat in range(4):
            ch = cs[0] if beat < 2 else cs[1]
            r, f = ROOT[ch]
            n = r if beat % 2 == 0 else f
            m.add(bass(hz(n), .45*B, .75 if beat == 0 else .6), T(bar, beat), 0, rev=.1)
            if beat in (1, 3): m.add(tick(.32), T(bar, beat), .45)
        if bar >= 17:
            m.add(drum(.5), T(bar, 0), 0, rev=.15)
            for e in range(8): m.add(jingle(.06 if e % 2 else .09), T(bar, e*.5), .6, rev=.2)
        if bar >= 9:
            for half, ch in enumerate(cs):
                for n in CHN[ch]:
                    m.add(pad(hz(midi(n) + 12), 2*B*.95, .07 if bar < 17 else .1), T(bar, half*2), -.1, rev=.5)
    # мелодия: первый проход пиццикато, второй — челеста с октавой
    for p in range(2):
        base = 1 + p*16
        for i, br in enumerate(song):
            beat = 0.0
            for it in br:
                n, d = (it, 1) if isinstance(it, str) else it
                t = T(base + i, beat)
                if p == 0:
                    m.add(pizz(hz(n), d*B, .62, dec=.8), t, -.2, rev=.3)
                else:
                    m.add(celesta(hz(n), d*B, .42), t, .15, rev=.45)
                    m.add(musicbox(hz(midi(n) + 12), d*B, .12), t, .4, rev=.5)
                beat += d
        for k, n in pick.items():
            t = T(base + k - 1, 3)
            if p == 0: m.add(pizz(hz(n), B, .6, dec=.8), t, -.2, rev=.3)
            else: m.add(celesta(hz(n), B, .4), t, .15, rev=.45)
    last = total - 1
    m.add(bass(hz('E2'), 2*BAR, .7), T(last, 0), 0, rev=.2)
    for n in ['E3', 'G3', 'B3', 'E4']: m.add(pad(hz(n), 1.5*BAR, .12), T(last, 0), 0, rev=.6)
    m.add(celesta(hz('E5'), 2*BAR, .35), T(last, 0), .2, rev=.6)
    m.render(total * BAR + .5, path)


# ---------- 3. «Jingle Bells» в миноре ----------
def jingle_minor(path):
    bpm = 132; B = 60 / bpm; BAR = 4 * B
    T = lambda bar, beat: (bar*4 + beat) * B
    DEG = {'C': 0, 'D': 1, 'E': 2, 'F': 3, 'G': 4, 'A': 5, 'B': 6}
    AM = [0, 2, 3, 5, 7, 8, 11]                       # ля гармонический минор
    tm = lambda n: 57 + 12*(int(n[1:]) - 4) + AM[DEG[n[0]]]   # ноты до мажора -> ля минор
    V = [[('G4', 1), ('E5', 1), ('D5', 1), ('C5', 1)], [('G4', 3), ('G4', .5), ('G4', .5)], [('G4', 1), ('E5', 1), ('D5', 1), ('C5', 1)], [('A4', 4)],
         [('A4', 1), ('F5', 1), ('E5', 1), ('D5', 1)], [('B4', 4)], [('G5', 1), ('G5', 1), ('F5', 1), ('D5', 1)], [('E5', 4)],
         [('G4', 1), ('E5', 1), ('D5', 1), ('C5', 1)], [('G4', 4)], [('G4', 1), ('E5', 1), ('D5', 1), ('C5', 1)], [('A4', 3), ('A4', 1)],
         [('A4', 1), ('F5', 1), ('E5', 1), ('D5', 1)], [('G5', 1), ('G5', 1), ('G5', 1), ('G5', 1)], [('A5', 1), ('G5', 1), ('F5', 1), ('D5', 1)], [('C5', 2), ('G5', 2)]]
    C1 = [[('E5', 1), ('E5', 1), ('E5', 2)], [('E5', 1), ('E5', 1), ('E5', 2)], [('E5', 1), ('G5', 1), ('C5', 1.5), ('D5', .5)], [('E5', 4)],
          [('F5', 1), ('F5', 1), ('F5', 1.5), ('F5', .5)], [('F5', 1), ('E5', 1), ('E5', 1), ('E5', .5), ('E5', .5)]]
    CH = C1 + [[('E5', 1), ('D5', 1), ('D5', 1), ('E5', 1)], [('D5', 2), ('G5', 2)]] + C1 + [[('G5', 1), ('G5', 1), ('F5', 1), ('D5', 1)], [('C5', 4)]]
    VC = ['Am', 'Am', 'Am', 'Dm', 'Dm', 'E', 'E', 'Am', 'Am', 'Am', 'Am', 'Dm', 'Dm', 'E', 'E', 'Am']
    CC = ['Am', 'Am', 'Am', 'Am', 'Dm', 'Am', 'B7', 'E', 'Am', 'Am', 'Am', 'Am', 'Dm', 'Am', 'E', 'Am']
    CHN = {'Am': ['A3', 'C4', 'E4'], 'Dm': ['D3', 'F3', 'A3'], 'E': ['E3', 'G#3', 'B3'], 'B7': ['B2', 'D#3', 'A3']}
    ROOT = {'Am': ('A1', 'E2'), 'Dm': ('D2', 'A2'), 'E': ('E2', 'B1'), 'B7': ('B1', 'F#2')}
    secs = [('intro', 2), ('verse', 16), ('chorus', 16), ('chorus2', 16)]
    total = sum(s[1] for s in secs) + 1
    m = Mix(total * BAR)
    bar = 0
    for name, n_b in secs:
        for i in range(n_b):
            chord = 'Am' if name == 'intro' else (VC if name == 'verse' else CC)[i]
            r, f = ROOT[chord]
            for beat in range(4):
                m.add(bass(hz(r if beat % 2 == 0 else f), .4*B, .75 if beat == 0 else .55), T(bar, beat), 0, rev=.1)
                if beat in (1, 3): m.add(tick(.3), T(bar, beat), .45)
            if name != 'verse':
                for e in range(8): m.add(jingle(.07 if e % 2 else .11), T(bar, e*.5), .55, rev=.2)
            if name == 'chorus2':
                m.add(drum(.5), T(bar, 0), 0, rev=.15)
            if name in ('chorus', 'chorus2'):
                for k, nn in enumerate(CHN[chord]):
                    for beat in (1, 3):
                        m.add(pizz(hz(midi(nn) + 12), .4*B, .16, dec=1.4), T(bar, beat) + k*.012, .3, rev=.3)
            if name == 'chorus2':
                for nn in CHN[chord]: m.add(pad(hz(nn), BAR*.96, .08), T(bar, 0), -.2, rev=.5)
            if name != 'intro':
                mel = (V if name == 'verse' else CH)[i]
                beat = 0.0
                for nn, d in mel:
                    mm = tm(nn)
                    if name == 'verse':
                        m.add(musicbox(hz(mm), d*B, .55), T(bar, beat), -.15, rev=.35)
                    elif name == 'chorus':
                        m.add(pizz(hz(mm), d*B, .65, dec=.7), T(bar, beat), -.15, rev=.3)
                        m.add(musicbox(hz(mm + 12), d*B, .14), T(bar, beat), .3, rev=.4)
                    else:
                        m.add(celesta(hz(mm), d*B, .45), T(bar, beat), -.1, rev=.45)
                        m.add(pizz(hz(mm - 12), d*B, .3, dec=.8), T(bar, beat), .2, rev=.3)
                    beat += d
            bar += 1
    m.add(bass(hz('A1'), 2*BAR, .75), T(bar, 0), 0, rev=.2)
    for nn in ['A3', 'C4', 'E4', 'A4']: m.add(pad(hz(nn), 1.5*BAR, .12), T(bar, 0), 0, rev=.6)
    m.add(celesta(hz('A5'), 2*BAR, .35), T(bar, 0), .2, rev=.6)
    m.render(total * BAR + .5, path)


# ---------- 4. Пауза: «Тихая ночь» (Грубер, 1818) на музыкальной шкатулке ----------
def pause_lullaby(path):
    bpm = 80; B = 60 / bpm; BAR = 3 * B
    T = lambda bar, beat: (bar*3 + beat) * B
    S = [[('G4', 1.5), ('A4', .5), ('G4', 1)], [('E4', 3)], [('G4', 1.5), ('A4', .5), ('G4', 1)], [('E4', 3)],
         [('D5', 2), ('D5', 1)], [('B4', 3)], [('C5', 2), ('C5', 1)], [('G4', 3)],
         [('A4', 2), ('A4', 1)], [('C5', 1.5), ('B4', .5), ('A4', 1)], [('G4', 1.5), ('A4', .5), ('G4', 1)], [('E4', 3)],
         [('A4', 2), ('A4', 1)], [('C5', 1.5), ('B4', .5), ('A4', 1)], [('G4', 1.5), ('A4', .5), ('G4', 1)], [('E4', 3)],
         [('D5', 2), ('D5', 1)], [('F5', 1.5), ('D5', .5), ('B4', 1)], [('C5', 3)], [('E5', 3)],
         [('C5', 1.5), ('G4', .5), ('E4', 1)], [('G4', 1.5), ('F4', .5), ('D4', 1)], [('C4', 3)], [('C4', 3)]]
    CH = ['C', 'C', 'C', 'C', 'G7', 'G7', 'C', 'C', 'F', 'F', 'C', 'C', 'F', 'F', 'C', 'C', 'G7', 'G7', 'C', 'C', 'C', 'G7', 'C', 'C']
    CHN = {'C': ['C3', 'G3', 'E4'], 'G7': ['G2', 'F3', 'B3'], 'F': ['F2', 'C3', 'A3']}
    m = Mix(len(S) * BAR)
    for bar, notes in enumerate(S):
        beat = 0.0
        for n, d in notes:
            m.add(musicbox(hz(midi(n) + 12), d*B, .5), T(bar, beat), .1, rev=.55)
            beat += d
        for k, n in enumerate(CHN[CH[bar]]):
            m.add(celesta(hz(n), .9*B, .16 if k else .22), T(bar, k), -.2, rev=.6)
        m.add(pad(hz(CHN[CH[bar]][0]), BAR*.98, .06), T(bar, 0), 0, rev=.6)
    m.render(len(S) * BAR + 1.0, path)


if __name__ == '__main__':
    out = sys.argv[1]
    if len(sys.argv) > 2 and sys.argv[2] == 'pause':
        pause_lullaby(out + '/pause.mp3'); sys.exit()
    pause_lullaby(out + '/pause.mp3')
    night_bells(out + '/night_bells.mp3')
    sneak_carol(out + '/sneak_carol.mp3')
    jingle_minor(out + '/jingle_minor.mp3')
