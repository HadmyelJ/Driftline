#!/usr/bin/env python3
"""Draw Driftline's home-screen icons. Standard library only."""

import math
import struct
import zlib
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "public" / "icons"


def chunk(tag: bytes, data: bytes) -> bytes:
    return (
        struct.pack(">I", len(data))
        + tag
        + data
        + struct.pack(">I", zlib.crc32(tag + data) & 0xFFFFFFFF)
    )


def write_png(path: Path, width: int, height: int, rgba: bytes) -> None:
    raw = bytearray()
    stride = width * 4
    for y in range(height):
        raw.append(0)
        raw.extend(rgba[y * stride : (y + 1) * stride])
    png = b"\x89PNG\r\n\x1a\n"
    png += chunk(b"IHDR", struct.pack(">IIBBBBB", width, height, 8, 6, 0, 0, 0))
    png += chunk(b"IDAT", zlib.compress(bytes(raw), 9))
    png += chunk(b"IEND", b"")
    path.write_bytes(png)


def mix(a: tuple[int, int, int, int], b: tuple[int, int, int, int], t: float) -> tuple[int, int, int, int]:
    return tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(4))  # type: ignore[return-value]


def draw(size: int, scale: float) -> bytes:
    pixels = bytearray(size * size * 4)
    cx = cy = (size - 1) / 2
    rock_r = size * 0.28 * scale
    ring_r = size * 0.38 * scale
    bg = (7, 11, 20, 255)
    glow = (32, 52, 88, 255)
    rock_dark = (92, 56, 32, 255)
    rock_mid = (196, 122, 62, 255)
    rock_light = (246, 214, 170, 255)
    crater = (58, 34, 20, 255)
    ring = (110, 224, 196, 255)
    craters = [(-0.32, -0.12, 0.18), (0.24, 0.2, 0.2), (0.02, -0.4, 0.1), (-0.16, 0.36, 0.13)]

    for y in range(size):
        for x in range(size):
            dist = math.hypot(x - cx, y - cy) / (size * 0.75)
            color = mix(glow, bg, min(1.0, dist))
            radius = math.hypot(x - cx, y - cy)
            ring_edge = abs(radius - ring_r)
            ring_width = size * 0.012 * scale
            if ring_edge < ring_width:
                angle = math.atan2(y - cy, x - cx)
                if int(angle * 8 / math.pi) % 2 == 0:
                    color = mix(color, ring, 0.9 * (1 - ring_edge / ring_width))

            angle = math.atan2(y - cy, x - cx)
            wobble = 1 + 0.07 * math.sin(angle * 3) + 0.04 * math.sin(angle * 5 + 1.2)
            rock = math.hypot((x - cx) / rock_r, (y - cy) / (rock_r * 0.94)) / wobble
            if rock <= 1.04:
                edge = max(0.0, min(1.0, (1.04 - rock) / 0.05))
                rx = (x - cx) / rock_r
                ry = (y - cy) / rock_r
                light = max(0.0, min(1.0, 0.52 + 0.7 * (-rx * 0.65 - ry * 0.45)))
                if light > 0.8:
                    rock_color = mix(rock_mid, rock_light, (light - 0.8) / 0.2)
                else:
                    rock_color = mix(rock_dark, rock_mid, light / 0.8)
                for ox, oy, rr in craters:
                    crater_dist = math.hypot(rx - ox, ry - oy)
                    if crater_dist < rr:
                        rock_color = mix(rock_color, crater, 0.65 * (1 - crater_dist / rr))
                color = mix(color, rock_color, edge)

            index = (y * size + x) * 4
            pixels[index : index + 4] = bytes(color)
    return bytes(pixels)


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    icons = {
        "icon-192.png": (192, 1.0),
        "icon-512.png": (512, 1.0),
        "icon-512-maskable.png": (512, 0.82),
        "apple-touch-icon.png": (180, 0.96),
    }
    for name, (size, scale) in icons.items():
        write_png(OUT / name, size, size, draw(size, scale))
        print(f"wrote {name}")


if __name__ == "__main__":
    main()
