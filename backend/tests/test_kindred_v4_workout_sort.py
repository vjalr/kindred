# Iteration 4: workouts list sorted by date desc then created_at desc
import os
import random
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL").rstrip("/")
API = f"{BASE_URL}/api"


def _join():
    c = f"TF{random.randint(100000, 999999)}"
    r = requests.post(f"{API}/couples/join", json={"code": c})
    assert r.status_code == 200
    return r.json()["code"]


def _log(code, date, title):
    r = requests.post(f"{API}/couples/{code}/workouts", json={
        "date": date, "routine_id": "flex-1", "title": title, "minutes": 7, "persons": ["me"]})
    assert r.status_code == 200, r.text


class TestWorkoutSort:
    def test_backlogged_sorted_below(self):
        code = _join()
        _log(code, "2026-10-25", "TEST_today1")
        _log(code, "2026-10-20", "TEST_old")  # created later, older date
        _log(code, "2026-10-25", "TEST_today2")
        _log(code, "2026-10-23", "TEST_mid")
        rows = requests.get(f"{API}/couples/{code}/workouts").json()
        titles = [w["title"] for w in rows]
        assert titles == ["TEST_today2", "TEST_today1", "TEST_mid", "TEST_old"], titles
        dates = [w["date"] for w in rows]
        assert dates == sorted(dates, reverse=True)

    def test_limit_respects_sort(self):
        code = _join()
        _log(code, "2026-10-01", "TEST_a")
        _log(code, "2026-10-24", "TEST_b")
        rows = requests.get(f"{API}/couples/{code}/workouts?limit=1").json()
        assert len(rows) == 1 and rows[0]["title"] == "TEST_b"
