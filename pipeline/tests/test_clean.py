import pytest

from haunt.clean import PrivacyError, clean, gate

KEY = "ssh-rsa AAAAB3NzaC1yc2EAAAADAQABAAABAQDTiGm9b44ZjkQoMkcGuVsC5SGW"


@pytest.mark.parametrize(
    ("typed", "shown"),
    [
        ("wget http://192.0.2.7/bins.sh", "wget http://[address]/bins.sh"),
        ("wget http://evil.example.com:81/a -q", "wget http://[address]/a -q"),
        ("wget -q 192.0.2.7/rp;", "wget -q [address]/rp;"),
        ("curl evil.example.com/x", "curl [address]/x"),
        ("ping 2001:db8::1", "ping [address]"),
        ("~/.dhpcd -o 192.0.2.7:443 -B", "~/.dhpcd -o [address] -B"),
        ('echo "root:Xy12ab"|chpasswd|bash', 'echo "[password]"|chpasswd|bash'),
        (r'echo -e "old\nNew1\nNew1"|passwd|bash', 'echo -e "[password]"|passwd|bash'),
        ('echo "root hunter2" > /tmp/up.txt', 'echo "root [password]" > /tmp/up.txt'),
        ('sudo -S <<< "hunter2" ./x', 'sudo -S <<< "[password]" ./x'),
        (f"echo {KEY} me@home >>k", "echo ssh-rsa [their key] >>k"),
        (f'echo "{"QUJD" * 20}" | base64 -d', 'echo "[hidden script]" | base64 -d'),
        ("mail someone@example.org", "mail [email]"),
        ("cat /proc/cpuinfo | grep name", "cat /proc/cpuinfo | grep name"),
    ],
)
def test_private_parts_become_labels(typed, shown):
    assert clean(typed) == shown


def test_a_password_used_to_log_in_is_hidden_wherever_it_comes_back():
    assert clean("mysql -phunter22", frozenset(["hunter22"])) == "mysql -p[password]"


def test_a_command_name_tried_as_a_password_is_still_shown():
    assert clean("nproc", frozenset(["nproc", "1234"])) == "nproc"


def test_the_password_password_does_not_break_the_labels():
    assert clean('echo "root:x"|chpasswd', frozenset(["password"])) == 'echo "[password]"|chpasswd'


def test_control_characters_and_long_text_are_tamed():
    assert "\x1b" not in clean("echo \x1b[2J")
    assert len(clean("a b " * 500)) <= 221


def night(*typed: str, **extra) -> dict:
    return {"scripts": [{"steps": [{"typed": t} for t in typed]}], **extra}


def test_a_clean_night_passes():
    assert "[address]" in gate(night("wget http://[address]/x"), frozenset(["hunter2hunter2"]))


@pytest.mark.parametrize(
    ("typed", "why"),
    [
        ("ping 192.0.2.7", "a network address"),
        ("ping 2001:db8::1", "a network address"),
        ("wget http://evil.example/x", "a link to a live host"),
        ("mail someone@example.org", "an email address"),
        ("echo " + "f" * 64, "a hash or key"),
        ('echo "root:Xy12ab"|chpasswd', "a password in a command"),
        ("mysql -u root -p hunter2hunter2", "a password that was tried that night"),
    ],
)
def test_the_gate_stops_what_the_cleaner_missed(typed, why):
    with pytest.raises(PrivacyError, match=why):
        gate(night(typed), frozenset(["hunter2hunter2"]))


def test_the_gate_reads_the_whole_file_not_only_commands():
    with pytest.raises(PrivacyError):
        gate(night("uname", note="from 192.0.2.7"))


def test_the_error_never_repeats_the_secret():
    with pytest.raises(PrivacyError) as caught:
        gate(night('echo "root:Xy12ab"|chpasswd'))
    assert "Xy12ab" not in str(caught.value)
