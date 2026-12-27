Pick up blitzcord in /home/kevin/coding/blood/blitzcord.

Read docs/handoffs/2026-12-27-blitzcord.md,
plans/blitzcord.md and plans/blitzcord-pickup.md.
Inspect current Git state before changing anything.

Complete verify-upgrade, privacy-approval, publish and
live-smoke in order. The seven original feature cards are
already implemented.

Kevin transferred ownership of the six Blood 0.0.25 upgrade
edits to you. He approved publishing existing history and
the 14 exact historical privacy findings identified in the
continuation plan. These decisions supersede the older
handoff. Never broaden those approvals.

Work sequentially on main. Preserve unrelated edits.
Verify actual test exit codes and group counts. Diagnose
timeouts separately from assertion failures. Reproduce
bugs before fixing them. Keep the vendored engine at
v0.5.0 unless a demonstrated incompatibility requires a fix.

Use a disposable Discord bot only. Never request tokens
in chat, expose them in arguments, or commit local state.
Leave live verification open if credentials are unavailable.

Keep plan evidence current with each scoped commit.
Follow the repository's fetch, rebase and push rules.
Report verified results, changed files, commit hashes,
remote URL, unresolved risks and the next concrete action.
