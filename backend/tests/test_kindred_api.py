# Kindred app API regression tests (couples, habits, logs, streaks, messages, movies, game, PWA)
import os
import random
from datetime import date, timedelta

import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL").rstrip("/")
API = f"{BASE_URL}/api"
TODAY = date.today()
T = TODAY.isoformat()


def day(n):
    return (TODAY - timedelta(days=n)).isoformat()


@pytest.fixture(scope="module")
def s():
    return requests.Session()


@pytest.fixture(scope="module")
def code(s):
    c = f"TEST{random.randint(100000, 999999)}"
    r = s.post(f"{API}/couples/join", json={"code": c.lower()})
    assert r.status_code == 200
    assert {k: r.json()[k] for k in ("code", "created")} == {"code": c, "created": True}
    return c


def st(s, code, person="me", d=T):
    r = s.get(f"{API}/couples/{code}/state", params={"date": d, "person": person})
    assert r.status_code == 200, r.text
    return r.json()


# Couples / join
class TestCouples:
    def test_join_existing(self, s, code):
        r = s.post(f"{API}/couples/join", json={"code": code})
        assert r.json()["created"] is False

    def test_join_invalid(self, s):
        assert s.post(f"{API}/couples/join", json={"code": "a"}).status_code == 400

    def test_state_unknown(self, s):
        r = s.get(f"{API}/couples/NOPE{random.randint(1, 99999)}X/state", params={"date": T, "person": "me"})
        assert r.status_code == 404

    def test_initial_state(self, s, code):
        d = st(s, code)
        assert d["names"] == {"me": "Me", "partner": "Partner"}
        assert d["water_goal"] == {"me": 8, "partner": 8}
        assert [h["id"] for h in d["habits"]["me"]] == ["water", "walk", "sleep", "meal", "screen", "read"]
        assert d["movies_total"] >= 300
        assert d["scores"] == {"me": 0, "partner": 0}
        assert "_id" not in d

    def test_settings(self, s, code):
        r = s.put(f"{API}/couples/{code}/settings", json={"names": {"me": "Alex", "partner": "Sam"}, "water_goal": {"me": 3, "partner": 99}})
        assert r.status_code == 200
        d = st(s, code)
        assert d["names"] == {"me": "Alex", "partner": "Sam"}
        assert d["water_goal"] == {"me": 3, "partner": 20}

    def test_settings_bad_goal(self, s, code):
        r = s.put(f"{API}/couples/{code}/settings", json={"water_goal": {"me": "abc"}})
        assert r.status_code in (400, 422), f"got {r.status_code}"


# Habits + logs + streaks
class TestHabits:
    def test_add_delete_habit_separate_lists(self, s, code):
        r = s.post(f"{API}/couples/{code}/habits/me", json={"name": "TEST_Yoga"})
        assert r.status_code == 200
        h = r.json()
        d = st(s, code)
        assert any(x["id"] == h["id"] for x in d["habits"]["me"])
        assert not any(x["id"] == h["id"] for x in d["habits"]["partner"])
        s.delete(f"{API}/couples/{code}/habits/me/{h['id']}")
        d = st(s, code)
        assert not any(x["id"] == h["id"] for x in d["habits"]["me"])

    def test_empty_habit_rejected(self, s, code):
        assert s.post(f"{API}/couples/{code}/habits/me", json={"name": ""}).status_code == 422

    def test_log_and_today(self, s, code):
        s.post(f"{API}/couples/{code}/log", json={"person": "partner", "date": T, "habit_id": "walk", "value": 1})
        s.post(f"{API}/couples/{code}/log", json={"person": "partner", "date": T, "habit_id": "water", "value": 5})
        d = st(s, code, "me")
        assert d["today"]["partner"] == {"walk": 1, "water": 5}
        assert d["today"]["me"] == {}

    def test_log_bad_date(self, s, code):
        r = s.post(f"{API}/couples/{code}/log", json={"person": "me", "date": "bad", "habit_id": "walk", "value": 1})
        assert r.status_code in (400, 422), f"got {r.status_code}"

    @pytest.mark.skip(reason="v1 check-habit semantics; superseded by test_kindred_v2_fitness_history.TestHistoryStreak")
    def test_streak_logic(self, s, code):
        # me goal = 3. 6 habits -> need 3 done. Yesterday & day-2 qualify; today not yet
        s.put(f"{API}/couples/{code}/settings", json={"water_goal": {"me": 3}})
        for n in (1, 2):
            for hid in ("walk", "sleep", "meal"):
                s.post(f"{API}/couples/{code}/log", json={"person": "me", "date": day(n), "habit_id": hid, "value": 1})
        # day 3 only 2 habits -> doesn't qualify
        for hid in ("walk", "sleep"):
            s.post(f"{API}/couples/{code}/log", json={"person": "me", "date": day(3), "habit_id": hid, "value": 1})
        assert st(s, code)["streaks"]["me"] == 2
        # today: water counter meets goal 3 + 2 checks = 3 -> qualifies
        s.post(f"{API}/couples/{code}/log", json={"person": "me", "date": T, "habit_id": "water", "value": 3})
        s.post(f"{API}/couples/{code}/log", json={"person": "me", "date": T, "habit_id": "walk", "value": 1})
        assert st(s, code)["streaks"]["me"] == 2
        s.post(f"{API}/couples/{code}/log", json={"person": "me", "date": T, "habit_id": "read", "value": 1})
        assert st(s, code)["streaks"]["me"] == 3
        # water below goal doesn't count
        s.post(f"{API}/couples/{code}/log", json={"person": "me", "date": T, "habit_id": "water", "value": 2})
        assert st(s, code)["streaks"]["me"] == 2


# Messages
class TestMessages:
    def test_message_flow(self, s, code):
        r = s.post(f"{API}/couples/{code}/messages", json={"sender": "me", "text": "Drink water!", "kind": "nudge"})
        assert r.status_code == 200
        m = r.json()
        assert m["to"] == "partner"
        assert m["id"] in [x["id"] for x in st(s, code, "partner")["messages"]]
        assert m["id"] not in [x["id"] for x in st(s, code, "me")["messages"]]
        s.post(f"{API}/couples/{code}/messages/{m['id']}/seen")
        assert m["id"] not in [x["id"] for x in st(s, code, "partner")["messages"]]

    def test_proud(self, s, code):
        r = s.post(f"{API}/couples/{code}/messages", json={"sender": "partner", "text": "Proud!", "kind": "proud"})
        assert r.json()["kind"] == "proud" and r.json()["to"] == "me"

    def test_empty_message(self, s, code):
        assert s.post(f"{API}/couples/{code}/messages", json={"sender": "me", "text": ""}).status_code == 422


# Movies + game
class TestMoviesGame:
    def test_movies_list(self, s, code):
        ms = s.get(f"{API}/couples/{code}/movies").json()
        assert len(ms) >= 300
        diffs = {m["difficulty"] for m in ms}
        assert diffs == {"easy", "hard"}
        assert len({m["title"].lower() for m in ms}) == len(ms), "duplicate built-in titles"

    def test_add_dup_delete(self, s, code):
        r = s.post(f"{API}/couples/{code}/movies", json={"title": "TEST_Movie X", "difficulty": "hard"})
        assert r.status_code == 200
        mid = r.json()["id"]
        assert s.post(f"{API}/couples/{code}/movies", json={"title": "test_movie x", "difficulty": "easy"}).status_code == 409
        s.delete(f"{API}/couples/{code}/movies/{mid}")
        ms = s.get(f"{API}/couples/{code}/movies").json()
        assert mid not in [m["id"] for m in ms]

    def test_no_repeats_and_deck_reset(self, s, code):
        hard = [m for m in s.get(f"{API}/couples/{code}/movies").json() if m["difficulty"] == "hard"]
        seen = set()
        for i in range(len(hard)):
            d = s.post(f"{API}/couples/{code}/game/next", json={"difficulty": "hard"}).json()
            assert d["movie"]["difficulty"] == "hard"
            assert d["movie"]["id"] not in seen
            assert d["deck_reset"] is False
            seen.add(d["movie"]["id"])
        assert st(s, code)["movies_used"] == len(hard)
        d = s.post(f"{API}/couples/{code}/game/next", json={"difficulty": "hard"}).json()
        assert d["deck_reset"] is True
        assert s.post(f"{API}/couples/{code}/game/reset-deck").status_code == 200
        assert st(s, code)["movies_used"] == 0

    def test_points_and_reset(self, s, code):
        s.post(f"{API}/couples/{code}/game/point", json={"actor": "me"})
        s.post(f"{API}/couples/{code}/game/point", json={"actor": "partner"})
        d = st(s, code)
        assert d["scores"] == {"me": 2, "partner": 2}
        assert d["rounds"] == 2 and d["acted"] == {"me": 1, "partner": 1}
        s.post(f"{API}/couples/{code}/game/reset-scores")
        d = st(s, code)
        assert d["scores"] == {"me": 0, "partner": 0} and d["rounds"] == 0


# PWA assets
class TestPWA:
    @pytest.mark.parametrize("path", ["/manifest.json", "/service-worker.js", "/icon-192.png", "/icon-512.png"])
    def test_assets(self, s, path):
        r = s.get(f"{BASE_URL}{path}")
        assert r.status_code == 200
        if path.endswith(".png"):
            assert r.headers["content-type"].startswith("image/png")
        if path == "/manifest.json":
            assert "icons" in r.json()
