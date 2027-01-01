You implement one card of the blitzcord cogs plan in /home/kevin/coding/blood/blitzcord.

Card: {{card}}
Done-check: {{done_check}}
Commit subject: {{commit}}

Read first, in this order: plans/blitzcord-cogs.md in full (Context, Measured facts,
Assumptions and decisions, Design, "Blood traps", and your card), then this file, then every
file your card names. Do only your card. Do not edit another card's files and do not start it.

Rules that hold for every card:

- Export `PATH="$HOME/.blood/bin:$PATH" BLOOD_TOOLCHAIN=0.0.25 BLOOD_CC="$PWD/scripts/cc"`
  before the first `blood` command.
- Look up every API with `blood map --sig 'name.*'` or `blood show --docs name`. Never guess
  syntax. The "Blood traps" list in the plan is real; follow it.
- Write the test first and see it fail for the reason your card states. Then write the least
  code that passes. Never weaken or delete a test.
- `scripts/check FILE MIN` is the gate. It must print `PASS FILE N tests` with N at least MIN.
- No network, no sudo, no push, no Discord login. `config.json` holds a real token: never print,
  copy, or commit it. Never commit anything under `voice-cache/`.
- If a card step needs something the card forbids or cannot do, stop and report it. After 3 failed
  attempts at one step, stop and report.

Done means: the done-check prints its PASS line, `blood check` exits 0, and `git diff --stat`
lists only your card's files.

Commit on `main` with the subject above (Conventional Commit, minimal body). Do not push.

Report in at most 20 lines: status (done or blocked), files with +lines/-lines from
`git diff --stat`, every command with its exit code, the PASS line word for word, and risks.
