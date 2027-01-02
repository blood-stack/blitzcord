# blitzcord

<img src="assets/brand/banner-1280x320.png" alt="blitzcord: a red heart with a lightning bolt cut into it" width="1280">

**A Discord bot in pure [Blood](https://github.com/anomalyco/blood) that you change by editing one file, [`bot/main.blood`](bot/main.blood). It ships with automatic voice-note transcription, plus reminders, short command names and a built-in `/ping`.**

[Quick start](#quick-start) · [Commands](#commands) · [Add a command](#add-a-command) · [Cogs](#cogs) · [Brand](#brand) · [Changelog](CHANGELOG.md) · [Developer Portal](https://discord.com/developers/applications) · [ISC license](LICENSE)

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
| `/t message` | `/transcribe` | Replies with the words in the voice note that `message` links to, or names by its ID in this channel. |
| `/cogs` | | Lists each cog and whether it is on. |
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

## Cogs

A cog is a feature folder under `cogs/`, switched on in `config.json`, in the way
[Red-DiscordBot](https://github.com/Cog-Creators/Red-DiscordBot) cogs are. The
first one, `cogs/transcribe/`, replies with the words in a voice note, read by the
local [`hex`](https://github.com/anomalyco/hex) CLI: no cloud service, no API key,
no ffmpeg and no Python.

```json
"cogs": {
  "transcribe": { "enabled": true }
}
```

Every other field is optional; `forward_to` takes a channel ID as a string, so
leave it out rather than writing `""`.

| Field | Meaning |
|---|---|
| `enabled` | On or off. A cog with no `cogs` entry is off. |
| `model` | Optional. A model id from `hex model list`. Empty uses Hex's own choice. |
| `language` | Optional. Empty uses the language Hex remembers. |
| `channels` | Optional. Channel IDs to watch. Empty watches every channel the bot can read. |
| `forward_to` | Optional. A channel ID where every transcript is posted as well. |
| `max_bytes` | Optional. The largest voice note downloaded. 25000000 by default. |
| `timeout_ms` | Optional. How long `hex` may take, in milliseconds. 120000 by default. |

Cogs are built into the bot, not loaded at run time, so a change under `cogs` in
`config.json` takes effect at the next start.

A voice note is downloaded into `voice-cache/`, which Git ignores, and its audio is
deleted once the transcript is posted. The transcript is kept, so the same note is
never posted twice.

Read a folder of voice notes without Discord:

```sh
scripts/run.sh voice DIR
```

It prints `<file>\t<secs>s\t<text>` for every `*.ogg` in `DIR`, sorted by name, and
exits 0 only when every file gave text. It needs no token, and it needs `hex` on
`PATH`.

Fetch the real voice notes of a channel for that smoke test:

```sh
scripts/voice-fixtures CHANNEL_ID [--after MESSAGE_ID] [--limit N] [--dry-run]
scripts/run.sh voice voice-cache/fixtures
```

It reads the token from `config.json`, saves each voice note as
`voice-cache/fixtures/<message-id>.ogg`, skips files that already exist, and never
prints the token. `--dry-run` lists what it would download. Exit codes: `2` usage,
`3` missing or invalid token, `4` network or API error, `5` nothing found, `6`
local I/O or a missing tool.

### The jobs cog

`cogs/jobs/` answers your job commands by running a program that you name and
showing what it prints. The cog knows no job rules of its own: who may ask,
which links are kept and what a reply may say are all the program's business.

```json
"cogs": {
  "jobs": {
    "enabled": true,
    "program": "my-jobs",
    "owners": ["111111111111111111"],
    "channels": ["222222222222222222"]
  }
}
```

| Field | Default | Meaning |
|---|---|---|
| `program` | `""` | What to run. Empty is a settings error, so the cog stays off. |
| `args` | `[]` | What `program` is given as arguments. |
| `owners` | `[]` | User IDs that may use the commands. Empty means **nobody**, so nobody can read your queue. |
| `channels` | `[]` | Channels whose links are passed on as a `note`. Empty means **none**, so no message of anyone else's is saved. |
| `allow_send` | `false` | Must be true before `/job-deliver` starts the program. |
| `timeout_ms` | `60000` | How long a command may take, in milliseconds. A `note` always gets 5000. |

A setting of the wrong type, or an empty `program`, is said once in the bot's
log and the cog stays off.

| Command | Short | What it does |
|---|---|---|
| `/jobs` | `/j` | Asks the program for a list of the runs it keeps. |
| `/job-show id` | `/js` | Asks the program about one run. |
| `/job-deliver run` | `/jd` | Asks the program to send one run; needs `allow_send`. |
| `/job-capture url [mode]` | `/jc` | Asks the program to capture a link; `mode` is `markdown` or `text`. |

Every answer is private, and pings nobody. A message that a person (not a bot)
writes in a listed channel and that holds `https://` is passed on as a `note`,
and is never answered. While the cog is off, a jobs command says so and stops.

#### Protocol, version 1

Write your own program: the cog runs `program` with `args`, with no shell, and
writes one line of JSON to its standard input. Every field is there every time,
and one the action doesn't use is `""`:

```json
{"version":1,"action":"list|show|deliver|capture|note","id":"","url":"","mode":"","text":"","message":""}
```

| Field | Holds |
|---|---|
| `action` | `list`, `show`, `deliver`, `capture` or `note` |
| `id` | The run that `show` or `deliver` names |
| `url` | The link that `capture` names |
| `mode` | `markdown`, `text`, or `""` |
| `text` | The message text that `note` carries |
| `message` | The message ID that `note` came from |

The program writes one line of JSON to its standard output and exits 0, whatever
its status:

```json
{"version":1,"status":"ok|refused|failed","text":"at most 1900 characters"}
```

- `ok` did the job, `refused` would not and `failed` tried and couldn't. `text`
  is shown as given, cut at 1900 characters with `…`; an empty text shows `Done.`
- Anything else is no answer: a non-zero exit, a run longer than `timeout_ms`
  (5000 for a note), more than 64 KiB of output, a version that isn't 1, or JSON
  that can't be read. The person then sees `The jobs program didn't answer.`
  The reason goes to the bot's log only, and never the program's output or stderr.
- Only `deliver` gets the bot's token. Its environment is exactly `PATH`, `HOME`,
  `DISCORD_BOT_TOKEN`, `DISCORD_GUILD_ID` and `DISCORD_BOT_ID`. Every other
  action runs with the bot's own environment, without the token.

### Add a cog

1. Put the folder under `cogs/`, with its own `package.blood`.
2. Add one line to the `deps` in [`bot/package.blood`](bot/package.blood):

```blood
Dep { name: "counter", caps: [.Clock, .Env, .Fs, .Net, .Process, .Random, .Scheduler, .Stdio] }
```

3. Add one variant to `Bot` in [`bot/main.blood`](bot/main.blood):

```blood
enum Bot { Remind(Remind), Transcribe(transcribe.Events), Counter(counter.Events), Cogs(Cogs), MessageCreate(discord.Message) }
```

4. Answer it with one arm, and keep the state it reads in `Memory`:

```blood
.Counter(e) => e.on(ctx, memory.counter)?,
```

## Settings

`scripts/setup.sh` writes `config.json`, which only you can read and Git ignores.

| Field | Meaning |
|---|---|
| `token` | The bot token. Never printed. |
| `server_id` | Optional. Registers commands in that server only. Empty registers them everywhere. |
| `status` | Optional. Shown as the bot's status. |
| `timezone` | For times like `17:30`. Empty is `America/Toronto`. |
| `permissions` | Optional. What the invite link asks for. The default, 68608, is View Channel, Send Messages and Read Message History. |

To keep the bot running, install the user unit with
[`scripts/blitzcord.service`](scripts/blitzcord.service):

```sh
python3 ~/linux-config/dot_agents/skills/systemd-service/scripts/systemd-service.py \
  install --name blitzcord --unit scripts/blitzcord.service
systemctl --user status blitzcord     # active / running
journalctl --user -u blitzcord -f     # the bot's lines
```

It restarts on a crash and on a clean exit, waits 60 seconds between starts so
repeated crashes do not use up Discord's login budget, and never gives up
(`StartLimitIntervalSec=0`). `Linger` keeps it running after logout. It restarts
60 seconds after a crash, so give a restart check more than a minute.

## Brand

One mark carries the whole identity: a glossy red heart with a lightning bolt cut
into its lower tip, large eyes, blush and one fang. It is the anime-kawaii
sticker, and the bolt keeps the bot's "blitz" claim readable at any size.

<img src="assets/brand/wordmark-1200x400.png" alt="blitzcord wordmark: heart mark beside the lowercase wordmark" width="1200">

The mark is drawn once, in [`assets/logo.png`](assets/logo.png). Every other asset
is that same image on the palette below, so regenerating the set never invents a
second mascot.

| Token | Hex | Use |
|---|---|---|
| Canvas | `#000000` | mark backgrounds and the card |
| Heart primary | `#fe3957` | the mark, the wordmark dot and every accent |
| Heart mid | `#e91d3e` | the left lobe |
| Heart deep | `#b9112a` | lower body and the bolt cut |
| Heart shade | `#7a0414` | bolt underside |
| Blush | `#f38b87` | cheek glow, version chip, labels |
| Bright text | `#fff6f7` | wordmark on ink |
| Pitch text | `#ffe2e5`, strong `#ff8fa2` | README pitch and the card headline |
| Muted text | `#f6b8bb`, dim `#d99a9c` | kicker, footer |

Fonts: **Inter ExtraBold (800)** at `-0.055em` for `blitzcord.`, **Inter 500–600**
for prose, and **DejaVu Sans Mono** uppercase at `0.16em` for labels. Both are free
and already installed with the system fonts the card renders against.

The full guide, with sizes, safe areas and naming, is in
[`docs/brand.md`](docs/brand.md). The tokens are measured from the mark and stored
in [`brand/palette.json`](brand/palette.json).

| Asset | Size | Where it goes |
|---|---|---|
| [`assets/brand/avatar-512.png`](assets/brand/avatar-512.png) | 512×512 | Discord bot avatar |
| [`assets/brand/server-icon-512.png`](assets/brand/server-icon-512.png) | 512×512 | Discord server icon |
| [`assets/brand/emoji-256.png`](assets/brand/emoji-256.png) | 256×256 | custom reaction emoji, transparent corners |
| [`assets/brand/icon-48.png`](assets/brand/icon-48.png) | 48×48 | smallest mark that still reads |
| [`assets/brand/banner-1280x320.png`](assets/brand/banner-1280x320.png) | 1280×320 | this README's top strip |
| [`assets/brand/wordmark-1200x400.png`](assets/brand/wordmark-1200x400.png) | 1200×400 | lockup, presentations |
| [`assets/social-preview.png`](assets/social-preview.png) | 1280×640 | GitHub repository card |

Rebuild them after changing the mark or a hex:

```sh
PLAYWRIGHT_FROM=<package.json that resolves playwright> node scripts/brand.mjs
PLAYWRIGHT_FROM=<package.json that resolves playwright> node scripts/social-preview.mjs
```

`scripts/brand.mjs --only avatar` rebuilds one asset. The scripts refuse any
output at the wrong size or over 256 KB.

## Layout and verify

| Folder | What is in it |
|---|---|
| `bot/` | The bot: commands, reminders and the cogs it loads |
| `blitzcord/` | Settings, the command line, and the main loop |
| `cogs/` | Feature folders, each one a cog |
| `discord/` | The engine: gateway, REST, rate limits, commands |
| `assets/` | The heart mark, the social card and the generated brand set |
| `brand/` | `palette.json`, the one source of hex truth |
| `scripts/` | Setup, run, test, voice fixtures and the brand generators |

```sh
scripts/test              # every test, no network and no token
scripts/check FILE MIN    # one file
```

## Limits

- IPv4 only.
- A short name counts as a command of its own toward Discord's limit of 100.
- If the bot crashes right after it posts a reminder, that reminder can come twice.
- The token crosses unaudited TLS; treat a real server token as expendable.
- A voice note arrives without its attachment unless the Message Content intent is
  on in the Developer Portal, under Bot, Privileged Gateway Intents. The bot prints
  a warning at startup while it is off. REST is gated too, so `/t` and `/transcribe`
  find the message but see no voice note and answer "That message has no voice note."

## Credits

`discord/` is [discord.blood](https://github.com/infinitytmbots/discord.blood)
v0.5.0 (commit `63dec1c7dd61`) by Joshua Varghese, under the
[MIT license](discord/LICENSE), with command aliases and the built-in ping added.
The rest is under the [ISC license](LICENSE).
