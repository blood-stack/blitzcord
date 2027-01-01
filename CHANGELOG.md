# Changelog

## 0.2.0 — 2027-01-01

- Add cogs: feature folders under `cogs/`, built into the bot and switched on or off in `config.json`.
- Transcribe Discord voice notes automatically with the local `hex` CLI: no cloud service, no API key, no ffmpeg and no Python.
- Add `/transcribe` (`/t`) to transcribe a voice note by link or message ID, and `/cogs` to list each cog and whether it is on.
- Keep transcripts by attachment ID so a note is never posted twice. Delete the audio after transcription and keep private audio in the gitignored `voice-cache/`.
- Add `scripts/run.sh voice DIR` to transcribe a folder of `.ogg` files without Discord or a token.
- Support watched channels, a forwarding channel, and optional model, language, size and timeout settings per cog.
- Keep short command names, persistent reminders, `/ping` and mention replies working alongside cogs.

## 0.1.0 — 2026-12-27

First release of blitzcord, a Discord bot in pure Blood.

- Add typed slash commands with short names and aliases. Duplicate names fail at compile time.
- Add `/remind` (`/r`) with reminders stored in `reminders.json` across restarts and retried every 15 seconds when a send fails.
- Add built-in `/ping` (`/p`), mention replies, and no privileged intents.
- Add `scripts/setup.sh` and `scripts/run.sh` for the token, invite link, login check, offline `try`, and running the bot.
