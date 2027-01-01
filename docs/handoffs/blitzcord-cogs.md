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
- DC12: repo published: About, topics, `assets/social-preview.png`, `CHANGELOG.md` `0.2.0`, one push, Blink audit.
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
- Branch `main`, 16 commits ahead of `origin/main`, not pushed. Tree clean except `plans/blitzcord-cogs.md` (checklist update, mine).
- All nine cards committed; seven gates and `scripts/test` rerun green by the orchestrator at `3077010`.
- Lint cleanup worker (ses_d2cd44b91ffe2yXI4KffGplMNE) in flight for DC11; publish (DC12) not started.

## Evidence and Failed Attempts
- DC1 — met — `blood check` → `ok: check` exit 0.
- DC2—DC10 — met — each gate rerun on `main` after merge; PASS lines quoted in `plans/blitzcord-cogs.md` Checklist and `.harness/blitzcord-cogs/checks.md`.
- DC11 — open — `blood lint blitzcord bot cogs` → exit 1, 72 advice + 10 warning (`silent_catch`, `unused_local`, `unmarked_copy`, `unused_needs`, `needless_clone`) — worker owns the fix.
- DC12 — open — `blink --all --audit` → GitHub default card 1200x600, default description, no About/topics/CHANGELOG/assets.
- DC13, DC14 — unknown — never run; DC13 needs the message link for `1588405433695998094`.
- Failure: `worker_violation ... values moved across threads must be Portable` — Attempts: 2 — Last evidence: `cog-wire` blocked report — Changed since: `hear` became `str`, queue moved to `transcribe.Queue` — Retry when: DC9 gate.
- Failure: `scripts/test` killed a group at 300 s under load 30-37 — Attempts: 2 — Changed since: nothing — Retry when: load under 12; every group passes alone.

## Artifacts
- `plans/blitzcord-cogs.md`: authoritative plan, checklist and Blood traps; read before any change.
- `prompts/blitzcord-cogs.md`: worker prompt template.
- `.harness/blitzcord-cogs/progress.md`, `checks.md`: state and evidence.
- `cogs/transcribe/*.blood`: the cog, `hex`, download, store, events.
- `README.md`: has the Cogs section; publish pass will touch it again.

## Blockers
- DC13 Unknown: the message link for `1588405433695998094` is not known; bots cannot list DMs, so its notes may need forwarding into a channel Blitz can read.
- DC11 not a blocker: worker in flight.

## Ordered Next Actions
1. Owner: orchestrator — Action: read the lint worker report, rerun `blood lint blitzcord bot cogs`, then commit `plans/blitzcord-cogs.md` — Expected: exit 0 and a clean tree — Stop if: any gate regresses.
2. Owner: orchestrator — Action: run the publish pass (`gh-publish` + `blood-publish`): `gh repo edit --description`, 8-12 topics, `scripts/social-preview.mjs` → `assets/social-preview.png` 1280x640 under 1 MB, `CHANGELOG.md` `0.2.0` plus version bump, Blink audit after — Expected: `gh repo view --json description,repositoryTopics,homepageUrl` shows them — Stop if: privacy gate finds a secret.
3. Owner: orchestrator — Action: `git fetch && git rebase origin/main && git push` once green — Expected: `origin/main` at the same SHA — Stop if: rebase conflict.
4. Owner: Kevin — Action: send the message link, then orchestrator runs `scripts/voice-fixtures CHANNEL [AFTER]` and `scripts/run.sh voice voice-cache/fixtures` — Expected: one non-empty line per file — Stop if: no voice notes found.
5. Owner: Kevin — Action: upload `assets/social-preview.png` at Settings → General → Social preview → Edit → Upload, then post a voice note in a watched channel — Expected: reply within 10 s — Stop if: no reply in 30 s.
