# Iteration 2: amount habits, habit edit, history, fitness, workouts, weights, default movie list
import os
import random
from datetime import date, timedelta

import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL").rstrip("/")
API = f"{BASE_URL}/api"
T = date.today()


def day(n):
    return (T - timedelta(days=n)).isoformat()


@pytest.fixture(scope="module")
def s():
    return requests.Session()


@pytest.fixture(scope="module")
def code(s):
    c = f"TV{random.randint(100000, 999999)}"
    r = s.post(f"{API}/couples/join", json={"code": c})
    assert r.status_code == 200 and r.json()["created"] is True
    return c


def st(s, code, person="me", d=None):
    r = s.get(f"{API}/couples/{code}/state", params={"date": d or T.isoformat(), "person": person})
    assert r.status_code == 200
    return r.json()


# Amount habits defaults
class TestAmountHabits:
    def test_defaults(self, s, code):
        h = {x["id"]: x for x in st(s, code)["habits"]["me"]}
        assert h["water"]["goal"] == 8 and h["water"]["unit"] == "glasses"
        assert h["sleep"]["step"] == 0.5 and h["sleep"]["unit"] == "hours"
        assert h["meal"]["mode"] == "max" and h["meal"]["goal"] == 2000
        assert h["walk"]["goal"] == 30 and h["screen"]["goal"] == 60 and h["read"]["goal"] == 20
        assert all(x["type"] == "amount" for x in h.values())

    def test_update_habit_persist(self, s, code):
        r = s.put(f"{API}/couples/{code}/habits/me/walk", json={"name": "Walk", "type": "amount", "unit": "mins", "goal": 45, "step": 10, "mode": "min"})
        assert r.status_code == 200
        h = {x["id"]: x for x in st(s, code)["habits"]["me"]}
        assert h["walk"]["goal"] == 45 and h["walk"]["step"] == 10 and h["walk"]["name"] == "Walk"
        # partner untouched
        hp = {x["id"]: x for x in st(s, code)["habits"]["partner"]}
        assert hp["walk"]["goal"] == 30

    def test_update_habit_404_and_invalid(self, s, code):
        assert s.put(f"{API}/couples/{code}/habits/me/nope", json={"name": "x"}).status_code == 404
        assert s.put(f"{API}/couples/{code}/habits/me/walk", json={"name": "x", "type": "amount", "goal": 0}).status_code == 422
        assert s.put(f"{API}/couples/{code}/habits/bad/walk", json={"name": "x"}).status_code == 404

    def test_custom_amount_and_check(self, s, code):
        r = s.post(f"{API}/couples/{code}/habits/me", json={"name": "TEST_pages", "type": "amount", "unit": "pages", "goal": 10, "step": 2})
        assert r.status_code == 200 and r.json()["type"] == "amount" and r.json()["goal"] == 10
        r2 = s.post(f"{API}/couples/{code}/habits/me", json={"name": "TEST_vit", "type": "check"})
        assert r2.status_code == 200 and r2.json()["type"] == "check" and "goal" not in r2.json()
        ids = [x["id"] for x in st(s, code)["habits"]["me"]]
        assert r.json()["id"] in ids and r2.json()["id"] in ids
        for i in (r.json()["id"], r2.json()["id"]):
            s.delete(f"{API}/couples/{code}/habits/me/{i}")
        ids = [x["id"] for x in st(s, code)["habits"]["me"]]
        assert r.json()["id"] not in ids

    def test_log_amount_values(self, s, code):
        assert s.post(f"{API}/couples/{code}/log", json={"person": "me", "date": T.isoformat(), "habit_id": "sleep", "value": 7.5}).status_code == 200
        assert st(s, code)["today"]["me"]["sleep"] == 7.5
        assert s.post(f"{API}/couples/{code}/log", json={"person": "me", "date": T.isoformat(), "habit_id": "sleep", "value": -1}).status_code == 422
        assert s.post(f"{API}/couples/{code}/log", json={"person": "me", "date": T.isoformat(), "habit_id": "zzz", "value": 1}).status_code == 404


# Streak & history with new done logic (fresh couple to isolate)
class TestHistoryStreak:
    def test_streak_and_history(self, s):
        c = f"TH{random.randint(100000, 999999)}"
        s.post(f"{API}/couples/join", json={"code": c})
        def lg(d, hid, v, p="me"):
            r = s.post(f"{API}/couples/{c}/log", json={"person": p, "date": d, "habit_id": hid, "value": v})
            assert r.status_code == 200
        # 6 habits -> need 3 done. yesterday & 2 days ago qualify
        for d in (day(1), day(2)):
            lg(d, "water", 8); lg(d, "walk", 30); lg(d, "meal", 1500)
        # 3 days ago: meal over -> only 2 done -> not qualifying
        lg(day(3), "water", 8); lg(day(3), "walk", 30); lg(day(3), "meal", 2500)
        assert st(s, c)["streaks"]["me"] == 2
        assert st(s, c)["streaks"]["partner"] == 0
        # today qualifies -> 3
        lg(T.isoformat(), "water", 9); lg(T.isoformat(), "sleep", 8); lg(T.isoformat(), "read", 20)
        assert st(s, c)["streaks"]["me"] == 3
        # history for month of day(3)
        m = day(3)[:7]
        r = s.get(f"{API}/couples/{c}/history", params={"person": "me", "month": m})
        assert r.status_code == 200
        d = r.json()
        assert d["total"] == 6
        assert d["days"][day(3)]["qualifies"] is False and d["days"][day(3)]["done"] == 2
        if day(1).startswith(m):
            assert d["days"][day(1)]["qualifies"] is True and d["days"][day(1)]["done"] == 3
        rp = s.get(f"{API}/couples/{c}/history", params={"person": "partner", "month": m}).json()
        assert rp["days"] == {}

    def test_history_invalid(self, s, code):
        assert s.get(f"{API}/couples/{code}/history", params={"person": "me", "month": "2026-1"}).status_code == 400
        assert s.get(f"{API}/couples/{code}/history", params={"person": "x", "month": "2026-01"}).status_code == 404
        assert s.get(f"{API}/couples/{code}/history", params={"person": "me"}).status_code == 422
        r = s.get(f"{API}/couples/{code}/history", params={"person": "me", "month": "2026-13"})
        assert r.status_code in (200, 400)


# Fitness goals + workouts
class TestFitness:
    def test_default_and_set_goal(self, s, code):
        assert st(s, code)["fitness"]["me"] == {"goal": "fit", "level": 1}
        assert s.put(f"{API}/couples/{code}/fitness/me", json={"goal": "strength", "level": 3}).status_code == 200
        f = st(s, code, "partner")["fitness"]
        assert f["me"] == {"goal": "strength", "level": 3} and f["partner"] == {"goal": "fit", "level": 1}

    def test_goal_invalid(self, s, code):
        assert s.put(f"{API}/couples/{code}/fitness/me", json={"goal": "xx", "level": 1}).status_code == 422
        assert s.put(f"{API}/couples/{code}/fitness/me", json={"goal": "loss", "level": 4}).status_code == 422

    def test_workouts_log_and_week(self, s, code):
        r = s.post(f"{API}/couples/{code}/workouts", json={"persons": ["me", "partner"], "date": T.isoformat(), "routine_id": "fit-1", "title": "TEST walk", "minutes": 20})
        assert r.status_code == 200 and r.json()["count"] == 2
        r = s.post(f"{API}/couples/{code}/workouts", json={"persons": ["me"], "date": day(2), "routine_id": "str-1", "title": "TEST str", "minutes": 15})
        assert r.status_code == 200 and r.json()["count"] == 1
        # older than week
        s.post(f"{API}/couples/{code}/workouts", json={"persons": ["me"], "date": day(10), "routine_id": "x", "title": "TEST old", "minutes": 5})
        w = st(s, code)["week_workouts"]
        assert w["me"] == {"count": 2, "minutes": 35, "km": 0}
        assert w["partner"] == {"count": 1, "minutes": 20, "km": 0}
        lst = s.get(f"{API}/couples/{code}/workouts").json()
        assert len(lst) == 4 and all("_id" not in x and "code" not in x for x in lst)
        h = s.get(f"{API}/couples/{code}/history", params={"person": "me", "month": day(2)[:7]}).json()
        assert any(x["title"] == "TEST str" for x in h["workouts"])

    def test_workout_invalid(self, s, code):
        base = {"persons": ["me"], "date": T.isoformat(), "routine_id": "a", "title": "a", "minutes": 10}
        assert s.post(f"{API}/couples/{code}/workouts", json={**base, "persons": []}).status_code == 422
        assert s.post(f"{API}/couples/{code}/workouts", json={**base, "minutes": 0}).status_code == 422
        assert s.post(f"{API}/couples/{code}/workouts", json={**base, "minutes": 601}).status_code == 422
        assert s.post(f"{API}/couples/{code}/workouts", json={**base, "date": "bad"}).status_code == 400
        assert s.post(f"{API}/couples/{code}/workouts", json={**base, "persons": ["x"]}).status_code == 404

    def test_workouts_limit_edge(self, s, code):
        for lim in (0, -1, 1000):
            r = s.get(f"{API}/couples/{code}/workouts", params={"limit": lim})
            assert r.status_code < 500, f"limit={lim} -> {r.status_code}"


# Weights
class TestWeights:
    def test_weight_upsert_list_delete(self, s, code):
        for d, kg in ((day(3), 70.24), (day(1), 69.5), (T.isoformat(), 69.0)):
            assert s.post(f"{API}/couples/{code}/weights", json={"person": "me", "date": d, "kg": kg}).status_code == 200
        assert s.post(f"{API}/couples/{code}/weights", json={"person": "me", "date": T.isoformat(), "kg": 68.8}).status_code == 200
        rows = s.get(f"{API}/couples/{code}/weights", params={"person": "me"}).json()
        assert [r["date"] for r in rows] == [day(3), day(1), T.isoformat()]
        assert rows[0]["kg"] == 70.2 and rows[-1]["kg"] == 68.8
        assert s.get(f"{API}/couples/{code}/weights", params={"person": "partner"}).json() == []
        assert s.delete(f"{API}/couples/{code}/weights/me/{day(1)}").status_code == 200
        rows = s.get(f"{API}/couples/{code}/weights", params={"person": "me"}).json()
        assert day(1) not in [r["date"] for r in rows]

    def test_weight_invalid(self, s, code):
        assert s.post(f"{API}/couples/{code}/weights", json={"person": "me", "date": T.isoformat(), "kg": 10}).status_code == 422
        assert s.post(f"{API}/couples/{code}/weights", json={"person": "me", "date": T.isoformat(), "kg": 500}).status_code == 422
        assert s.post(f"{API}/couples/{code}/weights", json={"person": "me", "date": "x", "kg": 60}).status_code == 400
        assert s.get(f"{API}/couples/{code}/weights", params={"person": "x"}).status_code == 404


# Movies (default English list)
class TestMovies:
    def test_new_couple_movies(self, s, code):
        m = s.get(f"{API}/couples/{code}/movies").json()
        assert len(m) >= 300
        assert st(s, code)["movies_total"] == len(m)

    def test_game_next(self, s, code):
        r = s.post(f"{API}/couples/{code}/game/next", json={"difficulty": "hard"})
        assert r.status_code == 200 and r.json()["movie"]["difficulty"] == "hard"
