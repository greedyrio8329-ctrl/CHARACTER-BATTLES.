# PIXEL CLASH 2.5D — Private Anime Battle Arena

A private 2.5D pixel-art anime battle sandbox built with **React, TypeScript, HTML5 Canvas, and Web Audio API**. Sprites, 2.5D arenas, anime VFX, and the hybrid studio SFX engine run completely locally, backed by **36 CC0 recorded combat sound effects** (`public/sfx/` — see `public/sfx/CREDITS.md`) plus per-slot custom `.mp3`/`.wav` upload overrides inside the **SFX Lab**.

## Features
- **Sakuga HD-2D Pixel Art Engine (`640×360`)**: Crisp integer-scaled canvas (`image-rendering: pixelated`), **sculpted `56×62` anime pixel fighters** across **18 poses** (including `charge`, `air_dash`, `uppercut`, `guard`, and `victory`) with baked smear arcs, rim lighting, and squash-and-stretch physics, **dynamic cinematic camera** (auto midpoint zoom, dramatic Ultimate/KO push-ins, parallax sky/mountain/city shifting, foreground parallax framing & vignette), **hand-inked radial black-and-white / inverted anime impact frames**, **slow-motion finisher ramps**, automatic sword/fist clash lockups, additive glow beams & dynamic ground light pools, 3D-bouncing debris chunks, perspective shockwave ellipses, persistent craters/slash scars, pre-fight **VS "Tale of the Tape"** intro splash, post-fight **Verdict** breakdown strip, and skewed diagonal anime cut-in banners.
- **12 Shonen Legends with Canon Fighting Styles**:
  - **Luffy** stretches a real curved Gum-Gum rubber arm (black Haki + flaming Red Hawk!), fires Jet Gatling fist blurs, and drops a colossal **Bajrang Gun** from the sky!
  - **Naruto** spawns real multi-entity **Shadow Clones** with *poof!* smoke clouds, charges a spinning **Rasengan**, and hovers with Truth-Seeking Orbs in **Kurama Link**!
  - **Goku & Vegeta** charge glowing ki orbs between cupped hands before roaring beams with traveling shock rings, DBZ gold lightning arcs, and **Instant Transmission** vanishes!
  - **Gojo** passively freezes incoming projectiles mid-air with **Limitless Infinity**, pulls foes inward with **Lapse: Blue**, fuses orbs into a void-erasing **Hollow Purple**, and expands **Unlimited Void**!
  - **Sukuna** rips delayed razor **Dismantle/Cleave** slashes across air & floor and raises the towering **Malevolent Shrine** temple behind the arena!
  - **Saitama** throws walls of **Consecutive Normal Punches**, rips spinning stone blocks upward with **Table Flip**, and **splits the sky clouds in half** with **Serious Punch**!
  - **Tanjiro** trails sinusoidal **Water Breathing / Sun Dragon** ribbons behind every slash!
  - **Levi** swings high on **actual taut ODM grapple cables** with 360° Beyblade spin slashes!
  - **Zoro** performs **Oni Giri** delayed emerald cross-slashes and **Asura** blade halos!
  - **Sasuke** triggers **Amenotejikara** instant position swaps, crackling **Chidori** spears, and a towering purple **Susanoo** spirit silhouette!
  - **Ichigo** blinks with **Shunpo** afterimages and fires crescent **Getsuga Tenshou** waves!
- **Hybrid Real-Sample + Synth Stereo SFX Engine & SFX Lab** (`src/engine/audio.ts`, `public/sfx/`): Preloads 36 CC0 recorded combat/whoosh/sword-clash/gong/war-drum/lightning/boom samples (`CREDITS.md` included), mixes through a dynamics compressor limiter, synthesized stereo arena reverb, per-fighter stereo panning tied to arena `x`, and sound throttling for chaotic 12-fighter Royales. Includes bespoke sword clash, arrow, rubber snap, ODM zip, Chidori, clone poof, beam roar, Serious Punch boom, and taiko war-drum BGM. Open **`SFX LAB`** in the top bar to audition every slot or load your own `.mp3`/`.wav` clips live!
- **5 Selectable 2.5D Arenas**: Sky Dojo, World Ring, Shibuya Neon, Magma Crater, and Astral Void.
- **All-in-One Modes**:
  - **1v1 Duel** (1 Round / Best of 3 / Best of 5, Lore vs Fair stats)
  - **Battle Royale** (3–12 fighters simultaneously with optional shrinking ring)
  - **Tournament Bracket** (4 or 8 fighter knockout bracket: Watch Live, Quick-Sim, or Judge Override)
  - **Records & Hall of Legends** (Persistent `localStorage` win/loss/KO/DMG stats + recent clashes)
- **Watch, See & Decide Director Bar**:
  - Pause, speed control (`0.5×`–`4×`), live arena swap, **`BEAM CLASH`** instant forced showdown, mid-fight twists (Meteor Shower, Senzu Orb, Awaken All, Sky Smite, Sudden Death, Heal), Judge Override ("Crown Winner"), and optional **Manual P1 Control** (`WASD` + `J/K/L/Space/U`).
- **Master Volume Slider + Mute/BGM Controls** in the header.

## Run Locally
```bash
npm install
npm run dev
```

## Build
```bash
npm run build
```
