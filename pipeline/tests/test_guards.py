from helpers import DAY, event, sessions, visit

from haunt.ghosts import build_night
from haunt.guards import MAX_WRONG, still_in

HERE = {"visitor": "a" * 64}


def tries(*outcomes, user="root", sensor="one", session="1" * 12, start=0):
    """One visit that tries once a second: True where the server said yes."""
    same = {**HERE, "session": session, "sensor": sensor}
    out = [event("session.connect", at=f"01:{start:02}:00", **same)]
    for i, good in enumerate(outcomes):
        kind = "login.success" if good else "login.failed"
        at = f"01:{start:02}:{i + 1:02}"
        out.append(event(kind, at=at, username=user, password=f"p{i}", **same))
    return out


def test_a_visitor_who_guesses_in_time_beats_the_block():
    assert still_in(sessions(tries(False, False, True)), "block") == {"1" * 12}


def test_the_block_comes_after_the_last_allowed_miss():
    late = [False] * MAX_WRONG + [True]
    assert still_in(sessions(tries(*late)), "block") == set()


def test_misses_add_up_over_visits_to_one_server():
    first = tries(False, False, session="1" * 12)
    second = tries(False, True, session="2" * 12, start=5)
    assert still_in(sessions(first, second), "block") == set()


def test_each_server_counts_for_itself():
    first = tries(False, False, False, sensor="one", session="1" * 12)
    second = tries(True, sensor="two", session="2" * 12, start=5)
    assert still_in(sessions(first, second), "block") == {"2" * 12}


def test_refusing_root_leaves_other_names_alone():
    assert still_in(sessions(tries(True)), "root") == set()
    assert still_in(sessions(tries(True, user="admin")), "root") == {"1" * 12}


def test_a_refused_root_login_counts_as_a_miss_for_the_block():
    root = tries(True, True, True, session="1" * 12)
    admin = tries(True, user="admin", session="2" * 12, start=5)
    assert still_in(sessions(root, admin), "root") == {"2" * 12}
    assert still_in(sessions(root, admin), "both") == set()


def test_no_password_gets_past_keys_only():
    assert still_in(sessions(tries(True, user="admin")), "keys") == set()


def test_the_night_says_who_is_kept_out_and_what_they_would_not_have_left():
    miner = visit("uname", uploads=("dota.tar.gz",))
    night = build_night(DAY, sessions(miner), [])
    assert night["totals"]["entered"] == 1
    assert night["ghosts"][0]["kept"] == ["root", "both", "keys"]
    assert night["guards"]["block"]["in"] == 1
    assert night["guards"]["block"]["left"]["box"] == night["left"]["box"]
    assert night["guards"]["keys"] == {"in": 0, "left": {"box": [], "lock": [], "dig": []}}


def test_someone_who_never_got_in_is_not_called_kept_out():
    night = build_night(DAY, sessions(visit(accepted=False)), [])
    assert "kept" not in night["ghosts"][0]
    assert night["totals"]["entered"] == 0


def test_someone_already_inside_at_midnight_counts_as_inside():
    carried_over = [event("command.input", "CMD: uname", at="00:00:02", **HERE)]
    night = build_night(DAY, sessions(carried_over), [])
    assert "kept" not in night["ghosts"][0]
    assert night["guards"]["keys"]["in"] == 1
