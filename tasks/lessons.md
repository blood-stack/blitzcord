# Lessons

## `scripts/test` under heavy machine load

- Signature: one `FAIL <group>` line and no test output, while every group passes alone.
- Cause: `scripts/test` runs six `blood test` groups side by side, each with its own 300 s `timeout`.
  When other sessions push the load past about 30 on this 9-core machine, a group is killed by its
  own cap and reported as `FAIL` with its tail truncated.
- Check: `timeout 400 blood test cogs` alone, exit 0 with `passed=43`.
- Rule: blame load first, then the code. Rerun the failing group alone before editing anything, and
  rerun `scripts/test` once load is under about 12.
