# blitzcord: a simple Discord bot kit in pure Blood

## Context

The pasted metaprompt asks for a Discord library built from scratch in 8 cards. Research changed that:

- `infinitytmbots/discord.blood` (MIT) already covers the whole v1 scope. Kevin chose to take its code and
  make it his own: simple to run and customize, like `/home/kevin/coding/twitter-cap-bot`.
- What makes twitter-cap-bot easy: one bot file, `config.json`, a hidden-token `setup.sh`, `run.sh`,
  `--check`, `--invite`, and a systemd user service. blitzcord copies that shape.
- Slash commands need one-word short names, like Jarvis in linux-config, where `/remind` is also `/r`
  (`dot_local/share/jarvis/commands.json`). The engine has no aliases, so blitzcord adds them.

Outcome: edit `bot/main.blood`, run `scripts/setup.sh`, then `scripts/run.sh`.

## Corrections to the metaprompt (checked 2026-12-27)

| Metaprompt says | Fact |
|---|---|
| Pin 0.0.22 | Blood 0.0.23 refuses it: "older than the minimum allowed checkout pin 0.0.23". Kevin chose 0.0.23. |
| WebSocket client may be missing | `pkg/http/client/ws_client.blood` at v0.0.23 has a full RFC 6455 client (`WsConn`, `WsClient`). |
| TLS 1.3 to Discord is unknown | `openssl s_client -tls1_3` negotiated TLS 1.3 with `discord.com` and `gateway.discord.gg`. Blood's own handshake is still untested here. |
| Build ws, gateway, ratelimit, router, rest | All exist in discord.blood. Tag `v0.5.0` (commit `63dec1c7dd61`) pins Blood 0.0.23. `v0.5.1` needs 0.0.25, so do not use it. |
| 8 cards, 6.5-8.5 days | Replaced by the 7 cards below; the old estimate no longer applies. |

## Decisions

- **Engine:** copy v0.5.0 `discord/` into the repo, tracked and editable. Do not trim it now: its generated
  types are tied together and trimming adds risk. Leave out `docs_tests.blood` (it tests the upstream docs),
  `voice/`, `redis/`, `examples/`, `tools/`.
- **License:** keep upstream's MIT text in `discord/LICENSE` and name the source, tag and commit in the README.
- **Work mode:** one card at a time on `main`, no worktrees or subagents.
- **Remote:** `blood-stack/blitzcord`, public. The organization exists and Kevin's `gh` login is a member; the
  repo name is free. Create it during card `engine`, then run the privacy check and push after every commit.

## Layout

```text
workspace.blood        toolchain "0.0.23"; members discord, blitzcord, bot; the three http grants from upstream
package.lock           from `blood pkg lock`
discord/               engine, copied from discord.blood v0.5.0, with LICENSE
blitzcord/             package.blood, config.blood, start.blood, and a _tests file for each
bot/                   package.blood, main.blood (the file Kevin edits), reminders.blood, and their _tests files
scripts/               setup.sh, run.sh, check, blitzcord.service
config.json            git-ignored, mode 600
reminders.json         git-ignored, mode 600
plans/blitzcord.md  README.md  LICENSE  .gitignore
```

## What a bot looks like

```blood
namespace bot

/// Set a reminder in this chat
@derive(discord.SlashCommand)
@discord.SlashCommand(alias: "r")
struct Remind {
    /// What to remind you about
    description: str,
    /// 12h, 15m, 2d, or a time like 17:30
    when: str,
    /// Who to remind (defaults to you)
    user: Option<discord.User>,
}

fn Remind.run(c: Remind, ctx: discord.Context) needs { discord.Io, .. } fails { discord.Error } { .. }

@derive(discord.Events)
enum Bot { Remind(Remind), MessageCreate(discord.Message) }

pub fn main() -> u8 {
    provide { discord.Live } { blitzcord.start { ctx, event => try on_event(ctx, event) } }
}
```

To add a command: add a struct, its `run`, one `Bot` variant and one `match` arm. Knobs are constants at the
top of the file. `alias: "r"` is all a short name takes: `/remind` and `/r` share options, permissions,
autocomplete and handler.

`/ping` and `/p` are built into `blitzcord.start`, so every bot has them with no code. A bot that defines its own
`ping` or `p` replaces the built-in name it uses.

## Contract

`config.json`:

| Field | Required | Meaning |
|---|---|---|
| `token` | yes | Bot token. Held as `std.Redacted<str>`, never printed. |
| `server_id` | no | String ID. Set: register commands in that server. Empty: register globally. |
| `status` | no | Text shown as the bot's activity. |
| `timezone` | no | For clock times. Default `America/Toronto`. |
| `permissions` | no | Invite permissions. Default 68608: View Channel, Send Messages, Read Message History. |

```blood
pub fn blitzcord.parse_config(text: str) -> Config fails { ConfigError }
pub fn blitzcord.load_config(path: str) -> Config needs { std.sys.Fs } fails { ConfigError }
pub fn Config.options(c: Config, base: discord.Options) -> discord.Options
pub fn blitzcord.invite_url(bot: discord.UserId, permissions: u64) -> str
pub fn blitzcord.start<A: discord.Events, E: std.Show>(
    options: discord.Options = discord.Options {}, on: (discord.Context, A) -> Result<(), E>) -> u8
```

`start` picks a mode from the first argument and returns the exit status:

| Command | Does | Reuses |
|---|---|---|
| `run.sh` | Loads the config and runs until Ctrl+C or SIGTERM, then calls `Client.stop` | `Client.new`, `Client.run`, `std.sys.Signals` |
| `run.sh try "/ping"` | Runs a command offline; needs no config or token | `discord.cli.try_out` |
| `run.sh check` | Tests the login, changes nothing on Discord | `discord.cli.check` |
| `run.sh invite` | Prints the invite link | `discord.bot_id_of` (make it `pub` if it is not) |

Errors name the fix, for example `Missing bot token. Run scripts/setup.sh`.

## Cards

Each card: write the test, see it fail, write the least code, run the check, commit. Look up every Blood API
with `blood show` or `blood map --sig`; the signatures above are the target, and the compiler may require more in
`needs`. Stop after 3 failed attempts at one step.

1. **`engine`**: `git init`; commit this plan as `plans/blitzcord.md` first. Copy the engine from a scratch clone
   at `v0.5.0`, then add workspace, lock file, licenses and `.gitignore`. Adapt `scripts/check` and `scripts/cc`
   from `bmux/scripts` (drop vendoring).
   Done: `blood check` exits 0 and `blood test discord` passes; record the count. If upstream tests fail
   unmodified, stop and report before building on them.
   Commit: `feat(engine): import discord.blood v0.5.0`
2. **`alias`**: add `alias` to the engine's command attributes. In `discord/commands/derive.blood`, `head_of`
   accepts and checks the name, and `events_of` lists the command a second time under it and matches both names
   when reading and autocompleting. Tests in `discord/commands/alias_tests.blood`: both names register with the
   same options; `/r` runs the `/remind` handler; permissions and autocomplete work through the alias. Confirm by
   hand that two commands with the same short name do not compile (the engine's `no_clash` check).
   Aliases are for whole commands only, not subcommands or menu commands; those are refused with a clear message.
   Done: `blood test discord` passes with at least 4 more tests than the `engine` count.
   Commit: `feat(commands): add short names for slash commands`
3. **`config`**: `blitzcord/config.blood`. First test: "a config never shows its token". Also: missing token, bad
   JSON, bad `server_id`, defaults, server versus global registration, status.
   Done: `scripts/check blitzcord/config.blood 7`.
   Commit: `feat(config): load bot settings from config.json`
4. **`ping`**: `discord/ping.blood`. `Ping` has `alias: "p"`. It is the quick live check: is the
   bot up, and how fast does it answer. It defers, times that round trip with `std.sys.Clock`, and replies
   `🏓 up 2h 14m · 84 ms`, visible only to the person who asked. Changed while building: it is in the engine,
   turned on by `Options.ping_since`. The planned wrapper `WithPing<A>` passed its tests on
   one thread, but Blood refuses a closure that holds the bot's handler on the event threads, so it could not run.
   Tests: `/ping` and `/p` both answer, also from a running client, the bot's own commands still work, and a
   bot's own `ping` wins with no duplicate registration.
   Done: `blood test discord/ping_tests.blood`.
   Commits: `feat(ping): build /ping and /p into every bot`, `fix(ping): answer pings in the engine`
5. **`start`**: `blitzcord/start.blood`. Tests: `try` works without a config, a missing config exits 1 and names
   `setup.sh`, the invite link has the right ID, scopes and permissions, an unknown argument prints usage, a stop
   signal ends the bot (`std.sys.Signals.Test`), and an optional `tick` function runs every 15 seconds beside the
   bot, with the REST client, until it stops.
   Done: `scripts/check blitzcord/start.blood 6`.
   Commit: `feat(start): add run, try, check and invite`
6. **`reminders`**: `bot/reminders.blood`, following `reminders.ts` in Jarvis.
   - Times: `15m`, `12h`, `2d`, combinations such as `1d2h`, and `17:30`, `17.30`, `1730`, `17`. A clock time
     already past means tomorrow. Local time comes from `pkg/time`. Oversized numbers are refused, never a trap.
   - Saved in `reminders.json` with `std.sys.Fs.write_atomic`, file mode 600, so reminders survive a restart.
     A corrupt file is an error, not silently replaced.
   - A due reminder is removed only after Discord accepts the message, so a failed send is retried. A crash
     between the two can repeat a reminder, but not lose one.
   - The message pings only the chosen person (`allowed_mentions`), whatever the text says.
   Tests: each time format, tomorrow rollover, bad input, save and reload, retry after a failed send.
   Done: `scripts/check bot/reminders.blood 10`.
   Commit: `feat(bot): add persistent reminders`
7. **`bot`**: `bot/main.blood`, scripts, service and README.
   - `/remind` with alias `/r`: confirms with `⏰ Reminder set for <date time>: <text>`, then posts in the same
     channel when due.
   - An @mention gets a reply. Messages from bots are ignored.
   - `setup.sh` reads the token with `read -rs`, checks its characters, and writes `config.json` through `jq`
     under `umask 077`. The token never appears in arguments or output. Blank input keeps the saved value.
   - `blitzcord.service` follows `twitter-cap-bot/scripts/twitter-cap-bot.service`, with `RestartSec=60`
     because Discord allows about 1,000 logins a day.
   - README: quick start, add-a-command walkthrough, the unaudited-TLS warning, credits, limits.
   Tests use `discord.Fake`. Done: `scripts/check bot/main.blood 6`.
   Commit: `feat(bot): add commands, setup and service`

## Progress (2026-12-27)

All seven cards are built and committed on `main`. Evidence, from this computer:

- [x] `engine`: 536 upstream tests passed before any change.
- [x] `alias`: 4 new tests. Clashing, badly named, subcommand and menu aliases do not compile.
- [x] `config`: `PASS blitzcord/config.blood 9 tests`
- [x] `ping`: 6 tests in `discord/ping_tests.blood`
- [x] `start`: `PASS blitzcord/start.blood 7 tests`
- [x] `reminders`: `PASS bot/reminders.blood 11 tests`
- [x] `bot`: `PASS bot/main.blood 6 tests`
- [x] `scripts/test`: every group passes, 579 tests.
- [x] `run.sh check` with a made-up token reached Discord over Blood's TLS, and Discord refused the token.
- [ ] Push. The privacy gate reports 11 matches in `discord/`, all from upstream: doc comments, type names and
  made-up test values. Kevin decides whether to approve them.
- [ ] Live test with a real test bot (Kevin).

Not built as planned: a reminder that Discord refuses for a day is given up.

## Verification

1. `blood check && blood lint blitzcord bot && blood test` exits 0.
2. `scripts/run.sh try "/ping"` and `try "/p"` print a reply with no config or network. `try "/r ..."` confirms
   a reminder without touching the real `reminders.json`.
3. `scripts/setup.sh` with a fake token in a temporary folder: file mode is 600, the token is not in the output.
4. **Kevin, with a test bot token:** `setup.sh`, `run.sh check`, `run.sh invite`, `run.sh`; then `/ping`, `/r`
   (picker shows it beside `/remind`), a 1-minute reminder and an @mention in Discord; then Ctrl+C exits 0. This is the first real proof of Blood's TLS against Discord here.
5. `gh repo view blood-stack/blitzcord` shows a public repo, and `git status -sb` shows `main` level with
   `origin/main`.

## Risks and skipped work

- Blood's TLS and cryptography are pre-alpha and unaudited. Use a test bot; the README says so prominently.
- Upstream reports real-server testing of v0.4.0 and v0.5.0; I have not run its code yet.
- The engine is IPv4 only.
- Each alias counts toward Discord's limit of 100 global slash commands per bot.
- The alias change makes `derive.blood` differ from upstream, so later upstream merges need care there.
- Upstream fixes after v0.5.0 target Blood 0.0.25, so taking them means raising the toolchain first.
- Skipped: Jarvis's `both` option, reminder list and cancel commands, benchmarks, a custom router or prefix commands, voice, Redis, and a rewrite of the engine. Add them
  when a real bot needs them.
