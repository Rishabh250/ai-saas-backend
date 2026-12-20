# ai-saas-backend

Multi-tenant AI chat backend. Users belong to organizations; each org has conversations, a plan (`free` / `pro`) and a monthly token quota. Chat messages are forwarded to the central `llm-gateway` (OpenAI-compatible), which fronts the local LLM (Ollama).

Frontend: `../ai-saas-backend-frontend`.

## System architecture

Diagrams: [docs/architecture.html](docs/architecture.html) (components) and [docs/chat-sequence.html](docs/chat-sequence.html) (chat send with quota check).

![Architecture](docs/img/architecture.png)

![Chat message with quota check](docs/img/chat-sequence.png)

*Chat send with quota check (sequence).*

Every route needs a JWT (global `JwtAuthGuard`) unless marked `@Public()`. Routes under `/orgs/:orgId/...` also pass `OrgGuard`, which checks membership of the caller in that org (403 otherwise) and optionally the role via `@Roles`. Services always filter by the internal org id.

- Client -> `JwtAuthGuard` (Bearer JWT, `sub` = user `public_id`, user looked up in DB)
- -> `OrgGuard` (membership + role, sets `req.org`)
- -> module controller (auth/users, organizations/memberships, conversations/messages, usage)
- Send message: load conversation (org-scoped) -> `UsageService.assertWithinQuota` (402 if the monthly limit is used up) -> `GatewayClient` POST `{GATEWAY_URL}/v1/chat/completions` (last 20 messages, 120s timeout, 502 on failure) -> one transaction storing user message, assistant message and `usage_event`
- Persistence: PostgreSQL through Prisma

## Tech stack

NestJS 12 (Express), TypeScript, Prisma 6 + PostgreSQL, `@nestjs/jwt`, `@nestjs/config`, class-validator (global `ValidationPipe`, whitelist + forbidNonWhitelisted), Vitest, oxlint, Prettier. ESM (`"type": "module"`).

## Folder structure

```
prisma/schema/            schema.prisma, migrations/
src/main.ts               bootstrap (port, pipes, CORS)
src/app.module.ts         config validation + module wiring
src/prisma/               PrismaService / PrismaModule
src/common/               password hashing, serializers, UUID regex
src/modules/auth/         register, login, /me, JwtAuthGuard, decorators
src/modules/organizations/ orgs, members, plan, OrgGuard
src/modules/conversations/ conversations, messages, gateway.client.ts
src/modules/usage/        quota math (plans.ts), usage endpoint
test/                     core.spec.ts (vitest)
env/example.env           env var template
docs/                     architecture diagrams
```

## Data model

Tables (Prisma `schema.prisma`): `user`, `organization`, `membership`, `conversation`, `message`, `usage_event`.

Convention: every table has `id BIGINT` (autoincrement, internal, used for FKs) and `public_id UUID` (`uuidv7()` default, unique, the only id exposed through the API), plus `created_at` / `updated_at` (timestamptz).

| Table | Main columns |
|---|---|
| user | email (unique), name, password_hash |
| organization | name, plan (`free`/`pro`) |
| membership | user_id, organization_id, role (`owner`/`admin`/`member`); unique (user_id, organization_id) |
| conversation | organization_id, user_id, title |
| message | conversation_id, role (`user`/`assistant`), content |
| usage_event | organization_id, user_id, prompt_tokens, completion_tokens |

All FKs cascade on delete (`usage_event.user_id` is a plain column, no FK).

## API

All JSON. `:orgId`, `:id` are public UUIDs.

| Method | Path | Notes |
|---|---|---|
| POST | /auth/register | public; creates user + first org (owner), returns token |
| POST | /auth/login | public |
| GET | /me | profile + memberships |
| POST | /orgs | create org (caller becomes owner) |
| GET | /orgs | caller's orgs |
| GET | /orgs/:orgId/members | member |
| POST | /orgs/:orgId/members | owner/admin; add existing user by email |
| PUT | /orgs/:orgId/plan | owner; set plan |
| GET | /orgs/:orgId/usage | monthly plan, requests, tokens used/limit/remaining |
| POST | /orgs/:orgId/conversations | create |
| GET | /orgs/:orgId/conversations | latest 100 |
| GET | /orgs/:orgId/conversations/:id | with messages |
| POST | /orgs/:orgId/conversations/:id/messages | send message, returns assistant reply + usage |

Plan limits (tokens/month, UTC): free 50,000, pro 1,000,000 (`src/modules/usage/plans.ts`).

## Environment variables

Template: `env/example.env`. Loaded from `env/${APP_ENV ?? local}/app.env`. Startup fails if any of the first five below is missing (PORT, JWT_EXPIRES_IN optional).

- `PORT` (default 3200)
- `DATABASE_URL`
- `JWT_SECRET`
- `JWT_EXPIRES_IN` (default 7d)
- `GATEWAY_URL`
- `GATEWAY_API_KEY`
- `GATEWAY_MODEL`
- `APP_ENV` (selects the env folder)

## Run, test, build

```bash
npm install
npm run prisma:generate
npm run prisma:migrate      # dev migration, uses env/local/app.env
npm run start:dev           # watch mode
npm run build && npm run start:prod
npm test                    # vitest
npm run test:e2e
npm run lint
```

## Ports

- Backend: 3200
- llm-gateway (default in example env): 3100
- Frontend dev server: 5174 (CORS is enabled)
- Postgres: 5432 (per example `DATABASE_URL`)
