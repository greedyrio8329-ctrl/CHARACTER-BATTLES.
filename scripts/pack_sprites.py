#!/usr/bin/env python3
"""
Pack & pixel-grid-snap all PIXEL CLASH 2.5D fighter sprites into uniform 128x96
arcade JUS sheets with shared per-form palette quantization, binary alpha edges,
and foot-pinned anchor alignment.

Usage:
  python3 scripts/pack_sprites.py
"""
import json
import os
import subprocess
import tempfile

CELL_W = 128
CELL_H = 96
ANCHOR_X = 64
ANCHOR_Y = 92
MAX_DRAW_W = 122
MAX_DRAW_H = 88
PALETTE_COLORS = 36

SPRITE_DIR = 'scripts/sprite_masters'
OUT_DIR = 'public/sprites/sheets'

# Read canonical fighter metadata straight from src/engine/hdSprites.ts
FIGHTERS = [
    'goku', 'naruto', 'luffy', 'ichigo', 'gojo', 'sukuna',
    'saitama', 'tanjiro', 'levi', 'zoro', 'vegeta', 'sasuke',
]

# Pose slot -> filename suffix, transformed?
POSE_SLOTS = [
    ('base', '', False),
    ('t', '_t', True),
    ('atk', '_atk', False),
    ('t_atk', '_t_atk', True),
    ('beam', '_beam', False),
    ('t_beam', '_t_beam', True),
    ('run1', '_run1', False),
    ('run2', '_run2', False),
    ('t_run', '_t_run', True),
    ('dash', '_dash', False),
    ('t_dash', '_t_dash', True),
    ('jump', '_jump', False),
    ('guard', '_guard', False),
    ('hit', '_hit', False),
]


def parse_hd_meta():
    with open('scripts/sprite_meta.json', encoding='utf-8') as fp:
        raw = json.load(fp)
    meta = {}
    for fid, slots in raw.items():
        for slot, m in slots.items():
            meta[(fid, slot)] = m
    return meta


def downscale_frame(src_path, target_h, out_path):
    """Nearest-neighbor downscale to true virtual pixel grid + binary alpha snap."""
    subprocess.check_call([
        'convert', src_path,
        '-alpha', 'set',
        '-filter', 'Point',
        '-resize', f'{MAX_DRAW_W}x{min(target_h, MAX_DRAW_H)}>',
        '-trim', '+repage',
        '-channel', 'A', '-threshold', '50%', '+channel',
        '-strip', out_path,
    ])


def read_rgba(png_path):
    w, h = map(int, subprocess.check_output(
        ['identify', '-format', '%w %h', png_path]
    ).decode().split())
    data = bytearray(subprocess.check_output(['convert', png_path, '-depth', '8', 'rgba:-']))
    return w, h, data


def write_rgba(png_path, w, h, data):
    p = subprocess.Popen(
        ['convert', '-size', f'{w}x{h}', '-depth', '8', 'rgba:-', '-strip', png_path],
        stdin=subprocess.PIPE,
    )
    p.communicate(bytes(data))
    if p.returncode != 0:
        raise RuntimeError(f'convert failed for {png_path}')


def quantize_group_palette(frame_paths, palette_path, colors=PALETTE_COLORS):
    """Build ONE shared flat palette across all poses of a fighter form (zero color flicker!)."""
    with tempfile.NamedTemporaryFile(suffix='.png', delete=False) as tf:
        combo_path = tf.name
    try:
        subprocess.check_call(['convert', *frame_paths, '+append', '-alpha', 'off', combo_path])
        # Build flat quantized palette from non-magenta / opaque pixels only!
        subprocess.check_call([
            'convert', *frame_paths, '+append',
            '-background', 'none',
            '-alpha', 'background',
            '+dither',
            '-colors', str(colors),
            '-unique-colors',
            palette_path,
        ])
    finally:
        if os.path.exists(combo_path):
            os.unlink(combo_path)


def remap_to_palette(src_png, palette_path, dst_png):
    """Snap every opaque pixel to the nearest color in the shared form palette (+ no alpha blur)."""
    subprocess.check_call([
        'convert', src_png,
        '+dither',
        '-remap', palette_path,
        '-channel', 'A', '-threshold', '50%', '+channel',
        '-strip', dst_png,
    ])


def snap_into_cell(src_png, out_png, head_crop_y, head_crop_h):
    """Place sprite into fixed 128x96 cell with bottom-most opaque boot pinned to ANCHOR_Y."""
    w, h, data = read_rgba(src_png)

    # Measure torso weighted center-of-mass (20%..85% height) so wide punches/swords don't yank body!
    min_x, max_x = w, -1
    min_y, max_y = h, -1
    com_sum, com_cnt = 0.0, 0
    y0, y1 = int(h * 0.2), max(int(h * 0.2) + 1, int(h * 0.85))
    for y in range(h):
        for x in range(w):
            a = data[(y * w + x) * 4 + 3]
            if a > 127:
                if x < min_x: min_x = x
                if x > max_x: max_x = x
                if y < min_y: min_y = y
                if y > max_y: max_y = y
                if y0 <= y < y1:
                    com_sum += x
                    com_cnt += 1

    if max_y < 0:
        raise RuntimeError(f'Empty sprite: {src_png}')

    torso_cx = int(round(com_sum / com_cnt)) if com_cnt else (min_x + max_x) // 2
    ox = ANCHOR_X - torso_cx
    oy = ANCHOR_Y - max_y

    # Clamp inside cell borders with 2px breathing margin
    if min_x + ox < 2:
        ox = 2 - min_x
    if max_x + ox > CELL_W - 3:
        ox = (CELL_W - 3) - max_x
    if min_y + oy < 2:
        oy = 2 - min_y
    if max_y + oy > CELL_H - 1:
        oy = (CELL_H - 1) - max_y

    cell = bytearray(CELL_W * CELL_H * 4)
    for y in range(h):
        dy = y + oy
        if dy < 0 or dy >= CELL_H:
            continue
        for x in range(w):
            dx = x + ox
            if dx < 0 or dx >= CELL_W:
                continue
            si = (y * w + x) * 4
            if data[si + 3] > 127:
                di = (dy * CELL_W + dx) * 4
                cell[di:di + 4] = data[si:si + 4]
                cell[di + 3] = 255

    # Compute exact portrait crop box inside the 128x96 cell
    crop_h = max(24, int(round(h * head_crop_h)))
    crop_y = max(0, min(CELL_H - crop_h, oy + int(round(h * head_crop_y))))
    crop_w = min(CELL_W, crop_h)
    # Center portrait square on actual top-head opaque pixels for crisp portraits!
    head_sum, head_cnt = 0.0, 0
    for y in range(crop_y, min(CELL_H, crop_y + crop_h)):
        for x in range(CELL_W):
            if cell[(y * CELL_W + x) * 4 + 3] > 127:
                head_sum += x
                head_cnt += 1
    head_cx = int(round(head_sum / head_cnt)) if head_cnt else ANCHOR_X
    crop_x = max(0, min(CELL_W - crop_w, head_cx - crop_w // 2))

    write_rgba(out_png, CELL_W, CELL_H, cell)
    return {
        'contentW': max_x - min_x + 1,
        'contentH': max_y - min_y + 1,
        'headCrop': [crop_x, crop_y, crop_w, crop_h],
    }


def main():
    os.makedirs(OUT_DIR, exist_ok=True)
    meta = parse_hd_meta()
    atlas = {
        'cellW': CELL_W,
        'cellH': CELL_H,
        'anchorX': ANCHOR_X,
        'anchorY': ANCHOR_Y,
        'paletteColors': PALETTE_COLORS,
        'fighters': {},
    }

    total_frames = 0
    with tempfile.TemporaryDirectory(prefix='pack_sprites_') as tmp:
        for fid in FIGHTERS:
            base_raw = []
            trans_raw = []
            slot_entries = []

            for slot, suffix, is_trans in POSE_SLOTS:
                src = os.path.join(SPRITE_DIR, f'{fid}{suffix}.png')
                if not os.path.exists(src):
                    continue
                m = meta.get((fid, slot))
                if not m:
                    continue
                raw_out = os.path.join(tmp, f'{fid}_{slot}_ds.png')
                downscale_frame(src, m['worldHeight'], raw_out)
                slot_entries.append((slot, is_trans, raw_out, m))
                if is_trans:
                    trans_raw.append(raw_out)
                else:
                    base_raw.append(raw_out)

            # Build ONE shared flat palette per fighter form (zero frame-to-frame color flicker!)
            base_pal = os.path.join(tmp, f'{fid}_base_pal.png')
            trans_pal = os.path.join(tmp, f'{fid}_trans_pal.png')
            if base_raw:
                quantize_group_palette(base_raw, base_pal, PALETTE_COLORS)
            if trans_raw:
                quantize_group_palette(trans_raw, trans_pal, PALETTE_COLORS)

            cell_paths = []
            frames_meta = {}
            for idx, (slot, is_trans, raw_out, m) in enumerate(slot_entries):
                pal = trans_pal if is_trans else base_pal
                q_out = os.path.join(tmp, f'{fid}_{slot}_q.png')
                cell_out = os.path.join(tmp, f'{fid}_{slot}_cell.png')
                remap_to_palette(raw_out, pal, q_out)
                info = snap_into_cell(q_out, cell_out, m['headCropY'], m['headCropH'])
                cell_paths.append(cell_out)
                frames_meta[slot] = {
                    'x': idx * CELL_W,
                    'y': 0,
                    'w': CELL_W,
                    'h': CELL_H,
                    'worldHeight': m['worldHeight'],
                    'contentW': info['contentW'],
                    'contentH': info['contentH'],
                    'headCrop': info['headCrop'],
                }
                total_frames += 1

            sheet_path = os.path.join(OUT_DIR, f'{fid}.png')
            subprocess.check_call([
                'convert', *cell_paths,
                '+append',
                '-define', 'png:compression-level=9',
                '-strip',
                sheet_path,
            ])
            ncolors = subprocess.check_output(['identify', '-format', '%k', sheet_path]).decode().strip()
            sz = os.path.getsize(sheet_path)
            print(f'  {fid:8s}: {len(cell_paths):2d} frames -> {sheet_path} ({len(cell_paths)*CELL_W}x{CELL_H}, {ncolors:>2s} colors, {sz//1024:>2d} KB)')
            atlas['fighters'][fid] = {
                'sheet': f'/sprites/sheets/{fid}.png',
                'frames': frames_meta,
            }

    atlas_path = os.path.join(OUT_DIR, 'atlas.json')
    with open(atlas_path, 'w', encoding='utf-8') as fp:
        json.dump(atlas, fp, indent=2)
    print(f'Packed {total_frames} frames into {len(FIGHTERS)} sheets -> {atlas_path}')


if __name__ == '__main__':
    main()
