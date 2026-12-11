# Zentask

A full-stack todo app: React and TypeScript on the frontend, a Symfony REST API with PostgreSQL on the backend. It is my solution of the [Omnetic entry task](./docs/ASSIGNMENT.md).

![Task list with the quick actions menu open](./docs/screenshot.png)

## Run it

You need Docker and Node.js 20 or newer.

```bash
docker compose up        # backend + database + API docs
npm install
npm start                # frontend on http://localhost:5173
```

Open http://localhost:5173, register a user and add a task.

| What     | Where                        |
| -------- | ---------------------------- |
| App      | http://localhost:5173        |
| REST API | http://localhost:8080/api    |
| API docs | http://localhost:8081        |
| Database | PostgreSQL 18, inside Docker |

The first `docker compose up` builds the PHP image, which takes one to two minutes. Database migrations run when the API container starts. If port 8080 is taken, run `API_PORT=9080 docker compose up` and `API_PORT=9080 npm start`.

## OpenAPI schema

**[openapi/openapi.yaml](./openapi/openapi.yaml)** (OpenAPI 3.0). `docker compose up` also serves it as Swagger UI on http://localhost:8081.

The schema is the source of truth, not a by-product:

- every response in the backend API tests is validated against it, so the code cannot drift from the documentation;
- the frontend types in `src/api/schema.d.ts` are generated from it (`npm run api:types`), and CI fails when they are out of date.

## Checks

```bash
npm run lint && npm run format:check && npm run typecheck && npm test   # frontend
make backend-check        # php-cs-fixer, PHPStan (max level), PHPUnit, all in Docker
npm run test:e2e          # Playwright against the running stack (needs docker compose up)
```

| Suite      | Tests | What it covers                                                                                 |
| ---------- | ----- | ---------------------------------------------------------------------------------------------- |
| Jest       | 66    | utilities (tokens to CSS variables, validation, error mapping…), components, UI copy rules     |
| PHPUnit    | 60    | auth, CSRF, ownership, key generation, validation, every response checked against the contract |
| Playwright | 27    | whole user flows in a browser, keyboard focus, real cookie flags, 25 parallel creates          |

The first Playwright run needs a browser: `npx playwright install chromium`. GitHub Actions runs all three suites on every push, including a clean `docker compose up`.

## Stack

|          |                                                                                     |
| -------- | ----------------------------------------------------------------------------------- |
| Frontend | React 19, TypeScript, Vite, RTK Query, React Router 7, CSS Modules, i18next         |
| Backend  | PHP 8.5, Symfony 8.2, Doctrine ORM and Migrations, FrankenPHP                       |
| Database | PostgreSQL 18                                                                       |
| Quality  | Jest, Testing Library, Playwright, PHPUnit, PHPStan, php-cs-fixer, ESLint, Prettier |

## Decisions and why

### PHP and Symfony

The brief strongly advises PHP and it is your main stack, so I chose it over Node.js with Hono, which I considered because it is in your stack too and closer to what I write every day. I did not use Next.js or another full-stack framework: the brief asks for a separate REST API and gives a Vite scaffold to build on.

### Todo keys (`ZEN00001`)

The interesting part of the task. Requirements: per user, sequential, unique, never reused, generated in application code, no database auto-increment, sequence, trigger or stored procedure.

- Each user row has a counter, `last_todo_number`.
- [`TodoCreator`](./backend/src/Todo/TodoCreator.php) opens a transaction, locks the user row (`SELECT … FOR UPDATE`), re-reads the counter, increments it **in PHP**, formats the key and inserts the todo. The counter and the todo are committed together.
- Two parallel requests of one user: the second waits for the lock and then reads the new counter. Other users are not blocked, the lock is on one row.
- Deleting a todo does not touch the counter, so a key never comes back.
- A failed insert rolls the counter back too, so there are no gaps.
- Unique indexes on `(owner, number)` and `(owner, key)` are a safety net. A bug would become a failed insert, never a duplicate key.
- Prefix and digit count are backend configuration: `TODO_KEY_PREFIX` and `TODO_KEY_DIGITS` (defaults in [`backend/.env`](./backend/.env), wired in [`backend/config/services.yaml`](./backend/config/services.yaml)). The formatted key is stored with the todo, so changing the configuration later does not rename existing todos.
- Primary keys are UUIDs (v7) created in PHP, so the database generates no identifier at all.

Tested three ways: a unit test of the formatter, API and integration tests (sequence, per-user sequences, no reuse after delete, the counter is read again from the database before use), and a Playwright test that logs one user in from five sessions, fires 25 creates in parallel and expects `ZEN00001` to `ZEN00025` with no duplicate and no gap.

I checked that the parallel test can fail: with the row lock removed, 10 of the 25 creates fail. The first version of the test used one session and passed even without the lock, because PHP locks the session file and so runs the requests of one session one after another. The lock matters for the same user in several browsers or devices, and that is what the test now does.

I considered `UPDATE users SET last_todo_number = last_todo_number + 1 … RETURNING`. It is shorter and also safe, but the increment would happen in SQL, which is against the spirit of "generate them in application code".

### Authentication and CSRF

- A server-side session with an `HttpOnly`, `SameSite=Lax` cookie. Nothing is stored in `localStorage`. The frontend learns who is logged in from `GET /api/auth/me`.
- Symfony's `json_login` authenticator handles login: it regenerates the session ID (no session fixation) and gives me login throttling (5 failed attempts per minute) for one line of configuration.
- Wrong password and unknown user give the same answer, so login does not reveal which usernames exist. Register does say that a username is taken, as a register form has to, so it is limited per client address: 20 registrations per hour by default (`REGISTRATION_LIMIT_PER_HOUR`). `compose.yaml` raises the limit for the local stack, because every Playwright test registers its own user. Behind a reverse proxy the limit needs Symfony's `trusted_proxies`, otherwise every visitor shares the proxy's address.
- The password hash is not written into the session, only a checksum of it that Symfony uses to end sessions after a password change.
- **CSRF**: every `POST`, `PATCH` and `DELETE` must carry the session's token in the `X-CSRF-Token` header ([`CsrfProtectionListener`](./backend/src/Security/CsrfProtectionListener.php)). Login, register and logout are protected too. The frontend fetches the token together with "who is logged in" and keeps it in memory ([`src/api/api.ts`](./src/api/api.ts)). When the server refuses it, the app asks who is logged in now: the same user means a stale token and one retry, nobody (the session expired or another tab logged out) means the login page, and another user (somebody logged in from another tab) means the request is dropped and the app switches to that user instead of changing their data.
- The browser talks only to `localhost:5173`. Vite proxies `/api` to the backend, so the cookie is same-origin and the API needs no CORS configuration at all.

### Ownership

Todos are addressed by key (`/api/todos/ZEN00001`) and keys are per user, so every lookup is "this key of this user". [`TodoRepository`](./backend/src/Repository/TodoRepository.php) has no method that reads a todo without an owner. Another user's key answers `404`, the same as a key that does not exist, so the API does not reveal that the todo exists.

### API shape

- `PATCH /api/todos/{key}` with only the changed fields covers both editing and complete/incomplete (`{"completed": true}`). One endpoint, no special verbs.
- Errors are `application/problem+json` (RFC 9457) with a stable `code` the frontend switches on, and `violations` for invalid fields.
- Request bodies are JSON only, anything else answers `415`. A form on another site can send only form-encoded or plain-text bodies, so this is a second line of defence behind the CSRF token.
- The list is wrapped in `{"items": […]}`, so pagination can be added later without breaking clients.

### Frontend

- **RTK Query** for all server state: loading, error and success come from one place, and the cache is cleared on login and logout so one user never sees the cached data of another.
- **Own components instead of a UI library.** The prototype contains a hand-off comment that recommends Chakra UI. The brief asks for a component system and says to wire the tokens into any styling solution, so I built the components myself: that is the work you want to see. `tokens.ts` stays the single source of truth, [`toCssVariables`](./src/utils/cssVariables.ts) turns it into CSS custom properties and CSS Modules read them. No runtime styling library.
- **Accessibility**: real links and buttons, a native checkbox under the custom drawing, the WAI-ARIA menu button pattern with full keyboard support, a native `<dialog>`, errors connected to their fields, focus moved to the first invalid field. Keyboard focus is looked after where a single-page app loses it: after a navigation it moves into the page content, a completed task keeps it when its row moves to the other section, and after a delete it goes to the page heading.
- **Completing a task is optimistic**: the row moves at once and moves back with a message if the request fails.

### Where I left the prototype on purpose

- **Delete asks for confirmation.** The prototype deletes at once. A delete cannot be undone and the key is gone for good.
- **Log out** is in a menu on the user name. The prototype has no way to log out.
- **The list shows two lines of the description**, the detail shows all of it ("the detail shows the todo in full length").
- **An edit ends on the task**, not on the list: save, discard and the back arrow all return to the detail the user edited.
- **Icon buttons are 40 px** instead of 28 px (the row menu, the back arrow), so they are easier to hit. The icons keep their size.
- **Register validates** username and password format. The prototype only checks that the fields are filled.
- **The avatar** uses the dark blue token instead of the brown gradient, which is not in the tokens.

## Working with AI agents

I work AI-first: Claude Code wrote the code in this repository and I directed it, made the decisions above and am responsible for the result. This is the setup the repository carries, so the next task (or the live extension at the interview) starts from the same rules:

- **[AGENTS.md](./AGENTS.md)** (imported by `CLAUDE.md`): structure, commands and twelve project rules, each with its reason. Example: "every todo query takes the owner".
- **A hook as a feedback loop**: after every file edit, [`scripts/agent-check.sh`](./scripts/agent-check.sh) runs ESLint and Prettier on that file. After an edit of `openapi.yaml` it regenerates the frontend types and runs `tsc`, so the agent sees at once which frontend code a contract change breaks.
- **A project skill**, [`add-endpoint`](./.claude/skills/add-endpoint/SKILL.md): the contract-first workflow as steps (contract, types, failing test, backend, frontend, e2e).
- **Machine-checked contract**: API tests validate responses against OpenAPI, frontend types are generated from it. An agent cannot quietly change one side.
- **Independent review**: before finishing, separate agents reviewed the backend and the frontend with the code and the brief, without the author's conclusions. Each finding was checked against the code before it was acted on. Examples of what the reviews found: a non-JSON login body answered `500`, the password hash was stored in the session, and a request could be repeated under another user after a login in a second tab.
- **Tests are tested**: for the two riskiest rules (the row lock and the user switch) the fix was removed again to see the test fail.
- **CI** repeats everything on a clean machine.

How the work went: read the brief and the prototype, write the contract, build and test the backend, generate the types, build the frontend against the real API, audit every screen in a browser at desktop and phone width, then the reviews.

## Project structure

```
openapi/openapi.yaml     API contract
backend/                 Symfony API
  src/Controller         HTTP layer
  src/Todo               key formatter and TodoCreator
  src/Security           CSRF listener, login and logout responses
  src/Api                JSON resources and the problem+json builder
  tests/                 PHPUnit (unit, integration, functional)
src/                     React frontend
  api/                   RTK Query client, generated types, error helpers
  components/            component system
  pages/                 auth and todos
  utils/                 pure functions with tests
e2e/                     Playwright tests
compose.yaml             backend, database, API docs
compose.dev.yaml         development overlay (source mounted, dev tools)
```

## Notes on the assignment

- The prototype has no log out, although the API must have one. I added it to the UI.
- "Keys are sequential" and "never reused" are easy alone and interesting together with "no database sequences". A sentence on whether gaps are allowed would remove one guess. I chose no gaps.
- The scaffold's `GlobalStyles.tsx` set a grey background on every element, including `div` and `span`. I replaced it with a smaller reset.
- `react-router` 8 is ESM-only and needs Node 22.22, which does not fit the scaffold's Jest setup and `engines`, so the project uses version 7.
- The token `text.tertiary` on a white background has a contrast of 3.68:1, under the 4.5:1 that WCAG AA asks for small text. I kept the token as designed (it is used for the task key, the date and the description in the list) and note it here.

## What I would do next

- Sessions in the database or Redis instead of files, so the API container can be replaced without logging users out.
- Pagination and filtering of the list (the response shape is ready for it).
- Password strength rules beyond length.
