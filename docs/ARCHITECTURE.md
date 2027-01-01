# Haunted Haveli: design

A fake server was left open on the internet, and people broke into it. This project replays those real, recorded break-ins as ghosts in a 3D haveli. Someone guessing passwords is a ghost knocking at the gate. Someone changing the password is a ghost swapping the locks. Click a ghost to read what it typed, in plain words.

The point is to make attack logs understandable to anyone in ten seconds, without making anything up: every ghost, number and command comes from the recording.

## Context

- **The recordings** are the [CyberLab honeynet dataset](https://doi.org/10.5281/zenodo.3687527) (Sedlar, Kren, Štefanič Južnič and Volk, CC BY 4.0): about 50 fake servers running [Cowrie](https://github.com/cowrie/cowrie), May 2019 to February 2020, one file per day.
- **The sorting** is done by [home-security-lab](https://github.com/AnoushahWasif/home-security-lab), my honeypot log pipeline. It rebuilds sessions and tags MITRE ATT&CK techniques, each with its evidence.
- **The site** is static, on GitHub Pages. There is no server, no account and no tracking.

## Components

| Part | What it does | Where |
|---|---|---|
| Fetcher | Downloads the chosen days and checks each against a pinned checksum | `pipeline/`, my laptop |
| Converter | Turns the dataset's own format into Cowrie events | `pipeline/` |
| Sorter | Groups sessions by visitor, decides what each one did, explains each command | `pipeline/`, using `honeylab` |
| Privacy gate | Removes addresses, hosts, passwords and keys, then refuses to write a file that still has one | `pipeline/` |
| Night files | One JSON file per night: the only thing the site reads | `public/nights/` |
| House state | Works out who is in the house, and what it looks like, at any moment | `src/` |
| Scene | Draws that state with three.js, with the neighbourhood round it. Lowers its own sharpness when frames are slow | `src/scene/` |
| Page | Clock, ghost card, guest book (a plain list) | `src/ui/` |

```mermaid
flowchart LR
  Z[(CyberLab dataset<br/>Zenodo)] -->|checksum| F[Fetch]
  F --> C[Convert to<br/>Cowrie events]
  C --> H[honeylab:<br/>sessions, ATT&CK tags]
  H --> S[Sort into ghosts,<br/>explain commands]
  S --> G{Privacy gate}
  G -->|clean| N[/night JSON/]
  G -->|address or secret left| X[Stop, write nothing]
  N --> P[House state at time t]
  P --> V[3D scene]
  P --> L[Guest book list]
```

## From log to ghost

One ghost is one visitor (one source address) on one night. What it does in the house follows what it did on the server, in the order it did it:

| On the server | In the haveli | Decided by |
|---|---|---|
| Tries passwords | Knocks at the gate | any login try |
| Gets in | The gate opens | a login the honeypot accepted |
| Asks what machine this is | Walks through the rooms, opening drawers | T1082 and other look-around commands |
| Changes the password or adds its own key | Changes the lock | T1531, T1098.004, T1136.001 |
| Wipes the command history | Sweeps its footprints | T1070.003 |
| Brings in a file | Leaves a cursed box | T1105, or a script hidden in base64 |
| Starts a crypto miner | Digs up the garden | T1496, or unpacking the `dota` miner kit |
| Uses the server to reach somewhere else | Walks in and straight out through the back wall, and takes the road to Islamabad | a forwarding request |

A ghost is named after the most serious thing it did: Digger, Gift Giver, Locksmith, Wanderer, Passer-through, Peeker (got in, did nothing) or Knocker.

The house remembers. Boxes, holes and changed locks stay until the end of the night, and a visitor seen on an earlier night is marked as having been here before.

## Decisions

1. **Recorded attacks first, a live honeypot later.** The recordings work for every visitor, cost nothing and can be checked by anyone. A live house needs a paid server, so it's a separate last step.
2. **State is a pure function of time.** `houseAt(night, t)` returns everything on screen. That makes the clock scrubbable in both directions and lets tests check the house without a browser.
3. **The pipeline explains, the site only displays.** Plain-word explanations are written by rules in the pipeline and stored with the command. A command no rule knows says so. No AI model writes them, so nothing is guessed.
4. **No countries.** The dataset guesses a country from the address. The address is usually a hacked computer and not the attacker's, so a flag would be misleading.
5. **Honest stretching.** Most visits last a few seconds. On screen a ghost stays longer than it really did, and only some fit at once. The page says both, and the counters always count everyone.
6. **A list for everyone.** The guest book shows the same ghosts as text, for screen readers, for keyboards and for devices without WebGL.

7. **Defences are replayed, not simulated.** The servers let people in on purpose, so nothing was really refused. The pipeline runs each rule over the recorded tries, per server and in order, and stores who would still have got in. The site only looks the answer up. It can't say what an attacker would have done after being refused, and the page says so.

8. **The road is a second scene, not a bigger one.** It has its own lights and camera limits and is built after the haveli is on screen, so the haveli loads as fast as before. A laptop with a graphics chip builds it in the background; a phone waits until someone goes there. Its materials are compiled before the first frame, because drawing at once stopped the page for over three seconds. Its state is also a pure function of time.

9. **Decoration never looks like data.** The animals and restaurants are in their own file, carry their own sources and never appear in the haveli. A price can't be added without the date it was listed: a test fails.

10. **Photographs over paint, never instead of it.** The scene starts with surfaces painted in code and swaps in photographs as they arrive. Nothing waits for them, and a missing file changes only the look. Camera effects need a graphics chip and are the first thing dropped when frames get slow. They load before the first frame because they decide how every material is compiled.
11. **Models are baked ahead, not read in the browser.** Downloaded models were up to 55 MB each. `tools/models` crops, thins and repaints each one once, and saves a shape file and a picture, under 330 KB together. The site then needs no model reader, and its Content-Security-Policy stays as strict as before. Only CC0 and CC BY models are used. The ghosts carry the data, so they are always drawn, and vehicles arrive under them.
12. **One bad pixel can't take the picture.** A point that faces nowhere draws as a broken value, and the glow would spread it over the whole screen. A test checks every point of every model, and the glow skips broken values.

## Privacy and safety

| Threat | Example | What stops it |
|---|---|---|
| Spoofing | A changed dataset file is swapped in | Pinned checksum per day, checked before reading |
| Tampering | An attacker's command contains HTML or control characters | Escaped in the pipeline, put on the page with `textContent` only, strict Content-Security-Policy, lint rule against HTML strings |
| Repudiation | "You made these numbers up" | The pipeline is in the repo, the days are named, and running it again gives the same files |
| Information disclosure | An address, someone's leaked password or an SSH key ends up on the site | All of them are replaced with a label. The gate scans the finished file and refuses to write it. Visitor ids are numbers in order of arrival, not the dataset's hashes, because a plain hash of an IPv4 address can be guessed by trying all of them |
| Denial of service | A phone can't draw the scene | A limit on ghosts on stage, capped resolution, and the list if WebGL is missing |
| Elevation of privilege | Someone downloads the malware through the site | No files, links or live hosts are published. The dataset has only hashes, and nothing in it is ever run |

A live honeypot, if it's built, runs in its own AWS account with nothing else in it, and the site reads only files that passed the same gate.

## Steps

| Step | Work |
|---|---|
| 1 | Design, scaffold, CI |
| 2 | Pipeline: fetch, convert, sort, explain, privacy gate, night files |
| 3 | House state: who is where at time t |
| 4 | The haveli in 3D |
| 5 | Ghosts that move, act and leave things behind |
| 6 | Page: clock, ghost card, guest book, phone layout |
| 7 | Browser tests, speed, README, live site |
| 8 | Live honeypot. Costs about $10.50 a month, so only with a go-ahead |
