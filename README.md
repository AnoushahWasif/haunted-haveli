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

| Badshahi Masjid, Lahore | Faisal Mosque, Islamabad |
|---|---|
| ![Red stone prayer hall with three marble domes, a walled court and a gatehouse](docs/lahore.jpg) | ![White folded roof with lit seams between four thin minarets](docs/islamabad.jpg) |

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

The site is static. What the house looks like depends only on the time on the clock, so you can drag it both ways and the tests can check the house without a browser. The haveli, the lane, the landmarks and the restaurants are built in code. The animals, buses, trucks and rickshaws are 3D scans and models by other people, shrunk to 2.5 MB in all ([credits](#animals-and-vehicles)). If one doesn't load, its star and its page in the notebook are still there. Brick, plaster, wood, stone and grass are photographs from [Poly Haven](https://polyhaven.com/), 1.8 MB in all. If one doesn't load, the painted version stays. Laptops with a graphics chip also get soft shadows in the corners and a glow round the lamps; phones skip both.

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

The small model files are in the repo too. `node tools/models/bake.mjs FOLDER` makes them again from the originals, which you download from the links in the credits.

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
public/models/  animals and vehicles, made small
tools/models/   what makes them small
src/ui/         ghost card, guest book, name tags
e2e/            browser tests, laptop and phone size
```

## Tests

115 unit tests for the site, 67 for the pipeline, and 19 browser tests run at two screen sizes. The browser tests check that each night ends on the recorded number of tries, that HTML typed by an attacker stays text, that a damaged night file gives a clear message, that no model has a broken point, and that axe finds no accessibility faults. They run again on the live site after each deploy.

## Limits

- Three days from 2019, not live attacks.
- The servers were fakes that pretend to run commands. A miner "set up" here never ran.
- One ghost is one address. That's usually a hacked computer, so it says nothing about who was behind it, and the site shows no countries.
- Most visits last seconds. Ghosts stay longer on screen than they did, and only some fit at once. The counters include everyone.
- Restaurant prices come from menu sites, not from the restaurants, and go out of date.
- Some animals are a close relative reshaped and painted to match, not a scan of the species itself. They are also drawn far bigger than life, so you can find them.
- The restaurants are small buildings in the right style, not copies of the real ones.
- The house follows old Lahore havelis in general. It isn't a copy of a real building. The landmarks on the road are small, simplified versions, and a drive of over 300 km takes half a minute.

## Data

[CyberLab honeynet dataset](https://doi.org/10.5281/zenodo.3687527) by Urban Sedlar, Matej Kren, Leon Štefanič Južnič and Mojca Volk, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Sorted and shortened, with private parts removed.

The photographed surfaces are [CC0](https://creativecommons.org/publicdomain/zero/1.0/) from Poly Haven: medieval_red_brick, worn_brick_floor, patterned_brick_floor_02, white_plaster_rough_01, wood_table_worn, leafy_grass, dirt, asphalt_02 and seaworn_sandstone_brick, shrunk and recoloured.

### Animals and vehicles

These started as scans and models that other people share. I made them smaller and changed some into a close relative, because I couldn't find an open scan of every species. All are [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), except the buzzard, which is CC0.

| On the road | Made from | By | Changed |
|---|---|---|---|
| Black kite | [Rough-legged buzzard](https://sketchfab.com/3d-models/e440e7d726f3411aa81ae37b10357124) | Virtual Museums of Małopolska | darkened, tail forked |
| Spotted owlet | [Eastern Screech Owl](https://sketchfab.com/3d-models/1b34de1b8208495abb37b4b629c1f8a3) | Innovation Studio | greyed a little |
| Indian grey hornbill | [Sage Grouse](https://sketchfab.com/3d-models/de11e621287842619196e18ea0a155f8) | Innovation Studio | slimmed, greyed, beak added |
| Flying foxes | [Bat, Kelelawar](https://sketchfab.com/3d-models/01a0487f34fd4c6598159d2c55259dca) | denys4624 | wings folded |
| Leopard | [Bobcat](https://sketchfab.com/3d-models/c478395f3d5f4effa62224aadf2bb89c) | Innovation Studio | leopard coat and tail added |
| Rhesus monkey | [Realsitic Monkey](https://sketchfab.com/3d-models/50e4b1da03494429b1265fc095f2c530) | TdoubleU8 | fur colour warmed |
| Porcupine | [Guinea pig](https://sketchfab.com/3d-models/e2613341a1664ddfbaccdbb9fb8ee362) | Jom | darkened, quills added |
| Kalij pheasant | [190402 Pheasant](https://sketchfab.com/3d-models/65d2444648ce4bd8850525de1b8bacee) | clementvalla1 | recoloured |
| Barking deer | [Black-fronted Duiker, taxidermy NSMT-M32047](https://sketchfab.com/3d-models/4ee6963010244d129517b264b9525f6f) | Kent MORI @rojohaku | antlers added |
| Buses | [Bus USSR - low](https://sketchfab.com/3d-models/c7cb694adeea44b2accb97946fb5d5e7) | Milionna | only made smaller |
| Trucks | [Paki Low Poly Truck](https://sketchfab.com/3d-models/b2d83b8170344f8eb4898eccd4032737) | Muhammad Ali | back panel redrawn |
| Rickshaws | [Low poly QINGQI Rickshaw for Mobile games](https://sketchfab.com/3d-models/99a87f79f5bb45ab83d6379d98cf9838) | Junaid_shakoor | only made smaller |

The Innovation Studio scans are of specimens at the Carnegie Museum of Natural History, and the deer is at the National Museum of Nature and Science in Tokyo.

The two mosques were built by looking at photographs on Wikimedia Commons, mainly [Badshahi Masjid by Romero Maia](https://en.wikipedia.org/wiki/File:Badshahi_Mosque_front_picture.jpg) and [Faisal Mosque by Ali Mujtaba](https://en.wikipedia.org/wiki/File:Ali_Mujtaba_WLM2015_FAISAL_MOSQUE_m_10.jpg). No photo is used in the game.

The haveli's balconies, painted walls, doorway and roof tower follow photographs of two real ones: the Haveli of Nau Nihal Singh in Lahore, by [Guilhem Vellut](https://commons.wikimedia.org/wiki/File:Nau_Nihal_Singh%27s_haveli,_now_Victoria_Girls_High_School,_Lahore.jpg) and the [Walled City of Lahore Authority](https://commons.wikimedia.org/wiki/File:Haveli_of_Nau_Nihal_Singh_7_(WCLA).jpg), and [Omar Hayat Mahal](https://commons.wikimedia.org/wiki/File:OHLFrontDoorView.JPG) in Chiniot. It isn't a copy of either, and the patterns are painted in code.

## License

Code: [MIT](LICENSE). The recordings, models and photographs keep their own licences, above.
