# Kindred v8: more people per space, messages to anyone, group game points,
# 30-day programs, walk/run activities, weekly recap and backup export.
import os
import random
from datetime import date, timedelta

import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL").rstrip("/")
API = f"{BASE_URL}/api"
T = date.today().isoformat()


def _space():
    code = f"TESTM{random.randint(100000, 999999)}"
    r = requests.post(f"{API}/couples/join", json={"code": code})
    assert r.status_code == 200
    assert [m["id"] for m in r.json()["members"]] == ["me", "partner"]
    return code


def _add(code, name):
    r = requests.post(f"{API}/couples/{code}/members", json={"name": name})
    assert r.status_code == 200, r.text
    return r.json()["id"]


def _state(code, person="me"):
    return requests.get(f"{API}/couples/{code}/state", params={"date": T, "person": person}).json()


class TestMembers:
    def test_add_and_list_members(self):
        code = _space()
        pid = _add(code, "Mum")
        s = _state(code)
        assert [m["id"] for m in s["members"]] == ["me", "partner", pid]
        assert s["names"][pid] == "Mum"
        assert len(s["habits"][pid]) == 6
        assert s["scores"][pid] == 0 and s["streaks"][pid] == 0
        listed = requests.get(f"{API}/couples/{code}/members").json()
        assert listed[-1] == {"id": pid, "name": "Mum"}

    def test_max_six_members(self):
        code = _space()
        for i in range(4):
            _add(code, f"Friend {i}")
        r = requests.post(f"{API}/couples/{code}/members", json={"name": "One too many"})
        assert r.status_code == 400

    def test_new_member_can_log_and_rename(self):
        code = _space()
        pid = _add(code, "Akka")
        r = requests.post(f"{API}/couples/{code}/log", json={"person": pid, "date": T, "habit_id": "water", "value": 3})
        assert r.status_code == 200
        requests.put(f"{API}/couples/{code}/settings", json={"names": {pid: "Big sister"}})
        s = _state(code, pid)
        assert s["today"][pid]["water"] == 3
        assert s["names"][pid] == "Big sister"

    def test_unknown_person_rejected(self):
        code = _space()
        r = requests.post(f"{API}/couples/{code}/log", json={"person": "nobody", "date": T, "habit_id": "water", "value": 1})
        assert r.status_code == 404

    def test_remove_extra_member_only(self):
        code = _space()
        pid = _add(code, "Guest")
        requests.post(f"{API}/couples/{code}/log", json={"person": pid, "date": T, "habit_id": "water", "value": 2})
        assert requests.delete(f"{API}/couples/{code}/members/partner").status_code == 400
        assert requests.delete(f"{API}/couples/{code}/members/{pid}").status_code == 200
        s = _state(code)
        assert pid not in s["names"] and pid not in s["today"]


class TestMessages:
    def test_two_people_default_goes_to_other(self):
        code = _space()
        r = requests.post(f"{API}/couples/{code}/messages", json={"sender": "me", "text": "hi"})
        assert r.json()["to"] == "partner"
        assert len(_state(code, "partner")["messages"]) == 1

    def test_message_to_everyone_and_to_one(self):
        code = _space()
        pid = _add(code, "Mum")
        r = requests.post(f"{API}/couples/{code}/messages", json={"sender": "me", "text": "Drink water!", "to": "all"})
        assert r.json()["count"] == 2
        assert len(_state(code, "partner")["messages"]) == 1
        assert len(_state(code, pid)["messages"]) == 1
        requests.post(f"{API}/couples/{code}/messages", json={"sender": pid, "text": "Proud!", "kind": "proud", "to": "me"})
        msgs = _state(code, "me")["messages"]
        assert msgs[0]["sender"] == pid and msgs[0]["kind"] == "proud"
        assert len(_state(code, "partner")["messages"]) == 1

    def test_cannot_message_self(self):
        code = _space()
        r = requests.post(f"{API}/couples/{code}/messages", json={"sender": "me", "text": "hi", "to": "me"})
        assert r.status_code == 400


class TestGroupGame:
    def test_point_to_actor_and_guesser(self):
        code = _space()
        pid = _add(code, "Friend")
        requests.post(f"{API}/couples/{code}/game/point", json={"actor": "me", "guesser": pid})
        s = _state(code)
        assert s["scores"] == {"me": 1, "partner": 0, pid: 1}
        assert s["acted"]["me"] == 1 and s["rounds"] == 1
        requests.post(f"{API}/couples/{code}/game/reset-scores")
        assert set(_state(code)["scores"].values()) == {0}

    def test_two_player_point_still_scores_both(self):
        code = _space()
        requests.post(f"{API}/couples/{code}/game/point", json={"actor": "partner"})
        assert _state(code)["scores"] == {"me": 1, "partner": 1}


class TestPrograms:
    def test_start_progress_quit(self):
        code = _space()
        r = requests.put(f"{API}/couples/{code}/programs/me", json={"program_id": "core-30"})
        assert r.status_code == 200 and r.json()["done"] == []
        requests.post(f"{API}/couples/{code}/programs/me/day", json={"day": 1})
        requests.post(f"{API}/couples/{code}/programs/me/day", json={"day": 1})
        requests.post(f"{API}/couples/{code}/programs/me/day", json={"day": 2})
        p = _state(code)["programs"]
        assert p["me"]["id"] == "core-30" and sorted(p["me"]["done"]) == [1, 2]
        assert p["partner"] is None
        requests.delete(f"{API}/couples/{code}/programs/me")
        assert _state(code)["programs"]["me"] is None

    def test_day_without_program(self):
        code = _space()
        r = requests.post(f"{API}/couples/{code}/programs/partner/day", json={"day": 1})
        assert r.status_code == 404


class TestActivities:
    def test_walk_counts_km_and_minutes(self):
        code = _space()
        r = requests.post(f"{API}/couples/{code}/workouts", json={
            "persons": ["me", "partner"], "date": T, "routine_id": "activity-walk", "title": "Evening walk",
            "minutes": 40, "kind": "walk", "km": 3.2})
        assert r.status_code == 200
        s = _state(code)
        assert s["week_workouts"]["me"] == {"count": 1, "minutes": 40, "km": 3.2}
        assert s["today"]["partner"]["walk"] == 40
        acts = requests.get(f"{API}/couples/{code}/workouts", params={"kind": "activity"}).json()
        assert len(acts) == 2 and acts[0]["kind"] == "walk"


class TestRecapExport:
    def test_recap_week(self):
        code = _space()
        y = (date.today() - timedelta(days=1)).isoformat()
        for d in (T, y):
            for hid, v in (("water", 8), ("walk", 30), ("sleep", 8)):
                requests.post(f"{API}/couples/{code}/log", json={"person": "me", "date": d, "habit_id": hid, "value": v})
        requests.post(f"{API}/couples/{code}/messages", json={"sender": "partner", "text": "Proud", "kind": "proud"})
        r = requests.get(f"{API}/couples/{code}/recap", params={"end": T})
        assert r.status_code == 200
        data = r.json()
        me = next(p for p in data["people"] if p["id"] == "me")
        assert me["streak_days"] == 2 and me["streak_now"] == 2
        assert {"id": "water", "name": "Drink water", "unit": "glasses", "total": 16} in me["habit_totals"]
        assert len(me["days"]) == 7 and me["days"][-1]["date"] == T
        assert data["together"]["proud"] == 1
        assert data["star"] == "me"

    def test_export_contains_everything(self):
        code = _space()
        requests.post(f"{API}/couples/{code}/log", json={"person": "me", "date": T, "habit_id": "water", "value": 2})
        r = requests.get(f"{API}/couples/{code}/export")
        assert r.status_code == 200
        data = r.json()
        assert data["app"] == "Kindred" and data["space"]["code"] == code
        assert data["logs"][0]["values"]["water"] == 2
        assert len(data["movies"]) >= 100
        assert "_id" not in data["space"]


class TestCoachProfile:
    def test_profile_and_latest_weight(self):
        code = _space()
        body = {"height_cm": 162, "birth_year": 1995, "sex": "female", "activity": "light", "goal": "lose", "target_kg": 58, "low_impact": True}
        r = requests.put(f"{API}/couples/{code}/profiles/me", json=body)
        assert r.status_code == 200 and r.json()["goal"] == "lose"
        requests.post(f"{API}/couples/{code}/weights", json={"person": "me", "date": (date.today() - timedelta(days=3)).isoformat(), "kg": 66})
        requests.post(f"{API}/couples/{code}/weights", json={"person": "me", "date": T, "kg": 65.4})
        s = _state(code)
        assert s["profiles"]["me"]["height_cm"] == 162 and s["profiles"]["partner"] is None
        assert s["latest_weight"]["me"] == {"kg": 65.4, "date": T}
        assert s["latest_weight"]["partner"] is None

    def test_profile_validation(self):
        code = _space()
        bad = {"height_cm": 40, "birth_year": 1995, "sex": "female"}
        assert requests.put(f"{API}/couples/{code}/profiles/me", json=bad).status_code == 422
        ok = {"height_cm": 175, "birth_year": 1992, "sex": "male"}
        assert requests.put(f"{API}/couples/{code}/profiles/nobody", json=ok).status_code == 404


class TestLongStreak:
    def test_streak_beyond_first_window(self):
        code = _space()
        for n in range(100):
            d = (date.today() - timedelta(days=n)).isoformat()
            for hid, v in (("water", 8), ("walk", 30), ("sleep", 8)):
                requests.post(f"{API}/couples/{code}/log", json={"person": "me", "date": d, "habit_id": hid, "value": v})
        assert _state(code)["streaks"]["me"] == 100
