"""Download the chosen days of the CyberLab honeynet dataset (CC BY 4.0), checksum-pinned."""

from __future__ import annotations

import hashlib
import urllib.request
from pathlib import Path

RECORD = "https://zenodo.org/api/records/3687527/files"

# Three nights in a row, so a visitor who comes back can be recognised. MD5 is what Zenodo
# publishes; it's here to catch a damaged or swapped download, not as a signature.
NIGHTS = {
    "2019-10-30": "aa677f11ff3ce011fc16f52274afee9a",
    "2019-10-31": "acdd5aee544aa531f286bc9b8c636cbc",
    "2019-11-01": "06a1d96fb7cbf9b9e54bc43d91e3c9b3",
}


class ChecksumError(ValueError):
    pass


def raw_path(folder: Path, night: str) -> Path:
    return folder / f"cyberlab_{night}.json.gz"


def check(path: Path, expected: str) -> None:
    with path.open("rb") as f:
        actual = hashlib.file_digest(f, "md5").hexdigest()
    if actual != expected:
        raise ChecksumError(f"{path.name}: checksum is {actual}, expected {expected}")


def fetch(folder: Path, night: str) -> Path:
    """The night's raw file, downloaded if it isn't there yet and always checked."""
    path = raw_path(folder, night)
    if not path.exists():
        folder.mkdir(parents=True, exist_ok=True)
        part = path.with_suffix(".part")
        url = f"{RECORD}/{path.name}/content"
        with urllib.request.urlopen(url, timeout=60) as response, part.open("wb") as out:
            while chunk := response.read(1 << 20):
                out.write(chunk)
        check(part, NIGHTS[night])
        part.rename(path)
    check(path, NIGHTS[night])
    return path
