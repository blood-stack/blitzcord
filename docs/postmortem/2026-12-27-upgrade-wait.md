# Interrupted Blood upgrade wait

The verification shell exited 143 after about 22 minutes waiting for one-minute load below 8.
No readiness line or test output appeared. Load was 10.50 immediately afterward.
The sender of SIGTERM is unknown. This gives no evidence of a compiler or test failure.

The lookup for "exit 143 load average wait SIGTERM" found local-command-completion-launch-namespace.
Its recovery procedure does not apply because the original session returned a terminal exit code.
Use bounded load checks before starting verification. Track the remaining checks in the [pickup plan](../../plans/blitzcord-pickup.md).
