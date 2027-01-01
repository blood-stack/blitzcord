# blitzcord brand guide

Direction 1, decided 2027-01-01: **the red heart replaces the violet bolt
everywhere.** The old violet tile (`#7280ff` → `#4854e8`) is retired from every
surface. Nothing in the repo should still draw it.

The mark is [`assets/logo.png`](../assets/logo.png): a glossy red heart with a lightning
bolt cut into its lower tip, large anime eyes, cheek blush and one fang. All
assets below are that one image on the palette in
[`brand/palette.json`](../brand/palette.json). Never redraw the face; recolor and
re-composition only.

## Palette

| Token | Hex | Use |
|---|---|---|
| Canvas | `#000000` | mark backgrounds |
| Heart primary | `#fe3957` | the mark, wordmark dot, every accent |
| Heart mid | `#e91d3e` | left lobe |
| Heart deep | `#b9112a` | lower body, bolt cut |
| Heart shade | `#7a0414` | bolt underside |
| Blood | `#73030f` | deepest bolt edge |
| Blush | `#f38b87` | cheek glow, version chip, labels |
| White | `#ffffff` | eye highlight and glint only |
| Ink | `#100000` | brows, lashes, mouth |
| Card | `#080203` | social card and banner ground |
| Line | `rgba(255, 120, 140, 0.22)` | outlines and rules |
| Chip | `rgba(40, 8, 14, 0.82)` | pill backgrounds |
| Glow | `rgba(254, 57, 87, 0.32)` | the bloom behind the mark |
| Bloom | `rgba(243, 139, 135, 0.14)` | second, wider bloom |
| Bright text | `#fff6f7` | wordmark on ink |
| Pitch | `#ffe2e5` | headline copy |
| Strong | `#ff8fa2` | emphasised phrase |
| Muted | `#f6b8bb` | kicker and labels |
| Dim | `#d99a9c` | footer |

Two hues on screen at once: the red family and one neutral. Mint, violet and
lavender are gone.

## Type

| Role | Face | Notes |
|---|---|---|
| Wordmark | Inter ExtraBold (800) | `-0.055em`, the full stop is `#fe3957` |
| Body | Inter 400–600 | card pitch, README prose |
| Label | DejaVu Sans Mono | uppercase, `0.16em`, red-muted |

Both faces are free and come with the system font packages the generators render
against. No web font load is needed for the raster assets.

## Assets

| File | Size | Cap | Use |
|---|---|---|---|
| `assets/brand/avatar-512.png` | 512×512 | 256 KB | Discord bot avatar |
| `assets/brand/server-icon-512.png` | 512×512 | 256 KB | Discord server icon |
| `assets/brand/emoji-256.png` | 256×256 | 64 KB | reaction emoji, transparent corners |
| `assets/brand/icon-48.png` | 48×48 | 64 KB | smallest surviving mark |
| `assets/brand/banner-1280x320.png` | 1280×320 | 256 KB | README strip |
| `assets/brand/wordmark-1200x400.png` | 1200×400 | 256 KB | lockup |
| `assets/social-preview.png` | 1280×640 | 1 MB | GitHub repository card |

## Safe areas

- Discord crops every icon to a circle. Keep the heart inside 92% of the square;
  at 512 px the lobes sit at ~82% of the half-width, so nothing is clipped.
- The bolt tip is the mark's smallest survivor. It must stay visible at 48 px, so
  never crop closer than 4% of the canvas on any side.
- The 48 px icon is the acceptance test: if the heart silhouette, the two eyes,
  and the bolt tip are not all readable, the asset is wrong.
- Emoji is a circle on purpose: its black ground reads as a deliberate chip on
  Discord's light theme instead of a black square.

## Regenerate

```sh
PLAYWRIGHT_FROM=<package.json that resolves playwright> node scripts/brand.mjs
PLAYWRIGHT_FROM=<package.json that resolves playwright> node scripts/social-preview.mjs
```

Each script refuses output at the wrong size or over its byte cap, so a passing
run is the check. `--only avatar` (or any asset name) rebuilds one asset.

## Don't

- Don't add Discord's logo, the word "blitzcord" or any letter inside the mark.
- Don't place the heart on a second mascot or a busy background.
- Don't reintroduce violet, mint or a gradient tile; direction 1 retired them.
- Don't stretch the mark; always `object-fit: contain` on a square ground.
