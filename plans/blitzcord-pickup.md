# Finish blitzcord and publish v1

Verify the compiler upgrade, review exact privacy exceptions, publish the existing history and test a disposable bot. See the [worker prompt](../prompts/blitzcord-pickup.md).

## Starting state

Recovered Claude Code session `75e19c16-3303-4773-9458-0eb1163e75a9`. All seven implementation cards are committed.

| Check | Status |
|---|---|
| Blood 0.0.23 | 579 tests passed previously |
| Blood 0.0.25 | 412 passed previously, three groups timed out |
| Upgrade | Six uncommitted files, now assigned to the pickup worker |
| Privacy | All 14 distinct findings approved by Kevin |
| GitHub | `blood-stack/blitzcord` still absent |
| Live Discord | Untested with a real token |

## Execution cards

Run sequentially on `main`, using a fresh Codex session.

### 1. `verify-upgrade`

- Review `README.md`, `package.lock`, `workspace.blood` and `scripts/{check,run.sh,test}`. Preserve unrelated edits.
- Wait for one-minute load below 8 with no active `blood-upgrade`.
- Run `blood check`, `blood lint blitzcord bot` and `env BLOOD_TOOLCHAIN=0.0.25 scripts/test`.
- Require all five groups to pass. Baseline counts are model 200, gateway 46, REST 88, bot 212 and blitzcord 33.
- Reproduce genuine failures individually before fixing them. Keep the existing test thresholds.
- Verify offline `/ping`, `/p`, `/remind` and `/r` without changing saved reminders.
- Commit `chore(blood): upgrade blitzcord to 0.0.25`.

### 2. `privacy-approval`

- Record the approved exceptions in `linux-config/scripts/privacy_gate_approvals.json`.
- Derive exact path references, content hashes and categories from the 11 findings at `a0e39c5`, two additional historical versions at `ddc167f`, and the historical alias test at `6874c55`.
- Preserve all unrelated linux-config changes. Apply the scoped configuration refresh and verify the installed policy.
- Require both the staged candidate and complete outgoing history to pass. The current first-push simulation reports 117 repeated findings across 11 commits.
- Stop for any additional unapproved finding.
- Commit `chore(privacy): approve reviewed blitzcord fixtures` separately in linux-config.

### 3. `publish`

- Confirm repository availability and create public `blood-stack/blitzcord`.
- Preserve existing history, including the handoff's session ID and local paths, as approved.
- Configure `origin`, fetch, integrate any existing remote branch, rerun the privacy gate and push.
- Verify public visibility and identical local and remote `main` commit IDs.

### 4. `live-smoke`

- Kevin enters a disposable bot token through `scripts/setup.sh` using a dedicated test server.
- Verify login, gateway connection, invitation and command registration.
- Exercise `/ping`, `/p`, `/r`, a one-minute reminder and an @mention. Confirm delivery in the original channel and clean Ctrl+C shutdown.
- Keep credentials and reminder data outside Git. Record outstanding live checks if no token is available.

## Progress and review

- [x] Reviewed the six transferred changes at `a0e39c5`. Only the toolchain pin, dependency revisions and related instructions changed.
- [x] Blood 0.0.25 started at load 7.59 with no upgrade running. Check, lint and scripts/test exited 0.
  Model 200, gateway 46, REST 88, bot 212 and blitzcord 33 passed (579 total). Thresholds unchanged.
  Offline /ping and /p returned uptime. /remind and /r confirmed tea in one minute. No reminders.json was created.
- [x] Installed 14 exact approvals from linux-config `f90577d0`. The original history reproduced 117 findings.
  The candidate and all 13 outgoing commits passed after refresh. No extra approvals.
- [x] Created [blood-stack/blitzcord](https://github.com/blood-stack/blitzcord) public and empty.
  Local and remote main both resolved to `a19df32` after the first push.
- [ ] No config.json present. Run scripts/setup.sh with a disposable bot on a dedicated server,
  then scripts/run.sh check, scripts/run.sh invite and scripts/run.sh. All live-smoke checks above remain open.
  Blood TLS remains unaudited. Both config.json and reminders.json are ignored.

Keep the v0.5.0 engine and unrelated linux-config edits intact. Revert the upgrade as one commit if verification regresses.
Remove only the added approval entries and refresh the installed policy to withdraw approval.
