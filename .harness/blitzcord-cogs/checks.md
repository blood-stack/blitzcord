# checks: blitzcord cogs

Orchestrator reran every command below in `/home/kevin/coding/blood/blitzcord` on 2027-01-01,
after each merge, with `PATH="$HOME/.blood/bin:$PATH" BLOOD_TOOLCHAIN=0.0.25 BLOOD_CC="$PWD/scripts/cc"`.

| DC | Command | Observed | Verdict |
|---|---|---|---|
| DC1 | `blood check` | `ok: check`, exit 0 | met |
| DC2 | `scripts/check blitzcord/config.blood 14` | `PASS blitzcord/config.blood 16 tests` | met |
| DC3 | `scripts/check blitzcord/start.blood 11` | `PASS blitzcord/start.blood 12 tests` | met |
| DC4 | `scripts/check cogs/transcribe/transcribe.blood 9` | `PASS cogs/transcribe/transcribe.blood 21 tests` | met |
| DC5 | `scripts/check cogs/transcribe/hex.blood 4` | `PASS cogs/transcribe/hex.blood 4 tests` | met |
| DC6 | `scripts/check cogs/transcribe/download.blood 4` | `PASS cogs/transcribe/download.blood 5 tests` | met |
| DC7 | `scripts/check cogs/transcribe/store.blood 5` | `PASS cogs/transcribe/store.blood 6 tests` | met |
| DC8 | `scripts/check cogs/transcribe/events.blood 6` | `PASS cogs/transcribe/events.blood 7 tests` | met |
| DC9 | `scripts/check bot/main.blood 10` | `PASS bot/main.blood 13 tests` | met |
| DC10 | `scripts/test` | six PASS lines, exit 0: cogs 43, blitzcord 52, bot 212, rest 88, model 200, gateway 46 (at `3077010`) | met |
| DC11 | `blood lint blitzcord bot cogs` | `ok: 0 lint findings`, exit 0 (at `0c6f6e2`) | met |
| DC10b | `scripts/test` at `0c6f6e2` under load 45 | `FAIL cogs`; `blood test cogs` alone gives `passed=43` exit 0 | flake, rerun at low load |
| DC12 | `blink https://github.com/blood-stack/blitzcord --all --audit` | GitHub default card, default description, no About/topics | open |
| DC13 | `scripts/voice-fixtures 1587918452130316362` then `scripts/run.sh voice voice-cache/fixtures` | `saved 14 voice notes`; 14 non-empty lines, exit 0 | met |
| DC14 | live voice note in the hevin thread | note `22:48:59Z`, reply `🎙 This is a test for hex?` at `22:49:08Z`, referencing it | met |
| service | `systemctl --user show blitzcord`, one SIGKILL | active, enabled, `Linger=yes`, new PID 60 s after the kill, `NRestarts=1` | met |

## Round two (swarm `publish` + `voice-fixtures`, orchestrator reran every check)

| DC | Command | Observed | Verdict |
|---|---|---|---|
| DC11 | `blood lint blitzcord bot cogs` | `ok: 0 lint findings`, exit 0 at `0c6f6e2` | met |
| DC10 | six groups run one at a time at `863d327` | PASS model 200, gateway 46, rest 88, bot 212, blitzcord 52, cogs 43; 641 tests, exit 0 | met |
| DC12 | files: `CHANGELOG.md` 0.2.0, three manifests at 0.2.0, `scripts/social-preview.mjs`, `assets/social-preview.png` 1280x640 237282 B | `blood check` ok, `blood lint` 0 findings after merge | partly met |
| DC12 | live metadata | `gh repo view --json description,repositoryTopics` shows the new description and 10 topics | met |
| DC12 | `blink https://github.com/blood-stack/blitzcord --all --audit` at `22b39c9` | new description in `og:description`; image still GitHub's default `1200x600 58153 bytes` until the manual social-preview upload | open (one manual step) |
| DC13 | `scripts/run.sh voice /tmp/opencode/voice-notes` | worker, twice, exit 0, text for `bw-report-158864.ogg` (62 s real speech) and `jfk.ogg` | met offline |
| DC13 | `scripts/voice-fixtures --help` / bare / `abc` / `shellcheck` | 0 / 2 / 2 / 0 | met |
| DC14 | live note in the hevin thread | automatic reply in 9 s, see the row above | met |

The parallel `scripts/test` run at `0c6f6e2` failed only the `bot` group under load 36-42, the same
300 s cap documented below; the group passes alone in 128 s and all six pass run one at a time.

Pending evidence review by a fresh read-only subagent; its table is appended below.

## Release 1.0.0 (2027-01-01 17:52)

| Check | Observed |
|---|---|
| `blood check` | `ok: check`, exit 0, with three manifests at 1.0.0 |
| `blood lint blitzcord bot cogs` | `ok: 0 lint findings`, exit 0 |
| groups | `PASS blitzcord 52`, `PASS cogs 43`, `PASS bot 212` run one at a time |
| card | `node scripts/social-preview.mjs` → 1280x640, 243170 B, reads "It transcribes voice notes." and `v1.0.0` |
| GitHub | description now leads with automatic voice-note transcription; 10 topics kept |
