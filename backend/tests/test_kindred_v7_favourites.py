# Iteration 7: Favourite workouts per person (POST /favourites/{person}, state.favourites)
import os
import random
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL").rstrip("/")
API = f"{BASE_URL}/api"
D = "2026-01-16"


def _join():
    r = requests.post(f"{API}/couples/join", json={"code": f"TR7{random.randint(10000, 99999)}"})
    assert r.status_code == 200
    return r.json()["code"]


def _favs(code, person="me"):
    r = requests.get(f"{API}/couples/{code}/state", params={"date": D, "person": person})
    assert r.status_code == 200
    return r.json()["favourites"]


def _set(code, person, rid, on):
    return requests.post(f"{API}/couples/{code}/favourites/{person}", json={"routine_id": rid, "on": on})


class TestFavourites:
    def test_default_empty(self):
        code = _join()
        assert _favs(code) == {"me": [], "partner": []}

    def test_add_idempotent_and_per_person(self):
        code = _join()
        for _ in range(3):
            r = _set(code, "me", "fit-1", True)
            assert r.status_code == 200 and r.json() == {"ok": True}
        assert _set(code, "me", "g-fit-2-10-3", True).status_code == 200
        assert _set(code, "partner", "str-2", True).status_code == 200
        f = _favs(code, "partner")
        assert f["me"] == ["fit-1", "g-fit-2-10-3"]
        assert f["partner"] == ["str-2"]

    def test_remove(self):
        code = _join()
        _set(code, "me", "fit-1", True)
        _set(code, "me", "fit-2", True)
        assert _set(code, "me", "fit-1", False).status_code == 200
        assert _favs(code)["me"] == ["fit-2"]
        # removing a non-existent one is harmless
        assert _set(code, "me", "nope", False).status_code == 200
        assert _favs(code)["me"] == ["fit-2"]

    def test_bad_person_404(self):
        code = _join()
        assert _set(code, "bob", "fit-1", True).status_code == 404

    def test_bad_body_422(self):
        code = _join()
        assert requests.post(f"{API}/couples/{code}/favourites/me", json={"routine_id": "", "on": True}).status_code == 422
        assert requests.post(f"{API}/couples/{code}/favourites/me", json={"routine_id": "x" * 81, "on": True}).status_code == 422
        assert requests.post(f"{API}/couples/{code}/favourites/me", json={"on": True}).status_code == 422

    def test_unknown_couple_404(self):
        r = _set("ZZNOPE999", "me", "fit-1", True)
        assert r.status_code == 404
