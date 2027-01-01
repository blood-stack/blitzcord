# blitzcord PFP: heart + smiley with the blitz feeling — Gemini diagnostic

Paste `01-blitzcord-pfp-prompt.md` into Gemini (Nano Banana image generation) as one message, with files `02`–`04` attached. Ask for text first, images second.

## 1. Question

Which single composition direction should blitzcord's Discord profile picture commit to — a heart that reads as a smiley, a smiley that reads as a heart, or a bolt-heart hybrid — so it stays legible at 128 px and still feels like blitzcord's electric-violet identity?

Deliverable: three numbered candidate directions (one paragraph each, with the shape logic that makes them survive a 128 px downscale), a recommendation naming one, and then one final image-generation prompt for that pick.

## 2. Constraints

- Square 1:1 source, designed for Discord's circular mask and its worst-case display size (128 px). Nothing important inside the outer 8% of the canvas, nothing thinner than ~4% of the width.
- The mark must read at 512 px and still read at 48 px. If a detail dies at 48 px it is decoration, not the mark.
- Two ideas only: the heart and the smiley. Adding a Discord logo, a bot badge, text, letters, or "blitzcord" as a word is out of scope — no text at all.
- Style: flat-to-slightly-shaded vector-like shapes, bold silhouette, no photorealism, no sketch texture, no drop shadows beyond one soft inner glow, no busy background.
- Palette stays inside the project's own tokens (measured below). One accent, one canvas, no rainbow.
- Output must be a new original mark. Do not trace or imitate Discord's own assets or any existing bot avatar.
- No more than one bolt, and it must not become a third competing idea — it lives inside the heart/smiley geometry, not beside it.

## 3. Current setup (measured 2027-01-01 18:00 EST, repo `blood-stack/blitzcord` @ 04b8408, v1.0.0)

| Field | Measured value | Source |
|---|---|---|
| Canvas / background | `#090b14` near-black indigo | `scripts/social-preview.mjs` line 112 |
| Primary violet (icon gradient) | `#7280ff` → `#4854e8` | `scripts/social-preview.mjs` lines 85–86 |
| Accent lavender | `#7d8aff` / `#8d99ff` | lines 161, 170 |
| Mark ink (bolt on violet) | `#f4f6ff` / `#f5f6ff` | line 90, 159 |
| Secondary mint | `#74efc3` | line 196 |
| Muted text | `#b8c0ee` / `#8f99c8` | lines 141, 207 |
| Existing icon shape | violet rounded square, white bolt glyph, path `M36 8 17 35h12l-3 21 21-29H35l1-19Z` | `scripts/social-preview.mjs` line 90 |
| Wordmark dot | `#7d8aff` full stop after lowercase "blitzcord." | line 161 |
| Type in brand | Inter for the wordmark, mono for labels | lines 114, 137 |
| Product | Discord bot in pure Blood: voice-note transcription, reminders, slash commands, one-file bot | `README.md` |
| Product surface | none visible; the bot has no UI beyond chat replies | `README.md` |

Known gap: the repo has no avatar asset at all — only the 1280×640 social card, whose bolt-in-a-rounded-square is the only existing mark. "Blitz feeling" is therefore inferred from the bolt, the violet electric palette, and the one-file/fast-command pitch, not from an existing character or mascot.

## 4. Files to attach for context

Attachment set: `/tmp/web-handoff-blitzcord-pfp-STgBPg`

| File | What it shows | Why it matters |
|---|---|---|
| `01-blitzcord-pfp-prompt.md` | this prompt | the thing to paste |
| `02-blitzcord-social-preview.png` | the only existing brand surface: wordmark, bolt, palette, mono labels | the palette and bolt geometry are literal measured tokens |
| `03-blitzcord-social-preview.mjs` | the card generator: full SVG bolt path, gradient stops, every hex | exact shape and color values instead of eyeballed ones |
| `04-blitzcord-README.md` | what the bot is and does | tells you what "blitz" energy should mean (fast, minimal, local, no cloud) |

Verify current Discord avatar upload limits, file types, and required dimensions on the web yourself, citing the URL and the date read. Do not fill gaps from memory; mark anything you could not confirm as unverified.

## 5. What to calculate

1. **Legibility at 128 px and 48 px** — for each candidate direction, state what the silhouette reduces to once the interior detail disappears, and which two shapes must carry identity alone.
2. **Silhouette uniqueness** — could a viewer mistake it for a generic "cute bot" or a generic heart emoji at 32 px? Name the one distinguishing move per direction.
3. **Palette load** — how many distinct hues are on screen at once, and whether the violet→indigo gradient still reads against Discord's dark and light themes.
4. **Circle-mask safety** — whether the shape survives Discord's circular crop with the heart's lobes and the smiley's eyes intact; specify the inner safe area as a percentage.
5. **Blitz signal strength** — rate each direction 1–5 on "electric / speed" vs "cute / friendly" and say which one is too far toward either end.

## 6. Ask

1. Return exactly three numbered candidate directions. For each: one paragraph of shape logic, the silhouette it reduces to at 48 px, and the hex set it uses from the measured palette.
2. Recommend one, with the single strongest reason and the tradeoff you accept.
3. Then write one final image-generation prompt for the pick: square, flat vector, exact hex values, safe-area instruction, and an explicit "no text, no Discord logo, no mascot" instruction. Keep it under 200 words so it does not get diluted.
4. List the three most likely ways the generated image fails the 128 px test, and the one retry prompt line that fixes each.
5. State the checks you could not verify and cite a URL plus date for every Discord-specific claim.

## 7. Falsifier

Which single hex value or single silhouette rule, if wrong, would make the recommendation invalid — and how would I measure that in the rendered result?

## Reuse boundaries

Append a new dated snapshot section if the palette or existing-symbol changes. If the decision itself changes (for example the ask moves from a PFP to a server icon set), start a new doc rather than extending this one.
