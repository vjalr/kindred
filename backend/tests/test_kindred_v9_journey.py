# 66-day journey: quests, won days, never-miss-twice chain, XP, levels and ranks.
import os
import random
from datetime import date, timedelta

import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL").rstrip("/")
API = f"{BASE_URL}/api"
TODAY = date.today()
T = TODAY.isoformat()


def _space():
    code = f"TESTJ{random.randint(100000, 999999)}"
    assert requests.post(f"{API}/couples/join", json={"code": code}).status_code == 200
    return code


def _state(code, person="me"):
    return requests.get(f"{API}/couples/{code}/state", params={"date": T, "person": person}).json()


def _log(code, d, hid, v, person="me"):
    requests.post(f"{API}/couples/{code}/log", json={"person": person, "date": d, "habit_id": hid, "value": v})


def _start(code, days_ago, quests=("water", "walk", "read", "sleep"), person="me"):
    start = (TODAY - timedelta(days=days_ago)).isoformat()
    r = requests.put(f"{API}/couples/{code}/journey/{person}", json={"quest_ids": list(quests), "areas": ["body"], "why": "Feel strong", "start": start})
    assert r.status_code == 200, r.text
    return start


FULL = {"water": 8, "walk": 30, "read": 20, "sleep": 8}


def _full_day(code, d, n=4, person="me"):
    for hid in list(FULL)[:n]:
        _log(code, d, hid, FULL[hid], person)


class TestJourney:
    def test_no_journey_by_default(self):
        code = _space()
        s = _state(code)
        assert s["journeys"] == {"me": None, "partner": None}

    def test_start_rejects_unknown_quests(self):
        code = _space()
        r = requests.put(f"{API}/couples/{code}/journey/me", json={"quest_ids": ["nope"]})
        assert r.status_code == 400

    def test_day_one_xp_and_perfect_bonus(self):
        code = _space()
        _start(code, 0)
        _full_day(code, T)
        j = _state(code)["journeys"]["me"]
        assert j["day"] == 1 and j["won"] == 1 and j["perfect"] == 1
        assert j["xp"] == 4 * 10 + 25
        assert j["level"] == 1 and j["level_xp"] == 65 and j["level_need"] == 100
        assert j["rank"]["letter"] == "E" and j["chain"] == 1

    def test_partial_day_counts_as_won_at_75_percent(self):
        code = _space()
        _start(code, 0)
        _full_day(code, T, n=3)
        j = _state(code)["journeys"]["me"]
        assert j["won"] == 1 and j["perfect"] == 0 and j["xp"] == 30

    def test_never_miss_twice_chain(self):
        code = _space()
        _start(code, 9)
        # days 0..9 ago; miss day 5 ago (single) and keep the rest
        for n in range(1, 10):
            if n != 5:
                _full_day(code, (TODAY - timedelta(days=n)).isoformat())
        j = _state(code)["journeys"]["me"]
        assert j["day"] == 10 and j["won"] == 8
        assert j["chain"] == 8  # a single miss doesn't break the chain
        assert j["missed_yesterday"] is False
        assert j["rank"]["letter"] == "D" and 7 in j["milestones"]

    def test_two_misses_break_chain(self):
        code = _space()
        _start(code, 6)
        for n in (6, 5, 4):
            _full_day(code, (TODAY - timedelta(days=n)).isoformat())
        _full_day(code, (TODAY - timedelta(days=1)).isoformat())
        # missed 3 and 2 days ago -> chain only counts yesterday
        j = _state(code)["journeys"]["me"]
        assert j["chain"] == 1 and j["won"] == 4

    def test_missed_yesterday_flag(self):
        code = _space()
        _start(code, 3)
        _full_day(code, (TODAY - timedelta(days=3)).isoformat())
        assert _state(code)["journeys"]["me"]["missed_yesterday"] is True

    def test_finished_journey(self):
        code = _space()
        _start(code, 70)
        j = _state(code)["journeys"]["me"]
        assert j["finished"] is True and j["day"] == 66 and len(j["days"]) == 66

    def test_workout_and_cheer_xp(self):
        code = _space()
        _start(code, 0)
        requests.post(f"{API}/couples/{code}/workouts", json={"persons": ["me"], "date": T, "routine_id": "x", "title": "Run", "minutes": 90})
        for _ in range(5):
            requests.post(f"{API}/couples/{code}/messages", json={"sender": "me", "text": "Go!", "kind": "proud"})
        j = _state(code)["journeys"]["me"]
        # 90 workout minutes also fill the walk quest (30 min) -> 10 XP; workout XP capped at 60; cheers capped at 3
        assert j["xp"] == 10 + 60 + 15

    def test_each_person_own_journey_and_end(self):
        code = _space()
        _start(code, 0, person="partner")
        s = _state(code)
        assert s["journeys"]["me"] is None and s["journeys"]["partner"]["day"] == 1
        requests.delete(f"{API}/couples/{code}/journey/partner")
        assert _state(code)["journeys"]["partner"] is None


class TestAssessment:
    def test_assessment_saved_with_journey_and_kept_on_edit(self):
        code = _space()
        body = {"quest_ids": ["water", "walk"], "assessment": {"answers": {"sleep_hours": "6", "stress": "high"},
                "stats": {"str": 40, "vit": 120, "mnd": 25, "foc": -5}, "difficulty": "gentle"}}
        assert requests.put(f"{API}/couples/{code}/journey/me", json=body).status_code == 200
        a = _state(code)["journeys"]["me"]["assessment"]
        assert a["stats"] == {"str": 40, "vit": 100, "mnd": 25, "foc": 0, "bnd": 30}
        assert a["answers"]["stress"] == "high" and a["difficulty"] == "gentle"
        # editing quests without a new assessment keeps the old one
        j = _state(code)["journeys"]["me"]
        requests.put(f"{API}/couples/{code}/journey/me", json={"quest_ids": ["water"], "start": j["start"]})
        assert _state(code)["journeys"]["me"]["assessment"]["difficulty"] == "gentle"

    def test_take_assessment_later(self):
        code = _space()
        assert requests.put(f"{API}/couples/{code}/journey/me/assessment", json={"stats": {"str": 50}}).status_code == 404
        _start(code, 0)
        r = requests.put(f"{API}/couples/{code}/journey/me/assessment", json={"stats": {"str": 50, "bnd": 70}, "difficulty": "challenging"})
        assert r.status_code == 200
        a = _state(code)["journeys"]["me"]["assessment"]
        assert a["stats"]["str"] == 50 and a["stats"]["bnd"] == 70 and a["difficulty"] == "challenging"

    def test_quest_done_counts(self):
        code = _space()
        _start(code, 2)
        _full_day(code, (TODAY - timedelta(days=2)).isoformat())
        _log(code, T, "water", 8)
        qd = _state(code)["journeys"]["me"]["quest_done"]
        assert qd == {"water": 2, "walk": 1, "read": 1, "sleep": 1}
