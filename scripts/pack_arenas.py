#!/usr/bin/env python3
"""
Deterministic arcade pixel-art arena packer for PIXEL CLASH 2.5D.

Reads raw generated arena masters from scripts/arena_masters/ and outputs
grid-snapped, flat-palette-quantized (+dither, zero Floyd-Steinberg speckle)
PNGs into public/arenas/:
  - <id>_sky.png   : 704x360 (640x360 viewport + 32px L/R bleed for camX parallax)
  - <id>_floor.png : 448x144 (exact stage trapezoid Mode-7 scanline source texture)

Run:
  python3 scripts/pack_arenas.py
"""
import os
import subprocess

MASTERS_DIR = "scripts/arena_masters"
OUT_DIR = "public/arenas"

SKY_W = 704
SKY_H = 360
FLOOR_W = 448
FLOOR_H = 144

ARENAS = [
    {
        "id": "floating_dojo",
        "sky_gravity": "center",
        "sky_y_offset": 0,
        "sky_modulate": "90,94,100",
        "sky_colors": 40,
        "floor_modulate": "88,92,100",
        "floor_colors": 28,
    },
    {
        "id": "tournament_ring",
        # Shift slightly down so cheering bleachers + banners sit right behind platform horizon
        "sky_gravity": "center",
        "sky_y_offset": 18,
        "sky_modulate": "92,94,100",
        "sky_colors": 40,
        # Calm cream marble brightness slightly so bright beams & yellow auras pop cleanly
        "floor_modulate": "84,88,100",
        "floor_colors": 28,
    },
    {
        "id": "shibuya_night",
        "sky_gravity": "center",
        "sky_y_offset": -8,
        # Slightly lift midtones so dark-uniform fighters (Gojo, Levi, Sasuke) stay crisp & readable
        "sky_modulate": "104,96,100",
        "sky_colors": 40,
        "floor_modulate": "96,95,100",
        "floor_colors": 28,
    },
    {
        "id": "volcanic_rift",
        "sky_gravity": "center",
        "sky_y_offset": -6,
        "sky_modulate": "90,94,100",
        "sky_colors": 40,
        "floor_modulate": "92,94,100",
        "floor_colors": 28,
    },
    {
        "id": "infinite_void",
        "sky_gravity": "center",
        "sky_y_offset": 0,
        "sky_modulate": "92,94,100",
        "sky_colors": 40,
        "floor_modulate": "96,95,100",
        "floor_colors": 28,
    },
]


# Exact projected trapezoid matching src/engine/arenaRenderer.ts project()
# STAGE_HALF_X=228, STAGE_HALF_Y=68, CENTER=(320,248), scale=0.84..1.12, groundY=248+y*0.72
PROJ_W = 514
PROJ_H = 100
PROJ_ORIGIN_X = 63
PROJ_ORIGIN_Y = 198
TL_X, TL_Y = (320 - 228 * 0.84) - PROJ_ORIGIN_X, (248 - 68 * 0.72) - PROJ_ORIGIN_Y
TR_X, TR_Y = (320 + 228 * 0.84) - PROJ_ORIGIN_X, (248 - 68 * 0.72) - PROJ_ORIGIN_Y
BL_X, BL_Y = (320 - 228 * 1.12) - PROJ_ORIGIN_X, (248 + 68 * 0.72) - PROJ_ORIGIN_Y
BR_X, BR_Y = (320 + 228 * 1.12) - PROJ_ORIGIN_X, (248 + 68 * 0.72) - PROJ_ORIGIN_Y


def pack_sky(cfg: dict) -> None:
    aid = cfg["id"]
    src = os.path.join(MASTERS_DIR, f"{aid}_sky.png")
    dst = os.path.join(OUT_DIR, f"{aid}_sky.png")
    y_off = cfg["sky_y_offset"]
    off_str = f"+0{y_off:+d}" if y_off != 0 else "+0+0"
    cmd = [
        "convert", src,
        "-filter", "Box",
        "-resize", f"{SKY_W}x396^",
        "-gravity", cfg["sky_gravity"],
        "-crop", f"{SKY_W}x{SKY_H}{off_str}",
        "+repage",
        "-modulate", cfg["sky_modulate"],
        "+dither",
        "-colors", str(cfg["sky_colors"]),
        "-strip",
        dst,
    ]
    subprocess.run(cmd, check=True)
    sz = os.path.getsize(dst)
    print(f"  {aid}_sky.png   : {SKY_W}x{SKY_H}  {cfg['sky_colors']}c  {sz/1024:.1f} KB")


def pack_floor(cfg: dict) -> None:
    aid = cfg["id"]
    src = os.path.join(MASTERS_DIR, f"{aid}_floor.png")
    tmp_flat = os.path.join("/tmp", f"{aid}_floor_flat.png")
    dst = os.path.join(OUT_DIR, f"{aid}_floor.png")
    # 1. Quantize flat orthographic floor to crisp arcade colors
    subprocess.run([
        "convert", src,
        "-filter", "Box",
        "-resize", f"{FLOOR_W}x{FLOOR_H}!",
        "-modulate", cfg["floor_modulate"],
        "+dither",
        "-colors", str(cfg["floor_colors"]),
        "-strip",
        tmp_flat,
    ], check=True)
    # 2. Pre-bake exact perspective trapezoid (514x100, crisp nearest-neighbor, binary alpha)
    distort = (
        f"0,0 {TL_X:.2f},{TL_Y:.2f} "
        f"{FLOOR_W - 1},0 {TR_X:.2f},{TR_Y:.2f} "
        f"{FLOOR_W - 1},{FLOOR_H - 1} {BR_X:.2f},{BR_Y:.2f} "
        f"0,{FLOOR_H - 1} {BL_X:.2f},{BL_Y:.2f}"
    )
    subprocess.run([
        "convert", tmp_flat,
        "-alpha", "set",
        "-virtual-pixel", "transparent",
        "-filter", "Point",
        "-interpolate", "NearestNeighbor",
        "-define", f"distort:viewport={PROJ_W}x{PROJ_H}+0+0",
        "-distort", "Perspective", distort,
        "+repage",
        "-channel", "A", "-threshold", "50%", "+channel",
        "-strip",
        dst,
    ], check=True)
    os.remove(tmp_flat)
    sz = os.path.getsize(dst)
    print(f"  {aid}_floor.png : {PROJ_W}x{PROJ_H} (proj)  {cfg['floor_colors']}c  {sz/1024:.1f} KB")


def main() -> None:
    os.makedirs(OUT_DIR, exist_ok=True)
    print(f"Packing {len(ARENAS)} arenas -> {OUT_DIR}/")
    total = 0
    for cfg in ARENAS:
        pack_sky(cfg)
        pack_floor(cfg)
        total += os.path.getsize(os.path.join(OUT_DIR, f"{cfg['id']}_sky.png"))
        total += os.path.getsize(os.path.join(OUT_DIR, f"{cfg['id']}_floor.png"))
    print(f"Done! Total public/arenas/ size: {total/1024:.1f} KB")


if __name__ == "__main__":
    main()
