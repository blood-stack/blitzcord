# Handoff: blitzcord

## Launch this session
- Agent/harness: Claude Code CLI (login shell fish, tool shell bash)
- Session id: 75e19c16-3303-4773-9458-0eb1163e75a9
- Working directory: /home/kevin/coding/blood/blitzcord
- Resume: `cd /home/kevin/coding/blood/blitzcord; claude --resume 75e19c16-3303-4773-9458-0eb1163e75a9`

## Goal and Done Criteria
Goal: a Discord bot kit in pure Blood that Kevin customizes in one file, public at `blood-stack/blitzcord`.
- DC1: All seven cards in `plans/blitzcord.md` are built and committed.
- DC2: `scripts/test` passes at the committed pin, Blood 0.0.23.
- DC3: `scripts/test` passes at 0.0.25, the pin now in the working tree.
- DC4: The public repository exists and `main` is level with `origin/main`.
- DC5: A real test bot answers `/r`, `/ping` and a mention, posts a one-minute reminder, and exits 0 on Ctrl+C.

## Constraints
- The privacy gate must pass before any push. Kevin has not approved the 11 matches. Do not bypass the gate.
- Uncommitted changes to `README.md`, `package.lock`, `workspace.blood` and `scripts/{check,run.sh,test}` come from another session's `blood-upgrade 0.0.25`. Do not discard or bundle them.
- Never print the bot token or put it in arguments. Tests use no network and no real token.
- Stage explicit paths. Fetch and rebase before each push; never force-push.

## Decisions
- The engine is discord.blood v0.5.0 (MIT), copied into `discord/`. v0.5.1 needed 0.0.25, so v0.5.0 was used with 0.0.23.
- Ping is in `discord/ping.blood`, behind `Options.ping_since`: Blood refuses a closure that holds the bot's handler on event threads.
- `blitzcord/start.blood` forks the workers itself for the same reason.
- A reminder that Discord still refuses a day after it was due is dropped.

## Current State
- Branch `main`, code at `5df27c6`, no remote. `blood-stack/blitzcord` does not exist.
- `blood-upgrade 0.0.25` was still running at 14:55 and had raised the pin here and in the sibling Blood repositories. Its owner commits that change.
- Commits `81e8030` to `1170805` do not build alone; `5df27c6` adds the missing files.

## Evidence and Failed Attempts
- DC1 — met — card checks → every card passed → [plan progress](../../plans/blitzcord.md)
- DC2 — met — `scripts/test` in a clean clone of `5df27c6` → 579 passed, exit 0 → rerun in a clean clone
- DC3 — unknown — `scripts/test` on a scratch copy → 412 passed; `gateway`, `rest` and `blitzcord` failed after about 300 s, the script's time limit, with no test output → action 1
- DC4 — open — privacy gate → blocked, 11 matches → action 2
- DC5 — open — only a made-up token was tried: Discord refused it over Blood's TLS → action 3
- Failure: test groups time out at 0.0.25 — Attempts: 1 — Last evidence: load average 64 to 72 during other builds — Changed since: none — Retry when: `uptime` shows a load below 8 and `blood-upgrade` has ended

## Artifacts
- [Plan](../../plans/blitzcord.md): contract, cards, evidence, risks
- [README](../../README.md): usage and settings
- [Bot](../../bot/main.blood): the file Kevin edits

## Blockers
- Push: Kevin must decide on the 11 matches. All are in copied engine code and were read: doc comments, type names, made-up test values.
- Live test: needs Kevin's test bot token.

## Ordered Next Actions
1. Owner: agent — Action: `cd /home/kevin/coding/blood/blitzcord; and env BLOOD_TOOLCHAIN=0.0.25 scripts/test` — Expected: five `PASS` lines — Stop if: load is 8 or more, `blood-upgrade` is running, or a test fails for a reason other than time
2. Owner: Kevin — Action: `/home/kevin/linux-config/scripts/executable_privacy-gate check --show-values --repo /home/kevin/coding/blood/blitzcord` — Expected: 11 matches, then a yes or no to approving them in `privacy_gate_approvals.json` — Stop if: any match looks real
3. Owner: Kevin — Action: `cd /home/kevin/coding/blood/blitzcord; and scripts/setup.sh; and scripts/run.sh check` — Expected: "The token is right" — Stop if: the token belongs to a bot that matters
