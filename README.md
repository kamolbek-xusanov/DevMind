# DevMind

A Telegram bot that helps developers keep their knowledge fresh. It sends a daily 20-question test, explains every answer and adapts the difficulty to the user. The bot and its questions are in Uzbek.

**Question bank:** 351 questions, 94 topics, 15 subjects, including JavaScript, TypeScript, Node.js, NestJS, PostgreSQL, MongoDB and algorithms.

[O'zbekcha README](README.uz.md)

## Features

- **Placement test:** a new user answers 20 mixed questions, and the bot estimates their level.
- **Daily test:** an invitation arrives every day at 06:00 Tashkent time. One daily test per user per day.
- **Practice:** a 20-question test in one subject or in all chosen subjects, at any time.
- **Adaptive difficulty:** each subject has its own level, based on recent answers.
- **Explanations:** after each answer the bot shows why the right option is right and why the chosen one is wrong.
- **Pause and resume:** an unfinished test can be continued later, even after a restart.
- **Statistics:** accuracy, history, results by subject and weak topics.
- **Admin panel:** user and test statistics, system status, opening and closing subjects.

## Tech stack

Node.js 22+, JavaScript, [grammY](https://grammy.dev), MongoDB, Mongoose. There is no web framework: the webhook server uses the built-in `http` module. Tests use the built-in Node.js test runner.

## Architecture

```mermaid
flowchart LR
  T[Telegram] -->|polling or webhook| B[grammY handlers]
  B --> S[Services]
  C[Scheduler, 06:00] --> S
  S --> M[(MongoDB)]
  S -->|messages| T
```

```
src/
  index.js        startup and graceful shutdown
  server.js       webhook and /health
  scheduler.js    daily test check
  bot/            handlers, keyboards, middlewares
  services/       tests, statistics, daily delivery, admin
  models/         Mongoose schemas
  seeds/          question bank, parser, seed script
  utils/          time, level, logging
tests/
```

**Collections:** `User`, `Category`, `Topic`, `Question`, `TestSession`, `DailyDelivery`, `JobRun`, `ProcessedUpdate`.

## How duplicates are prevented

Telegram can repeat updates, users can tap twice, and several server instances can run at once. The database enforces the rules:

| Problem | Protection |
| --- | --- |
| Two answers to one question | Conditional atomic `findOneAndUpdate` |
| Two active tests for one user | Partial unique index on `user` |
| Two daily tests in one day | Unique index on `user` and `dayKey` |
| The 06:00 message sent twice | `JobRun` lock and a unique `DailyDelivery` per user and day |
| Repeated Telegram update | `ProcessedUpdate` collection |

If the server is down at 06:00, invitations can still go out until 22:00.

## Running locally

You need Node.js 22+, MongoDB and a bot token from [@BotFather](https://t.me/BotFather).

> Use a separate test bot. Polling with the production token removes its webhook, and the live bot stops answering.

```bash
npm install
cp .env.example .env      # Windows cmd: copy .env.example .env
npm run seed              # load the question bank
npm run db:check          # read-only database check
npm run dev
```

Fill in `BOT_TOKEN` and `MONGODB_URI` in `.env` before running the seed. The seed can be run again safely: it updates questions by key and does not touch users or test results.

### Environment variables

| Name | Required | Description |
| --- | --- | --- |
| `BOT_TOKEN` | yes | Token from @BotFather |
| `MONGODB_URI` | yes | Connection string with the database name |
| `ADMIN_IDS` | no | Admin Telegram IDs, separated by commas |
| `BOT_MODE` | no | `polling` (default) or `webhook` |
| `WEBHOOK_SECRET` | webhook | 16 to 256 characters: letters, digits, `_` and `-` |
| `WEBHOOK_URL` | webhook | Public `https://` address. Not needed on Render |
| `PORT` | no | Default `3000` |
| `TIMEZONE` | no | Default `Asia/Tashkent` |
| `NODE_ENV` | no | `development` or `production` |

## HTTP endpoints

These are available in webhook mode.

| Endpoint | Response |
| --- | --- |
| `GET /health` | `200`, or `503` when the database is disconnected |
| `POST /telegram/webhook` | `200`. Wrong secret `401`, invalid body `400`, body over 1 MB `413` |

Access to the admin panel is checked on every admin command and button. For other users `/admin` looks like an unknown command.

## Tests

```bash
npm test
```

The tests need a running MongoDB at `mongodb://127.0.0.1:27017/devmind_test`, or another address in `TEST_MONGODB_URI`. They delete this database, so its name must end with `_test`. Telegram is replaced with a fake API.

The suite covers question selection, parallel answers, pause and resume, daily delivery, the webhook server and full bot flows. Code questions marked as runnable are executed, and their output is compared with the correct option.

## Deployment

`render.yaml` describes a Render web service in webhook mode.

1. In Render choose **New → Blueprint** and connect the repository.
2. Enter `BOT_TOKEN`, `MONGODB_URI` and `ADMIN_IDS`. The webhook secret is generated.
3. After the deploy, open `/health`.
4. Load the questions into the production database with `npm run seed`.

A free Render service sleeps without traffic and would miss 06:00, so the blueprint uses the `starter` plan.
