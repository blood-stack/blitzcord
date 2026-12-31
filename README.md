# blitzcord

**A Discord bot in pure [Blood](https://github.com/anomalyco/blood) that you change by editing one file, [`bot/main.blood`](bot/main.blood) — reminders, short command names and a built-in `/ping`.**

[Quick start](#quick-start) · [Commands](#commands) · [Add a command](#add-a-command) · [Developer Portal](https://discord.com/developers/applications) · [ISC license](LICENSE)

> [!WARNING]
> **Use a test bot.** Blood's TLS and cryptography are pre-alpha and nobody has audited them. The bot's
> token travels over that connection. Don't use a token that you can't afford to lose.

The bot exists to prove a Discord surface can live in one typed file: gateway,
REST, rate limits and slash-command registration are the engine in `discord/`,
and everything you would actually want to change is a struct plus one match arm.
Two commands with the same name fail at compile time instead of at runtime.

## Quick start

You need Linux, Blood 0.0.25 in `~/.blood/bin`, Clang 19 or later, and `jq`.

```sh
scripts/setup.sh        # asks for the token (hidden) and writes config.json
scripts/run.sh invite   # open the printed link and authorize the bot
scripts/run.sh check    # tests the login and command access
scripts/run.sh          # runs the bot until Ctrl+C
```

Get the token from the [Developer Portal](https://discord.com/developers/applications):
your app, **Bot**, **Reset Token**. No privileged intents are needed.

The reusable invite command works offline. It preselects `server_id` when set.
Otherwise choose a server in Discord. The URL includes the bot ID and requested
permissions. It never includes the token.

If `check` reports Missing Access (403, code 50001) for guild commands, confirm
`server_id` matches the intended server. Have a server manager open the printed
link and authorize the bot and its commands. Run `scripts/run.sh check` again.

Try a command without a token or a connection:

```sh
scripts/run.sh try "/r description:tea when:2h"
```

## Commands

| Command | Short | What it does |
|---|---|---|
| `/remind description when [user]` | `/r` | Posts a reminder in this channel. `when` is `15m`, `12h`, `2d`, `1d2h`, `17:30`, `17.30`, `1730` or `17`. |
| `/ping` | `/p` | Quick live check: how long the bot has been up, and how fast it answers. Only you see it. |

The bot also answers when someone mentions it. Reminders are kept in
`reminders.json` and survive a restart. One that can't be sent is tried again
every 15 seconds.

## Add a command

In `bot/main.blood`, describe it. `alias` is its short name:

```blood
/// Roll a die
@derive(discord.SlashCommand)
@discord.SlashCommand(alias: "d")
struct Roll {
    /// How many sides (6, if you leave it out)
    @discord.SlashCommand(min: 2, max: 1000)
    sides: Option<u64>,
}
```

Add it to the list, and answer it:

```blood
enum Bot { Remind(Remind), Roll(Roll), MessageCreate(discord.Message) }

// in on_event:
.Roll(c) => ctx.reply("🎲 ${1 + discord.internal.random_u64() % (c.sides ?? 6)}")?,
```

Then `scripts/run.sh try "/d sides:20"`. Two commands with the same name or short
name don't compile. A command of your own called `ping` or `p` replaces the
built-in one.

## Settings

`scripts/setup.sh` writes `config.json`, which only you can read and Git ignores.

| Field | Meaning |
|---|---|
| `token` | The bot token. Never printed. |
| `server_id` | Optional. Registers commands in that server only. Empty registers them everywhere. |
| `status` | Optional. Shown as the bot's status. |
| `timezone` | For times like `17:30`. Empty is `America/Toronto`. |
| `permissions` | Optional. What the invite link asks for. The default, 68608, is View Channel, Send Messages and Read Message History. |

To keep the bot running, follow the comments in
[`scripts/blitzcord.service`](scripts/blitzcord.service).

## Layout and verify

| Folder | What is in it |
|---|---|
| `bot/` | The bot: commands and reminders |
| `blitzcord/` | Settings, the command line, and the main loop |
| `discord/` | The engine: gateway, REST, rate limits, commands |

```sh
scripts/test              # every test, no network and no token
scripts/check FILE MIN    # one file
```

## Limits

- IPv4 only.
- A short name counts as a command of its own toward Discord's limit of 100.
- If the bot crashes right after it posts a reminder, that reminder can come twice.
- The token crosses unaudited TLS; treat a real server token as expendable.

## Credits

`discord/` is [discord.blood](https://github.com/infinitytmbots/discord.blood)
v0.5.0 (commit `63dec1c7dd61`) by Joshua Varghese, under the
[MIT license](discord/LICENSE), with command aliases and the built-in ping added.
The rest is under the [ISC license](LICENSE).
