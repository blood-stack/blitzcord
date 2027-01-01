# blitzcord cogs: a Red-style cog slice, starting with voice-note transcription

This plan adds cogs to blitzcord: feature folders that drop into the bot the way
[Red-DiscordBot](https://github.com/Cog-Creators/Red-DiscordBot) cogs do, each with its own
commands, listener and settings. The first cog transcribes Discord voice notes with the local
`hex` CLI and posts the text back. Workers run the cards in order; each card ends with one
PASS line and one commit. See the [worker prompt](../prompts/blitzcord-cogs.md).

## Purpose and outcome

- `cogs/<name>/` is a Blood package that builds with no workspace edit.
- `config.json` switches each cog on or off and carries its settings.
- A voice note in a watched channel gets a reply with its transcript within seconds, with no
  cloud service, API key, Python or ffmpeg.
- `/t message:<link>` transcribes a voice note by hand.
- `scripts/run.sh voice DIR` transcribes a folder of `.ogg` files offline, which is the smoke
  test on real voice notes.

## Context

Repo: `blood-stack/blitzcord` (public), Blood 0.0.25, engine `discord/` at discord.blood v0.5.0.
`git status` clean at `2777403` before this plan. Baseline: `scripts/test` five groups, 579 tests
(`plans/blitzcord-pickup.md`).

Scope boundaries:

- In: `blitzcord/config.blood`, `blitzcord/start.blood`, `cogs/`, `bot/`, `scripts/`, `README.md`.
- Out: `discord/` engine code, the token, anything under `voice-cache/`, runtime cog loading.

Relevant files to read first: `bot/main.blood`, `blitzcord/start.blood`, `blitzcord/config.blood`,
`bot/reminders.blood` (state file pattern), `discord/context.blood` (`Context.reply`),
`discord/commands/derive_events.blood`, `scripts/check`, `scripts/test`.

## Measured facts (2027-01-01, this machine)

| Fact | Evidence |
|---|---|
| Cog package via `cogs/*` glob, nested `@derive(discord.Events)` enum with an alias command | Scratch copy: `blood check` ok, cog tests passed. |
| A nested enum with `MessageCreate` before the bot's own takes every message | Bot mention test failed in the scratch copy when placed first. |
| Voice message flag is bit 13 (8192) | `discord/model/generated/flags.blood` `IsVoiceMessage => 13`; two live messages show `flags=8192`. |
| Real voice note shape | `filename=voice-message.ogg`, `content_type=audio/ogg`, `duration_secs`, `waveform`, empty `content`. |
| CDN URLs are signed | Fresh URL range GET 206; signature stripped 404. Re-fetch the message before an old download. |
| `hex transcribe --json FILE` | `{"version":6,"status":"transcript","text":"..."}`. 11 s note 0.5 s, 121 s note 3.3 s. |
| `hex` exit codes | 0 text; 4 no speech, prints nothing; 1 error on stderr (not audio, missing file, unknown model). |
| Hex decodes Ogg/Opus itself | Odd-named Ogg file transcribed with no ffmpeg or Python. |
| Installed | `hex` 3.9.1 at `~/.local/bin/hex` (MIT), model `parakeet_unified_en` (English), Vulkan on GTX 1070. |
| `hex service` | Keeps the model loaded (about 489 MB RSS); `hex transcribe` starts it if it is down. |
| Whisper, for comparison | `small` 6.6 s cold for the same 11 s note; default model `turbo` not cached. Not used. |
| `std.sys.Process.run` from Blood | Scratch test ran a transcriber and parsed its JSON: passed. |
| Message `1588405433695998094` | Sent 2027-01-01 03:56:06 UTC. Not in any channel or thread Blitz or Jarvis can read. |

## Assumptions and decisions

Settled (Kevin can overturn any of these before the cards run):

1. **Cogs are build-time packages.** Compiled Blood has no stable ABI for loading code at run
   time. Red's `[p]load` becomes `"cogs": {"<name>": {"enabled": false}}` in `config.json`, which
   takes effect at the next start. The README states this limit.
2. **Cog contract.** A cog package exports `Settings` (+ `Settings.parse`), a `Cog` state struct
   (+ `Cog.open`), `Cog.on_message`, and an `Events` enum holding **commands only**. The bot's
   one `MessageCreate` arm calls every enabled cog's `on_message`.
3. **Transcriber is `hex`**, not whisper. One dependency, JSON out, stable exit codes, 13 times
   faster here. Whisper stays usable by hand and is not wired.
4. **Forwarding** means: reply in the voice note's channel, and also post to one channel named
   in `forward_to` when it is set. Discord's own Forward is not used.
5. **Watched channels** are those listed in `channels`; an empty list means every channel the
   bot can read.
6. **Model** is Hex's selected model unless `model` names an id from `hex model list`. The
   installed model is English only; a multilingual model is a download, so it is not part of
   any card (ask user).
7. **Private audio never enters Git.** The repo is public. `voice-cache/` is ignored, mode 700.
   Unit tests use one public clip; real notes exist only on this machine.
8. **Work mode:** cards run in order on `main`, one fresh process each, no worktrees. Workers
   use `opendesign/deepseek-v4.1-flash-eco`. No worker pushes.

Open input (blocks the last card only): the link of message `1588405433695998094`, so
`scripts/voice-fixtures` can pull its voice notes. Bots cannot list direct messages, so if the
message is a DM between people, those notes must be forwarded into a channel Blitz can read.

Capability gaps (blood-app rule): speech inference and Opus decoding do not exist in Blood.
Both live in `hex`, called through `std.sys.Process` (`.Process`, already granted to `bot`).
Attachment download stays in Blood with `http.Client`. The cog's `package.blood` lists `discord`
and `http`; `package.lock` already pins `http`.

## Prior art

| Repo | Licence | What is taken |
|---|---|---|
| Cog-Creators/Red-DiscordBot | GPL-3.0 | Concept only: a cog holds commands, listeners and its own settings, and loads by name. No code. |
| EthanC/Eavesdrop | AGPL-3.0 | Voice notes and media transcribed by a local engine. Behaviour reference. |
| zatomos/Speech-to-text_bot | none stated | Transcript cache keyed by message, `/transcribe <id>`. |
| partyhatgg/yapper | none stated | Per-guild toggle, opt-out, long-text fallback. Later. |
| anomalyco/hex | MIT | The transcriber binary, called as a CLI. No code copied. |

## Design

```blood
// blitzcord/config.blood
/// A cog switched on or off in `config.json`, under `cogs`.
pub struct CogEntry { pub name: str, pub enabled: bool, /// The cog's object, as compact JSON text. pub settings: str }
pub cogs: Vec<CogEntry>                    // on Config, sorted by name; no "cogs" key = empty
pub fn Config.cog(c: Config, name: str) -> Option<CogEntry>

// blitzcord/start.blood
pub fn blitzcord.start_with_voice<A: discord.Events, E: std.Show>(
    options: discord.Options, tick: discord.rest.Client -> (),
    on: (discord.Context, A) -> Result<(), E>, transcribe: (str) -> Result<str, str>) -> u8 needs { Io }
// argv[0] == "voice": DIR = argv[1] ?? "."; each *.ogg prints "<file>\t<secs>s\t<text>";
// exit 0 only when every file gave text. Needs no config and no token. start and start_with stay as they are.

// cogs/transcribe/  (package "transcribe"; deps discord, http)
@derive(std.Json)
pub struct Settings {
    pub model: str = "",                         // "" = Hex's selected model
    pub language: str = "",                      // "" = Hex's saved language
    pub channels: Vec<discord.ChannelId> = [],   // [] = every channel the bot reads
    pub forward_to: Option<discord.ChannelId> = .None,
    pub max_bytes: u64 = 25_000_000,
    pub timeout_ms: u64 = 120_000,
}
pub fn Settings.parse(json: str) -> Settings fails { str }
pub fn is_voice(m: discord.Message) -> bool                  // flag bit 13, or any attachment whose content_type starts with "audio/"
pub fn attachments_of(m: discord.Message) -> Vec<discord.Attachment>   // direct, then message_snapshots[*].message.attachments
pub fn Settings.wants(s: Settings, m: discord.Message) -> bool          // not a bot, is_voice, channel listed or list empty
@derive(std.Json) pub struct Reply { pub version: u64 = 0, pub status: str = "", pub text: str = "" }
pub struct Transcript { pub text: str, pub secs: f64 }
pub fn transcribe_file(path: str, s: Settings) -> Result<Transcript, str>       // hex.blood
pub fn download(url: str, to: str, max_bytes: u64) -> Result<(), str>           // download.blood
pub struct Store; pub fn Store.open(path: str) -> Store; pub fn Store.has(Store, id: u64) -> bool
pub fn Store.put(Store, entry: Kept)                                              // store.blood, voice-cache/transcripts.json
@derive(discord.Events) pub enum Events { Transcribe(Transcribe) }
@derive(discord.SlashCommand) @discord.SlashCommand(alias: "t")
pub struct Transcribe { /// Message link, or the message's ID in this channel  pub message: str }
pub struct Cog { pub settings: Settings, pub store: Store, pub home: str }
pub fn Cog.open(settings: Settings, home: str) -> Cog
pub fn Cog.on_message(cog: Cog, ctx: discord.Context, m: discord.Message) needs { discord.Io } fails { discord.Error }
pub fn Cog.run_job(cog: Cog, api: discord.rest.Client, job: Job) -> Result<(), str>
pub fn Events.on(e: Events, ctx: discord.Context, cog: Cog) needs { discord.Io } fails { discord.Error }
pub fn parse_link(text: str) -> Result<(discord.ChannelId, discord.MessageId), str>
```

Flow of one voice note:

1. `MESSAGE_CREATE`. Bots' messages are ignored. `is_voice` or a snapshot attachment picks it;
   `wants` checks the channel list.
2. `Store.has(attachment id)` is true: stop. This stops repeats after a resume or restart.
3. The job runs off the event thread: `fork { cog.run_job(api, job) }`. If Blood refuses to share
   `api` or `store` with that thread, run jobs from `tick` instead (up to 15 s later); the
   done-check is the same.
4. `run_job`: `download` to `voice-cache/<attachment id>.ogg`; `transcribe_file`; reply in the
   channel with `🎙 <text>`, `reply_to` the voice message, `allowed_mentions` none; when
   `forward_to` is set, post `🎙 <@author> in <#channel>: <text> (<jump url>)` there; `Store.put`;
   delete the `.ogg`. The transcript stays; the audio does not.
5. On failure, retry on each later tick, 3 times, then reply once: "I couldn't transcribe that
   voice note." `hex` exit 4 replies "I heard no speech in that voice note." and is not retried.

`/t message:` accepts `https://discord.com/channels/<server or @me>/<channel>/<message>` or a
bare ID (same channel as the command). It calls `Client.get_message` for a fresh signed URL,
then the same job, replying to that message.

`config.json` gains one optional key:

```json
"cogs": {
  "transcribe": { "enabled": true, "model": "", "language": "", "channels": [], "forward_to": "" }
}
```

## Cards

Run in this order. Each card: write the test, see it fail for the stated reason, write the least
code, run the done-check, commit. Done-check is always `scripts/check FILE MIN`, which prints
`PASS FILE N tests`. A worker stops after 3 failed attempts at one step.

Before any card, the orchestrator runs the **`pre`** step so the contract files exist:

- **`pre`**: goal: the workspace accepts cog folders.
  Files: `workspace.blood` (`members` gains `"cogs/*"`), `.gitignore` (gains `/voice-cache/`),
  `scripts/blitzcord.service` (gains `Environment=PATH=%h/.local/bin:/usr/local/bin:/usr/bin`),
  `cogs/transcribe/package.blood`, `cogs/transcribe/transcribe.blood` (namespace and `Settings` only).
  `package.blood`:
  ```blood
  Package {
      name: "transcribe"
      version: "0.1.0"
      caps: [.Clock, .Env, .Fs, .Net, .Process, .Random, .Scheduler, .Stdio]
      deps: [
          Dep { name: "discord", caps: [.Clock, .Env, .Fs, .Net, .Process, .Random, .Scheduler, .Stdio] }
          Dep { name: "http", source: .Blood, caps: [.Clock, .Fs, .Net, .Random] }
      ]
  }
  ```
  Done-check: `blood check` exits 0. If a package with one struct is refused, move `Settings`
  into the `cog-skeleton` card and leave `transcribe.blood` with its namespace line.
  Commit: `chore(cogs): make room for cog packages`.

- **`cog-config`**: goal: `"cogs"` in `config.json` becomes `Config.cogs`.
  Files: `blitzcord/config.blood`, `blitzcord/config_tests.blood`. Forbidden: `start.blood`.
  Steps: `ConfigFile` gains `cogs: std.json.Value = .Null` (or read the key with
  `std.json.decode_value_bytes`); `parse_config` turns each object member into a `CogEntry`, where
  a missing or true `enabled` is on; `settings` is the member re-encoded with `Value.encode()`.
  Tests: two entries sorted by name with the right `enabled` flags; `settings` of one contains
  `"model":"small"`; a config without `cogs` loads with no entries (today's config keeps working);
  `cog("transcribe")` is `.Some`, `cog("nope")` is `.None`; `"cogs": []` fails naming `cogs`;
  `Show` of the config never contains the token.
  Done-check: `scripts/check blitzcord/config.blood 14`. Commit: `feat(config): read cog switches from config.json`.

- **`voice-mode`**: goal: `scripts/run.sh voice DIR` transcribes offline.
  Files: `blitzcord/start.blood`, `blitzcord/start_tests.blood`, `scripts/run.sh` (usage text).
  Steps: add `start_with_voice`; `argv[0] == "voice"` reads `DIR` from `argv[1]`, default `"."`,
  sorts the `*.ogg` names, calls `transcribe(path)` on each and prints
  `<file>\t<secs>s\t<text>`; returns 0 only when every text is non-empty; a missing folder prints
  `no such folder: DIR` and returns 1. `USAGE` and the `run.sh` help gain the `voice` line.
  Tests: usage lists `voice`; missing folder exits 1 with that line; two files where the closure
  returns `""` for one exits 1 and prints both lines; all non-empty exits 0; `try` still works
  without a config.
  Done-check: `scripts/check blitzcord/start.blood 11`. Commit: `feat(start): add offline voice mode`.

- **`cog-skeleton`**: goal: the cog knows a voice note and its own settings.
  Files: `cogs/transcribe/transcribe.blood`, `cogs/transcribe/transcribe_tests.blood`,
  `scripts/test` (a `group cogs cogs` line), `scripts/check` (treat `cogs/*` like `bot/*` for the
  `unwired_export` lint).
  Steps: `Settings.parse` (wrong type fails naming the key and the fix); `is_voice`;
  `attachments_of`; `wants`. Tests build messages with `discord.Event.from_json("MESSAGE_CREATE", ..)`
  and use `"flags":8192`: a voice note is voice; a text message is not; an `audio/ogg`
  attachment without the flag is voice; a forwarded message whose `message_snapshots[0].message`
  has an attachment yields that attachment; a bot author is not wanted; a channel list that
  excludes the message's channel is not wanted; an empty list wants it; each `Settings` default.
  Done-check: `scripts/check cogs/transcribe/transcribe.blood 9`. Commit: `feat(cogs): add transcribe settings and voice detection`.

- **`cog-hex`**: goal: one `.ogg` file becomes text through `hex`.
  Files: `cogs/transcribe/hex.blood`, `cogs/transcribe/hex_tests.blood`,
  `cogs/transcribe/fixtures/jfk.ogg`.
  Fixture: 11 s public-domain speech (openai/whisper `tests/jfk.flac`, MIT repo) as Ogg/Opus:
  `ffmpeg -i jfk.flac -c:a libopus -b:a 32k -application voip -f ogg jfk.ogg` (45 KB; a copy is
  at `/tmp/opencode/blitzcord-probe-audio/` today; regenerating it is a download, so ask first).
  Steps:
  ```blood
  let cmd = std.sys.command("hex")
  cmd.args = ["transcribe", "--json", path.clone()]
  if !s.model.is_empty() { cmd.args.push("--model"); cmd.args.push(s.model.clone()) }
  if !s.language.is_empty() { cmd.args.push("--language"); cmd.args.push(s.language.clone()) }
  cmd.timeout_ns = s.timeout_ms * 1_000_000
  let out = std.sys.Process.run(cmd) catch {
      std.sys.Nonzero { output: e } => return .Err(trim(e.stderr)),   // exit 4 arrives here too: map "no speech" to Err("no speech")
      e => return .Err("can't run hex: is it on PATH? (${e})"),
  }
  let reply: Reply = std.json.decode(out.stdout) catch { _ => return .Err("hex printed no reply I could read") }
  if reply.version != 6 { return .Err("hex reply version ${reply.version}, expected 6") }
  .Ok(Transcript { text: reply.text.trim().to_owned(), secs: out.elapsed_ms.to_f64() / 1000.0 })
  ```
  Tests: the fixture gives text containing `ask not what your country`; `RunBudget`: a
  `std.sys.Process.Test` layer or a 1-byte `.ogg` returns an `Err` that is not empty; a missing
  path returns an `Err` naming the path; `Reply` decodes the JSON above with unknown keys skipped.
  Done-check: `scripts/check cogs/transcribe/hex.blood 4`. Commit: `feat(cogs): transcribe an ogg file with local hex`.

- **`cog-download`**: goal: a signed CDN URL becomes a local file.
  Files: `cogs/transcribe/download.blood`, `cogs/transcribe/download_tests.blood`.
  Steps: `http.ClientRequest.new(.Get, url)` with a 60 s timeout; `http.Client.execute`; status
  other than 200 is an error with the status; body longer than `max_bytes` is an error;
  `std.sys.Fs.write_atomic(to, body)`. Tests use `provide { http.Client.Stub(config) }` with
  `ClientStubCtrl.on_get` / `on_bytes`: 200 writes the bytes; 404 is an error with 404; an
  oversized body is an error.
  Done-check: `scripts/check cogs/transcribe/download.blood 4`. Commit: `feat(cogs): download a voice note`.

- **`cog-store`**: goal: transcripts are kept by attachment id.
  Files: `cogs/transcribe/store.blood`, `cogs/transcribe/store_tests.blood`.
  Steps: follow `bot/reminders.blood`: `std.sys.Fs.write_atomic`, mode 600, a corrupt file is an
  error and is never replaced. `Kept { attachment: u64, message: u64, channel: u64, text: str }`.
  Tests: empty store has nothing; put then reopen keeps the entry; a corrupt file fails.
  Done-check: `scripts/check cogs/transcribe/store.blood 5`. Commit: `feat(cogs): keep transcripts by attachment id`.

- **`cog-flow`**: goal: a voice note becomes a replied transcript.
  Files: `cogs/transcribe/transcribe.blood`, `cogs/transcribe/transcribe_tests.blood`,
  `cogs/transcribe/events.blood`, `cogs/transcribe/events_tests.blood`.
  Steps: `Cog`, `Cog.open`, `Job`, `Cog.on_message`, `Cog.run_job` (download, `transcribe_file`,
  reply, forward, store, delete audio), `Events`, `Transcribe`, `parse_link`, `Events.on`.
  The transcriber reaches `run_job` as a field `hear: (str) -> Result<Transcript, str>` so tests
  pass a closure. Tests: a voice note is enqueued once and not twice; a non-voice message is
  ignored; a stored attachment is ignored; `run_job` posts `🎙 ` text with `reply_to` and empty
  `allowed_mentions`; with `forward_to` a second message goes to that channel; an `Err` from
  `hear` posts nothing and is retried; `parse_link` handles both link forms and a bare ID, and
  rejects other text; `/t` and `/transcribe` both reach `Events.on`.
  Done-check: `scripts/check cogs/transcribe/events.blood 6`. Commit: `feat(cogs): transcribe voice notes automatically`.

- **`cog-wire`**: goal: the running bot has the cog.
  Files: `bot/package.blood`, `bot/main.blood`, `bot/main_tests.blood`, `README.md`.
  Steps: `Dep { name: "transcribe", .. }`; `enum Bot { Remind(Remind), Transcribe(transcribe.Events), Cogs(Cogs), MessageCreate(discord.Message) }`;
  `Memory.transcribe: Option<transcribe.Cog>`, `.None` when the entry is missing or disabled;
  `.Transcribe(e) => memory.transcribe is .Some(cog) => cog.on(..)`; the `MessageCreate` arm
  calls `on_message` before the mention reply; `main` passes `voice` mode
  `{ path => cog.transcribe_file(path) }`; `struct Cogs {}` replies one line per entry:
  `transcribe on`. README gains a "Cogs" section: settings table, the enable-at-next-start limit,
  `run.sh voice`, and "Add a cog" (folder, then one `Dep` line, one variant, one arm).
  Tests: with the cog enabled a voice message reaches `on_message` (assert through the store);
  with it disabled nothing is enqueued; `/cogs` lists `transcribe on`; the mention reply still
  works when the cog is on.
  Done-check: `scripts/check bot/main.blood 10`. Commit: `feat(bot): load the transcribe cog`.

- **`voice-fixtures`**: goal: the real voice notes run through the cog. **Ask user first** for the
  message link.
  Files: `scripts/voice-fixtures`, `README.md`.
  Steps: `scripts/voice-fixtures CHANNEL_ID [AFTER_MESSAGE_ID]` (bash, `curl`, `jq`): reads the
  token from `config.json` without printing it; pages `GET /channels/ID/messages?after=...&limit=100`;
  keeps messages with flag 8192 or `audio/*` attachments and the snapshots of forwarded ones;
  downloads each into `voice-cache/fixtures/<attachment id>.ogg`; writes
  `voice-cache/fixtures/index.json` with attachment id, duration and size only; creates the folder
  with mode 700; prints `saved N voice notes`. README names the smoke command.
  Done-check: `scripts/run.sh voice voice-cache/fixtures` exits 0 and prints one non-empty line
  per file. Commit: `test(cogs): smoke real voice notes`.

## Shard table

| Shard | Branch | Owned files | Depends on | Done-check |
|---|---|---|---|---|
| pre | main | `workspace.blood`, `.gitignore`, `scripts/blitzcord.service`, `cogs/transcribe/package.blood` | none | `blood check` |
| cog-config | main | `blitzcord/config*.blood` | pre | `scripts/check blitzcord/config.blood 14` |
| voice-mode | main | `blitzcord/start*.blood`, `scripts/run.sh` | pre | `scripts/check blitzcord/start.blood 11` |
| cog-skeleton | main | `cogs/transcribe/transcribe*.blood`, `scripts/test`, `scripts/check` | pre | `scripts/check cogs/transcribe/transcribe.blood 9` |
| cog-hex | main | `cogs/transcribe/hex*.blood`, `cogs/transcribe/fixtures/` | pre | `scripts/check cogs/transcribe/hex.blood 4` |
| cog-download | main | `cogs/transcribe/download*.blood` | pre | `scripts/check cogs/transcribe/download.blood 4` |
| cog-store | main | `cogs/transcribe/store*.blood` | pre | `scripts/check cogs/transcribe/store.blood 5` |
| cog-flow | main | `cogs/transcribe/transcribe*.blood`, `cogs/transcribe/events*.blood` | skeleton, hex, download, store | `scripts/check cogs/transcribe/events.blood 6` |
| cog-wire | main | `bot/*`, `README.md` | config, voice-mode, flow | `scripts/check bot/main.blood 10` |
| voice-fixtures | main | `scripts/voice-fixtures`, `README.md` | wire | `scripts/run.sh voice voice-cache/fixtures` |

`cog-config`, `voice-mode`, `cog-skeleton`, `cog-hex`, `cog-download` and `cog-store` touch
disjoint files and may run side by side, each in its own worktree under `.worktrees/`; `cog-flow`
and later run one at a time on `main`.

## Blood traps (each cost one failed run in the scratch copy)

- An `Option` field takes no `= .None`; the derive rejects it.
- Every command field needs a `///` line.
- `?` goes inside the block: `{ ctx.reply(x)? }`. A handler closure is `{ ctx, event => try f(ctx, event) }`.
- The return type comes before `needs`: `fn f(..) -> str needs {..} fails {..}`.
- A `catch` arm names its error type: `std.sys.Nonzero { output: e } => ..`.
- `dbg(x)` returns `x`; write `let _ = dbg(x)`.
- A read parameter moved into a `Vec` needs `.clone()`.
- `let c = std.sys.command("hex")`, then set fields; `Expr { .. }` on a call does not parse.
- `f.sent()` is every request; `f.reply()` is what the fake accepted.
- A test voice message uses `"flags":8192`.
- `fails { str }` is refused (`unbound_name: str is not bound`): failure types must be records. Text errors come back as `Result<T, str>` and callers `match` or `catch`, never `?`. `Settings.parse` is `-> Result<Settings, str>`.

## Worker prompt

The eight sections. A card's done-check is its Success Criteria and its files are its External
Context; neither is repeated here. The compiled prompt is [prompts/blitzcord-cogs.md](../prompts/blitzcord-cogs.md).

**Target**
- Goal: one card of this plan, finished with its PASS line and its commit.
- Expert gap the request omitted: a cog that listens with its own `MessageCreate` starves the bot; messages reach cogs through `on_message`.
- Raw material: the real voice notes behind message `1588405433695998094` (link pending), `hex transcribe --json`, and the engine files named under Context.
- Method: RED then GREEN per file, `scripts/check` as the gate, `blood map --sig` for every API.
- Outside judge: `scripts/check` PASS line, `blood check` exit 0, and `scripts/run.sh voice` on real notes.

**External Context:** this file, `prompts/blitzcord-cogs.md`, and the card's own files.

**Success Criteria:** the card's done-check passes; `blood check` exits 0; `git diff --stat` lists only the card's files; the commit subject matches the card.

**Adapter Notes:** one template with `{{card}}`, `{{done_check}}`, `{{commit}}`; values are in the Cards section. Launch command is in the prompt file. Model is the `plan` default because none was named.

**Eval Set**
- Prepared: every card's test file and done-check.
- Executed so far (scratch copy, not in the repo): cog package glob, nested Events enum, voice flag detection, `std.sys.Process.run` with a JSON reply.
- Live: `scripts/run.sh voice voice-cache/fixtures` on the real notes, after the link arrives.

**Optimization Log**
- Depth: traps list added from a real scratch run; fixture flag corrected 4096 to 8192; signed-URL refetch step; `hex` over whisper after timing both.
- Scope growth rejected: runtime cog loading, cog index, context-menu command, per-server settings, multilingual model download, whisper fallback.
- Skipped: per-card token estimates; they depend on the worker.

**Residual Risks**

- Sharing `api` and `store` with a `fork` may be refused; the fallback is jobs from `tick`.
- `hex` on PATH for a systemd unit depends on the added `Environment` line.
- The bot shares the user's `hex service`; a dictation during a bot job may queue up to about 3 s.
- `hex` `--json` version is pinned to 6; an upgrade breaks tests loudly, not silently.
- Blood's TLS is unaudited; the CDN download carries no secret, but the bot token still does.
- The fixture link is unknown; the last card waits for it.

## Checklist

- [x] Measure the claims on this machine (scratch copy, live `hex`, live CDN, live message search).
- [x] Record initial state: `git status` clean at `2777403` (orchestrator, before `pre`). Plan committed at `dd84f8d`.
- [x] `pre` (2027-01-01 11:50). `http` dep caps are `[.Clock, .Fs, .Net, .Process, .Random, .Scheduler]`, not the
  four listed above: `package.lock` pins `http` with `.Process, .Scheduler` and `blood check` fails otherwise
  (`package.lock: 'http' exceeds its package.blood edge`). `Settings` was accepted in `pre`.
- [x] `cog-config` (`372a456`, `PASS blitzcord/config.blood 16 tests`). `settings` carries `"enabled"` too; `Settings.parse` must skip unknown keys.
- [x] `voice-mode` (`e9404f1`, `PASS blitzcord/start.blood 12 tests`). Lines print to stderr.
- [x] `cog-skeleton` (`9ede6a8`, `PASS cogs/transcribe/transcribe.blood 10 tests`)
- [x] `cog-hex` (`beff65a`, `PASS cogs/transcribe/hex.blood 4 tests`). `hex --json` prints its error JSON on stdout, not stderr.
- [x] `cog-download` (`d639dc9`, `PASS cogs/transcribe/download.blood 5 tests`)
- [x] `cog-store` (`b265e40`, `PASS cogs/transcribe/store.blood 6 tests`). `Store.put` fails `discord.Error`, not `str`; mode 600 comes from `std.sys.Fs.write`. `Store.has` answers from what `Store.open` read, so a keep is not visible to `has` in the same process until reopen.
- [x] `cog-flow` (`6d6e817`, `PASS cogs/transcribe/events.blood 7 tests`). `fork` cannot take a job (`discord.rest.Client` has no `Clone`); jobs run from `tick`.
- [x] `cog-wire` (`3077010`, `PASS bot/main.blood 13 tests`, after refactor `9aaf975`). Three Blood limits forced a different shape: a `fn` field is not `Portable` (hook became `Cog.hear: str`, `""` = `hex`); `Mutex<Waiting>` made `Cog` linear, so the queue moved out to `transcribe.Queue` beside it in `Memory`; a `fn` value cannot call capful functions, so `run.sh voice` is handled in `bot/main.blood`.
- [ ] Get the message link from Kevin; run `voice-fixtures`.
- [x] Lint: `blood lint blitzcord bot cogs` exit 0, `ok: 0 lint findings` (`0c6f6e2`).
- [x] Publish files (`swarm/publish`, merged at `863d327`): `CHANGELOG.md` 0.2.0 plus 0.1.0, three
  manifests at 0.2.0 (`package.lock` keeps the pinned 0.1.0 dependency versions: bumping them fails
  `blood check` with `locked name/version mismatch`), `scripts/social-preview.mjs`,
  `assets/social-preview.png` 1280x640 237282 B.
- [x] Live metadata: GitHub description plus 10 topics set with `gh repo edit`, read back with
  `gh repo view --json description,repositoryTopics`.
- [x] Fixtures: `scripts/voice-fixtures` (exit 0 help, 2 usage, 3 token, 4 API, 5 empty, 6 I/O),
  shellcheck clean, mocked API runs prove dry-run writes nothing, rerun skips, token redacted.
- [x] Blink audit after the push (`22b39c9`): `og:description` carries the new description and
  `og:title` the repo title; the image is still GitHub's default `1200x600 58153 bytes` and the
  auditor flags the title over Google's 60-character limit, which GitHub's own
  `GitHub - blood-stack/blitzcord: ...` prefix cannot avoid.
- [x] DC13 live: `scripts/voice-fixtures 1587918452130316362` saved 14 voice notes from the hevin
  thread into `voice-cache/fixtures`, then `scripts/run.sh voice voice-cache/fixtures` printed a
  non-empty line for all 14, exit 0. The old unknown `1588405433695998094` was among them.
- [x] DC14 live: a voice note at `22:48:59Z` got the reply `🎙 This is a test for hex?` at `22:49:08Z`,
  referencing the note, so the automatic path answers in 9 s.
- [x] Bot runs as `blitzcord.service` (user unit, `enabled`, `Linger=yes`); SIGKILL at 17:37:15 gave a
  new PID at 17:38:15 with `NRestarts=1`.
- [x] 1.0.0 release: three manifests at 1.0.0, `CHANGELOG.md` 1.0.0 leading with automatic voice-note
  transcription, README pitch and card copy reworded around it, `assets/social-preview.png` regenerated
  (1280x640, 243170 B), GitHub description set to say it ships with transcription. `blood check` ok,
  `blood lint` 0 findings, groups blitzcord 52, cogs 43, bot 212 pass.
- [ ] Kevin uploading `assets/social-preview.png` at Settings → General → Social preview → Upload
  (no API exists for that setting), then rerun the Blink audit.
- [x] Final: `blood check`, `blood lint blitzcord bot cogs`, six test groups exit 0 one at a time at
  `863d327`: model 200, gateway 46, rest 88, bot 212, blitzcord 52, cogs 43, 641 tests.
  The parallel `scripts/test` cap of 300 s per group still kills `bot` under a load average over 30.

## Verification

1. Automated: each card's done-check, then `scripts/test` with all six groups passing.
2. Offline: `scripts/run.sh try "/cogs"` prints `transcribe on`.
3. Smoke on real notes (Kevin approves): `scripts/voice-fixtures <channel-id> [--after <message-id>]` then
   `scripts/run.sh voice voice-cache/fixtures`; every line has text. Proven offline on two real
   `.ogg` voice notes without Discord (62 s speech and `jfk.ogg`, exit 0, non-empty text).
4. Live (Kevin, test server): post a voice note in a watched channel; the reply arrives within
   10 s; `/t <link>` on an old voice note works; a note in an unlisted channel is ignored.
5. Privacy gate on the public repo passes before each push; nothing under `voice-cache/` is tracked.

## Risks and rollback

- Rollback unit: one commit per card; `git revert` the card's commit.
- Protected state: `config.json`, `reminders.json`, `voice-cache/` are ignored and never staged.
- Engine `discord/` is not edited; an engine need stops the card and is reported.
- The `.worktrees/` folder already holds an older worktree; parallel shards each get their own and remove it after merge.
