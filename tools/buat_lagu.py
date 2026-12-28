"""Synthesize assets/lagu/suling.mp3, an original piece for gamelan and bamboo flute.

Every sound is computed here. The other songs are recordings; see tools/unduh_lagu.py.

Usage: python3 tools/buat_lagu.py   (needs numpy, scipy, and ffmpeg)
"""

import subprocess
import tempfile
from functools import lru_cache
from pathlib import Path

import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, fftconvolve, sosfilt

SR = 44100
OUT = Path(__file__).resolve().parent.parent / "assets" / "lagu"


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


def suling() -> None:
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
    mix.save("suling", wet=0.36)


if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    suling()
