# Haunted Haveli

Real hackers broke into fake servers. This replays what they did, as ghosts in a 3D Lahore haveli.

**[Open the haveli](https://anoushahwasif.github.io/haunted-haveli/)** (works on a phone, nothing to install)

[![The haveli at night, with ghosts at the gate and in the courtyard](docs/haveli.jpg)](https://anoushahwasif.github.io/haunted-haveli/)

Attack logs are thousands of lines that mean nothing to most people. Here, someone guessing passwords is a ghost knocking at the gate. Someone who changes the password swaps the lock. Someone who sets up a crypto miner digs up the garden. Click any ghost to read exactly what it typed, explained in plain words.

Every ghost, command and number comes from a public recording. None of it is invented.

## What you can do

- Watch Halloween 2019, the night before or the night after. Drag the clock to any minute.
- Press "Tell me the story" for a one-minute tour of the night.
- Follow the road from Lahore to Islamabad and see who used the house to reach other computers.
- Look for what’s hidden along the road: owls, a leopard, October flowers and three real restaurants with their prices.
- Turn on a defence and see which of the real break-ins it would have stopped.
- Click a ghost to see its commands, what each one does and the matching [MITRE ATT&CK](https://attack.mitre.org/) technique.
- Open the guest book for everyone who came, as a plain list. It also takes over when a device can't draw 3D.
- Spot the regulars: a ghost with a marigold garland came on an earlier night too.
- Turn on the sound. The knocking gets faster when the gate really was busier.
- Use it all from a keyboard.

| | |
|---|---|
| ![A digger's card, listing the commands it typed](docs/ghost-card.jpg) | ![The same card on a phone](docs/phone.jpg) |

## Would a defence have helped?

![The gate shut and barred, a watchman beside it, and ghosts stuck outside](docs/guards.jpg)

Attack maps show you the attacks. This one also lets you do something about them: switch on a defence, and the ghosts it would have stopped are left standing at the gate. Their boxes, locks and holes vanish from the house.

On Halloween, 446 computers got in. Each rule was run over their real tries, in order:

| Defence | Kept out | Files left behind |
|---|---|---|
| None | 0 of 446 | 1,313 |
| Block an address after 3 wrong passwords | 99 (22%) | 204 |
| No root login | 247 (55%) | 7 |
| Both | 331 (74%) | 6 |
| Keys only, no passwords | 444 (99.6%) | 1 |

Blocking after a few wrong tries is common advice, and on its own it stopped the fewest: most of them guessed right before the third miss. The 2 that keys didn't stop were already inside when the day began, so their login isn't in the recording.

These servers accept easy passwords on purpose, so more people got in than would at a well-kept one. And nobody can know what a blocked attacker would have tried next.

## The road to Islamabad

![A road from the Badshahi Masjid to Faisal Mosque, with ghosts riding buses and painted trucks through a toll plaza](docs/road.jpg)

Breaking in is often only the first half. Some visitors didn't want the server at all: they asked it to pass their traffic on, so that an attack on someone else would look like it came from here. They take the road out of Lahore.

| Halloween | Requests |
|---|---|
| To websites | 6,035 |
| To email servers | 5,363 |
| Anywhere else | 1,985 |
| **All, from 38 visitors** | **13,383** |

The toll plaza is the defence. Stop email, or close it: a server that passes nothing on can't be used against anyone else. The recording has the port each request was for, which is how they're sorted, but not what was in it. The fake servers only pretended to pass anything on, so none of it arrived. The two cities are there for the picture, and nobody knows where these were really going.

### Things to find

![A spotted owlet on an old wall by the Badshahi Masjid, with its name in Urdu](docs/finds.jpg)

Sixteen animals, flowers, insects and places to eat are hidden at the two ends of the road. Tap one and it goes in your field notebook, with its name in English and Urdu, one fact and the source. The species were each recorded in or near that city, or grow there. The restaurants are real, with a few dishes and the price as it was listed on the date shown. They have nothing to do with the attacks, and the notebook says so. What you've found is kept in your own browser and sent nowhere.

## The three nights

| | 30 October | Halloween | 1 November |
|---|---|---|---|
| Computers that came | 1,109 | 1,085 | 974 |
| Password tries | 89,543 | 73,079 | 73,042 |
| Files left behind | 1,087 | 1,313 | 928 |
| Locks changed | 1,314 | 1,509 | 1,094 |
| Miner set-ups | 1,079 | 1,313 | 917 |

What stands out:

- On Halloween, 225 of the visitors had been there the night before.
- The biggest crew that night was 141 computers typing the same commands, 968 visits between them.
- 180 of the 185 diggers that night carried `dota.tar.gz`, a file [Trend Micro tied to a group called Outlaw](https://www.trendmicro.com/en_us/research/19/f/outlaw-hacking-groups-botnet-observed-spreading-miner-perl-based-backdoor.html).

## How it works

```mermaid
flowchart LR
  Z[(CyberLab<br/>recordings)] -->|checksum| C[Convert]
  C --> H[honeylab:<br/>sessions, ATT&CK tags]
  H --> S[Sort into ghosts,<br/>explain commands]
  S --> G{Privacy gate}
  G -->|clean| N[/night JSON/]
  G -->|secret left| X[Stop]
  N --> P[House at time t]
  P --> V[3D scene]
  P --> L[Guest book]
```

A Python pipeline turns the raw recordings into one JSON file per night. It uses [home-security-lab](https://github.com/AnoushahWasif/home-security-lab), my honeypot log project, to rebuild sessions and tag techniques. The explanations are written by rules, not by an AI model, and a command no rule knows says so. That's 2 of 2,276.

The site is static. What the house looks like depends only on the time on the clock, so you can drag it both ways and the tests can check the house without a browser. The haveli, the lane and the road are built in code, with no 3D models. Brick, plaster, wood, stone and grass are photographs from [Poly Haven](https://polyhaven.com/), 1.8 MB in all. If one doesn't load, the painted version stays. Laptops with a graphics chip also get soft shadows in the corners and a glow round the lamps; phones skip both.

**Safety.** The commands were typed by attackers, so they are treated as hostile: they only ever go on the page as text, under a strict Content-Security-Policy. Addresses, keys and the passwords attackers set are replaced with labels, a guessed password is listed only if at least 25 computers tried it, and the pipeline refuses to write a file that still has one. No malware is stored, linked or run.

More in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md), including the threat model.

## Stack

TypeScript, three.js, Vite, Vitest, Playwright, axe. Python with uv, pytest and ruff for the pipeline. GitHub Actions and Pages.

## Run it

Needs Node 22 or newer.

```sh
npm ci
npm run dev        # http://localhost:5173/haunted-haveli/
npm test           # unit tests
npm run e2e        # browser tests (npx playwright install chromium first)
```

The night files are in the repo. To rebuild them from the recordings (needs [uv](https://docs.astral.sh/uv/), takes about 3 minutes after the download):

```sh
cd pipeline
uv run haunt build
```

## What's where

```
pipeline/       recordings in, night files out
public/nights/  the three night files
src/plan.ts     who is in the house at a given time
src/path.ts     where each ghost stands and what it's doing
src/scene/      the haveli, the mohalla, the ghosts, the road
src/road.ts     who is on the road at a given time
src/finds.ts    what is hidden along the road, with sources
src/ui/         ghost card, guest book, name tags
e2e/            browser tests, laptop and phone size
```

## Tests

82 unit tests for the site, 67 for the pipeline, and 17 browser tests run at two screen sizes. The browser tests check that each night ends on the recorded number of tries, that HTML typed by an attacker stays text, that a damaged night file gives a clear message, and that axe finds no accessibility faults. They run again on the live site after each deploy.

## Limits

- Three days from 2019, not live attacks.
- The servers were fakes that pretend to run commands. A miner "set up" here never ran.
- One ghost is one address. That's usually a hacked computer, so it says nothing about who was behind it, and the site shows no countries.
- Most visits last seconds. Ghosts stay longer on screen than they did, and only some fit at once. The counters include everyone.
- Restaurant prices come from menu sites, not from the restaurants, and go out of date.
- The house follows old Lahore havelis in general. It isn't a copy of a real building. The landmarks on the road are small, simplified versions, and a drive of over 300 km takes half a minute.

## Data

[CyberLab honeynet dataset](https://doi.org/10.5281/zenodo.3687527) by Urban Sedlar, Matej Kren, Leon Štefanič Južnič and Mojca Volk, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Sorted and shortened, with private parts removed.

The photographed surfaces are [CC0](https://creativecommons.org/publicdomain/zero/1.0/) from Poly Haven: medieval_red_brick, worn_brick_floor, patterned_brick_floor_02, white_plaster_rough_01, wood_table_worn, leafy_grass, dirt, asphalt_02 and seaworn_sandstone_brick, shrunk and recoloured.

## License

Code: [MIT](LICENSE).
