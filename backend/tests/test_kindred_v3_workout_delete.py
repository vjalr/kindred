# Iteration 3: workout DELETE endpoint + list/limit regression
import os
import random
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL").rstrip("/")
API = f"{BASE_URL}/api"
ST = {"date": "2026-10-25", "person": "me"}


@pytest.fixture(scope="module")
def code():
    s = requests.Session()
    c = f"TD{random.randint(100000, 999999)}"
    r = s.post(f"{API}/couples/join", json={"code": c})
    assert r.status_code == 200 and r.json()["created"] is True
    return r.json()["code"]


def _create(code, persons=("me",), title="TEST_routine"):
    r = requests.post(f"{API}/couples/{code}/workouts", json={
        "date": "2026-10-25", "routine_id": "flex-1", "title": title, "minutes": 7, "persons": list(persons)})
    assert r.status_code == 200, r.text
    return r.json()


class TestWorkoutDelete:
    def test_create_both_then_delete_one(self, code):
        before = requests.get(f"{API}/couples/{code}/workouts").json()
        d = _create(code, ("me", "partner"), "TEST_both")
        assert d["count"] == 2
        rows = requests.get(f"{API}/couples/{code}/workouts").json()
        assert len(rows) == len(before) + 2
        mine = [w for w in rows if w["title"] == "TEST_both" and w["person"] == "me"][0]
        assert "_id" not in mine and "code" not in mine
        r = requests.delete(f"{API}/couples/{code}/workouts/{mine['id']}")
        assert r.status_code == 200 and r.json() == {"ok": True}
        after = requests.get(f"{API}/couples/{code}/workouts").json()
        ids = [w["id"] for w in after]
        assert mine["id"] not in ids
        # partner's entry unaffected
        assert any(w["title"] == "TEST_both" and w["person"] == "partner" for w in after)

    def test_delete_twice_404(self, code):
        _create(code, ("me",), "TEST_twice")
        w = [w for w in requests.get(f"{API}/couples/{code}/workouts").json() if w["title"] == "TEST_twice"][0]
        assert requests.delete(f"{API}/couples/{code}/workouts/{w['id']}").status_code == 200
        r = requests.delete(f"{API}/couples/{code}/workouts/{w['id']}")
        assert r.status_code == 404
        assert "not found" in r.json()["detail"].lower()

    def test_delete_unknown_id_404(self, code):
        r = requests.delete(f"{API}/couples/{code}/workouts/does-not-exist")
        assert r.status_code == 404

    def test_delete_unknown_couple_404(self):
        r = requests.delete(f"{API}/couples/ZZ000000NOPE/workouts/x")
        assert r.status_code == 404

    def test_cannot_delete_other_couples_workout(self, code):
        other = f"TE{random.randint(100000, 999999)}"
        other = requests.post(f"{API}/couples/join", json={"code": other}).json()["code"]
        _create(code, ("me",), "TEST_cross")
        w = [w for w in requests.get(f"{API}/couples/{code}/workouts").json() if w["title"] == "TEST_cross"][0]
        r = requests.delete(f"{API}/couples/{other}/workouts/{w['id']}")
        assert r.status_code == 404
        assert any(x["id"] == w["id"] for x in requests.get(f"{API}/couples/{code}/workouts").json())

    def test_delete_updates_state_week_count_and_history(self, code):
        st = requests.get(f"{API}/couples/{code}/state", params=ST).json()
        c0 = st["week_workouts"]["me"]["count"]
        _create(code, ("me",), "TEST_week")
        assert requests.get(f"{API}/couples/{code}/state", params=ST).json()["week_workouts"]["me"]["count"] == c0 + 1
        w = [w for w in requests.get(f"{API}/couples/{code}/workouts").json() if w["title"] == "TEST_week"][0]
        requests.delete(f"{API}/couples/{code}/workouts/{w['id']}")
        assert requests.get(f"{API}/couples/{code}/state", params=ST).json()["week_workouts"]["me"]["count"] == c0
        h = requests.get(f"{API}/couples/{code}/history", params={"person": "me", "month": "2026-10"})
        if h.status_code == 200:
            assert all(x["id"] != w["id"] for x in h.json().get("workouts", []))

    def test_limit_validation(self, code):
        assert requests.get(f"{API}/couples/{code}/workouts", params={"limit": -1}).status_code == 422
        assert requests.get(f"{API}/couples/{code}/workouts", params={"limit": 0}).status_code == 422
        assert requests.get(f"{API}/couples/{code}/workouts", params={"limit": 101}).status_code == 422
