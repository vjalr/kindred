from fastapi import FastAPI, APIRouter, HTTPException, Query
from fastapi.responses import FileResponse, HTMLResponse
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from starlette.middleware.gzip import GZipMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from pymongo.errors import DuplicateKeyError
import os
import re
import random
import logging
import uuid
import math
from pathlib import Path
from pydantic import BaseModel, Field
from typing import Dict, Literal, Optional
from datetime import datetime, timezone, date, timedelta

from movies import default_movies

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# With MONGO_URL set, data is stored in MongoDB. Without it (or with
# MONGO_URL=memory) Kindred runs in demo mode on an in-memory database,
# so anyone can try it with no setup. Demo data is lost on restart.
MONGO_URL = os.environ.get('MONGO_URL', 'memory')
DEMO = MONGO_URL == 'memory' or os.environ.get('DEMO_MODE') == '1'
if MONGO_URL == 'memory':
    from mongomock_motor import AsyncMongoMockClient
    client = AsyncMongoMockClient()
else:
    client = AsyncIOMotorClient(MONGO_URL)
db = client[os.environ.get('DB_NAME', 'kindred')]

app = FastAPI()
api = APIRouter(prefix="/api")

# A person is one member of a space. The first two members keep the ids
# "me" and "partner" (so existing spaces keep working); extra members get
# short generated ids like "p3f9a1c".
Person = str
Difficulty = Literal["easy", "hard"]
MAX_MEMBERS = 6
BASE_MEMBERS = ("me", "partner")


def now_iso():
    return datetime.now(timezone.utc).isoformat()


def new_id():
    return uuid.uuid4().hex[:10]


def amount(id, name, unit, goal, step, mode="min"):
    return {"id": id, "name": name, "type": "amount", "unit": unit, "goal": goal, "step": step, "mode": mode}


def default_habits():
    return [
        amount("water", "Drink water", "glasses", 8, 1),
        amount("walk", "Walk / exercise", "mins", 30, 5),
        amount("sleep", "Sleep", "hours", 8, 0.5),
        amount("meal", "Calories eaten", "kcal", 2000, 100, "max"),
        amount("screen", "Screen-off time", "mins", 60, 15),
        amount("read", "Read", "mins", 20, 5),
    ]


def member_ids(c):
    return list(c.get("members") or BASE_MEMBERS)


def check_person(c, person):
    if person not in member_ids(c):
        raise HTTPException(404, "Person not found in this space")
    return person


async def ensure_upgrades(c):
    upd = {}
    if c.get("habit_v") != 2:
        defaults = {h["id"]: h for h in default_habits()}
        for p in BASE_MEMBERS:
            new = []
            for h in c["habits"][p]:
                if h["id"] == "water":
                    new.append({**defaults["water"], "goal": c.get("water_goal", {}).get(p, 8)})
                elif h["id"] in defaults:
                    new.append(defaults[h["id"]])
                else:
                    new.append(h)
            c["habits"][p] = new
        upd.update({"habits": c["habits"], "habit_v": 2})
    if c.get("movie_v") != 2:
        have = {m["title"].lower() for m in await db.movies.find({"code": c["code"]}, {"title": 1}).to_list(5000)}
        fresh = [{"id": new_id(), "code": c["code"], **m, "custom": False} for m in default_movies() if m["title"].lower() not in have]
        if fresh:
            await db.movies.insert_many(fresh)
        upd["movie_v"] = 2
    if "members" not in c:
        c["members"] = list(BASE_MEMBERS)
        upd["members"] = c["members"]
    if upd:
        await db.couples.update_one({"code": c["code"]}, {"$set": upd})
    return c


def norm_code(code: str) -> str:
    c = re.sub(r"[^A-Za-z0-9]", "", code).upper()
    if not 3 <= len(c) <= 16:
        raise HTTPException(400, "Couple code must be 3-16 letters or numbers")
    return c


async def get_couple(code: str):
    doc = await db.couples.find_one({"code": norm_code(code)}, {"_id": 0})
    if not doc:
        raise HTTPException(404, "Couple code not found")
    return doc


class JoinIn(BaseModel):
    code: str


class SettingsIn(BaseModel):
    names: Optional[Dict[str, str]] = None
    water_goal: Optional[Dict[str, int]] = None


class MemberIn(BaseModel):
    name: str = Field(min_length=1, max_length=24)


class HabitIn(BaseModel):
    name: str = Field(min_length=1, max_length=40)
    type: Literal["check", "amount"] = "check"
    unit: str = Field(default="", max_length=12)
    goal: float = Field(default=1, gt=0, le=100000)
    step: float = Field(default=1, gt=0, le=10000)
    mode: Literal["min", "max"] = "min"


class FitnessIn(BaseModel):
    goal: Literal["loss", "fit", "strength", "flex"]
    level: int = Field(ge=1, le=3)


class WorkoutIn(BaseModel):
    persons: list[Person] = Field(min_length=1, max_length=MAX_MEMBERS)
    date: str
    routine_id: str = Field(max_length=40)
    title: str = Field(max_length=80)
    minutes: int = Field(ge=1, le=600)
    kind: Literal["routine", "walk", "run", "cycle"] = "routine"
    km: Optional[float] = Field(default=None, ge=0, le=500)
    steps: Optional[int] = Field(default=None, ge=0, le=200000)


class WeightIn(BaseModel):
    person: Person
    date: str
    kg: float = Field(gt=20, lt=400)


class LogIn(BaseModel):
    person: Person
    date: str
    habit_id: str
    value: float = Field(ge=0, le=100000)


class MessageIn(BaseModel):
    sender: Person
    text: str = Field(min_length=1, max_length=120)
    kind: Literal["nudge", "proud"] = "nudge"
    to: Optional[str] = None  # a member id, "all", or empty for "the other one"


class MovieIn(BaseModel):
    title: str = Field(min_length=1, max_length=80)
    difficulty: Difficulty


class NextIn(BaseModel):
    difficulty: Literal["easy", "hard", "mixed"]


class FavouriteIn(BaseModel):
    routine_id: str = Field(min_length=1, max_length=80)
    on: bool


class PointIn(BaseModel):
    actor: Person
    guesser: Optional[Person] = None


STATS = ("str", "vit", "mnd", "foc", "bnd")


class AssessmentIn(BaseModel):
    answers: Dict[str, str] = Field(default_factory=dict, max_length=40)
    stats: Dict[str, int] = Field(default_factory=dict)
    difficulty: Literal["gentle", "balanced", "challenging"] = "balanced"


def clean_assessment(a: Optional[AssessmentIn]):
    if not a:
        return None
    return {
        "answers": {str(k)[:24]: str(v)[:24] for k, v in a.answers.items()},
        "stats": {k: max(0, min(100, int(a.stats.get(k, 30)))) for k in STATS},
        "difficulty": a.difficulty,
        "taken_at": now_iso(),
    }


class JourneyIn(BaseModel):
    quest_ids: list[str] = Field(min_length=1, max_length=6)
    areas: list[str] = Field(default_factory=list, max_length=8)
    why: str = Field(default="", max_length=140)
    start: Optional[str] = None
    assessment: Optional[AssessmentIn] = None


class ProfileIn(BaseModel):
    height_cm: float = Field(ge=100, le=230)
    birth_year: int = Field(ge=1920, le=2020)
    sex: Literal["female", "male"]
    activity: Literal["sedentary", "light", "moderate", "active"] = "light"
    goal: Literal["lose", "maintain", "gain", "fit"] = "fit"
    target_kg: Optional[float] = Field(default=None, gt=25, lt=300)
    low_impact: bool = False


class ProgramIn(BaseModel):
    program_id: str = Field(min_length=1, max_length=40)


class ProgramDayIn(BaseModel):
    day: int = Field(ge=1, le=60)


def valid_date(d: str):
    try:
        date.fromisoformat(d)
    except ValueError:
        raise HTTPException(400, "Invalid date")


def habit_done(h, values):
    v = values.get(h["id"], 0)
    if h["type"] == "check":
        return v >= 1
    if h.get("mode") == "max":
        return 0 < v <= h["goal"]
    return v >= h["goal"]


def day_qualifies(habits, values):
    if not habits:
        return False
    done = sum(1 for h in habits if habit_done(h, values))
    return done > 0 and done * 2 >= len(habits)


async def compute_streak(code, person, habits, today: str):
    # Read only recent days; widen the window only if the streak reaches its edge.
    window = 40
    while True:
        since = (date.fromisoformat(today) - timedelta(days=window)).isoformat()
        logs = await db.logs.find({"code": code, "person": person, "date": {"$gte": since, "$lte": today}},
                                  {"_id": 0, "date": 1, "values": 1}).to_list(window + 2)
        by_date = {l["date"]: l.get("values", {}) for l in logs}
        streak = _streak_from(habits, by_date, today)
        if streak < window - 1 or window >= 400:
            return streak
        window = min(400, window * 3)


def _streak_from(habits, by_date, today: str):
    d = date.fromisoformat(today)
    if not day_qualifies(habits, by_date.get(today, {})):
        d -= timedelta(days=1)
    streak = 0
    while day_qualifies(habits, by_date.get(d.isoformat(), {})):
        streak += 1
        d -= timedelta(days=1)
    return streak


def week_stats(rows):
    return {
        "count": len(rows),
        "minutes": sum(w["minutes"] for w in rows),
        "km": round(sum(w.get("km") or 0 for w in rows), 2),
    }


@api.get("/")
async def root():
    return {"message": "Kindred API"}


@api.post("/couples/join")
async def join(body: JoinIn):
    code = norm_code(body.code)
    res = await db.couples.update_one({"code": code}, {"$setOnInsert": {
            "members": list(BASE_MEMBERS),
            "names": {"me": "Me", "partner": "Partner"},
            "water_goal": {"me": 8, "partner": 8},
            "habits": {"me": default_habits(), "partner": default_habits()},
            "scores": {"me": 0, "partner": 0},
            "rounds": 0,
            "used_movies": [],
            "habit_v": 2,
            "movie_v": 2,
        "created_at": now_iso(),
    }}, upsert=True)
    created = res.upserted_id is not None
    if created:
        await db.movies.insert_many([{"id": new_id(), "code": code, **m, "custom": False} for m in default_movies()])
    else:
        await ensure_upgrades(await get_couple(code))
    c = await get_couple(code)
    return {"code": code, "created": created, "members": [{"id": p, "name": c["names"].get(p, p)} for p in member_ids(c)]}


@api.get("/couples/{code}/members")
async def list_members(code: str):
    c = await ensure_upgrades(await get_couple(code))
    return [{"id": p, "name": c["names"].get(p, p)} for p in member_ids(c)]


@api.post("/couples/{code}/members")
async def add_member(code: str, body: MemberIn):
    c = await ensure_upgrades(await get_couple(code))
    ids = member_ids(c)
    if len(ids) >= MAX_MEMBERS:
        raise HTTPException(400, f"A space can have up to {MAX_MEMBERS} people")
    name = body.name.strip()[:24]
    if not name:
        raise HTTPException(400, "Name can't be empty")
    pid = "p" + uuid.uuid4().hex[:6]
    res = await db.couples.update_one(
        {"code": c["code"], "members": {"$size": len(ids)}},
        {"$push": {"members": pid}, "$set": {
            f"names.{pid}": name, f"water_goal.{pid}": 8, f"habits.{pid}": default_habits(),
            f"scores.{pid}": 0, f"acted.{pid}": 0,
        }},
    )
    if not res.modified_count:
        raise HTTPException(409, "The space changed, please try again")
    return {"id": pid, "name": name}


@api.delete("/couples/{code}/members/{person}")
async def remove_member(code: str, person: str):
    c = await ensure_upgrades(await get_couple(code))
    check_person(c, person)
    if person in BASE_MEMBERS:
        raise HTTPException(400, "The first two profiles can't be removed, only renamed")
    unset = {f"{k}.{person}": "" for k in ("names", "water_goal", "habits", "scores", "acted", "fitness", "favourites", "programs", "profiles", "journeys")}
    await db.couples.update_one({"code": c["code"]}, {"$pull": {"members": person}, "$unset": unset})
    for coll in (db.logs, db.workouts, db.weights):
        await coll.delete_many({"code": c["code"], "person": person})
    await db.messages.delete_many({"code": c["code"], "$or": [{"to": person}, {"sender": person}]})
    return {"ok": True}


@api.get("/couples/{code}/state")
async def state(code: str, date: str, person: Person):
    valid_date(date)
    c = await ensure_upgrades(await get_couple(code))
    code = c["code"]
    ids = member_ids(c)
    logs = await db.logs.find({"code": code, "date": date}, {"_id": 0}).to_list(50)
    today = {p: {} for p in ids}
    for l in logs:
        if l["person"] in today:
            today[l["person"]] = l.get("values", {})
    streaks = {p: await compute_streak(code, p, c["habits"].get(p, []), date) for p in ids}
    week_start = (datetime.fromisoformat(date) - timedelta(days=6)).date().isoformat()
    week = await db.workouts.find({"code": code, "date": {"$gte": week_start, "$lte": date}}, {"_id": 0}).to_list(2000)
    fitness_default = {"goal": "fit", "level": 1}
    messages = await db.messages.find({"code": code, "to": person, "seen": False}, {"_id": 0}).sort("created_at", -1).to_list(10)
    total = await db.movies.count_documents({"code": code})
    journeys = await journey_summaries(c, ids, date)
    latest = {}
    for p in ids:
        w = await db.weights.find_one({"code": code, "person": p}, {"_id": 0, "date": 1, "kg": 1}, sort=[("date", -1)])
        if w:
            latest[p] = {"kg": w["kg"], "date": w["date"]}
    return {
        "code": code,
        "members": [{"id": p, "name": c["names"].get(p, p)} for p in ids],
        "names": {p: c["names"].get(p, p) for p in ids},
        "water_goal": {p: c.get("water_goal", {}).get(p, 8) for p in ids},
        "habits": {p: c["habits"].get(p, []) for p in ids},
        "today": today,
        "streaks": streaks,
        "messages": messages,
        "scores": {p: c.get("scores", {}).get(p, 0) for p in ids},
        "rounds": c.get("rounds", 0),
        "acted": {p: c.get("acted", {}).get(p, 0) for p in ids},
        "fitness": {p: c.get("fitness", {}).get(p, fitness_default) for p in ids},
        "favourites": {p: c.get("favourites", {}).get(p, []) for p in ids},
        "programs": {p: c.get("programs", {}).get(p) for p in ids},
        "profiles": {p: c.get("profiles", {}).get(p) for p in ids},
        "journeys": journeys,
        "latest_weight": {p: latest.get(p) for p in ids},
        "week_workouts": {p: week_stats([w for w in week if w["person"] == p]) for p in ids},
        "movies_total": total,
        "movies_used": len(c.get("used_movies", [])),
    }


@api.put("/couples/{code}/settings")
async def settings(code: str, body: SettingsIn):
    c = await ensure_upgrades(await get_couple(code))
    ids = member_ids(c)
    upd = {}
    for p, n in (body.names or {}).items():
        if p in ids and str(n).strip():
            upd[f"names.{p}"] = str(n).strip()[:24]
    for p, g in (body.water_goal or {}).items():
        if p in ids:
            upd[f"water_goal.{p}"] = max(1, min(20, int(g)))
    if upd:
        await db.couples.update_one({"code": c["code"]}, {"$set": upd})
    return {"ok": True}


@api.post("/couples/{code}/habits/{person}")
async def add_habit(code: str, person: Person, body: HabitIn):
    c = await ensure_upgrades(await get_couple(code))
    check_person(c, person)
    habit = {"id": new_id(), **habit_fields(body)}
    await db.couples.update_one({"code": c["code"]}, {"$push": {f"habits.{person}": habit}})
    return habit


def habit_fields(body: HabitIn):
    if body.type == "check":
        return {"name": body.name.strip(), "type": "check"}
    return {"name": body.name.strip(), "type": "amount", "unit": body.unit.strip(), "goal": body.goal, "step": body.step, "mode": body.mode}


@api.put("/couples/{code}/habits/{person}/{habit_id}")
async def update_habit(code: str, person: Person, habit_id: str, body: HabitIn):
    c = await ensure_upgrades(await get_couple(code))
    check_person(c, person)
    res = await db.couples.update_one(
        {"code": c["code"], f"habits.{person}.id": habit_id},
        {"$set": {f"habits.{person}.$": {"id": habit_id, **habit_fields(body)}}},
    )
    if not res.matched_count:
        raise HTTPException(404, "Habit not found")
    return {"ok": True}


@api.get("/couples/{code}/history")
async def history(code: str, person: Person, month: str):
    if not re.fullmatch(r"\d{4}-(0[1-9]|1[0-2])", month):
        raise HTTPException(400, "Month must be YYYY-MM")
    c = await ensure_upgrades(await get_couple(code))
    check_person(c, person)
    habits = c["habits"].get(person, [])
    logs = await db.logs.find({"code": c["code"], "person": person, "date": {"$regex": f"^{month}"}}, {"_id": 0}).to_list(40)
    workouts = await db.workouts.find({"code": c["code"], "person": person, "date": {"$regex": f"^{month}"}}, {"_id": 0, "code": 0}).to_list(500)
    days = {}
    for l in logs:
        vals = l.get("values", {})
        done = sum(1 for h in habits if habit_done(h, vals))
        days[l["date"]] = {"values": vals, "done": done, "total": len(habits), "qualifies": day_qualifies(habits, vals)}
    return {"days": days, "workouts": workouts, "total": len(habits)}


@api.put("/couples/{code}/fitness/{person}")
async def set_fitness(code: str, person: Person, body: FitnessIn):
    c = await ensure_upgrades(await get_couple(code))
    check_person(c, person)
    await db.couples.update_one({"code": c["code"]}, {"$set": {f"fitness.{person}": body.model_dump()}})
    return {"ok": True}


@api.post("/couples/{code}/favourites/{person}")
async def set_favourite(code: str, person: Person, body: FavouriteIn):
    c = await ensure_upgrades(await get_couple(code))
    check_person(c, person)
    op = {"$addToSet": {f"favourites.{person}": body.routine_id}} if body.on else {"$pull": {f"favourites.{person}": body.routine_id}}
    await db.couples.update_one({"code": c["code"]}, op)
    return {"ok": True}


# ---------- 66-day journey ----------
JOURNEY_DAYS = 66
QUEST_XP, PERFECT_BONUS, OTHER_HABIT_XP, MAX_WORKOUT_XP, CHEER_XP = 10, 25, 5, 60, 5
RANKS = [(66, "S", "Legend"), (50, "A", "Elite"), (33, "B", "Strong"), (21, "C", "Steady"), (7, "D", "Starter"), (0, "E", "Rookie")]
MILESTONES = [7, 21, 33, 50, 66]


def level_for(xp: int):
    """Level L starts at 25*(L-1)*(L+2) XP: 0, 100, 250, 450, 700..."""
    lvl = 1
    while 25 * lvl * (lvl + 3) <= xp:
        lvl += 1
    start, nxt = 25 * (lvl - 1) * (lvl + 2), 25 * lvl * (lvl + 3)
    return lvl, xp - start, nxt - start


def rank_for(won: int):
    return next({"letter": l, "name": n} for need, l, n in RANKS if won >= need)


def day_won(done: int, n: int) -> bool:
    return n > 0 and done >= max(1, math.ceil(0.75 * n))


async def journey_summaries(c, ids, today: str):
    js = {p: (c.get("journeys") or {}).get(p) for p in ids}
    active = {p: j for p, j in js.items() if j}
    out = {p: None for p in ids}
    if not active:
        return out
    earliest = min(j["start"] for j in active.values())
    logs = await db.logs.find({"code": c["code"], "person": {"$in": list(active)}, "date": {"$gte": earliest, "$lte": today}},
                              {"_id": 0, "person": 1, "date": 1, "values": 1}).to_list(2000)
    wos = await db.workouts.find({"code": c["code"], "person": {"$in": list(active)}, "date": {"$gte": earliest, "$lte": today}},
                                 {"_id": 0, "person": 1, "date": 1, "minutes": 1}).to_list(5000)
    cheers = await db.messages.find({"code": c["code"], "sender": {"$in": list(active)}, "kind": "proud", "created_at": {"$gte": earliest}},
                                    {"_id": 0, "sender": 1, "created_at": 1}).to_list(5000)
    t = date.fromisoformat(today)
    for p, j in active.items():
        habits = {h["id"]: h for h in c["habits"].get(p, [])}
        quests = [habits[q] for q in j["quest_ids"] if q in habits]
        others = [h for hid, h in habits.items() if hid not in j["quest_ids"]]
        start = date.fromisoformat(j["start"])
        day_no = (t - start).days + 1
        last = min(t, start + timedelta(days=JOURNEY_DAYS - 1))
        vals = {l["date"]: l.get("values", {}) for l in logs if l["person"] == p}
        mins = {}
        for w in wos:
            if w["person"] == p:
                mins[w["date"]] = mins.get(w["date"], 0) + w["minutes"]
        cheer_by_day = {}
        for m in cheers:
            if m["sender"] == p:
                cheer_by_day[m["created_at"][:10]] = cheer_by_day.get(m["created_at"][:10], 0) + 1
        xp, days, won_total, perfect = 0, [], 0, 0
        quest_done = {h["id"]: 0 for h in quests}
        d = start
        while d <= last:
            k = d.isoformat()
            v = vals.get(k, {})
            done = 0
            for h in quests:
                if habit_done(h, v):
                    done += 1
                    quest_done[h["id"]] += 1
            won = day_won(done, len(quests))
            xp += done * QUEST_XP + sum(OTHER_HABIT_XP for h in others if habit_done(h, v))
            if quests and done == len(quests):
                xp += PERFECT_BONUS
                perfect += 1
            xp += min(MAX_WORKOUT_XP, mins.get(k, 0)) + CHEER_XP * min(3, cheer_by_day.get(k, 0))
            won_total += won
            days.append({"date": k, "done": done, "won": won})
            d += timedelta(days=1)
        # Chain with "never miss twice": one missed day is forgiven, two in a row break it.
        chain, misses, today_entry = 0, 0, days[-1] if days and days[-1]["date"] == today else None
        for i in range(len(days) - 1, -1, -1):
            if i == len(days) - 1 and today_entry and not today_entry["won"]:
                continue  # today isn't over yet
            if days[i]["won"]:
                chain += 1
                misses = 0
            else:
                misses += 1
                if misses >= 2:
                    break
        y = (t - timedelta(days=1)).isoformat()
        yesterday = next((x for x in days if x["date"] == y), None)
        lvl, into, need = level_for(xp)
        out[p] = {
            **j,
            "day": min(day_no, JOURNEY_DAYS) if day_no >= 1 else day_no,
            "finished": day_no > JOURNEY_DAYS,
            "quests": [h["id"] for h in quests],
            "quest_done": quest_done,
            "days": days,
            "won": won_total,
            "perfect": perfect,
            "chain": chain,
            "missed_yesterday": bool(yesterday and not yesterday["won"]),
            "xp": xp, "level": lvl, "level_xp": into, "level_need": need,
            "rank": rank_for(won_total),
            "milestones": [m for m in MILESTONES if won_total >= m],
        }
    return out


@api.put("/couples/{code}/journey/{person}")
async def start_journey(code: str, person: Person, body: JourneyIn):
    c = await ensure_upgrades(await get_couple(code))
    check_person(c, person)
    have = {h["id"] for h in c["habits"].get(person, [])}
    quest_ids = list(dict.fromkeys(body.quest_ids))
    if any(q not in have for q in quest_ids):
        raise HTTPException(400, "Every quest must be one of your habits")
    start = body.start or datetime.now(timezone.utc).date().isoformat()
    valid_date(start)
    j = {"start": start, "quest_ids": quest_ids, "areas": body.areas[:8], "why": body.why.strip()[:140], "created_at": now_iso()}
    prev = (c.get("journeys") or {}).get(person)
    a = clean_assessment(body.assessment)
    if a:
        j["assessment"] = a
    elif prev and prev.get("assessment"):
        j["assessment"] = prev["assessment"]
    await db.couples.update_one({"code": c["code"]}, {"$set": {f"journeys.{person}": j}})
    return j


@api.put("/couples/{code}/journey/{person}/assessment")
async def save_assessment(code: str, person: Person, body: AssessmentIn):
    c = await ensure_upgrades(await get_couple(code))
    check_person(c, person)
    if not (c.get("journeys") or {}).get(person):
        raise HTTPException(404, "No journey started")
    a = clean_assessment(body)
    await db.couples.update_one({"code": c["code"]}, {"$set": {f"journeys.{person}.assessment": a}})
    return a


@api.delete("/couples/{code}/journey/{person}")
async def end_journey(code: str, person: Person):
    c = await ensure_upgrades(await get_couple(code))
    check_person(c, person)
    await db.couples.update_one({"code": c["code"]}, {"$unset": {f"journeys.{person}": ""}})
    return {"ok": True}


# ---------- Personal coach profile ----------

@api.put("/couples/{code}/profiles/{person}")
async def set_profile(code: str, person: Person, body: ProfileIn):
    c = await ensure_upgrades(await get_couple(code))
    check_person(c, person)
    prof = {**body.model_dump(), "updated_at": now_iso()}
    await db.couples.update_one({"code": c["code"]}, {"$set": {f"profiles.{person}": prof}})
    return prof


# ---------- 30-day programs ----------

@api.put("/couples/{code}/programs/{person}")
async def start_program(code: str, person: Person, body: ProgramIn):
    c = await ensure_upgrades(await get_couple(code))
    check_person(c, person)
    prog = {"id": body.program_id, "started": datetime.now(timezone.utc).date().isoformat(), "done": []}
    await db.couples.update_one({"code": c["code"]}, {"$set": {f"programs.{person}": prog}})
    return prog


@api.delete("/couples/{code}/programs/{person}")
async def quit_program(code: str, person: Person):
    c = await ensure_upgrades(await get_couple(code))
    check_person(c, person)
    await db.couples.update_one({"code": c["code"]}, {"$unset": {f"programs.{person}": ""}})
    return {"ok": True}


@api.post("/couples/{code}/programs/{person}/day")
async def program_day(code: str, person: Person, body: ProgramDayIn):
    c = await ensure_upgrades(await get_couple(code))
    check_person(c, person)
    if not c.get("programs", {}).get(person):
        raise HTTPException(404, "No program started")
    await db.couples.update_one({"code": c["code"]}, {"$addToSet": {f"programs.{person}.done": body.day}})
    return {"ok": True}


def exercise_habit(c, person):
    habits = c["habits"].get(person, [])
    for h in habits:
        if h["id"] == "walk" and h["type"] == "amount":
            return h
    return next((h for h in habits if h["type"] == "amount" and h.get("unit") == "mins"
                 and re.search(r"walk|exercise|workout", h["name"], re.I)), None)


async def adjust_log(code, person, day, habit_id, delta):
    q = {"code": code, "person": person, "date": day}
    try:
        await db.logs.update_one(q, {"$inc": {f"values.{habit_id}": delta}, "$set": {"updated_at": now_iso()}}, upsert=True)
    except DuplicateKeyError:
        await db.logs.update_one(q, {"$inc": {f"values.{habit_id}": delta}})
    await db.logs.update_one({**q, f"values.{habit_id}": {"$lt": 0}}, {"$set": {f"values.{habit_id}": 0}})


async def uncount(code, w):
    if w.get("habit_id") and w.get("added"):
        await adjust_log(code, w["person"], w["date"], w["habit_id"], -w["added"])


@api.post("/couples/{code}/workouts")
async def log_workout(code: str, body: WorkoutIn):
    valid_date(body.date)
    c = await ensure_upgrades(await get_couple(code))
    for p in body.persons:
        check_person(c, p)
    docs = []
    for p in dict.fromkeys(body.persons):
        h = exercise_habit(c, p)
        docs.append({"id": new_id(), "code": c["code"], "person": p, "date": body.date, "routine_id": body.routine_id,
                     "title": body.title, "minutes": body.minutes, "created_at": now_iso(),
                     "kind": body.kind, "km": body.km, "steps": body.steps,
                     "habit_id": h["id"] if h else None, "habit_name": h["name"] if h else None, "added": body.minutes if h else 0})
        if h:
            await adjust_log(c["code"], p, body.date, h["id"], body.minutes)
    await db.workouts.insert_many(docs)
    return {"ok": True, "count": len(docs), "counted": [{"person": d["person"], "habit_name": d["habit_name"], "added": d["added"]} for d in docs]}


@api.post("/couples/{code}/workouts/{workout_id}/uncount")
async def uncount_workout(code: str, workout_id: str):
    c = await get_couple(code)
    w = await db.workouts.find_one_and_update({"code": c["code"], "id": workout_id}, {"$set": {"added": 0}}, {"_id": 0})
    if not w:
        raise HTTPException(404, "Workout not found")
    await uncount(c["code"], w)
    return {"ok": True}


@api.delete("/couples/{code}/workouts/{workout_id}")
async def delete_workout(code: str, workout_id: str):
    c = await get_couple(code)
    w = await db.workouts.find_one_and_delete({"code": c["code"], "id": workout_id}, {"_id": 0})
    if not w:
        raise HTTPException(404, "Workout not found")
    await uncount(c["code"], w)
    return {"ok": True}


@api.get("/couples/{code}/workouts")
async def list_workouts(code: str, limit: int = Query(20, ge=1, le=100), kind: Optional[str] = None):
    c = await get_couple(code)
    q = {"code": c["code"]}
    if kind == "activity":
        q["kind"] = {"$in": ["walk", "run", "cycle"]}
    n = min(limit, 100)
    return await db.workouts.find(q, {"_id": 0, "code": 0}).sort([("date", -1), ("created_at", -1)]).limit(n).to_list(n)


@api.post("/couples/{code}/weights")
async def log_weight(code: str, body: WeightIn):
    valid_date(body.date)
    c = await ensure_upgrades(await get_couple(code))
    check_person(c, body.person)
    q = {"code": c["code"], "person": body.person, "date": body.date}
    try:
        await db.weights.update_one(q, {"$set": {"kg": round(body.kg, 1)}}, upsert=True)
    except DuplicateKeyError:
        await db.weights.update_one(q, {"$set": {"kg": round(body.kg, 1)}})
    return {"ok": True}


@api.get("/couples/{code}/weights")
async def list_weights(code: str, person: Person):
    c = await ensure_upgrades(await get_couple(code))
    check_person(c, person)
    rows = await db.weights.find({"code": c["code"], "person": person}, {"_id": 0, "code": 0}).sort("date", -1).to_list(180)
    return rows[::-1]


@api.delete("/couples/{code}/weights/{person}/{day}")
async def delete_weight(code: str, person: Person, day: str):
    c = await ensure_upgrades(await get_couple(code))
    check_person(c, person)
    await db.weights.delete_one({"code": c["code"], "person": person, "date": day})
    return {"ok": True}


@api.delete("/couples/{code}/habits/{person}/{habit_id}")
async def delete_habit(code: str, person: Person, habit_id: str):
    c = await ensure_upgrades(await get_couple(code))
    check_person(c, person)
    await db.couples.update_one({"code": c["code"]}, {"$pull": {f"habits.{person}": {"id": habit_id}}})
    return {"ok": True}


@api.post("/couples/{code}/log")
async def log(code: str, body: LogIn):
    c = await ensure_upgrades(await get_couple(code))
    check_person(c, body.person)
    if not any(h["id"] == body.habit_id for h in c["habits"].get(body.person, [])):
        raise HTTPException(404, "Habit not found")
    valid_date(body.date)
    q = {"code": c["code"], "person": body.person, "date": body.date}
    upd = {"$set": {f"values.{body.habit_id}": body.value, "updated_at": now_iso()}}
    try:
        await db.logs.update_one(q, upd, upsert=True)
    except DuplicateKeyError:
        await db.logs.update_one(q, upd)
    return {"ok": True}


@api.post("/couples/{code}/messages")
async def send_message(code: str, body: MessageIn):
    c = await ensure_upgrades(await get_couple(code))
    ids = member_ids(c)
    check_person(c, body.sender)
    others = [p for p in ids if p != body.sender]
    if not others:
        raise HTTPException(400, "No one else in this space yet")
    if body.to in (None, "") and len(others) == 1:
        targets = others
    elif body.to in (None, "", "all"):
        targets = others
    else:
        check_person(c, body.to)
        if body.to == body.sender:
            raise HTTPException(400, "You can't message yourself")
        targets = [body.to]
    created = now_iso()
    msgs = [{
        "id": new_id(), "code": c["code"], "sender": body.sender, "to": t,
        "text": body.text, "kind": body.kind, "seen": False, "created_at": created,
    } for t in targets]
    await db.messages.insert_many([dict(m) for m in msgs])
    first = {k: v for k, v in msgs[0].items() if k != "code"}
    return {**first, "count": len(msgs)}


@api.post("/couples/{code}/messages/{msg_id}/seen")
async def seen(code: str, msg_id: str):
    c = await get_couple(code)
    await db.messages.update_one({"code": c["code"], "id": msg_id}, {"$set": {"seen": True}})
    return {"ok": True}


@api.get("/couples/{code}/movies")
async def list_movies(code: str):
    c = await get_couple(code)
    movies = await db.movies.find({"code": c["code"]}, {"_id": 0, "code": 0}).to_list(2000)
    return sorted(movies, key=lambda m: m["title"].lower())


@api.post("/couples/{code}/movies")
async def add_movie(code: str, body: MovieIn):
    c = await get_couple(code)
    title = body.title.strip()
    dup = await db.movies.find_one({"code": c["code"], "title": {"$regex": f"^{re.escape(title)}$", "$options": "i"}})
    if dup:
        raise HTTPException(409, "That movie is already in the list")
    movie = {"id": new_id(), "title": title, "difficulty": body.difficulty, "custom": True}
    await db.movies.insert_one({**movie, "code": c["code"]})
    return movie


@api.delete("/couples/{code}/movies/{movie_id}")
async def delete_movie(code: str, movie_id: str):
    c = await get_couple(code)
    await db.movies.delete_one({"code": c["code"], "id": movie_id})
    await db.couples.update_one({"code": c["code"]}, {"$pull": {"used_movies": movie_id}})
    return {"ok": True}


@api.post("/couples/{code}/game/next")
async def next_movie(code: str, body: NextIn):
    c = await get_couple(code)
    q = {"code": c["code"]}
    if body.difficulty != "mixed":
        q["difficulty"] = body.difficulty
    pool = await db.movies.find(q, {"_id": 0, "code": 0}).to_list(2000)
    if not pool:
        raise HTTPException(404, "No movies in this list yet")
    used = set(c.get("used_movies", []))
    fresh = [m for m in pool if m["id"] not in used]
    deck_reset = False
    if not fresh:
        pool_ids = [m["id"] for m in pool]
        await db.couples.update_one({"code": c["code"]}, {"$pull": {"used_movies": {"$in": pool_ids}}})
        fresh, deck_reset = pool, True
    movie = random.choice(fresh)
    await db.couples.update_one({"code": c["code"]}, {"$addToSet": {"used_movies": movie["id"]}})
    return {"movie": movie, "deck_reset": deck_reset, "remaining": len(fresh) - 1}


@api.post("/couples/{code}/game/reset-deck")
async def reset_deck(code: str):
    c = await get_couple(code)
    await db.couples.update_one({"code": c["code"]}, {"$set": {"used_movies": []}})
    return {"ok": True}


@api.post("/couples/{code}/game/point")
async def point(code: str, body: PointIn):
    """The actor and whoever guessed right each get a point."""
    c = await ensure_upgrades(await get_couple(code))
    ids = member_ids(c)
    check_person(c, body.actor)
    guesser = body.guesser
    if guesser is None:
        others = [p for p in ids if p != body.actor]
        guesser = others[0] if len(others) == 1 else None
    elif guesser == body.actor:
        raise HTTPException(400, "The actor can't also be the guesser")
    else:
        check_person(c, guesser)
    inc = {f"scores.{body.actor}": 1, "rounds": 1, f"acted.{body.actor}": 1}
    if guesser:
        inc[f"scores.{guesser}"] = 1
    await db.couples.update_one({"code": c["code"]}, {"$inc": inc})
    return {"ok": True}


@api.post("/couples/{code}/game/reset-scores")
async def reset_scores(code: str):
    c = await ensure_upgrades(await get_couple(code))
    ids = member_ids(c)
    await db.couples.update_one({"code": c["code"]}, {"$set": {
        "scores": {p: 0 for p in ids}, "acted": {p: 0 for p in ids}, "rounds": 0}})
    return {"ok": True}


# ---------- Weekly recap & backup ----------

@api.get("/couples/{code}/recap")
async def recap(code: str, end: str):
    valid_date(end)
    c = await ensure_upgrades(await get_couple(code))
    ids = member_ids(c)
    end_d = date.fromisoformat(end)
    days = [(end_d - timedelta(days=i)).isoformat() for i in range(6, -1, -1)]
    start = days[0]
    logs = await db.logs.find({"code": c["code"], "date": {"$gte": start, "$lte": end}}, {"_id": 0}).to_list(500)
    workouts = await db.workouts.find({"code": c["code"], "date": {"$gte": start, "$lte": end}}, {"_id": 0}).to_list(2000)
    msgs = await db.messages.find({"code": c["code"], "created_at": {"$gte": start}}, {"_id": 0, "kind": 1, "created_at": 1}).to_list(5000)
    msgs = [m for m in msgs if m["created_at"][:10] <= end]
    weights = await db.weights.find({"code": c["code"], "date": {"$gte": (end_d - timedelta(days=13)).isoformat(), "$lte": end}}, {"_id": 0}).to_list(500)

    people = []
    qual_by_day = {d: 0 for d in days}
    for p in ids:
        habits = c["habits"].get(p, [])
        vals_by_day = {l["date"]: l.get("values", {}) for l in logs if l["person"] == p}
        per_day = []
        for d in days:
            v = vals_by_day.get(d, {})
            done = sum(1 for h in habits if habit_done(h, v))
            q = day_qualifies(habits, v)
            if q:
                qual_by_day[d] += 1
            per_day.append({"date": d, "done": done, "total": len(habits), "qualifies": q})
        totals = []
        for h in habits:
            if h["type"] == "amount":
                tot = sum(vals_by_day.get(d, {}).get(h["id"], 0) for d in days)
                if tot:
                    totals.append({"id": h["id"], "name": h["name"], "unit": h.get("unit", ""), "total": round(tot, 1)})
            else:
                n = sum(1 for d in days if vals_by_day.get(d, {}).get(h["id"], 0) >= 1)
                if n:
                    totals.append({"id": h["id"], "name": h["name"], "unit": "days", "total": n})
        mine = [w for w in workouts if w["person"] == p]
        ws = sorted([w for w in weights if w["person"] == p], key=lambda w: w["date"])
        possible = sum(x["total"] for x in per_day)
        people.append({
            "id": p, "name": c["names"].get(p, p),
            "days": per_day,
            "streak_days": sum(1 for x in per_day if x["qualifies"]),
            "completion": round(100 * sum(x["done"] for x in per_day) / possible) if possible else 0,
            "streak_now": await compute_streak(c["code"], p, habits, end),
            "habit_totals": totals,
            "workouts": week_stats(mine),
            "weight_change": round(ws[-1]["kg"] - ws[0]["kg"], 1) if len(ws) > 1 else None,
        })
    best = max(people, key=lambda x: (x["completion"], x["workouts"]["minutes"])) if people else None
    return {
        "start": start, "end": end,
        "people": people,
        "together": {
            **week_stats(workouts),
            "all_qualified_days": sum(1 for d in days if ids and qual_by_day[d] == len(ids)),
            "proud": sum(1 for m in msgs if m["kind"] == "proud"),
            "nudges": sum(1 for m in msgs if m["kind"] == "nudge"),
        },
        "star": best["id"] if best and best["completion"] > 0 else None,
    }


@api.get("/couples/{code}/export")
async def export(code: str):
    c = await ensure_upgrades(await get_couple(code))
    q = {"code": c["code"]}
    hide = {"_id": 0, "code": 0}
    return {
        "app": "Kindred",
        "version": 1,
        "exported_at": now_iso(),
        "space": c,
        "logs": await db.logs.find(q, hide).sort("date", 1).to_list(100000),
        "workouts": await db.workouts.find(q, hide).sort("date", 1).to_list(100000),
        "weights": await db.weights.find(q, hide).sort("date", 1).to_list(100000),
        "messages": await db.messages.find(q, hide).sort("created_at", 1).to_list(100000),
        "movies": await db.movies.find(q, hide).to_list(100000),
    }


@api.get("/health")
async def health():
    return {"ok": True}


@api.get("/demo")
async def demo_info():
    """Tells the app whether this server runs the public demo space."""
    return {"demo": DEMO, "code": "DEMO" if DEMO else None}


app.include_router(api)

# Serve the built React app (frontend/build) from the same server, so the
# whole app runs as one service. Any non-API path falls back to index.html.
FRONTEND_DIR = Path(os.environ.get("FRONTEND_DIR", ROOT_DIR.parent / "frontend" / "build")).resolve()

if FRONTEND_DIR.is_dir():
    @app.get("/{full_path:path}", include_in_schema=False)
    async def spa(full_path: str):
        if full_path.startswith(("api/", "static/")) and not (FRONTEND_DIR / full_path).is_file():
            raise HTTPException(status_code=404, detail="Not found")
        target = (FRONTEND_DIR / full_path).resolve()
        if full_path and target.is_file() and FRONTEND_DIR in target.parents:
            headers = {"Cache-Control": "no-cache"} if target.name in ("service-worker.js", "manifest.json") else None
            return FileResponse(target, headers=headers)
        return FileResponse(FRONTEND_DIR / "index.html", headers={"Cache-Control": "no-cache"})

else:
    # The web app has not been built yet. Rather than a bare 404, say so and
    # say what to do about it: this is the first thing a new person hits.
    _BUILD_HELP = """<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><title>Kindred - one step left</title>
<style>body{background:#14121f;color:#efeaf5;font:16px/1.65 -apple-system,BlinkMacSystemFont,
"Segoe UI",Roboto,sans-serif;max-width:620px;margin:0 auto;padding:56px 24px}
h1{font-size:26px;margin:0 0 6px}p{color:#b3abc4}code,pre{background:#211d31;border-radius:8px}
code{padding:2px 6px;font-size:14px}pre{padding:16px;overflow-x:auto;font-size:14px;color:#efeaf5}
a{color:#f2753a}</style></head><body>
<h1>Almost there</h1>
<p>The server is running, but the web app has not been built yet, so there is
nothing to show. Build it once:</p>
<pre>cd frontend
yarn install
yarn build</pre>
<p>Then restart this server and reload the page. The API is already working:
try <a href="/api/demo">/api/demo</a>.</p>
<p>Looked for the built app in:<br><code>{where}</code></p>
</body></html>"""

    @app.get("/{full_path:path}", include_in_schema=False)
    async def needs_building(full_path: str):
        if full_path.startswith("api/"):
            raise HTTPException(status_code=404, detail="Not found")
        return HTMLResponse(_BUILD_HELP.replace("{where}", str(FRONTEND_DIR)),
                            status_code=503)

app.add_middleware(GZipMiddleware, minimum_size=800)
app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')


@app.on_event("startup")
async def indexes():
    await db.couples.create_index("code", unique=True)
    await db.logs.create_index([("code", 1), ("person", 1), ("date", -1)], unique=True)
    await db.messages.create_index([("code", 1), ("to", 1), ("seen", 1)])
    await db.movies.create_index([("code", 1), ("id", 1)])
    await db.workouts.create_index([("code", 1), ("person", 1), ("date", -1)])
    await db.weights.create_index([("code", 1), ("person", 1), ("date", 1)], unique=True)
    if DEMO:
        await seed_demo()


DEMO_CODE = "DEMO"


async def seed_demo():
    """Create the shared DEMO space with three sample people and two weeks of history."""
    if await db.couples.find_one({"code": DEMO_CODE}):
        return
    await join(JoinIn(code=DEMO_CODE))
    await settings(DEMO_CODE, SettingsIn(names={"me": "Alex", "partner": "Sam"}))
    jordan = (await add_member(DEMO_CODE, MemberIn(name="Jordan")))
    rng = random.Random(42)
    today = date.today()
    people = ["me", "partner"] + ([jordan["id"]] if isinstance(jordan, dict) and "id" in jordan else [])
    for back in range(14, 0, -1):
        d = (today - timedelta(days=back)).isoformat()
        for p in people:
            await log(DEMO_CODE, LogIn(person=p, date=d, habit_id="water", value=rng.choice([7, 8, 8, 9])))
            await log(DEMO_CODE, LogIn(person=p, date=d, habit_id="sleep", value=rng.choice([7, 8, 8, 8.5])))
            await log(DEMO_CODE, LogIn(person=p, date=d, habit_id="read", value=rng.choice([10, 20, 20, 30])))
            await log(DEMO_CODE, LogIn(person=p, date=d, habit_id="screen", value=rng.choice([30, 60, 60, 90])))
        if back % 2 == 0:
            await log_workout(DEMO_CODE, WorkoutIn(persons=["me", "partner"], date=d, routine_id="walk",
                                                   title="Evening walk", minutes=rng.choice([20, 30, 40]), kind="walk"))
    t = today.isoformat()
    for p, w in (("me", 5), ("partner", 3)):
        await log(DEMO_CODE, LogIn(person=p, date=t, habit_id="water", value=w))
    await log(DEMO_CODE, LogIn(person="me", date=t, habit_id="read", value=20))
    for back, kg in ((14, 72.4), (7, 71.8), (1, 71.3)):
        await log_weight(DEMO_CODE, WeightIn(person="me", date=(today - timedelta(days=back)).isoformat(), kg=kg))
    await send_message(DEMO_CODE, MessageIn(sender="partner", text="Proud of you for walking every other day!", kind="proud"))



@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
