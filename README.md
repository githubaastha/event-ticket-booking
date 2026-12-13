# Event Ticket Booking System

A full-stack event ticket booking app built for the Incubyte TDD kata. Users can register, browse and search upcoming events, book tickets and cancel bookings. Admins can create, edit and delete events and add seats.

- **Backend:** Python, FastAPI, PostgreSQL, SQLAlchemy, JWT auth, pytest
- **Frontend:** React, Vite, TypeScript, Tailwind CSS, Vitest

## Features

- Register and log in with JWT tokens
- Browse upcoming events
- Search by name, venue, category, date range and price range (filters can be combined)
- Book tickets, and cancel a booking before the event starts
- My Bookings page with status and total price
- Admin: create, update and delete events, and add seats

## Screenshots

### Sign up and sign in

![Register with live password checklist](docs/screenshots/04-register.png)
![Sign in](docs/screenshots/02-login.png)

### Browse, search and book

![Upcoming events](docs/screenshots/01-events.png)
![Search and filters](docs/screenshots/05-search-filters.png)
![Booking dialog](docs/screenshots/06-booking-dialog.png)
![Booking success message](docs/screenshots/07-booking-success.png)
![Empty search result](docs/screenshots/08-empty-state.png)

### My bookings

![My Bookings with Cancel button](docs/screenshots/03-my-bookings.png)

### Admin

![Edit event](docs/screenshots/10-admin-edit.png)
![Add seats](docs/screenshots/09-admin-add-seats.png)

### Responsive layout

<img src="docs/screenshots/11-mobile-view.png" alt="Events on a phone" width="260">

## Setup

### Prerequisites

- Python 3.11 or newer
- Node.js 20.19 or newer
- PostgreSQL

### 1. Databases

Create two databases, one for the app and one for tests:

```sql
CREATE DATABASE event_booking;
CREATE DATABASE event_booking_test;
```

### 2. Backend

```powershell
cd backend
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
copy .env.example .env
```

Open `.env` and fill in your values (see `.env.example` for every setting): the database URLs, the secret key, and `ADMIN_EMAIL` and `ADMIN_PASSWORD` for the first admin account.

Create the tables and the admin account, then start the server:

```powershell
python -m app.init_db
python -m app.seed_admin
python -m uvicorn app.main:app --reload --port 8000
```

API docs are at http://localhost:8000/docs.

### 3. Frontend

In a second terminal:

```powershell
cd frontend
npm install
npm run dev
```

Open http://localhost:5173. The dev server forwards `/api` requests to the backend on port 8000, so no extra configuration is needed.

## Running the tests

```powershell
cd backend
python -m pytest -q
```

```powershell
cd frontend
npm test
```

## Test report

All tests pass on the final code.

| Suite | Tests | Result |
|---|---|---|
| Backend (pytest) | 84 | all passing |
| Frontend (Vitest) | 315 (in 31 test files) | all passing |

### Backend coverage

| Statements | Missed | Coverage |
|---|---|---|
| 347 | 26 | 93% |

`seed_admin.py` is at 55%. The uncovered lines are the command-line part that reads the admin credentials from `.env`. The function it calls, `create_admin`, is tested directly.

### Frontend coverage

| Statements | Branches | Functions | Lines |
|---|---|---|---|
| 89.31% | 81.81% | 97.95% | 90.51% |

By statements, the weakest files are `api/auth.ts` (50%), `BookingModal` (70%), `DeleteEventDialog` (71%), `CancelBookingDialog` (71%) and `AddSeatsDialog` (79%). Every other file is at 80% or higher.

### Test notes

- Every backend rule was written as a failing test first, then made to pass. The commit history shows the red and green steps.
- Backend tests use a separate database, `event_booking_test`, with fresh tables for every test.
- A concurrency test sends two booking requests at the same moment for the last seat, each with its own database session, and expects exactly one 201 and one 409.
- The backend suite takes about two minutes, because the tests register and log in real users and run real bcrypt hashing.
- Vitest uses a 15-second test timeout, because the form tests type character by character and ran slowly when many files ran in parallel.

```powershell
cd backend
python -m pytest --cov=app --cov-report=term-missing -q
```

```powershell
cd frontend
npm run coverage
```

## API overview

| Method | Path | Access |
|---|---|---|
| POST | `/api/auth/register` | public |
| POST | `/api/auth/login` | public |
| GET | `/api/auth/me` | logged in |
| GET | `/api/events` | logged in |
| GET | `/api/events/search` | logged in |
| POST | `/api/events` | admin |
| PUT | `/api/events/{id}` | admin |
| DELETE | `/api/events/{id}` | admin |
| POST | `/api/events/{id}/add-seats` | admin |
| POST | `/api/events/{id}/book` | logged in |
| GET | `/api/bookings/me` | logged in |
| POST | `/api/bookings/{id}/cancel` | booking owner |

## Design decisions

- **Deleting an event that has bookings is refused (409).** Booking history is a record of money paid, so the database restricts the delete.
- **Free events are allowed.** Ticket price must be 0 or more; negative prices are rejected.
- **Times are stored in UTC.** Date-range search treats dates as UTC days, with both ends included.
- **Seats change in one atomic UPDATE.** Booking uses `UPDATE ... WHERE seats_available >= tickets`, so two users cannot take the last seat. A concurrency test checks this.
- **Cancelling is atomic too.** The status changes from confirmed to cancelled in one UPDATE, so seats are returned only once.
- **The booking stores the total price at booking time.** Later price changes do not alter old bookings.
- **Registration creates regular users only.** The admin is created with a seed script that reads its credentials from `.env`.
- **Search filters are case-insensitive**, and `%` and `_` in search text are treated as normal characters.
- **Password rule:** at least 8 characters, with a lowercase letter, a capital letter, a number and a symbol, and at most 72 bytes (bcrypt's limit). It is checked on registration only, and the frontend shows the same rule as a live checklist.
- **The test engine disables psycopg prepared statements.** The test fixtures drop and recreate the enum types for every test, which can leave stale prepared statements on a reused connection.

## Project structure

```
backend/    FastAPI app (app/), tests (tests/)
frontend/   React app (src/)
prompts/    AI chat history
docs/       Screenshots
```

## My AI Usage

**Tools I used:** Claude, in separate chats: a learning chat, a backend build chat and a frontend chat.

**How I used them:**
- Learning: understanding TDD, red-green-refactor, git commits and the assessment brief.
- Backend: drafting tests and endpoint code one small slice at a time, reviewing each draft, and debugging errors (PowerShell commands, the psycopg driver, a flaky enum cache error in the test setup).
- Frontend: generating the React pages, components and Vitest tests step by step.
- README: AI helped me draft it, and I edited it.

**What I did myself:**
- Ran every test and checked that new tests failed (red) before the code that made them pass (green).
- Made the design decisions listed above.
- Chose the stack: Python, FastAPI and PostgreSQL for the backend, and React with Tailwind for the frontend.
- Decided to build the backend first, test by test, with a red commit before each green commit.
- Decided that deleting an event that has bookings is refused, to protect booking history.
- Decided that free events (price 0) are allowed, and negative prices are rejected.
- Asked for extra checks beyond the brief: a clear error for reversed price and date ranges in search, and tests for every error case (unknown ids, missing tokens, regular users on admin routes).
- Decided to prove the last-seat rule with a concurrency test, and ran it 20 times to be sure it is stable.
- Decided to keep the backend, frontend and learning work in separate AI chats, so each chat history stays clear.
- Set up the admin account with a seed script, so registration only creates regular users.
- Fixed problems I found myself, such as wrong commit trailers and the flaky test error.
- Tested the whole app by hand, as a user and as an admin.
- Updated parts of the UI by hand.

**Reflection:** AI made setup, boilerplate and debugging much faster, and it explained test-driven development in small steps that I could follow. It was not always right: it gave me a wrong import path, a placeholder name in commit trailers, and a test setup that failed now and then, so I read every change, ran every test and fixed what was wrong. Writing the test first made me decide what each rule should do before I wrote the code, and the concurrency test showed me why seats must be updated atomically.

Every commit where AI helped has a `Co-authored-by` trailer. The full chat history is in the `prompts/` folder.