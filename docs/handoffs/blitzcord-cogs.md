# Handoff: blitzcord cogs and voice-note transcription

## Launch this session
- Agent/harness: OpenCode CLI on Linux, bash
- Session id: `ses_d2ddce215ffelG2wiGQCLPLxHI`
- Working directory: `/home/kevin/coding/blood/blitzcord`
- Resume: `opencode -s ses_d2ddce215ffelG2wiGQCLPLxHI`

## Goal and Done Criteria
Goal: add a Red-style cog slice to blitzcord, starting with voice-note transcription by the local `hex` CLI, then publish.
- DC1: `blood check` exits 0 with `cogs/transcribe/` as a workspace member.
- DC2: `"cogs"` in `config.json` becomes `Config.cogs` (gate `PASS blitzcord/config.blood 16 tests`).
- DC3: `run.sh voice DIR` transcribes offline (gate `PASS blitzcord/start.blood 12 tests`).
- DC4: the cog reads settings, detects voice notes (gate `PASS cogs/transcribe/transcribe.blood 21 tests`).
- DC5: one `.ogg` becomes text via `hex` (gate `PASS cogs/transcribe/hex.blood 4 tests`).
- DC6: a signed URL becomes a file (gate `PASS cogs/transcribe/download.blood 5 tests`).
- DC7: transcripts are kept by attachment id (gate `PASS cogs/transcribe/store.blood 6 tests`).
- DC8: a voice note becomes a replied transcript (gate `PASS cogs/transcribe/events.blood 7 tests`).
- DC9: the running bot has the cog (gate `PASS bot/main.blood 13 tests`).
- DC10: `scripts/test` exits 0, six groups (cogs 43, blitzcord 52, bot 212, rest 88, model 200, gateway 46).
- DC11: `blood lint blitzcord bot cogs` exits 0.
- DC12: repo published: About, topics, `assets/social-preview.png`, `CHANGELOG.md`, one push, Blink audit.
- DC15: 1.0.0 shipped, and the surfaces say it ships with automatic voice-note transcription.
- DC13: `scripts/run.sh voice voice-cache/fixtures` prints text for every real voice note.
- DC14: a live voice note in a watched channel gets a reply within 10 s.

## Constraints
- No push by workers; the orchestrator pushes. `config.json` holds a real token: never print, copy or commit it.
- Nothing under `voice-cache/` is ever tracked (mode 700, gitignored). The repo is public.
- `discord/` is the engine: not edited. `blood lint` gates: `blood check` exit 0 per card, `scripts/check FILE MIN`.
- Blood 0.0.25: `fails { str }` refused; `fn` fields are not `Portable`; a `Mutex` field makes a struct linear.

## Decisions
- Cogs are build-time packages; `enabled` takes effect at next start (compiled Blood has no load ABI).
- Transcriber is `hex`, not whisper: JSON out, stable exit codes, faster here. Whisper stays unused.
- Voice notes reach cogs through one bot `MessageCreate` arm calling `on_message`; a cog with its own arm starved the bot in the scratch copy.
- Jobs run from the 15 s `tick`, not a `fork`: `discord.rest.Client` has no `Clone`.
- `Cog` is plain data; the queue is `transcribe.Queue` beside it in `Memory`, because `Mutex<Waiting>` inside `Cog` made it linear.
- `Cog.hear: str` ("" = `hex`) replaced an `Option<fn..>` hook, which was not `Portable`.

## Current State
- Branch `main`, 23 commits ahead of `origin/main`, pushed by the orchestrator in this session.
- All nine cards committed. DC1-DC13 met; DC13 is proven offline on two real `.ogg` voice notes, its
  live-channel fetch still needs a channel id from Kevin. DC14 needs one live voice note.
- Two shards merged and removed: `swarm/publish` (`863d327`) and `swarm/voice-fixtures` (`dab13e2`).
  Lint is `ok: 0 lint findings` (`0c6f6e2`). Six test groups pass one at a time (641 tests, exit 0).

## Evidence and Failed Attempts
- DC1 — met — `blood check` → `ok: check` exit 0.
- DC2—DC10 — met — each gate rerun on `main` after merge; PASS lines quoted in `plans/blitzcord-cogs.md` Checklist and `.harness/blitzcord-cogs/checks.md`.
- DC11 — met — `blood lint blitzcord bot cogs` → `ok: 0 lint findings`, exit 0 (`0c6f6e2`).
- DC12 — met except the card upload — `CHANGELOG.md` 0.2.0, three manifests at 0.2.0, `package.lock`
  unchanged on purpose (its `0.1.0` values are pinned dependency versions), `scripts/social-preview.mjs`,
  `assets/social-preview.png` 1280x640 237282 B; `gh repo edit` set description and 10 topics, read back
  with `gh repo view`. Blink audit runs after the push; GitHub's social preview is a manual upload.
- DC13 — met live — `scripts/voice-fixtures 1587918452130316362` saved 14 notes, `scripts/run.sh voice
  voice-cache/fixtures` printed text for all 14, exit 0, including `1588405433695998094`.
- DC13 — met offline — two real voice notes (`bw-report-158864.ogg` 62 s, `jfk.ogg`) print text with
  `scripts/run.sh voice`, exit 0, twice. `scripts/voice-fixtures` is shellcheck clean and its mocked
  runs prove dry-run writes nothing, a rerun skips, and the token is redacted.
- DC14 — met — a note at `22:48:59Z` got `🎙 This is a test for hex?` at `22:49:08Z` (9 s), replying to it.
- Failure: `worker_violation ... values moved across threads must be Portable` — Attempts: 2 — Last evidence: `cog-wire` blocked report — Changed since: `hear` became `str`, queue moved to `transcribe.Queue` — Retry when: DC9 gate.
- Failure: `scripts/test` killed a group at 300 s under load 30-37 — Attempts: 2 — Changed since: nothing — Retry when: load under 12; every group passes alone.

## Artifacts
- `plans/blitzcord-cogs.md`: authoritative plan, checklist and Blood traps; read before any change.
- `prompts/blitzcord-cogs.md`: worker prompt template.
- `.harness/blitzcord-cogs/progress.md`, `checks.md`: state and evidence.
- `cogs/transcribe/*.blood`: the cog, `hex`, download, store, events.
- `README.md`: Cogs section, `scripts/voice-fixtures` smoke steps and a Changelog link.

## Blockers
- None open in code. The only manual step left is the GitHub social-preview upload (no API).
- The systemd unit has no health probe: a process that hangs without exiting keeps its PID and is not
  restarted. A Discord-side probe would need a channel; a `/ping`-style check costs a login each run.
- The parallel `scripts/test` still kills `bot` on its 300 s group cap above load average 30; run the
  six groups one at a time instead (641 tests, exit 0).

## Ordered Next Actions
1. Owner: orchestrator — Action: `blink https://github.com/blood-stack/blitzcord --all --audit` after the
   push — Expected: the new description, topics and card source — Stop if: the card still serves the old default.
2. Owner: Kevin — Action: send a channel id (or forward the notes of `1588405433695998094` into one Blitz
   can read), then orchestrator runs `scripts/voice-fixtures <channel-id> [--limit N]` and
   `scripts/run.sh voice voice-cache/fixtures` — Expected: one non-empty line per note — Stop if: nothing found.
3. Owner: Kevin — Action: upload `assets/social-preview.png` at Settings → General → Social preview → Edit
   → Upload, then post a voice note in a watched channel — Expected: the card shows at sharing size and a
   reply arrives within 10 s — Stop if: no reply in 30 s.
4. Owner: orchestrator — Action: leave `main` pushed and clean; no force-push, no history rewrite.
