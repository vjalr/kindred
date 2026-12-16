# Kindred

**A shared habits, fitness and game-night app for couples, family and friends.**

Kindred turns self-care into something you do *together*: a 66-day habit reset with daily quests and levels, a personal fitness coach, and party games for a night in. Up to 6 people share one space by entering the same code on their own phones. It installs on any phone as an app (PWA), with no app store needed.

<p>
  <img src="docs/screenshots/01-welcome.png" width="160" alt="Welcome screen">
  <img src="docs/screenshots/03-journey.png" width="160" alt="66-day journey">
  <img src="docs/screenshots/04-care.png" width="160" alt="Shared habits">
  <img src="docs/screenshots/05-fit.png" width="160" alt="Fitness and coach">
  <img src="docs/screenshots/06-game.png" width="160" alt="Games">
</p>

## Try it in one minute (no database needed)

Kindred has a built-in **demo mode**: without a database it runs in memory and opens a ready-made space with three sample people (Alex, Sam and Jordan) and two weeks of history.

```bash
# 1. Build the web app
cd frontend
yarn install
yarn build

# 2. Start the server in demo mode
cd ../backend
pip install -r requirements.txt
uvicorn server:app --port 8000
```

Open <http://localhost:8000> and tap **Try the demo**. Demo data is reset every time the server restarts.

> Both steps are needed. The server only serves the app once `yarn build` has
> made it; if you skip that, opening the page tells you so.

## Features

- **66-day journey.** A 24-question assessment scores five stats (Strength, Vitality, Mind, Focus, Bond) and builds a personal plan of 3–5 daily quests. Finishing quests earns XP, levels and ranks; each good day lights one part of a 66-day ring, with milestones at 7, 21, 33, 50 and 66 days.
- **Shared habits.** Water, sleep, exercise, reading and your own habits, with streaks, nudges and "proud of you" messages to anyone in the space, a shareable weekly recap card and a monthly history.
- **Personal coach.** BMI (standard WHO ranges), healthy weight range, daily calorie, protein, water and step targets, a weekly plan and tips for each person.
- **Fitness.** 187 illustrated exercises, 30-day programs (core, fat-burn, strength, yoga, 10-minutes-a-day, Walk to 5K), a walk/run/cycle tracker with optional GPS, and a weight chart.
- **Game night.** Dumb Charades with 378 English movies (easy and hard) and group scoring, Brain games (riddles, maths, patterns, odd one out, memory, general knowledge), Emoji riddles and Pictionary (on paper or on the phone). Guests can play without an account.
- **Made for groups.** 2–6 people per space; everyone joins with the same code.
- **Nice touches.** Dark mode, haptic feedback, confetti, offline support and a full data download.

## How it's built

| Part | Technology |
|---|---|
| Frontend | React, Tailwind CSS, shadcn/ui, installable PWA with a service worker |
| Backend | Python, FastAPI, async MongoDB driver (Motor) |
| Database | MongoDB (or an in-memory database in demo mode) |
| Tests | 99 automated API tests with pytest |
| Hosting | One Docker container: the backend also serves the built frontend, so the whole app is one service on one URL |

```
frontend/   React app (pages, components, game and workout content)
backend/    FastAPI server, default movie list, tests
Dockerfile  Builds the web app and runs the server in one container
render.yaml One-click deploy settings for Render
```

## Run with a real database

Data is kept when you connect MongoDB (a free MongoDB Atlas cluster works).

```bash
cd backend
export MONGO_URL="mongodb+srv://user:password@your-cluster.mongodb.net"
export DB_NAME="kindred"
uvicorn server:app --port 8000
```

| Variable | What it is |
|---|---|
| `MONGO_URL` | MongoDB connection string. Leave unset (or `memory`) for demo mode. |
| `DB_NAME` | Database name, default `kindred` |
| `DEMO_MODE` | Set to `1` to also create the demo space on a real database |
| `CORS_ORIGINS` | Sites allowed to call the API (`*` = any); only needed if the frontend is hosted separately |

For frontend development with live reload, run `yarn start` in `frontend/` (it proxies `/api` to the backend).

## Deploy

Any host that runs Docker works (Render, Railway, Fly.io, a VPS): build the `Dockerfile` and set the variables above. On Render, choose **New → Blueprint**, pick this repository and paste your `MONGO_URL`; `render.yaml` does the rest. Use a subdomain (e.g. `kindred.yourdomain.com`), not a sub-folder, because the installable-app files expect to live at the root of a domain.

## Tests

```bash
cd backend
pip install -r requirements.txt -r requirements-dev.txt
uvicorn server:app --port 8001 &          # demo mode is fine
REACT_APP_BACKEND_URL=http://localhost:8001 pytest
```

## About

Built by [Vijay Kondusamy Rathakrishnan](https://github.com/vjalr) with the help of AI coding assistants, starting as a private app for my own family and growing into a full shared-wellbeing app. Released under the MIT License.
