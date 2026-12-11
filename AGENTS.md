# AGENTS.md

Guide for AI coding agents working in this repository. People are welcome to read it too: it is the shortest description of how the project is built.

## Project

Zentask is a full-stack todo app, written as the solution of the Omnetic entry task. The brief is in [docs/ASSIGNMENT.md](./docs/ASSIGNMENT.md) and the target UI is the clickable prototype [prototype/index.html](./prototype/index.html).

- **Frontend**: React 19, TypeScript, Vite, RTK Query, React Router, CSS Modules over the design tokens.
- **Backend**: PHP 8.5, Symfony 8.2, Doctrine ORM, PostgreSQL 18, served by FrankenPHP in Docker.
- **Contract**: [openapi/openapi.yaml](./openapi/openapi.yaml). Both sides are checked against it.

## Structure

- `openapi/openapi.yaml` - the API contract, the single source of truth for both sides
- `backend/` - Symfony API (its own [backend/AGENTS.md](./backend/AGENTS.md) holds the Symfony rules)
  - `src/Controller` - HTTP only: read the request, call a service or repository, return JSON
  - `src/Todo/TodoCreator.php` - generates the todo key (the one place with real business logic)
  - `src/Security` - CSRF check, login and logout responses
  - `src/Api` - JSON shapes and the error format
  - `tests/Functional` - API tests, every response is validated against the contract
  - `tests/Integration`, `tests/Unit` - services against a real database, and pure classes
- `src/` - React + TypeScript frontend source
  - `src/api` - RTK Query client, `schema.d.ts` is generated, never edit it by hand
  - `src/components` - the component system (Button, Checkbox, Card, TextField, Menu…)
  - `src/pages` - one folder per area: `auth`, `todos`
  - `src/hooks` - shared behaviour of pages (form errors, focus after a navigation)
  - `src/utils` - pure functions, each with a Jest test next to it
  - `src/theme/tokens.ts` - design tokens (colors, typography)
  - `src/i18n/en.json` - every text the user sees
- `e2e/` - Playwright tests against the running stack
- `prototype/index.html` - clickable prototype with mocked data; the target UI
- `docs/ASSIGNMENT.md` - the assignment brief and submission checklist

## Commands

- `docker compose up` - backend (http://localhost:8080), database and API docs (http://localhost:8081)
- `npm start` - run the dev server (Vite, http://localhost:5173)
- `npm test` - run unit tests (Jest)
- `npm run test:e2e` - Playwright, needs `docker compose up`
- `npm run lint` - eslint, check only
- `npm run format:check` - prettier, check only
- `npm run eslint` - lint (auto-fixes)
- `npm run prettify` - format with Prettier (writes files)
- `npm run typecheck` - TypeScript check, no emit
- `npm run api:types` - regenerate `src/api/schema.d.ts` from the contract
- `make backend-check` - php-cs-fixer, PHPStan (max level, source and tests) and PHPUnit, all inside Docker
- `make backend-cs-fix` - fix PHP code style
- `make check` - every check of the repository

PHP is not installed on the host. Run every PHP command through `make` or `docker compose -f compose.yaml -f compose.dev.yaml run --rm api …`.

Code must pass all of this before a task is done:
`npm run lint && npm run format:check && npm run typecheck && npm test && make backend-check && npm run test:e2e`

## Rules

Each rule has its reason. If the reason no longer holds, change the rule, do not work around it.

1. **Contract first.** Change `openapi/openapi.yaml` before the code, then run `npm run api:types`. Why: the API tests validate every response against the contract and the frontend types are generated from it, so a mismatch fails a check instead of reaching the browser.
2. **Every todo query takes the owner.** Use `TodoRepository::findAllOf()` and `findOneOf()`. Never add a method that reads a todo without a user. Another user's todo answers 404, not 403. Why: a user must never see or learn about another user's todos.
3. **Todo keys are generated only in `TodoCreator`.** No auto-increment, sequence, trigger, stored procedure or SQL-side increment. The counter lives on the user row and is read under a row lock. Why: the brief forbids database-side generation, and the lock is what makes parallel requests safe.
4. **A key is never reused and never changes.** Do not decrement the counter, do not recompute keys from the current prefix. Why: keys are identifiers people copy into messages.
5. **Every state-changing request carries `X-CSRF-Token`.** New endpoints are covered automatically by `CsrfProtectionListener`. Do not add exceptions. Why: the session cookie is sent by the browser on forged requests too.
6. **No credentials in JavaScript storage.** No `localStorage`, no `sessionStorage`, no tokens in the Redux store. The session cookie is `HttpOnly`. Why: the brief requires cookie auth, and an XSS bug must not be able to steal a session.
7. **Errors are `application/problem+json` with a `code`.** Build them with `App\Api\Problem`. The frontend switches on `code`, never on the English `detail`. Why: one error shape means one error handler.
8. **Every text the user sees goes through `src/i18n/en.json`.** No dash between or inside sentences in UI copy. Why: `src/i18n/copy.test.ts` enforces both, and the app can be translated later.
9. **Reuse the components in `src/components` before writing new markup.** Style with CSS Modules and the `var(--…)` tokens, no hard-coded brand colours. Why: the brief asks for a component system built on the tokens.
10. **Forms never disable the submit button to say "incomplete".** The button stays pressable, the press shows an error under each field and moves focus to the first one. Disabled only while a request is in flight. Why: a dead button gives the user no hint what is wrong.
11. **A bug fix starts with a test that fails.** Why: it proves the bug and keeps it from coming back.
12. **Keep the diff to what the task needs.** No unrelated renames, reformatting or refactoring.

## Adding an endpoint

Follow [.claude/skills/add-endpoint/SKILL.md](./.claude/skills/add-endpoint/SKILL.md). It is the contract-first workflow written as steps.

## Feedback loops

- After every edit of a frontend file, `scripts/agent-check.sh` runs eslint and prettier on that file (a Claude Code `PostToolUse` hook, see `.claude/settings.json`). After an edit of the contract it regenerates the types and runs `tsc`.
- `make backend-check` and the npm checks are the gate before a commit.
- CI (`.github/workflows/ci.yml`) runs everything again on a clean machine, including `docker compose up` and the Playwright tests.

## Links

- [README.md](./README.md) - how to run the project and why it is built this way
- [docs/ASSIGNMENT.md](./docs/ASSIGNMENT.md) - the brief
- [prototype/index.html](./prototype/index.html)

## Before you start

- Read docs/ASSIGNMENT.md
- Read prototype/index.html
- Read openapi/openapi.yaml
