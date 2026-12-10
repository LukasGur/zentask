---
name: add-endpoint
description: Add or change a REST API endpoint in Zentask, contract first. Use when the task needs a new route, a new field in a response or request, or a new error case.
---

# Add an API endpoint

The order matters. Each step is checked by the next one, so a mistake shows up early.

1. **Contract.** Describe the endpoint in `openapi/openapi.yaml`: path, method, request body, every response status, and reuse the shared `Problem` responses for errors. New fields go into `components/schemas`.
2. **Types.** Run `npm run api:types`. `src/api/schema.d.ts` now has the new types. TypeScript errors in `src/` at this point show which frontend code the change affects.
3. **Test first.** Add a test in `backend/tests/Functional` that calls the endpoint through `ApiTestCase::api()`. That helper validates every response against the contract. Cover: the happy path, validation errors, an anonymous caller (401), and another user's data (404). Run `make backend-test` and see it fail.
4. **Backend.**
   - Request body: a readonly DTO in `backend/src/Dto` with validation attributes, read with `#[MapRequestPayload]`.
   - Controller: HTTP only. Read the user with `#[CurrentUser]`, load data through a repository method that takes the owner, return `new JsonResponse(SomeResource::from($entity))`.
   - Errors: throw a Symfony HTTP exception or return `Problem::response()`. Never build an error array by hand.
   - Schema change: edit the entity, then `docker compose -f compose.yaml -f compose.dev.yaml exec api php bin/console doctrine:migrations:diff` and read the generated SQL. No sequences, identity columns or triggers.
5. **Green backend.** `make backend-check` (code style, PHPStan max level, PHPUnit).
6. **Frontend.** Add the endpoint to `src/api/api.ts` with the generated types and the right cache tags (`providesTags` / `invalidatesTags`). Use the generated hook in the page. Handle loading, error and empty states, and send every new text through `src/i18n/en.json`.
7. **End to end.** Add or extend a Playwright test in `e2e/` for the user-visible behaviour, then run `npm run test:e2e` (needs `docker compose up`).
8. **Gate.** `npm run lint && npm run format:check && npm run typecheck && npm test`.

Do not skip step 1 "because the change is small". A response field that is not in the contract fails the API tests.
