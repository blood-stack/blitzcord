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
| DC10 | `scripts/test` | six PASS lines, exit 0: cogs 43, blitzcord 52, bot 212, rest 88, model 200, gateway 46 | met |
| DC11 | `blood lint blitzcord bot cogs` | exit 1, 72 advice + 10 warning | open |
| DC12 | `blink https://github.com/blood-stack/blitzcord --all --audit` | GitHub default card, default description, no About/topics | open |
| DC13 | `scripts/run.sh voice voice-cache/fixtures` | not run | unknown |
| DC14 | live voice note in a watched channel | not run | unknown |

Pending evidence review by a fresh read-only subagent; its table is appended below.
