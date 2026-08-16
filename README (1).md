# ReachInbox — Distributed Email Campaign Scheduler

A production-style, distributed email scheduling platform inspired by **ReachInbox.ai**. It lets a user upload/paste a list of recipients, schedule a campaign, and reliably send emails at staggered times — with rate limiting, multiple sender rotation, and crash-safe recovery — all **without a single cron job**.

Built as a full-stack monorepo: **Node.js + Express + TypeScript** backend, **BullMQ + Redis** for scheduling, **PostgreSQL + Prisma** for persistence, and a **React + TypeScript + Vite + Tailwind** frontend.

---

## Why this project is interesting (TL;DR for reviewers)

This isn't a CRUD-with-a-timer app — it's built to survive the failure modes that real email infra has to handle:

- **No cron, no polling loops.** Every scheduled email is a BullMQ *delayed job* sitting in a Redis sorted set. Redis wakes the job up exactly when it's due.
- **Idempotent by design.** Even if two workers race on the same job, an atomic SQL `UPDATE ... WHERE status = 'SCHEDULED'` guarantees only one of them can claim it.
- **Distributed rate limiting**, not per-process. An atomic Redis Lua script enforces hourly send limits *per sender* across all worker instances at once, and reschedules (never drops) jobs that hit the limit.
- **Survives restarts.** Redis persists to disk (AOF), so if the backend or workers crash and restart, every pending scheduled email resumes exactly where it left off — no duplicate sends, no lost jobs.
- **Secrets never touch the database.** SMTP credentials live only in environment variables; PostgreSQL only ever stores safe metadata.

---

## Architecture

```mermaid
flowchart TD
    User([User Browser]) <-->|Google OAuth 2.0 & REST API| Backend[Express Backend API]
    Backend <-->|Auth & Metadata| Postgres[(PostgreSQL DB)]
    Backend -->|Add Delayed Jobs| Redis[(Redis - BullMQ Queue)]

    subgraph WorkerCluster [BullMQ Worker Cluster]
        Worker1[Worker Instance 1]
        Worker2[Worker Instance 2]
    end

    Redis -->|Deliver Expired Delayed Jobs| WorkerCluster
    WorkerCluster <-->|Atomic Claim & State Transition| Postgres
    WorkerCluster <-->|Hourly Rate Limit & Min Delay Check| Redis
    WorkerCluster -->|Round-Robin Load Balanced| Senders[SMTP Senders - Ethereal]
    Senders -->|Preview URL & Message ID| Ethereal[Ethereal SMTP Service]
```

**Flow in plain English:**
1. User logs in with Google OAuth and submits a campaign (subject, body, recipient list, start time, delay between sends).
2. Backend writes one `SCHEDULED` row per email to PostgreSQL, and pushes one BullMQ delayed job per email into Redis.
3. Redis silently holds each job until its exact scheduled timestamp arrives.
4. When a job becomes due, a worker picks it up, atomically claims it in Postgres, checks the sender's rate limit and minimum delay in Redis, picks a sender via round-robin, and sends via SMTP (Ethereal for this project).
5. The result (`SENT` / `FAILED`, preview URL, message ID) is written back to Postgres.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Backend | Node.js, Express.js, TypeScript, Prisma ORM, Nodemailer, Zod, Pino |
| Queue & Cache | BullMQ, Redis 7 (AOF persistence), `ioredis`, `connect-redis` |
| Database | PostgreSQL 16 (persistent volume) |
| Frontend | React 18, TypeScript, Vite, Tailwind CSS, Lucide React, Axios, date-fns |
| Infrastructure | Docker Compose |
| Testing | Jest, Supertest, ts-jest |

---

## Core Design Decisions

### 1. Zero-cron scheduling
No `cron`, `node-cron`, `Agenda`, or DB polling. Every scheduled send is a BullMQ delayed job, stored in a Redis sorted set with its execution timestamp as the score. Redis + BullMQ promote it to the active queue automatically when it's due:

```ts
const delayMs = Math.max(0, targetSendTimestamp - Date.now());
await emailQueue.add('send-email', jobData, {
  jobId: `email-${email.id}`,
  delay: delayMs,
  attempts: 3,
  backoff: { type: 'exponential', delay: 5000 },
});
```

### 2. Idempotency (no duplicate sends)
Two safety nets work together:
- **Deterministic job IDs** (`email-${email.id}`) stop the same job from being queued twice.
- **Atomic claim** at the database level ensures only one worker can ever transition an email out of `SCHEDULED`:

```sql
UPDATE "Email"
SET "status" = 'PROCESSING', "attemptCount" = "attemptCount" + 1, "updatedAt" = NOW()
WHERE "id" = $1 AND "status" = 'SCHEDULED'
RETURNING *;
```
If a second worker tries this and 0 rows update, it knows the job was already taken and exits immediately.

> **Known trade-off:** standard SMTP has no two-phase commit. If a worker is killed *after* the SMTP server accepts the email but *before* Postgres commits `status = 'SENT'`, a retry could resend that one message. Every other duplicate-delivery path is eliminated at the application level.

### 3. Distributed hourly rate limiting
Enforced per-sender, across *all* worker processes simultaneously, using an atomic Redis Lua script on a fixed hourly key (`email-rate:{senderConfigKey}:{YYYY-MM-DD-HH}`):

```lua
local current = redis.call('INCR', KEYS[1])
if current == 1 then
  redis.call('EXPIRE', KEYS[1], tonumber(ARGV[2]))
end
if current <= tonumber(ARGV[1]) then
  return { 1, current }
else
  return { 0, current }
end
```
If a sender is over its hourly limit, the job is **not dropped** — it's automatically rescheduled to the next hour boundary (+1.5s safety buffer), and the email stays `SCHEDULED` in Postgres.

### 4. Minimum delay between sends
To avoid SMTP burst penalties, each sender has a minimum spacing between sends, tracked via `sender:last_sent:{senderConfigKey}` in Redis. If a worker tries to send too soon after the last send, it waits out the remainder before dispatching.

### 5. Multi-sender pool with round-robin
Senders are loaded from `ETHEREAL_SENDERS_JSON` and assigned round-robin per email:
```ts
const { config, dbSenderId } = await senderPoolService.getNextSender();
```
The DB stores only sender **metadata** (`name`, `email`, `configKey`, `active`) — credentials stay in environment variables and are never exposed to the frontend or written to Postgres.

### 6. Crash / restart recovery
Redis runs with `appendonly yes` (AOF) on a persistent Docker volume. Delayed job timers live in Redis, so if the backend or workers restart mid-campaign, every pending job resumes automatically — nothing needs to be recreated or re-queued.

### 7. Scaling to large campaigns (1,000+ recipients)
1. Backend creates 1,000 Postgres rows + 1,000 Redis delayed jobs upfront.
2. Jobs stay dormant until their individual staggered timestamp arrives (no thundering herd).
3. `WORKER_CONCURRENCY` bounds how many jobs run at once.
4. The rate limiter and minimum-delay logic protect the SMTP senders from being overloaded regardless of campaign size.

---

## Project Structure

```
outbox_assignment/
├── backend/
│   ├── prisma/                 # schema.prisma (User, Sender, Email) + seed.ts
│   ├── src/
│   │   ├── config/             # Env, Redis, Prisma, Logger
│   │   ├── controllers/        # Auth, Email, Health
│   │   ├── middleware/         # Session auth, Zod validation, error handler
│   │   ├── queues/             # BullMQ queue + delayed job producer
│   │   ├── repositories/       # Prisma atomic queries
│   │   ├── routes/             # Express routes
│   │   ├── services/           # Scheduling, rate limiting, sender pool, SMTP
│   │   ├── workers/            # BullMQ worker + standalone runner
│   │   ├── app.ts / server.ts
│   └── tests/
│
├── frontend/
│   ├── src/
│   │   ├── components/         # common/ + dashboard/ (Header, StatsOverview, ComposeModal, etc.)
│   │   ├── context/             # AuthContext, ToastContext
│   │   ├── pages/               # LoginPage, DashboardPage
│   │   ├── services/             # Axios client, authService, emailService
│   │   └── App.tsx / main.tsx
│
├── docker-compose.yml           # PostgreSQL + Redis (AOF) with healthchecks
├── .env.example
└── package.json                 # monorepo root scripts
```

---

## Environment Variables

Copy the template and fill in values:
```bash
cp .env.example .env
```

| Variable | Description | Default |
|---|---|---|
| `PORT` | Backend HTTP port | `5000` |
| `FRONTEND_URL` | Frontend URL for CORS & redirects | `http://localhost:5173` |
| `DATABASE_URL` | PostgreSQL connection string | `postgresql://reachinbox:...@localhost:5432/reachinbox_scheduler` |
| `REDIS_URL` | Redis connection string | `redis://localhost:6379` |
| `SESSION_SECRET` | Cookie signing secret | — |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | Google OAuth credentials | — |
| `GOOGLE_CALLBACK_URL` | OAuth redirect callback | `http://localhost:5000/api/auth/google/callback` |
| `ENABLE_DEV_LOGIN` | Enables dev login for local testing | `true` |
| `WORKER_CONCURRENCY` | Concurrent jobs per worker | `5` |
| `JOB_ATTEMPTS` | Max BullMQ retries | `3` |
| `MIN_DELAY_BETWEEN_EMAILS_MS` | Minimum spacing between sends | `2000` |
| `MAX_EMAILS_PER_HOUR_PER_SENDER` | Hourly rate limit per sender | `200` |
| `ETHEREAL_SENDERS_JSON` | SMTP sender account configs | JSON array |

---

## Getting Started

**1. Start infrastructure (Postgres + Redis)**
```bash
docker compose up -d
docker compose ps   # confirm both containers are healthy
```

**2. Install dependencies**
```bash
npm install
npm install --workspace=backend
npm install --workspace=frontend
```

**3. Set up the database**
```bash
npm run prisma:generate --workspace=backend
npm run prisma:push --workspace=backend
npm run prisma:seed --workspace=backend
```

**4. Run everything**
```bash
npm run dev
```
Or individually:
```bash
npm run dev:backend    # http://localhost:5000
npm run dev:worker
npm run dev:frontend   # http://localhost:5173
```

---

## API Reference

### Authentication

| Endpoint | Description |
|---|---|
| `GET /api/auth/google` | Starts Google OAuth 2.0 flow |
| `GET /api/auth/google/callback` | OAuth callback — creates/updates user, starts session |
| `GET /api/auth/me` | Returns current authenticated user |
| `POST /api/auth/logout` | Destroys session, clears cookie |
| `POST /api/auth/dev-login` | Local dev-only login shortcut |

### Email Scheduling

**`POST /api/emails/schedule`** — schedule a campaign

```json
{
  "subject": "ReachInbox Outreach Campaign",
  "body": "Hello {{name}}, welcome to our platform!",
  "recipients": ["alice@example.com", "bob@example.com"],
  "startTime": "2026-08-15T18:00:00.000Z",
  "delayBetweenEmails": 2000,
  "hourlyLimit": 200
}
```
Response `201 Created` returns the scheduled count, estimated end time, and per-email BullMQ job IDs.

| Endpoint | Description |
|---|---|
| `GET /api/emails/scheduled?page=&limit=` | Paginated scheduled/in-flight emails |
| `GET /api/emails/sent?page=&limit=` | Paginated sent/failed emails (with preview URLs) |
| `GET /api/emails/:id` | Single email detail |
| `GET /api/emails/stats` | Aggregate counts (total, scheduled, sent, failed, active senders) |
| `POST /api/emails/parse-recipients` | Parses CSV/text into validated, de-duplicated emails |

### System Health

**`GET /api/health`** — checks Postgres, Redis, BullMQ queue metrics, and active sender count in one call.

---

## Testing

```bash
npm test --workspace=backend
```
Covers:
- RFC-5322 email validation & normalization
- CSV/text recipient parsing with de-duplication
- Hourly rate limiter window & Lua boundary rollover
- Scheduling API validation (empty fields, invalid delays, past dates)
- Distributed idempotency / atomic claim safety

---

## License
MIT — built for the Outbox Labs ReachInbox Full-Stack Assignment.
