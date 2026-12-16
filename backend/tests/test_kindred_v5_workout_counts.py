# Iteration 5: workout minutes auto-added to walk/exercise habit, uncount & delete subtraction
import os
import random
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL").rstrip("/")
API = f"{BASE_URL}/api"
D = "2026-01-15"


def _join():
    r = requests.post(f"{API}/couples/join", json={"code": f"TG{random.randint(100000, 999999)}"})
    assert r.status_code == 200
    return r.json()["code"]


def _log(code, persons, minutes=20, date=D):
    r = requests.post(f"{API}/couples/{code}/workouts", json={
        "date": date, "routine_id": "fit-1", "title": "TEST_w", "minutes": minutes, "persons": persons})
    assert r.status_code == 200, r.text
    return r.json()


def _val(code, person, hid="walk", date=D):
    s = requests.get(f"{API}/couples/{code}/state", params={"date": date, "person": person}).json()
    return s["today"][person].get(hid, 0)


def _workouts(code):
    return requests.get(f"{API}/couples/{code}/workouts").json()


class TestCount:
    def test_log_me_adds(self):
        code = _join()
        d = _log(code, ["me"], 25)
        assert d["counted"] == [{"person": "me", "habit_name": "Walk / exercise", "added": 25}]
        assert _val(code, "me") == 25
        assert _val(code, "partner") == 0
        w = _workouts(code)[0]
        assert w["habit_id"] == "walk" and w["added"] == 25

    def test_log_both_adds_each(self):
        code = _join()
        d = _log(code, ["me", "partner"], 15)
        assert sorted(c["person"] for c in d["counted"]) == ["me", "partner"]
        assert all(c["added"] == 15 for c in d["counted"])
        assert _val(code, "me") == 15 and _val(code, "partner") == 15

    def test_adds_on_top_of_manual(self):
        code = _join()
        requests.post(f"{API}/couples/{code}/log", json={"person": "me", "date": D, "habit_id": "walk", "value": 10})
        _log(code, ["me"], 20)
        assert _val(code, "me") == 30

    def test_history_shows_value(self):
        code = _join()
        _log(code, ["me"], 12)
        h = requests.get(f"{API}/couples/{code}/history", params={"person": "me", "month": D[:7]}).json()
        assert h["days"][D]["values"]["walk"] == 12
        assert h["workouts"][0]["added"] == 12


class TestFallback:
    def test_custom_habit_fallback(self):
        code = _join()
        requests.delete(f"{API}/couples/{code}/habits/me/walk")
        r = requests.post(f"{API}/couples/{code}/habits/me", json={"name": "Morning Workout", "type": "amount", "unit": "mins", "goal": 30, "step": 5})
        hid = r.json()["id"]
        d = _log(code, ["me"], 18)
        assert d["counted"][0]["habit_name"] == "Morning Workout" and d["counted"][0]["added"] == 18
        assert _val(code, "me", hid) == 18

    def test_no_habit_added_zero(self):
        code = _join()
        requests.delete(f"{API}/couples/{code}/habits/me/walk")
        d = _log(code, ["me"], 18)
        assert d["counted"][0]["added"] == 0 and d["counted"][0]["habit_name"] is None
        w = _workouts(code)[0]
        assert w["added"] == 0

    def test_wrong_unit_not_used(self):
        code = _join()
        requests.delete(f"{API}/couples/{code}/habits/me/walk")
        requests.post(f"{API}/couples/{code}/habits/me", json={"name": "Walk steps", "type": "amount", "unit": "steps", "goal": 5000, "step": 500})
        d = _log(code, ["me"], 10)
        assert d["counted"][0]["added"] == 0


class TestUncountDelete:
    def test_uncount_preserves_manual(self):
        code = _join()
        requests.post(f"{API}/couples/{code}/log", json={"person": "me", "date": D, "habit_id": "walk", "value": 10})
        _log(code, ["me"], 20)
        wid = _workouts(code)[0]["id"]
        r = requests.post(f"{API}/couples/{code}/workouts/{wid}/uncount")
        assert r.status_code == 200
        assert _val(code, "me") == 10
        w = _workouts(code)[0]
        assert w["id"] == wid and w["added"] == 0
        # second uncount no-op
        requests.post(f"{API}/couples/{code}/workouts/{wid}/uncount")
        assert _val(code, "me") == 10
        # delete after uncount doesn't subtract again
        assert requests.delete(f"{API}/couples/{code}/workouts/{wid}").status_code == 200
        assert _val(code, "me") == 10
        assert _workouts(code) == []

    def test_uncount_never_below_zero(self):
        code = _join()
        _log(code, ["me"], 20)
        requests.post(f"{API}/couples/{code}/log", json={"person": "me", "date": D, "habit_id": "walk", "value": 5})
        wid = _workouts(code)[0]["id"]
        requests.post(f"{API}/couples/{code}/workouts/{wid}/uncount")
        assert _val(code, "me") == 0

    def test_delete_subtracts(self):
        code = _join()
        _log(code, ["me", "partner"], 15)
        requests.post(f"{API}/couples/{code}/log", json={"person": "me", "date": D, "habit_id": "walk", "value": 40})
        ws = _workouts(code)
        wme = next(w for w in ws if w["person"] == "me")
        assert requests.delete(f"{API}/couples/{code}/workouts/{wme['id']}").status_code == 200
        assert _val(code, "me") == 25
        assert _val(code, "partner") == 15

    def test_404s(self):
        code = _join()
        assert requests.post(f"{API}/couples/{code}/workouts/nope123/uncount").status_code == 404
        assert requests.delete(f"{API}/couples/{code}/workouts/nope123").status_code == 404
        assert requests.post(f"{API}/couples/NOSUCH999X/workouts/x/uncount").status_code == 404

    def test_validation(self):
        code = _join()
        r = requests.post(f"{API}/couples/{code}/workouts", json={"date": D, "routine_id": "x", "title": "t", "minutes": 0, "persons": ["me"]})
        assert r.status_code == 422
        r = requests.post(f"{API}/couples/{code}/workouts", json={"date": "bad", "routine_id": "x", "title": "t", "minutes": 5, "persons": ["me"]})
        assert r.status_code == 400
