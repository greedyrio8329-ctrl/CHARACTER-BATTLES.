# PIXEL CLASH 2.5D — Private Anime Battle Arena

A private 2.5D pixel-art anime battle sandbox built with **React, TypeScript, HTML5 Canvas, and Web Audio API**. Packed arcade sprite sheets, pixel-art parallax arenas, crisp integer-snapped VFX, and the hybrid studio SFX engine run completely locally, backed by **36 CC0 recorded combat sound effects** (`public/sfx/` — see `public/sfx/CREDITS.md`) plus per-slot custom `.mp3`/`.wav` upload overrides inside the **SFX Lab**.

## Features
- **True Arcade Pixel-Art Engine (`640×360`)**:
  - **12 Packed Multi-Frame Sprite Sheets (`106` frames, `public/sprites/sheets/`)**: All 12 fighters are locked to uniform **`128×96`** cells with pinned foot baseline (`anchorY=92`), binary alpha, torso-centered X alignment, and shared per-form flat palette quantization (`36` colors, zero dither speckle), sliced from `atlas.json` via `src/engine/hdSprites.ts` (with `56×62` procedural 18-pose fallbacks in `src/engine/sprites.ts`).
  - **5 Pixel-Art Parallax Arenas (`public/arenas/`, `src/engine/arenaRenderer.ts`)**: `704×360` (`40`-color) sky/vista backdrops with `32px` L/R camera-pan bleed, `514×100` (`28–29`-color) nearest-neighbor pre-projected perspective floor trapezoids matching exact `project()` bounds, sculpted pixel masonry/cliff front edges, living atmosphere overlays (clouds, neon beacons, lava embers, twinkling stars), Domain Expansion takeovers, and real arena previews on the select screen.
  - **Crisp Integer-Snapped VFX (`src/engine/pixelVfx.ts`)**: Zero smooth `arc()`, `ellipse()`, or `shadowBlur` calls in arena/battle rendering — run-length-batched Bresenham lines, pixel-stepped shockwave rings, tapered crescent slash waves, 4/8-point anime hit-spark star bursts, multi-band energy orbs, flickering DBZ flame auras, jagged lightning bolts, dust puffs, and pixel craters/slash scars.
  - **Cinematics & Juice**: Dynamic midpoint camera with Ultimate/KO push-ins, hit-stop, radial B&W/inverted Sakuga impact frames, slow-mo finishers, automatic sword/fist clash lockups, beam clashes, skewed diagonal cut-in banners (using atlas `headCrop`), pre-fight **VS "Tale of the Tape"** intro, and post-fight **Verdict** breakdown strip.
- **12 Shonen Legends with Canon Fighting Styles**:
  - **Luffy** stretches a real pixel Gum-Gum rubber arm (black Haki + flaming Red Hawk!), fires Jet Gatling fist blurs, and drops a colossal **Bajrang Gun** from the sky!
  - **Naruto** spawns real multi-entity **Shadow Clones** with *poof!* smoke clouds, charges a spinning **Rasengan**, and hovers with Truth-Seeking Orbs in **Kurama Link**!
  - **Goku & Vegeta** charge glowing ki orbs between cupped hands before roaring pixel beams with traveling shock rings, jagged lightning arcs, and **Instant Transmission** vanishes!
  - **Gojo** passively freezes incoming projectiles mid-air with **Limitless Infinity**, pulls foes inward with **Lapse: Blue**, fuses orbs into a void-erasing **Hollow Purple**, and expands **Unlimited Void**!
  - **Sukuna** rips delayed razor **Dismantle/Cleave** slashes across air & floor and raises the towering **Malevolent Shrine** temple behind the arena!
  - **Saitama** throws walls of **Consecutive Normal Punches**, rips spinning stone blocks upward with **Table Flip**, and **splits the sky clouds in half** with **Serious Punch**!
  - **Tanjiro** trails sinusoidal **Water Breathing / Sun Dragon** ribbons behind every slash!
  - **Levi** swings high on **actual taut ODM grapple cables** with 360° Beyblade spin slashes!
  - **Zoro** performs **Oni Giri** delayed emerald cross-slashes and **Asura** blade halos!
  - **Sasuke** triggers **Amenotejikara** instant position swaps, crackling **Chidori** spears, and a towering purple **Susanoo** spirit silhouette!
  - **Ichigo** blinks with **Shunpo** afterimages and fires crescent **Getsuga Tenshou** waves!
- **Hybrid Real-Sample + Synth Stereo SFX Engine & SFX Lab** (`src/engine/audio.ts`, `public/sfx/`): Preloads 36 CC0 recorded combat/whoosh/sword-clash/gong/war-drum/lightning/boom samples (`CREDITS.md` included), mixes through a dynamics compressor limiter, synthesized stereo arena reverb, per-fighter stereo panning tied to arena `x`, and sound throttling for chaotic 12-fighter Royales. Open **`SFX LAB`** in the top bar to audition every slot or load your own `.mp3`/`.wav` clips live!
- **5 Selectable 2.5D Arenas**: Sky Dojo, World Ring, Shibuya Neon, Magma Crater, and Astral Void.
- **All-in-One Modes**:
  - **1v1 Duel** (1 Round / Best of 3 / Best of 5, Lore vs Fair stats)
  - **Battle Royale** (3–12 fighters simultaneously with optional shrinking ring)
  - **Tournament Bracket** (4 or 8 fighter knockout bracket: Watch Live, Quick-Sim, or Judge Override)
  - **Records & Hall of Legends** (Persistent `localStorage` win/loss/KO/DMG stats + recent clashes)
- **Watch, See & Decide Director Bar**:
  - Pause, speed control (`0.5×`–`4×`), live arena swap, **`BEAM CLASH`** instant forced showdown, mid-fight twists (Meteor Shower, Senzu Orb, Awaken All, Sky Smite, Sudden Death, Heal), Judge Override ("Crown Winner"), and optional **Manual P1 Control** (`WASD` + `J/K/L/Space/U`).
- **Master Volume Slider + Mute/BGM Controls** in the header.

## Asset Pipeline
Raw source art lives outside `public/` so Vite only ships packed arcade assets (`dist/` ~`4.0 MB`):
- **Sprites**: `scripts/sprite_masters/` (`106` raw PNGs) + `scripts/sprite_meta.json` → `public/sprites/sheets/` (`12` sheets + `atlas.json`, `188 KB`).
  ```bash
  python3 scripts/pack_sprites.py
  ```
- **Arenas**: `scripts/arena_masters/` (gitignored local raw source art) → `public/arenas/` (`5` `704×360` skies + `5` `514×100` pre-projected floors, `534 KB`).
  ```bash
  python3 scripts/pack_arenas.py
  ```
Both packers require Python 3 and ImageMagick (`convert`).

## Run Locally
```bash
npm install
npm run dev
```

## Build
```bash
npm run build
```
