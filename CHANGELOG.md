# Changelog

## Unreleased

- Add the `jobs` cog to the bot: `/jobs` (`/j`), `/job-show` (`/js`), `/job-deliver` (`/jd`) and
  `/job-capture` (`/jc`) answer privately from a program named in `cogs.jobs`, and a message with a
  link in a listed channel is passed on to it as a `note`.
- The bot hands the jobs cog its token for `/job-deliver` only; every other action runs without it,
  and nothing prints the token.
- Document `cogs.jobs` and Protocol v1 in the README, so you can write your own program.

## 1.0.0 — 2027-01-01

blitzcord 1.0 ships with automatic voice-note transcription. Its headline feature is one that a
Discord bot in pure Blood could not offer before cogs: a voice note posted in any channel the bot can
read is downloaded, read offline by the local `hex` CLI, and answered with its text in seconds.

- Automatic transcription: post a voice note, get `🎙 <text>` as a reply, usually within 10 seconds.
- `/transcribe` (`/t`) transcribes by message link or message ID, and `/cogs` lists each cog and its state.
- No cloud service, no API key, no ffmpeg and no Python: `hex` runs on this machine.
- Transcripts are kept by attachment ID so a note is never posted twice; the audio is deleted after
  it is read, and private audio stays in the gitignored `voice-cache/`.
- Any `audio/*` attachment counts, not only Discord's own voice notes, including forwarded notes.
- Watched channels, a forwarding channel, and model, language, size and timeout settings per cog.
- Runs as a systemd user unit; reminders, short command names, `/ping` and mention replies keep working.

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
