# blitzcord brand system: heart mark, palette and asset set — Gemini diagnostic

Paste `01-blitzcord-brand-prompt.md` into Gemini (Nano Banana image generation) as one message, with files `02`–`05` attached. Ask for text first, images second.

## 1. Question

Which single brand direction should blitzcord commit to around the attached heart mark — the red heart replaces the violet bolt everywhere, the heart stays a mascot beside the violet UI identity, or the heart geometry is recolored violet — and therefore which one asset set do we generate first?

Deliverable: three numbered directions with the asset set each implies, a recommendation naming one, then one image-generation prompt per asset in the recommended set.

## 2. Constraints

- The attached mark is the anchor. Its geometry (lobed heart, bolt-cut bottom tip, large glossy eyes, blush, one fang) must not change. Recolor, re-composition and background work is allowed. Redrawing the face is out of scope.
- The mark must read at 48 px. Anything that dies at 48 px is decoration, not brand.
- Square masters are 1:1, exported at 512 px (avatar/server icon) and 1280×640 (social card/banner). Discord crops icons to a circle: nothing important inside the outer 8%, no stroke thinner than ~4% of the width.
- Palette comes from the image, not from taste. Measured values below. At most two hues on screen at once: red family plus one neutral.
- Translated remap: the existing violet tokens (`#7280ff`, `#4854e8`, `#7d8aff`) are retired only if direction 1 is chosen. A direction that keeps violet must justify two accent hues against Discord's dark and light themes.
- No text, no Discord logo, no letters or "blitzcord" as a word inside the mark itself. The wordmark lockup is a separate asset.
- Output must be new original artwork. Do not trace or imitate Discord assets or any existing bot avatar.
- Every asset must open as PNG with transparency where it is a mark, and stay under 256 KB for the emoji/sticker variant.

## 3. Current setup (measured 2027-01-01 18:42 EST, repo `blood-stack/blitzcord` @ 8037d0b, v1.0.0)

Measured from `assets/logo.png` (1556×1556 RGBA) by pixel sampling, not eyeballed:

| Token | Hex | Where it appears |
|---|---|---|
| Canvas | `#000000` pure black | every corner; no gradient in backing |
| Heart primary | `#fe3957` | upper body and rim |
| Heart mid | `#e91d3e` | left lobe |
| Heart deep / shade | `#b9112a` `#7a0414` | lower body and bolt-cut wedge |
| Blood shadow | `#73030f` | bolt underside |
| Blush / glow | `#f38b87` | cheek glow and outer bloom |
| Eye white and sparkle | `#ffffff` | sclera highlight and star glint |
| Ink | `#100000`-ish near black | brows, lashes, fang mouth |

Existing product identity (will be contradicted if direction 1 wins):

| Field | Measured value | Source |
|---|---|---|
| Background | `#090b14` near-black indigo | `scripts/social-preview.mjs` lines 112, 103 |
| Primary violet | `#7280ff` → `#4854e8` | lines 85–86 |
| Accent lavender | `#7d8aff`, `#8d99ff` | lines 161, 170 |
| Mark ink | `#f4f6ff`, `#f5f6ff` | lines 90, 159 |
| Secondary mint | `#74efc3` | line 196 |
| Muted text | `#b8c0ee`, `#cfd5f8` | lines 141, 188 |
| Existing mark | violet rounded square + white bolt, path `M36 8 17 35h12l-3 21 21-29H35l1-19Z` | line 90 |
| Wordmark | "blitzcord." Inter 800, dot `#7d8aff` | lines 160–162 |
| Product | Discord bot in pure Blood: voice-note transcription, reminders, short slash commands, one-file bot | `README.md` |

Asset inventory (what exists vs what is missing):

| Asset | Size | Purpose | State |
|---|---|---|---|
| Avatar / PFP | 512×512 master | Discord bot profile | missing |
| Server icon | 512×512 | Discord guild icon | missing |
| Emoji / sticker | 256×256, ≤256 KB | `:blitzheart:` reactions | missing |
| Social card | 1280×640 | GitHub repo preview | exists, violet bolt only |
| README hero banner | 1280×320 | top-of-README strip | missing |
| Wordmark lockup | 1200×400 | mark + "blitzcord." | missing |
| 48 px platonic icon | 48×48 | docs/favicon surface | missing |
| Palette tokens | `brand/palette.json` | one source of hex truth | missing |

Known gap: no mascot exists beyond this single still image, so any direction has to work from geometry alone — no second pose, no expression sheet, no established voice for the face.

## 4. Files to attach for context

Attachment set: `/tmp/web-handoff-blitzcord-brand-yQFswz`

| File | What it shows | Why it matters |
|---|---|---|
| `01-blitzcord-brand-prompt.md` | this prompt | the thing to paste |
| `02-blitzcord-logo.png` | the anchor mark at 1556×1556 RGBA | exact shapes and every color above |
| `03-blitzcord-social-preview.png` | the current 1280×640 violet card | the identity the new mark either replaces or joins |
| `04-blitzcord-social-preview.mjs` | the card generator with full SVG bolt, gradient stops, every hex | the literal code that has to change if direction 1 or 3 wins |
| `05-blitzcord-README.md` | what the bot is and does | tells you whether "electric/fast" or "cute/friendly" is the honest read |

Verify current Discord avatar, guild-icon and emoji upload limits, file types and dimensions on the web yourself, citing the URL and the date read. Do not fill gaps from memory; mark anything you could not confirm as unverified.

## 5. What to calculate

1. **48 px survival** — for the mark and each candidate palette, state which two shapes carry identity when the eyes, blush and fang vanish, and whether the bolt-cut tip still reads on a pure-black canvas.
2. **Contrast against Discord themes** — measured ratio of `#fe3957` on `#000000`, on Discord dark `#313338` and on light `#ffffff`. Name the one pairing that fails.
3. **Two-hue load** — how many distinct hues each direction puts on screen at once, and whether red plus violet reads as a mistake rather than a system.
4. **Asset coherence** — whether the same still image can serve avatar, icon, emoji and card without a second pose, and where it visibly breaks (state the crop and the % of the face lost).
5. **Blitz signal** — rate each direction 1–5 on "electric/speed" vs "cute/friendly" and say which one loses the bot's one-file, fast-command pitch.

## 6. Ask

1. Return exactly three numbered directions. For each: one paragraph of shape logic, the asset set it implies, the two hexes it adds or retires, and the 48 px silhouette.
2. Recommend one with the single strongest reason and the tradeoff you accept.
3. Then write one image-generation prompt per asset in that set (avatar, server icon, emoji, social card background, README banner, wordmark lockup), each under 150 words, square where square, exact hex values, safe-area lines, "no text" where text is out of scope, and a reference to the attached mark as the shape source.
4. Give the exact recolor instruction that turns the existing violet card generator red if direction 1 wins: which hex replaces which, in order.
5. List the three most likely ways the generated assets fail (crop, contrast, detail loss) and the one retry prompt line that fixes each.
6. State the checks you could not verify and cite a URL plus date for every Discord-specific claim.

## 7. Falsifier

Which single measured number — one contrast ratio or one 48 px silhouette rule — if wrong would invalidate the recommendation, and how would I measure it in the exported PNG?

## Reuse boundaries

Decision taken 2027-01-01: **direction 1, the red heart replaces the violet bolt
everywhere.** The asset set now lives in `assets/brand/` and is generated by
`scripts/brand.mjs` from `brand/palette.json`; `scripts/social-preview.mjs` draws
the card in the same red palette. Use this doc only for a future identity change,
not for asset regeneration.

Append a new dated snapshot section if the palette or the anchor mark changes. If the decision changes from "which identity" to "produce a specific asset", start a new doc rather than extending this one.
