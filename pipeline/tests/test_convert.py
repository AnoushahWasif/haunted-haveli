import gzip
import json
from collections import Counter

import pytest
from helpers import event, visit

from haunt.convert import Visitors, cowrie_event, read_night, sessions_in
from haunt.fetch import ChecksumError, check


def test_reads_a_day_written_as_one_array_over_many_lines():
    lines = ['[{"s1": [{"n": 1}]},\n', '{"s2": [{"n": 2}, {"n": 3}]},\n', '{"s3": [{"n": 4}]}]\n']
    assert [[e["n"] for e in s] for s in sessions_in(lines)] == [[1], [2, 3], [4]]


def test_reads_a_day_with_one_session_on_one_line():
    assert list(sessions_in(['[{"s1": [{"n": 1}]}]'])) == [[{"n": 1}]]


def test_a_command_is_taken_from_the_message():
    assert cowrie_event(event("command.input", "CMD: uname -a"), Visitors())["input"] == "uname -a"


def test_a_file_made_by_echo_is_not_a_download():
    redirect = event("session.file_download", "Saved redir contents with SHA-256 ff6f")
    fetched = event("session.file_download", "Downloaded URL", url="http://192.0.2.1/x")
    assert cowrie_event(redirect, Visitors()) is None
    assert cowrie_event(fetched, Visitors()) is not None


def test_an_upload_keeps_only_its_name():
    raw = event("session.file_upload", 'SFTP Uploaded file "dota.tar.gz" to var/lib/x')
    assert cowrie_event(raw, Visitors())["filename"] == "dota.tar.gz"


def test_the_hashed_address_never_goes_further():
    visitors = Visitors()
    first = cowrie_event(event("session.connect", visitor="b" * 64), visitors)
    again = cowrie_event(event("session.connect", visitor="b" * 64), visitors)
    other = cowrie_event(event("session.connect", visitor="c" * 64), visitors)
    assert first["src_ip"] == again["src_ip"] != other["src_ip"]
    assert "b" * 64 not in json.dumps(first)


def test_doubled_events_are_read_once_and_bad_ones_counted(tmp_path):
    good = visit("uname")
    broken = event("command.input", "CMD: w", session="not hex")
    path = tmp_path / "day.json.gz"
    with gzip.open(path, "wt", encoding="utf-8") as f:
        f.write(json.dumps([{"0" * 12: good + good + [broken]}]))
    rejected: Counter[str] = Counter()
    assert len(read_night(path, Visitors(), rejected)) == len(good)
    assert rejected == {"missing or malformed session id": 1}


def test_a_changed_download_is_refused(tmp_path):
    path = tmp_path / "day.json.gz"
    path.write_bytes(b"not the file")
    with pytest.raises(ChecksumError):
        check(path, "acdd5aee544aa531f286bc9b8c636cbc")
