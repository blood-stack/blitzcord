# Target the configured server in Blitz invites

Keep the existing offline invite command and permission settings. Preselect the configured guild and offer the link on a missing-access check. Keep the generic picker without a server ID. Never expose the token or grant permissions automatically.

- [x] Reproduce a successful login followed by Discord 403/50001.
- [x] Test the targeted link, then update the existing command and help.
- [x] Run scripts/test, rebuild, compare the invite with the configured bot and guild and repeat the read-only check.

Authorization stays with a server manager. Revert this change to restore generic links.

The new test first failed on the missing guild parameter. scripts/check blitzcord/start.blood 8 and scripts/test passed. ShellCheck and Bash syntax passed. The rebuilt invite and the 50001 diagnostic produced identical links with the expected guild, bot ID, permissions and scopes. The read-only Discord check still exited 1 pending authorization. No token appeared in either output.
