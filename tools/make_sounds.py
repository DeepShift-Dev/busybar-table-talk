#!/usr/bin/env python3
"""
Makes Table Talk's sounds: every .snd under src/sounds.

    python3 tools/make_sounds.py

A .snd file is plain sound samples with no header: 16-bit, little-endian, one channel, 44100 a second (what the
BUSY Bar firmware's own converter, scripts/audio.py, writes). The sounds here are simple enough to compute
outright; nothing else is needed.

deal goes with the deal animation: the card slides (a soft hiss), turns over (a tick) and opens (two notes).
pick is for choosing who answers first: ticks that slow down, like a wheel coming to rest, then a bell.
keep and drop are two notes up and two notes down: a question kept, a question let go.
shuffle is a riffle of cards and a tap, for a deck that starts over.
deal_soft is the Couples edition's deal, quieter and lower; round is two soft low bells for a sitting going deeper.
edge is one soft low note: the wheel turned past the end of a question (the question nudges a pixel too).

Every sound's length in ms is written to src/sound-lengths.ts: src/sound.ts needs them to know when a sound has ended.
"""

import math
import random
import struct
from pathlib import Path

RATE = 44100
OUT = Path(__file__).resolve().parent.parent / "src/sounds"


def tone(hz, seconds, volume=0.5):
    """A tone with a soft start and end, and a little of its octave so a small speaker carries it."""
    count = int(RATE * seconds)
    fade_in, fade_out = int(RATE * 0.004), int(RATE * 0.03)
    samples = []
    for i in range(count):
        envelope = min(1.0, i / fade_in, (count - i) / fade_out)
        wave = math.sin(2 * math.pi * hz * i / RATE) + 0.25 * math.sin(4 * math.pi * hz * i / RATE)
        samples.append(volume * envelope * wave / 1.25)
    return samples


def ring(hz, seconds, volume=0.5):
    """A struck note that dies away, like a small bell."""
    count = int(RATE * seconds)
    fade_in = int(RATE * 0.002)
    samples = []
    for i in range(count):
        envelope = min(1.0, i / fade_in) * math.exp(-4.5 * i / count)
        wave = math.sin(2 * math.pi * hz * i / RATE) + 0.3 * math.sin(2 * math.pi * hz * 2.01 * i / RATE)
        samples.append(volume * envelope * wave / 1.3)
    return samples


def hiss(seconds, volume=0.22, seed=7):
    """Paper sliding: noise that swells and fades, with its harshest part smoothed away."""
    noise = random.Random(seed)
    count = int(RATE * seconds)
    samples, last = [], 0.0
    for i in range(count):
        envelope = math.sin(math.pi * i / count) ** 2
        last = 0.55 * last + 0.45 * noise.uniform(-1, 1)
        samples.append(volume * envelope * last)
    return samples


def tick(hz=1800.0, volume=0.4, seed=3):
    """A card's edge: a click with a pitch, gone in a few hundredths of a second."""
    noise = random.Random(seed)
    count = int(RATE * 0.03)
    return [
        volume * math.exp(-9.0 * i / count) * (0.7 * math.sin(2 * math.pi * hz * i / RATE) + 0.3 * noise.uniform(-1, 1))
        for i in range(count)
    ]


def at(parts):
    """Lays sounds on a timeline: parts are (start in seconds, samples)."""
    length = max(int(RATE * start) + len(samples) for start, samples in parts)
    out = [0.0] * length
    for start, samples in parts:
        offset = int(RATE * start)
        for i, value in enumerate(samples):
            out[offset + i] += value
    return out


# The deal animation: the card leaves the pile at 0.12 s, is face up at 0.64 s and is open at 0.9 s.
DEAL = at([(0.10, hiss(0.30)), (0.50, tick()), (0.66, ring(880.0, 0.16, 0.4)), (0.80, ring(1318.5, 0.42, 0.45))])

# Ticks that come slower and slower, then the bell as the name shows (1.3 s in: PICK_MS in src/main.ts).
PICK_TICKS = [0.0, 0.07, 0.15, 0.24, 0.35, 0.48, 0.64, 0.83, 1.05]
PICK = at(
    [(when, tick(1500.0 + 60 * i, 0.35, seed=i)) for i, when in enumerate(PICK_TICKS)]
    + [(1.30, ring(1046.5, 0.14, 0.45)), (1.42, ring(1568.0, 0.50, 0.5))]
)

# Couples: the same deal, quieter, with lower notes; and a round that deepens, two soft low bells.
DEAL_SOFT = at([(0.10, hiss(0.34, 0.14)), (0.52, tick(1200.0, 0.25)), (0.70, ring(587.3, 0.20, 0.3)), (0.86, ring(880.0, 0.44, 0.32))])
ROUND = at([(0, ring(440.0, 0.7, 0.35)), (0.45, ring(329.6, 1.05, 0.35))])

SOUNDS = {
    "deal": DEAL,
    "deal_soft": DEAL_SOFT,
    "round": ROUND,
    "pick": PICK,
    "keep": at([(0, ring(987.8, 0.12, 0.4)), (0.11, ring(1318.5, 0.36, 0.45))]),
    "drop": at([(0, ring(880.0, 0.12, 0.35)), (0.11, ring(659.3, 0.30, 0.35))]),
    # A3, short and round, at the soft level: the question goes no further.
    "edge": tone(220.0, 0.09, 0.20),
    "shuffle": at([(0.03 * i, tick(1300.0 + 45 * i, 0.3, seed=20 + i)) for i in range(16)] + [(0.56, tone(196.0, 0.10, 0.5))]),
}


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    for name, samples in SOUNDS.items():
        data = b"".join(struct.pack("<h", int(max(-1.0, min(1.0, value)) * 32767)) for value in samples)
        (OUT / f"{name}.snd").write_bytes(data)
        print(f"  src/sounds/{name}.snd: {round(1000 * len(samples) / RATE)} ms, {len(data)} bytes")
    lengths = ", ".join(f"{name}: {round(1000 * len(samples) / RATE)}" for name, samples in SOUNDS.items())
    (OUT.parent / "sound-lengths.ts").write_text(
        "// Written by tools/make_sounds.py (do not edit): how long each sound in sounds/ lasts, in ms.\n"
        f"export const SOUND_MS = {{ {lengths} }} as const;\n"
    )
    print("  src/sound-lengths.ts")


if __name__ == "__main__":
    main()
