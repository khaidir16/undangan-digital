"""Synthesize the built-in songs in assets/lagu/.

The compositions by Pachelbel, Wagner, and Bach are in the public domain, and the
gamelan piece is original. Every sound is computed here, so no recording is reused.

Usage: python3 tools/buat_lagu.py   (needs numpy, scipy, and ffmpeg)
"""

import re
import subprocess
import tempfile
from functools import lru_cache
from pathlib import Path

import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, fftconvolve, sosfilt

SR = 44100
OUT = Path(__file__).resolve().parent.parent / "assets" / "lagu"
STEPS = {"C": 0, "D": 2, "E": 4, "F": 5, "G": 7, "A": 9, "B": 11}


def hz(note: str) -> float:
    letter, accidental, octave = re.fullmatch(r"([A-G])([#b]?)(\d)", note).groups()
    semitone = STEPS[letter] + {"#": 1, "b": -1, "": 0}[accidental]
    return 440.0 * 2 ** ((semitone + 12 * (int(octave) - 4) - 9) / 12)


@lru_cache(maxsize=None)
def pluck(freq: float, ring: float, bright: float) -> np.ndarray:
    """Struck or plucked string: partials that decay faster the higher they are."""
    length = ring * (220 / freq) ** 0.35
    t = np.arange(int(SR * length * 1.6)) / SR
    wave = np.zeros_like(t)
    for k in range(1, 13):
        partial = freq * k * np.sqrt(1 + 0.00035 * k * k)
        if partial > 9000:
            break
        wave += k ** -bright * np.exp(-t * (3.2 + 0.9 * (k - 1)) / length) * np.sin(2 * np.pi * partial * t)
    attack = np.minimum(1, t / 0.004)
    tail = np.minimum(1, (t[-1] - t) / 0.05)
    return wave * attack * tail


@lru_cache(maxsize=None)
def strings(freq: float, duration: float) -> np.ndarray:
    """Soft string pad built from three slightly detuned voices."""
    t = np.arange(int(SR * (duration + 0.9))) / SR
    wave = np.zeros_like(t)
    for detune, phase in ((-0.0022, 0.3), (0.0, 1.7), (0.0025, 4.1)):
        drift = 0.0009 * np.sin(2 * np.pi * 4.6 * t + phase) / 4.6
        for k in range(1, 9):
            if freq * k > 5000:
                break
            wave += np.sin(2 * np.pi * freq * k * (t * (1 + detune) + drift) + phase * k) / k**1.7
    return wave / 3 * np.minimum(1, t / 0.45) * np.clip((t[-1] - t) / 0.9, 0, 1)


@lru_cache(maxsize=None)
def metal(freq: float, ring: float) -> np.ndarray:
    """Bronze bar with inharmonic partials and the slow beating of paired gamelan bars."""
    t = np.arange(int(SR * ring * 1.5)) / SR
    wave = np.zeros_like(t)
    for ratio, level, speed in ((1, 1, 1), (2.76, 0.28, 2.6), (5.4, 0.1, 6)):
        if freq * ratio > 10000:
            break
        pair = np.sin(2 * np.pi * freq * ratio * t) + np.sin(2 * np.pi * (freq * ratio + 2.4) * t)
        wave += level * pair / 2 * np.exp(-t * 4 * speed / ring)
    return wave * np.minimum(1, t / 0.003) * np.minimum(1, (t[-1] - t) / 0.05)


@lru_cache(maxsize=None)
def flute(freq: float, duration: float) -> np.ndarray:
    """Bamboo flute: few harmonics, delayed vibrato."""
    t = np.arange(int(SR * (duration + 0.15))) / SR
    vibrato = 0.004 * np.clip((t - 0.25) / 0.5, 0, 1) * np.sin(2 * np.pi * 5.1 * t)
    phase = 2 * np.pi * freq * np.cumsum(1 + vibrato) / SR
    wave = np.sin(phase) + 0.22 * np.sin(2 * phase) + 0.08 * np.sin(3 * phase)
    return wave * np.minimum(1, t / 0.09) * np.clip((t[-1] - t) / 0.18, 0, 1)


class Mix:
    def __init__(self, seconds: float):
        self.data = np.zeros((int(SR * seconds), 2))

    def add(self, wave: np.ndarray, at: float, gain: float, pan: float = 0.0) -> None:
        start = int(SR * at)
        part = wave[: max(0, len(self.data) - start)]
        angle = (pan + 1) * np.pi / 4
        self.data[start : start + len(part), 0] += part * gain * np.cos(angle)
        self.data[start : start + len(part), 1] += part * gain * np.sin(angle)

    def piano(self, note: str, at: float, gain: float = 0.3, pan: float = 0.1) -> None:
        self.add(pluck(hz(note), 3.4, 1.5), at, gain, pan)

    def harp(self, note: str, at: float, gain: float = 0.2, pan: float = -0.25) -> None:
        self.add(pluck(hz(note), 2.6, 2.1), at, gain, pan)

    def pad(self, notes: str, at: float, duration: float, gain: float = 0.05) -> None:
        for i, note in enumerate(notes.split()):
            self.add(strings(hz(note), duration), at, gain, (-0.5, 0.5, -0.2, 0.3)[i % 4])

    def save(self, name: str, wet: float = 0.3) -> None:
        rng = np.random.default_rng(7)
        t = np.arange(int(SR * 2.4)) / SR
        room = rng.standard_normal((len(t), 2)) * np.exp(-t * 2.9)[:, None]
        room = sosfilt(butter(2, [250, 5200], "bandpass", fs=SR, output="sos"), room, axis=0)
        room /= np.sqrt((room**2).sum(axis=0))
        echo = np.stack([fftconvolve(self.data[:, c], room[:, c])[: len(self.data)] for c in (0, 1)], axis=1)
        out = self.data + wet * echo
        fade = int(SR * 2.5)
        out[-fade:] *= np.linspace(1, 0, fade)[:, None] ** 1.5
        out *= 0.7 / np.abs(out).max()
        with tempfile.NamedTemporaryFile(suffix=".wav") as wav:
            wavfile.write(wav.name, SR, (out * 32767).astype(np.int16))
            subprocess.run(
                ["ffmpeg", "-v", "error", "-y", "-i", wav.name, "-af", "loudnorm=I=-18:TP=-2:LRA=11",
                 "-ar", str(SR), "-b:a", "96k", "-map_metadata", "-1", str(OUT / f"{name}.mp3")],
                check=True,
            )


def melody(line: str, at: float, beat: float):
    """Yield (note, start) from tokens such as `F#5:2`; `-` is a rest and the default length is one beat."""
    for token in line.split():
        note, _, length = token.partition(":")
        if note != "-":
            yield note, at
        at += float(length or 1) * beat


def kanon() -> None:
    beat = 60 / 66
    chords = ["D3 A3 D4 F#4", "A2 E3 A3 C#4", "B2 F#3 B3 D4", "F#2 C#3 F#3 A3",
              "G2 D3 G3 B3", "D3 A3 D4 F#4", "G2 D3 G3 B3", "A2 E3 A3 C#4"]
    slow = "F#5:2 E5:2 D5:2 C#5:2 B4:2 A4:2 B4:2 C#5:2"
    under = "D5:2 C#5:2 B4:2 A4:2 G4:2 F#4:2 G4:2 E4:2"
    quarters = "D5 F#5 A5 G5 F#5 D5 F#5 E5 D5 B4 D5 A5 G5 B5 A5 G5"
    run = """A5:.5 F#5:.25 G5:.25 A5:.5 F#5:.25 G5:.25 A5:.25 A4:.25 B4:.25 C#5:.25 D5:.25 E5:.25 F#5:.25 G5:.25
             F#5:.5 D5:.25 E5:.25 F#5:.5 F#4:.25 G4:.25 A4:.25 B4:.25 A4:.25 G4:.25 A4:.25 F#4:.25 G4:.25 A4:.25
             G4:.5 B4:.25 A4:.25 G4:.5 F#4:.25 E4:.25 F#4:.25 E4:.25 D4:.25 E4:.25 F#4:.25 G4:.25 A4:.25 B4:.25
             G4:.5 B4:.25 A4:.25 B4:.5 C#5:.25 D5:.25 A4:.25 B4:.25 C#5:.25 D5:.25 E5:.25 F#5:.25 G5:.25 A5:.25"""
    cycle = 16 * beat
    mix = Mix(5 * cycle + 6)
    for c in range(5):
        for i, chord in enumerate(chords):
            at, notes = c * cycle + i * 2 * beat, chord.split()
            for j, k in enumerate((0, 1, 2, 3)):
                mix.harp(notes[k], at + j * beat / 2, 0.24 if j == 0 else 0.17)
            if c:
                mix.pad(" ".join(notes[1:]), at, 2 * beat, 0.035)
    for c, lines in ((1, [slow]), (2, [quarters]), (3, [run]), (4, [slow, under])):
        for line in lines:
            for note, at in melody(line, c * cycle, beat):
                mix.piano(note, at, 0.3)
    for i, note in enumerate("D3 A3 D4 F#4 A4 D5".split()):
        mix.harp(note, 5 * cycle + i * 0.09, 0.22)
    mix.save("kanon")


def mars() -> None:
    beat = 60 / 63
    first = """G4 C5:.75 C5:.25 C5:2 G4 D5:.75 B4:.25 C5:2
               G4 C5:.75 F5:.25 F5 E5:.75 D5:.25 C5 B4:.75 C5:.25 D5:2"""
    second = """G4 C5:.75 C5:.25 C5:2 G4 D5:.75 B4:.25 C5:2
                G4 C5:.75 E5:.25 G5 E5:.75 C5:.25 A4 D5:.75 E5:.25 C5:2"""
    c, f, g = "C3 G3 C4 E4", "F2 C3 F3 A3", "G2 D3 G3 B3"
    bars = [c, c, g, c, c, f, c, g, c, c, g, c, c, c, (f, g), c]
    intro, half = 4 * beat, 32 * beat
    mix = Mix(intro + 2 * half + 5)
    for i, note in enumerate("C3 G3 C4 E4 G4 C5 E5 G5".split()):
        mix.harp(note, i * beat / 2, 0.2)
    for turn in range(2):
        start = intro + turn * half
        for i, bar in enumerate(bars):
            parts = bar if isinstance(bar, tuple) else (bar,)
            size = 2 * beat / len(parts)
            for p, chord in enumerate(parts):
                at, notes = start + i * 2 * beat + p * size, chord.split()
                mix.pad(" ".join(notes[1:]), at, size, 0.045 if turn else 0.035)
                for j in range(int(round(size / (beat / 2)))):
                    mix.harp(notes[j % 4], at + j * beat / 2, 0.2 if j == 0 else 0.13)
        for note, at in melody(first + " " + second, start, beat):
            mix.piano(note, at, 0.32)
            if turn:
                mix.piano(note[:-1] + str(int(note[-1]) + 1), at, 0.09, 0.35)
    for i, note in enumerate("C3 G3 C4 E4 G4 C5".split()):
        mix.harp(note, intro + 2 * half + i * 0.1, 0.2)
    mix.save("mars")


def preludium() -> None:
    beat = 60 / 69
    bars = """C4 E4 G4 C5 E5|C4 D4 A4 D5 F5|B3 D4 G4 D5 F5|C4 E4 G4 C5 E5|C4 E4 A4 E5 A5|C4 D4 F#4 A4 D5|
              B3 D4 G4 D5 G5|B3 C4 E4 G4 C5|A3 C4 E4 G4 C5|D3 A3 D4 F#4 C5|G3 B3 D4 G4 B4|G3 Bb3 E4 G4 C#5|
              F3 A3 D4 A4 D5|F3 Ab3 D4 F4 B4|E3 G3 C4 G4 C5|E3 F3 A3 C4 F4|D3 F3 A3 C4 F4|G2 D3 G3 B3 F4|C3 E3 G3 C4 E4"""
    chords = [bar.split() for bar in bars.split("|")]
    mix = Mix(len(chords) * 4 * beat + 6)
    for i, chord in enumerate(chords):
        start = i * 4 * beat
        for half in (0, 1):
            for j, k in enumerate((0, 1, 2, 3, 4, 2, 3, 4)):
                at = start + (half * 2 + j / 4) * beat
                mix.piano(chord[k], at, 0.3 if j == 0 else 0.2, -0.3 + 0.15 * k)
        mix.pad(" ".join([chord[0], chord[2]]), start, 4 * beat, 0.035)
    for i, note in enumerate("C3 G3 C4 E4 G4 C5".split()):
        mix.piano(note, len(chords) * 4 * beat + i * 0.12, 0.22)
    mix.save("preludium")


def sukacita() -> None:
    beat = 60 / 66
    line = """- G4 A4 B4 D5 C5 C5 E5 D5  D5 G5 F#5 G5 D5 B4 G4 A4 B4  C5 D5 E5 D5 C5 B4 A4 B4 G4
              F#4 G4 A4 D4 F#4 A4 C5 B4 A4  B4 G4 A4 B4 D5 C5 C5 E5 D5  D5 G5 F#5 G5 D5 B4 G4 A4 B4
              E4 D5 C5 B4 A4 G4 D4 G4 F#4  G4 B4 D5 G5 D5 B4 G4:3"""
    g, c, d, em, am = "G2 D3 G3 B3", "C3 G3 C4 E4", "D3 A3 D4 F#4", "E3 B3 E4 G4", "A2 E3 A3 C4"
    chords = [g, g, c, g, em, em, am, g, am, d, d, d, g, g, c, g, em, em, c, g, d, g, g, g]
    turn_len = len(chords) * beat
    mix = Mix(3 * turn_len + 5)
    for turn in range(3):
        start = turn * turn_len
        for i, chord in enumerate(chords):
            notes = chord.split()
            mix.harp(notes[0], start + i * beat, 0.26)
            if turn:
                mix.pad(" ".join(notes[1:]), start + i * beat, beat, 0.032)
        for note, at in melody(line, start, beat / 3):
            mix.piano(note, at, 0.27)
            if turn == 2:
                mix.harp(note[:-1] + str(int(note[-1]) + 1), at, 0.08, 0.4)
    for i, note in enumerate("G2 D3 G3 B3 D4 G4".split()):
        mix.harp(note, 3 * turn_len + i * 0.1, 0.22)
    mix.save("sukacita")


def gamelan() -> None:
    # Degung-like scale in cents above a tonic near C; digits 1-5 with an optional octave mark.
    cents = {"1": 0, "2": 395, "3": 512, "4": 702, "5": 1090}
    tonic = 264.0

    def pitch(token: str) -> float:
        shift = token.count("'") - token.count(",")
        return tonic * 2 ** (cents[token[0]] / 1200 + shift)

    beat = 60 / 58
    skeleton = ["1' 5 4 2", "3 4 5 4", "2 3 4 1'", "5 4 3 1", "1 3 4 5", "1' 5 4 3", "4 3 2 3", "2 3 2 1"]
    song = ["1':1.5 5:.5 4:2", "3:.5 4:.5 5:1 4:2", "2:1 3:.5 4:.5 1':2", "5:.5 4:.5 3:1 1:2",
            "1:.5 3:.5 4:1 5:2", "1':1 2':.5 1':.5 5:1 4:1", "4:1 3:.5 2:.5 3:2", "2:.5 3:.5 2:1 1:2"]
    cycle = 32 * beat
    mix = Mix(2.5 * cycle + 7)
    for bar in range(20):
        start, tones = bar * 4 * beat, skeleton[bar % 8 if bar < 16 else 4 + bar % 4].split()
        if bar % 2 == 0:
            mix.add(metal(tonic / 4 * (1 if bar % 4 == 0 else 2 ** (702 / 1200)), 6.5), start, 0.5)
        for i, tone in enumerate(tones):
            at = start + i * beat
            mix.add(metal(pitch(tone) / 2, 3.2), at, 0.24, -0.3)
            following = tones[(i + 1) % 4]
            for j, part in enumerate((tone, following, tone, following)):
                mix.add(metal(pitch(part) * 2, 1.1), at + (j + 0.02) * beat / 4, 0.05 if j % 2 else 0.075, 0.45)
        if bar >= 4:
            phrase = song[bar % 8 if bar < 16 else 4 + bar % 4]
            at = start
            for token in phrase.split():
                tone, length = token.split(":")
                size = float(length) * beat
                mix.add(flute(pitch(tone) * 2, size * 0.94), at, 0.12, 0.1)
                at += size
    mix.add(metal(tonic / 4, 7), 2.5 * cycle, 0.55)
    mix.add(metal(tonic, 4), 2.5 * cycle, 0.2)
    mix.save("gamelan", wet=0.36)


if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    for song in (kanon, mars, preludium, sukacita, gamelan):
        song()
        print(song.__name__)
