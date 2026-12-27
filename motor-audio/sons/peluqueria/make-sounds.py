#!/usr/bin/env python3
"""Synthesise the sound effects of the Peluqueria haircut module.

Every sound is made by program, from sines and shaped noise. Nothing is
downloaded, sampled or recorded, so there is no third-party licence.

Run from this folder:

    python3 make-sounds.py

It rewrites the .wav and .mp3 files next to this script and prints the
measurements used in ORIGEM-E-LICENCA.md. Needs numpy, scipy and ffmpeg
(ffmpeg only for the three .mp3 files and for the loudness figures).
"""

import re
import subprocess
import sys
import tempfile
from pathlib import Path

import numpy as np
from scipy.io import wavfile

OUT = Path(__file__).resolve().parent
SR_WAV = 22050   # loops and finger-following one-shots (PCM, no codec delay)
SR_MP3 = 44100   # the three longer event sounds
MP3_BITRATE = "64k"
FADE = 0.005     # 5 ms fade in and out on every one-shot
TWO_PI = 2 * np.pi


# ---------------------------------------------------------------- helpers

def db_to_gain(db):
    return 10 ** (db / 20)


def band(freqs, lo, hi, order=2, top=4):
    """Smooth band-pass magnitude; `top` makes the highs fall faster."""
    f = np.maximum(freqs, 1e-6)
    high_pass = 1 / np.sqrt(1 + (lo / f) ** (2 * order))
    low_pass = 1 / np.sqrt(1 + (f / hi) ** (2 * top))
    return high_pass * low_pass


def shaped_noise(n, sr, shape, rng):
    """Noise with the magnitude spectrum `shape(freqs)`.

    Built in the frequency domain, so the result is exactly periodic over
    n samples: a loop made this way has no seam.
    """
    freqs = np.fft.rfftfreq(n, 1 / sr)
    spectrum = shape(freqs) * np.exp(1j * rng.uniform(0, TWO_PI, len(freqs)))
    spectrum[0] = 0
    x = np.fft.irfft(spectrum, n)
    return x / np.max(np.abs(x))


def fade_edges(x, sr, seconds=FADE):
    k = int(round(seconds * sr))
    ramp = 0.5 - 0.5 * np.cos(np.pi * np.arange(k) / k)
    y = x.copy()
    y[:k] *= ramp
    y[-k:] *= ramp[::-1]
    return y


def peak_normalise(x, peak_db):
    return x * (db_to_gain(peak_db) / np.max(np.abs(x)))


def rms_normalise(x, rms_db):
    return x * (db_to_gain(rms_db) / np.sqrt(np.mean(x ** 2)))


def attack_decay(n, sr, attack, tau, start=0.0):
    """Linear attack, exponential decay; zero before `start` seconds."""
    t = np.arange(n) / sr - start
    env = np.where(t < attack, t / attack, np.exp(-(t - attack) / tau))
    return np.where(t < 0, 0.0, env)


def bell(freq, seconds, sr, partials, attack=0.004):
    """Sum of decaying sines. partials: (frequency ratio, level, decay tau)."""
    n = int(round(seconds * sr))
    t = np.arange(n) / sr
    y = np.zeros(n)
    for ratio, level, tau in partials:
        y += level * np.sin(TWO_PI * freq * ratio * t) * np.exp(-t / tau)
    return y * np.minimum(t / attack, 1.0)


def add_at(buffer, sound, sr, when, gain=1.0):
    i = int(round(when * sr))
    j = min(len(buffer), i + len(sound))
    buffer[i:j] += gain * sound[: j - i]


def note(name):
    """Frequency of a note such as 'C5' or 'F#4' (A4 = 440 Hz)."""
    steps = {"C": -9, "D": -7, "E": -5, "F": -4, "G": -2, "A": 0, "B": 2}
    semitone = steps[name[0]] + (1 if "#" in name else 0)
    octave = int(name[-1])
    return 440.0 * 2 ** ((semitone + 12 * (octave - 4)) / 12)


MARIMBA = [(1, 1.0, 0.26), (2, 0.30, 0.16), (4, 0.10, 0.05)]
SOFT_BELL = [(1, 1.0, 0.30), (2, 0.22, 0.16), (3, 0.08, 0.08)]
BASS = [(1, 1.0, 0.24), (2, 0.5, 0.18), (3, 0.2, 0.10)]


# ------------------------------------------------------------- one-shots

def scissors(seed, slide=0.070, pitch=1.0, total=0.16, teeth=False):
    """Blades sliding (rising hiss) and the small metallic tick at the end."""
    sr = SR_WAV
    rng = np.random.default_rng(seed)
    n = int(round(total * sr))
    t = np.arange(n) / sr

    lo, hi = (1500, 4600) if teeth else (1700, 5200)
    hiss = shaped_noise(n, sr, lambda f: band(f, lo * pitch, hi * pitch), rng)
    rise = np.clip(t / slide, 0, 1) ** 1.6
    rise[t > slide] = np.exp(-(t[t > slide] - slide) / 0.004)
    if teeth:  # thinning scissors: the notched blade gives a small ratchet
        ratchet = 0.5 + 0.5 * np.cos(TWO_PI * 105 * t)
        rise *= 0.3 + 0.7 * ratchet ** 2
    y = (0.9 if teeth else 0.55) * hiss * rise

    click_env = attack_decay(n, sr, 0.001, 0.007, start=slide)
    click = shaped_noise(n, sr, lambda f: band(f, 2000 * pitch, 5600 * pitch), rng)
    y += 0.9 * click * click_env

    # short metallic ring, kept below 5 kHz so the tick is not piercing
    for freq, level, tau in ((2500, 0.30, 0.018), (3700, 0.22, 0.013), (4700, 0.10, 0.009)):
        ring = np.sin(TWO_PI * freq * pitch * (t - slide)) * np.exp(-(t - slide) / tau)
        y += level * np.where(t >= slide, ring, 0.0)
    return fade_edges(y, sr), sr


def razor():
    """One soft scrape, sliding from brighter to duller."""
    sr = SR_WAV
    rng = np.random.default_rng(31)
    n = int(round(0.34 * sr))
    t = np.arange(n) / sr
    bright = shaped_noise(n, sr, lambda f: band(f, 2400, 5200), rng)
    dull = shaped_noise(n, sr, lambda f: band(f, 1300, 3600), rng)
    mix = np.clip(t / 0.22, 0, 1)
    grain = shaped_noise(n, sr, lambda f: band(f, 60, 260, 1, 1), rng)
    grain = 0.55 + 0.45 * np.clip(grain * 1.5, -1, 1)
    y = ((1 - mix) * bright + mix * dull) * grain
    y *= attack_decay(n, sr, 0.018, 0.085)
    return fade_edges(y, sr), sr


def water_spray():
    """Trigger thump and one short mist burst."""
    sr = SR_WAV
    rng = np.random.default_rng(41)
    n = int(round(0.32 * sr))
    t = np.arange(n) / sr
    mist = shaped_noise(n, sr, lambda f: band(f, 1800, 5200) + 0.3 * band(f, 700, 1800), rng)
    env = np.where(t < 0.012, t / 0.012,
                   np.where(t < 0.075, 1.0, np.exp(-(t - 0.075) / 0.065)))
    y = mist * env
    y += 0.25 * np.sin(TWO_PI * 420 * t) * np.exp(-t / 0.012)
    return fade_edges(y, sr), sr


def cream_plop():
    """Soft 'ploc': a quick falling sine with a tiny wet transient."""
    sr = SR_WAV
    rng = np.random.default_rng(51)
    n = int(round(0.20 * sr))
    t = np.arange(n) / sr
    freq = 420 + (900 - 420) * np.exp(-t / 0.030)
    phase = TWO_PI * np.cumsum(freq) / sr
    body = (np.sin(phase) + 0.3 * np.sin(2 * phase)) * attack_decay(n, sr, 0.003, 0.050)
    wet = shaped_noise(n, sr, lambda f: band(f, 500, 2200), rng) * np.exp(-t / 0.010)
    return fade_edges(body + 0.25 * wet, sr), sr


def undo_whoosh():
    """'Vup' backwards: swells while the pitch falls, then stops short."""
    sr = SR_WAV
    rng = np.random.default_rng(61)
    n = int(round(0.30 * sr))
    t = np.arange(n) / sr
    swell = np.exp((t - 0.25) / 0.070)
    swell[t > 0.25] = np.exp(-(t[t > 0.25] - 0.25) / 0.010)
    freq = 1400 * (500 / 1400) ** np.clip(t / 0.25, 0, 1)
    glide = np.sin(TWO_PI * np.cumsum(freq) / sr)
    high = shaped_noise(n, sr, lambda f: band(f, 1800, 4500), rng)
    low = shaped_noise(n, sr, lambda f: band(f, 600, 1800), rng)
    mix = np.clip(t / 0.25, 0, 1)
    y = (0.5 * glide + 0.6 * ((1 - mix) * high + mix * low)) * swell
    return fade_edges(y, sr), sr


def hair_fall():
    """Hair ends landing: a breath of dull noise and a few tiny grains."""
    sr = SR_WAV
    rng = np.random.default_rng(71)
    n = int(round(0.40 * sr))
    t = np.arange(n) / sr
    hush = shaped_noise(n, sr, lambda f: band(f, 400, 2500), rng)
    y = hush * (t / 0.40) ** 0.6 * np.exp(-t / 0.11) * 4
    grain = shaped_noise(int(0.012 * sr), sr, lambda f: band(f, 1000, 3500), rng)
    grain *= np.exp(-np.arange(len(grain)) / sr / 0.003)
    for when in rng.uniform(0.04, 0.30, 5):
        add_at(y, grain, sr, when, 0.5)
    return fade_edges(y, sr), sr


def grow_tonic():
    """Magic: a soft rising run of bells with a faint shimmer."""
    sr = SR_MP3
    rng = np.random.default_rng(81)
    n = int(round(0.95 * sr))
    t = np.arange(n) / sr
    y = np.zeros(n)
    for i, name in enumerate(("C5", "E5", "G5", "C6", "E6")):
        add_at(y, bell(note(name), 0.6, sr, SOFT_BELL), sr, 0.075 * i, 0.8)
    shimmer = shaped_noise(n, sr, lambda f: band(f, 2200, 5000), rng)
    y += 0.05 * shimmer * np.sin(np.pi * np.clip(t / 0.6, 0, 1)) ** 2
    return fade_edges(y, sr), sr


def celebration():
    """End of the cut: quick rising run, a 'ta-da' chord and a few sparkles."""
    sr = SR_MP3
    rng = np.random.default_rng(91)
    y = np.zeros(int(round(1.6 * sr)))
    for i, name in enumerate(("C5", "E5", "G5", "C6")):
        add_at(y, bell(note(name), 0.5, sr, MARIMBA), sr, 0.09 * i, 0.7)
    chord = [(1, 1.0, 0.45), (2, 0.30, 0.25), (4, 0.08, 0.06)]
    for name, gain in (("C4", 0.5), ("C5", 0.6), ("E5", 0.5), ("G5", 0.5), ("C6", 0.45)):
        add_at(y, bell(note(name), 1.15, sr, chord), sr, 0.42, gain)
    sparkle_notes = ("C6", "D6", "E6", "G6", "A6")
    for when in (0.55, 0.68, 0.80, 0.93, 1.05):
        pick = sparkle_notes[rng.integers(len(sparkle_notes))]
        add_at(y, bell(note(pick), 0.4, sr, [(1, 1.0, 0.12), (2, 0.15, 0.06)]), sr, when, 0.16)
    return fade_edges(y, sr), sr


def finished_tune():
    """'Finished hair' tune: eight beats in C major, marimba lead, light bass."""
    sr = SR_MP3
    beat = 60 / 126
    y = np.zeros(int(round((7 * beat + 1.25) * sr)))

    # (beat position, note); the last note lands on beat 7 with the final chord
    melody = [(0, "C5"), (0.5, "E5"), (1, "G5"), (1.5, "C6"), (2, "B5"), (2.5, "G5"),
              (3, "A5"), (4, "G5"), (4.5, "E5"), (5, "F5"), (5.5, "A5"),
              (6, "G5"), (6.5, "B5"), (7, "C6")]
    for position, name in melody:
        last = position == 7
        tone = bell(note(name), 1.2 if last else 0.6, sr,
                    [(1, 1.0, 0.6), (2, 0.3, 0.3), (4, 0.1, 0.06)] if last else MARIMBA)
        add_at(y, tone, sr, position * beat, 0.8)

    harmony = [("C3", "C4 E4 G4"), ("C3", "C4 E4 G4"), ("G3", "B3 D4 G4"), ("F3", "C4 F4 A4"),
               ("C3", "C4 E4 G4"), ("F3", "C4 F4 A4"), ("G3", "B3 D4 G4")]
    for i, (root, triad) in enumerate(harmony):
        add_at(y, bell(note(root), 0.45, sr, BASS), sr, i * beat, 0.45)
        for name in triad.split():  # soft off-beat chord
            add_at(y, bell(note(name), 0.3, sr, [(1, 1.0, 0.10), (2, 0.2, 0.06)]),
                   sr, (i + 0.5) * beat, 0.13)

    for name, gain in (("C3", 0.45), ("C4", 0.35), ("E4", 0.3), ("G4", 0.3)):
        add_at(y, bell(note(name), 1.2, sr, [(1, 1.0, 0.6), (2, 0.4, 0.35), (3, 0.15, 0.2)]),
               sr, 7 * beat, gain)
    for i, name in enumerate(("E6", "G6", "C7")):  # closing glitter, kept quiet
        add_at(y, bell(note(name), 0.5, sr, [(1, 1.0, 0.15), (2, 0.1, 0.06)]),
               sr, 7 * beat + 0.12 + 0.07 * i, 0.10)
    return fade_edges(y, sr), sr


# ----------------------------------------------------------------- loops
# Loops get no fade: every component repeats exactly over the loop length,
# so the last sample runs into the first one. The player must ramp the
# volume itself when a loop starts and stops.
#
# Each builder can render more than one turn of the loop. main() renders
# two and refuses to go on unless the second turn equals the first.

def on_grid(freq, seconds):
    """Nearest frequency that fits a whole number of cycles in the loop."""
    return round(freq * seconds) / seconds


def start_at_quiet_crossing(x):
    """Rotate a loop so the joint sits on its gentlest rising zero crossing."""
    previous = np.roll(x, 1)
    rising = np.flatnonzero((previous <= 0) & (x > 0))
    best = rising[np.argmin(x[rising] - previous[rising])]
    return np.roll(x, -best)


def clipper_loop(turns=1):
    """Hair clipper: 120 Hz buzz with a little rattle."""
    sr, seconds = SR_WAV, 1.0
    rng = np.random.default_rng(101)
    n = int(round(seconds * sr))
    t = np.arange(n * turns) / sr
    f0 = on_grid(120, seconds)
    y = np.zeros(n * turns)
    for k in range(1, 28):
        f = k * f0
        level = k ** -0.6
        level *= 1 + 1.5 * np.exp(-((f - 700) / 250) ** 2) + 0.8 * np.exp(-((f - 1900) / 400) ** 2)
        level /= np.sqrt(1 + (f / 2600) ** 8)
        y += level * np.sin(TWO_PI * f * t + rng.uniform(-0.6, 0.6))
    y /= np.max(np.abs(y))
    rattle = np.tile(shaped_noise(n, sr, lambda f: band(f, 1200, 3600), rng), turns)
    y += 0.22 * rattle * (0.5 + 0.5 * np.cos(TWO_PI * f0 * t)) ** 2
    y *= 1 + 0.06 * np.sin(TWO_PI * on_grid(3, seconds) * t) + 0.03 * np.sin(TWO_PI * on_grid(7, seconds) * t)
    return y, sr


def dryer_loop(turns=1):
    """Hair dryer: wide soft air noise over a low motor hum."""
    sr = SR_WAV
    rng = np.random.default_rng(111)
    n = int(round(1.3 * sr))
    seconds = n / sr
    t = np.arange(n * turns) / sr

    def air(f):
        tilt = np.maximum(f, 50) ** -0.5
        return tilt * band(f, 250, 4500, 2, 2) * (1 + 0.8 * np.exp(-((f - 1200) / 500) ** 2))

    y = np.tile(shaped_noise(n, sr, air, rng), turns)
    for freq, level in ((200, 1.0), (400, 0.5), (600, 0.25)):
        y += 0.10 * level * np.sin(TWO_PI * on_grid(freq, seconds) * t + rng.uniform(0, TWO_PI))
    y *= 1 + 0.04 * np.sin(TWO_PI * on_grid(1.5, seconds) * t)
    return y, sr


def flat_iron_loop(turns=1):
    """Flat iron: a faint hiss that wavers a little."""
    sr = SR_WAV
    rng = np.random.default_rng(121)
    n = int(round(1.2 * sr))
    hiss = shaped_noise(n, sr, lambda f: band(f, 1800, 4800), rng)
    waver = shaped_noise(n, sr, lambda f: band(f, 0.5, 12, 1, 1), rng)
    return np.tile(hiss * (1 + 0.25 * waver), turns), sr


def comb_brush_loop(turns=1):
    """Comb or brush through hair: a very low rustle with fine texture."""
    sr = SR_WAV
    rng = np.random.default_rng(131)
    n = int(round(1.2 * sr))
    rustle = shaped_noise(n, sr, lambda f: band(f, 900, 3800), rng)
    texture = shaped_noise(n, sr, lambda f: band(f, 2, 28, 1, 1), rng)
    return np.tile(rustle * (1 + 0.4 * texture), turns), sr


def one_turn(build):
    """Render a loop twice and return one turn, only if both turns are equal."""
    twice, sr = build(turns=2)
    n = len(twice) // 2
    gap = np.max(np.abs(twice[:n] - twice[n:])) / np.max(np.abs(twice))
    if gap > 1e-6:
        sys.exit(f"{build.__name__}: the second turn differs from the first ({gap:.2g} of the peak)")
    return twice[:n], sr


# ------------------------------------------------------------------ catalogue
# name, kind, builder, level in dBFS (peak for one-shots, RMS for loops)

SOUNDS = [
    ("scissors-1.wav", "one-shot", lambda: scissors(11), -3.0),
    ("scissors-2.wav", "one-shot", lambda: scissors(12, slide=0.060, pitch=1.07, total=0.15), -3.0),
    ("scissors-3.wav", "one-shot", lambda: scissors(13, slide=0.085, pitch=0.94, total=0.18), -3.0),
    ("thinning-scissors.wav", "one-shot",
     lambda: scissors(21, slide=0.115, pitch=0.85, total=0.22, teeth=True), -3.0),
    ("razor.wav", "one-shot", razor, -3.0),
    ("water-spray.wav", "one-shot", water_spray, -3.0),
    ("cream-plop.wav", "one-shot", cream_plop, -3.0),
    ("undo-whoosh.wav", "one-shot", undo_whoosh, -3.0),
    ("hair-fall.wav", "one-shot", hair_fall, -14.0),
    ("grow-tonic.mp3", "one-shot", grow_tonic, -3.0),
    ("celebration.mp3", "one-shot", celebration, -3.0),
    ("finished-tune.mp3", "one-shot", finished_tune, -3.0),
    ("clipper-loop.wav", "loop", clipper_loop, -23.0),
    ("dryer-loop.wav", "loop", dryer_loop, -23.0),
    ("flat-iron-loop.wav", "loop", flat_iron_loop, -28.0),
    ("comb-brush-loop.wav", "loop", comb_brush_loop, -30.0),
]


# ------------------------------------------------------------- write, measure

def to_int16(x):
    return np.round(np.clip(x, -1, 1) * 32767).astype(np.int16)


def write_sound(path, x, sr):
    if path.suffix == ".wav":
        wavfile.write(path, sr, to_int16(x))
        return
    with tempfile.TemporaryDirectory() as tmp:
        source = Path(tmp) / "source.wav"
        wavfile.write(source, sr, to_int16(x))
        subprocess.run(
            ["ffmpeg", "-v", "error", "-y", "-i", str(source), "-map_metadata", "-1",
             "-c:a", "libmp3lame", "-b:a", MP3_BITRATE, "-ac", "1", "-ar", str(sr),
             "-id3v2_version", "0", "-fflags", "+bitexact", "-flags:a", "+bitexact", str(path)],
            check=True)


def decode(path):
    """Samples as the player will get them (the MP3 goes through ffmpeg)."""
    if path.suffix == ".wav":
        sr, data = wavfile.read(path)
        return data.astype(np.float64) / 32768, sr
    with tempfile.TemporaryDirectory() as tmp:
        target = Path(tmp) / "decoded.wav"
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(path), str(target)], check=True)
        sr, data = wavfile.read(target)
        return data.astype(np.float64) / 32768, sr


def loudness_lufs(path, repeats):
    """Integrated loudness (EBU R128) with the file repeated `repeats` times."""
    result = subprocess.run(
        ["ffmpeg", "-nostats", "-stream_loop", str(repeats - 1), "-i", str(path),
         "-filter:a", "ebur128", "-f", "null", "-"],
        capture_output=True, text=True, check=True)
    found = re.findall(r"I:\s+(-?[\d.]+) LUFS", result.stderr)
    return float(found[-1]) if found else None


def spectrum_figures(x, sr):
    power = np.abs(np.fft.rfft(x * np.hanning(len(x)))) ** 2
    freqs = np.fft.rfftfreq(len(x), 1 / sr)
    total = power.sum()
    centroid = (freqs * power).sum() / total
    rolloff = freqs[np.searchsorted(np.cumsum(power), 0.95 * total)]
    above_6k = power[freqs >= 6000].sum() / total
    return centroid, rolloff, above_6k


def seam_figures(x, sr):
    """Loop joint, measured on the loop played twice.

    Returns the jump and the bend at the joint against those inside the
    loop (16-bit steps), and the level of the 6 ms around the joint against
    the quietest 6 ms inside (dB against the whole loop), which shows a
    fade at the joint or a hole of silence.
    """
    s = np.round(x * 32768)
    n = len(s)
    doubled = np.concatenate([s, s])
    step = np.abs(np.diff(doubled))
    bend = np.abs(np.diff(doubled, 2))
    half = int(0.003 * sr)
    power = np.cumsum(np.concatenate([[0.0], doubled ** 2]))
    whole = power[n] / n

    def level(start):  # 6 ms window starting at `start`
        return 10 * np.log10((power[start + 2 * half] - power[start]) / (2 * half) / whole + 1e-12)

    inside = [level(i) for i in range(2 * half, n - 4 * half, half // 3)]
    return {"jump": step[n - 1], "jump_median": np.median(step[: n - 1]),
            "jump_p99": np.percentile(step[: n - 1], 99),
            "bend": bend[n - 2: n].max(), "bend_p99": np.percentile(bend[: n - 2], 99),
            "level": level(n - half), "level_lowest_inside": min(inside)}


def seam_ok(f):
    return (f["jump"] <= f["jump_p99"] and f["bend"] <= f["bend_p99"]
            and f["level"] >= f["level_lowest_inside"] > -15)


def measure(path, kind):
    x, sr = decode(path)
    peak = 20 * np.log10(np.max(np.abs(x)))
    rms = 20 * np.log10(np.sqrt(np.mean(x ** 2)))
    centroid, rolloff, above_6k = spectrum_figures(x, sr)
    seconds = len(x) / sr
    lufs = None
    if kind == "loop":
        lufs = loudness_lufs(path, 4)
    elif seconds >= 0.9:
        lufs = loudness_lufs(path, 1)
    row = (f"| `{path.name}` | {kind} | {seconds:.2f} | {path.stat().st_size / 1000:.1f} | "
           f"{peak:.1f} | {rms:.1f} | {'—' if lufs is None else f'{lufs:.1f}'} | "
           f"{centroid:.0f} | {rolloff:.0f} | {100 * above_6k:.1f} |")
    seam = None
    if kind == "loop":
        f = seam_figures(x, sr)
        seam = (f"| `{path.name}` | {f['jump']:.0f} | {f['jump_median']:.0f} | {f['jump_p99']:.0f} | "
                f"{f['bend']:.0f} | {f['bend_p99']:.0f} | {f['level']:+.1f} | "
                f"{f['level_lowest_inside']:+.1f} | {'ok' if seam_ok(f) else 'CHECK'} |")
    else:
        edge = max(abs(x[0]), abs(x[-1])) * 32768
        if path.suffix == ".wav" and edge > 1:
            sys.exit(f"{path.name}: does not start and end at zero")
    return row, seam


def main():
    rows, seams = [], []
    for name, kind, build, level in SOUNDS:
        if kind == "loop":
            x, sr = one_turn(build)
            x = start_at_quiet_crossing(rms_normalise(x, level))
        else:
            x, sr = build()
            x = peak_normalise(x, level)
        path = OUT / name
        write_sound(path, x, sr)
        row, seam = measure(path, kind)
        rows.append(row)
        if seam:
            seams.append(seam)
    print("| file | kind | seconds | kB | peak dBFS | RMS dBFS | LUFS | centroid Hz | 95% below Hz | % above 6 kHz |")
    print("|---|---|---|---|---|---|---|---|---|---|")
    print("\n".join(rows))
    print()
    print("| loop | jump at joint | median jump inside | 99% jump inside | bend at joint | "
          "99% bend inside | level at joint dB | quietest 6 ms inside dB | joint |")
    print("|---|---|---|---|---|---|---|---|---|")
    print("\n".join(seams))
    total = sum((OUT / name).stat().st_size for name, *_ in SOUNDS)
    print(f"\n{len(SOUNDS)} files, {total / 1000:.1f} kB")


if __name__ == "__main__":
    main()
