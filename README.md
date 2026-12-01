# Agent Alchemy

**Watch your coding agents work a summoning circle, and keep the spirits they call up.**

Agent Alchemy is a retheme of [Agent Office](https://github.com/NosytLabs/agent-office) by Nosyt Labs, which grew out of the pixel office in Teknium and Nous Research's Hermes work. Their office shows you what Hermes, OpenCode, Claude Code, Codex and Gemini CLI are doing. I took that and asked what it would look like as a temple: your agents stand around the circle from the *Key of Solomon*, the elements hold their quarters, and each turn of real work binds a spirit.

![Two binding ceremonies, step by step: a common spirit above, a rare one with its seal breaking below](docs/screenshots/binding-ceremony.png)

## What is different here

- **The Summoning Chamber.** The center is the circle from Mathers' 1889 *Key of Solomon*, taken from the Wellcome Collection scan. Air, Fire, Water and Earth keep their Golden Dawn quarters.
- **164 spirits to bind.** The 72 of the Goetia (four of them in a second form), nine angelic orders with eight mantles each, and sixteen other angelic forms. 48 are rare. The first tool call of a turn binds one, with a one in five chance of a rare, and every five achievements earn a seal that guarantees one.
- **The Binding Ceremony.** When a spirit is bound the ring lights, the sigil burns in and it rises out of the circle. A rare one takes the whole room dark.
- **The Descent.** A roguelike where the only spirits you can meet are the ones your agents have already bound. Everything else is a nameless shade until you earn it.

  ![The Descent, with every spirit unlocked for the picture](docs/screenshots/the-descent.png)
- **The Unwritten Atlas.** A combining game by [NobleStripes](https://github.com/NobleStripes/Alchemy-Game), included unmodified in the arcade.
- **The Bestiary.** What you have bound, what is still a silhouette, and which tool call brought each one in.
- **The Great Work.** Progress through the degrees, with the seals it earns you.

Almost everything the original does is still here: tokens, cost estimates, activity, and who is waiting on you. The rest of the [documentation](docs/README.md) and the site folder still come from Agent Office and use its name.

## Run it

Python 3.10 or newer, no build step:

```sh
git clone https://github.com/MichaelAPerry/agent-alchemy
cd agent-alchemy
python3 demo_feed.py    # made-up activity, http://127.0.0.1:8114
python3 run.py          # your own agents, http://127.0.0.1:8113
```

To connect your agents, preview first with `python3 install.py --dry-run`, then choose one, for example `python3 install.py --only claude`. A Docker setup is in [deploy/](deploy/).

## Privacy

It runs on your own machine and answers only to your own machine. The Bestiary stores which spirit, when, and which platform and tool. It does not send your session ids to the page.

## How it was made

I'm a computer and IT teacher and a hobbyist, not a game developer. The direction and the final calls are mine. Codex built the first retheme, the binding ceremony and The Descent, and generated the spirit art, a boxed DeepSeek worker built most of the Bestiary, and Claude Code reviewed it, fixed it and tested it. The Solomonic circle is a public domain scan. The Goetic names follow Mathers and Crowley.

## Credit and license

MIT, with the original notice kept in [LICENSE](LICENSE). The original is the work of Nosyt Labs, Teknium and Nous Research, and if you want the plain office you should go use theirs. This repository starts from their commit 111b56e as one fresh commit. Sources are in [web/assets/ritual/SOURCES.md](web/assets/ritual/SOURCES.md) and [web/assets/ATTRIBUTION.md](web/assets/ATTRIBUTION.md).
