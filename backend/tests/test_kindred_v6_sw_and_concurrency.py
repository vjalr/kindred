# Iteration 6: service-worker v2 served correctly + atomic uncount/delete/log under concurrency
import os
import random
import requests
from concurrent.futures import ThreadPoolExecutor

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL").rstrip("/")
API = f"{BASE_URL}/api"
D = "2026-01-16"


def _join():
    r = requests.post(f"{API}/couples/join", json={"code": f"TR6{random.randint(10000, 99999)}"})
    assert r.status_code == 200
    return r.json()["code"]


def _val(code, person="me", hid="walk"):
    s = requests.get(f"{API}/couples/{code}/state", params={"date": D, "person": person}).json()
    return s["today"][person].get(hid, 0)


def _log_workout(code, persons, minutes):
    r = requests.post(f"{API}/couples/{code}/workouts", json={
        "date": D, "routine_id": "fit-1", "title": "TEST_w6", "minutes": minutes, "persons": persons})
    assert r.status_code == 200, r.text


# Service worker file
class TestServiceWorker:
    def test_sw_is_v2(self):
        r = requests.get(f"{BASE_URL}/service-worker.js")
        assert r.status_code == 200
        assert "javascript" in r.headers.get("content-type", "")
        assert "kindred-v1" in r.text
        assert "url.origin !== self.location.origin" in r.text
        

# Concurrency of uncount / delete
class TestConcurrency:
    def _run(self, fns):
        with ThreadPoolExecutor(max_workers=len(fns)) as ex:
            return [f.result() for f in [ex.submit(fn) for fn in fns]]

    def test_parallel_uncount_x5(self):
        for _ in range(5):
            code = _join()
            _log_workout(code, ["me"], 15)
            requests.post(f"{API}/couples/{code}/log", json={"person": "me", "date": D, "habit_id": "walk", "value": 55})
            wid = requests.get(f"{API}/couples/{code}/workouts").json()[0]["id"]
            res = self._run([lambda: requests.post(f"{API}/couples/{code}/workouts/{wid}/uncount").status_code] * 6)
            assert all(s == 200 for s in res)
            assert _val(code) == 40

    def test_parallel_uncount_and_delete(self):
        for _ in range(3):
            code = _join()
            _log_workout(code, ["me"], 15)
            requests.post(f"{API}/couples/{code}/log", json={"person": "me", "date": D, "habit_id": "walk", "value": 55})
            wid = requests.get(f"{API}/couples/{code}/workouts").json()[0]["id"]
            fns = [lambda: requests.post(f"{API}/couples/{code}/workouts/{wid}/uncount").status_code,
                   lambda: requests.delete(f"{API}/couples/{code}/workouts/{wid}").status_code] * 3
            res = self._run(fns)
            assert all(s in (200, 404) for s in res)
            assert _val(code) == 40

    def test_parallel_workout_logs_inc(self):
        code = _join()
        self._run([lambda: _log_workout(code, ["me"], 5)] * 6)
        assert _val(code) == 30
        assert len(requests.get(f"{API}/couples/{code}/workouts").json()) == 6
