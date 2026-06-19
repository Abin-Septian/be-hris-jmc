# JMC HRIS — Backend (Express + MariaDB)

REST API for the JMC HRIS (Sistem Informasi Mini Kepegawaian). The companion
frontend lives in the `fe-hris-jmc` repo (Nuxt 4 + Tabler) and consumes this API
at `http://localhost:4000/api`.

Built with **Express** using a
**Model → Service → Controller** layering, **MariaDB/MySQL** via `mysql2` with
parameterized queries, **JWT** auth, **bcrypt** password hashing, email **OTP**,
a server-rendered **captcha**, RBAC, activity logging, Excel/PDF export, and
**Swagger** docs for the transport-allowance module.

## Architecture

```
src/
  config/        env + mysql2 connection pool (parameterized queries, transactions)
  models/        data access only — raw SQL, no business rules
  services/      business logic (validation, calculations, orchestration)
  controllers/   HTTP layer — parse request, call service, shape response
  routes/        endpoint wiring + auth/permission/audit middleware
  middlewares/   auth (JWT+session), permission (RBAC), csrf, sanitize, upload, audit, error
  validators/    express-validator rule chains
  utils/         helpers (password rules, attendance calc, dates, signed tokens)
  docs/          swagger spec
  scripts/       db migrate + seed
sql/             01_schema.sql, 02_seed.sql
```

The request pipeline: `helmet → cors → json/urlencoded → cookie-parser →
rate-limit → sanitize → csrf → routes`. Each protected route adds
`authenticate → requirePermission(module, action) → audit(module, action)`.

## Prerequisites

- Node.js LTS (tested on v20)
- MariaDB or MySQL running locally

## Setup

```bash
cd backend
cp .env.example .env          # then edit credentials as needed
npm install
npm run db:reset              # creates DB, runs schema + master seed, then seeds users/employees/attendance
npm run dev                   # or: npm start
```

The API runs at `http://localhost:4000`. Swagger UI: `http://localhost:4000/api/docs`.

### NPM scripts

| Script            | Description                                                        |
| ----------------- | ----------------------------------------------------------------- |
| `npm start`       | Start the server                                                  |
| `npm run dev`     | Start with `--watch` (auto-reload)                                |
| `npm run db:migrate` | Create DB + run `sql/01_schema.sql` and `sql/02_seed.sql`      |
| `npm run db:seed` | Seed user accounts (hashed), sample employees, one month of attendance |
| `npm run db:reset`| migrate + seed                                                    |

## Environment variables

See `.env.example`. Key ones:

| Var                  | Meaning |
| -------------------- | ------- |
| `PORT`               | API port (default 4000) |
| `CORS_ORIGINS`       | Comma-separated allowed origins (Nuxt dev = `http://localhost:3000`) |
| `DB_*`               | MariaDB host/port/user/password/name |
| `JWT_SECRET`         | Secret for signing JWTs and signed tokens — **change in production** |
| `SESSION_IDLE_SECONDS` | Inactivity timeout (brief: 180 = 3 min) |
| `OTP_TTL_SECONDS`    | OTP validity (brief: 180 = 3 min) |
| `SMTP_*`             | SMTP for OTP email; if `SMTP_HOST` is empty the OTP is printed to the server log (dev) |
| `SEED_DEFAULT_PASSWORD` | Password for seeded accounts (quote it — `#` starts a comment in dotenv) |

## Seeded login accounts

Password = `SEED_DEFAULT_PASSWORD` (default `Admin#123`):

| Username     | Role        |
| ------------ | ----------- |
| `superadmin` | Superadmin  |
| `manajerhrd` | Manager HRD |
| `adminhrd`   | Admin HRD   |

> When SMTP is not configured, the login OTP is **printed to the backend
> console** (`[DEV MAIL]` block). Use that code on the OTP screen.

## Auth flow

1. `GET /api/auth/captcha` → returns an SVG captcha, a signed captcha token, and a CSRF token.
2. `POST /api/auth/login` `{ identifier, password, captchaToken, captchaAnswer, rememberMe }`
   → validates credentials + captcha, emails a 4-digit OTP (3-min TTL), returns a short-lived `challengeToken`.
3. `POST /api/auth/verify-otp` `{ challengeToken, otp }` → opens a session, returns a JWT access token + the user profile (with RBAC permissions).
4. Authenticated requests send `Authorization: Bearer <jwt>`.

Session rules: inactivity > 3 min auto-logs-out (unless `rememberMe`); a user
set to `inactive` is force-logged-out on their next request.

## Security

- **Password hashing** — bcrypt (cost 10); never stored or logged in plaintext.
- **SQL injection** — all queries use `mysql2` parameter binding; the only
  interpolated values are integer `LIMIT/OFFSET` that are coerced with `Number()`.
- **XSS** — request bodies are recursively stripped of HTML tags/control chars;
  `helmet` sets security headers; Vue escapes output by default.
- **CSRF** — double-submit cookie. `x-csrf-token` header must match the
  `csrf_token` cookie on every mutating request.
- **Rate limiting** — global limiter + stricter limiter on auth endpoints.
- **RBAC** — `requirePermission(module, action)` checks the role's permission
  matrix; `read/update/delete` scopes (`all` / `own`) are exposed on `req.scope`.

## Modules / endpoints (overview)

| Area | Base | Notes |
| ---- | ---- | ----- |
| Auth | `/api/auth` | captcha, csrf, login, verify-otp, me, logout, change-password |
| Dashboard | `/api/dashboard` | role-aware (Manager HRD gets widgets/charts/latest) |
| Roles (RBAC) | `/api/roles` | list + hak-akses detail (read-only per brief) |
| Users | `/api/users` | CRUD, status toggle, username check, password suggest; self-delete blocked |
| Master data | `/api/master` | departments, positions, roles, district autocomplete, employee autosuggest |
| Employees | `/api/employees` | CRUD + educations, search/filter/sort/paging, status bulk, PDF/Excel export |
| Attendance | `/api/attendances` | recap (default N-1 month), detail, template download, Excel import (background recap) |
| Transport | `/api/transport` | settings CRUD, period list (year filter), detail, **calculate** — documented in Swagger |
| Logs | `/api/logs` | activity log list (Superadmin) |

## Business rules implemented

**Attendance** (`utils/attendanceCalc.js`): fixed hours 08:00–17:00, lunch
12:00–13:00; check-in/out must be the same location else not counted; ≤15 min
late is on-time; a day needs ≥8 worked hours to be `terpenuhi`.

**Transport allowance** (`services/transport.service.js`):
`nominal = base_fare × roundedKm × presentDays`. Km rounding: `<0.5` down,
`≥0.5` up. Eligible only if PKWTT, present days ≥ 19, distance > 5 km (capped at 25 km).

## Assumptions

- Roles are fixed in the DB (`superadmin`, `manager_hrd`, `admin_hrd`); changing
  permissions is a DB operation, as the brief specifies (no UI).
- "Minimum attendance days" for `Status Hadir = Terpenuhi` assumed **19** (reusing
  the transport threshold) — see `MIN_ATTENDANCE_DAYS`.
- The "Hitung Tunjangan" action is allowed for roles that can access the
  transport-allowance module (read), since the button lives on that page.
- Attendance leave quotas (cuti/izin/unpaid) use sensible defaults (12/6/6).
- A rejected (`ditolak`) attendance verification counts as 0 hours.
- Login OTP delivery falls back to console logging when SMTP is unconfigured.
