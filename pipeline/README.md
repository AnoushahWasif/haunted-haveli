# haunt

Turns three nights of the CyberLab honeynet recordings into the files in `public/nights/`.

```
cd pipeline
uv sync
uv run haunt build
```

The first run downloads about 85 MB into `data/raw/` and checks it. Building takes about three minutes. If a finished file still holds an address, a host, a password or a key, nothing is written.
