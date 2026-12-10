# Shortcuts for development. `docker compose up` and `npm start` are all a
# reviewer needs. These targets are for working on the code.

DEV := docker compose -f compose.yaml -f compose.dev.yaml
PHP := $(DEV) run --rm --no-deps api

.PHONY: help up dev down reset backend-test backend-stan backend-cs backend-cs-fix backend-check api-types check

help: ## List the targets
	@grep -E '^[a-z-]+:.*##' $(MAKEFILE_LIST) | awk -F ':.*## ' '{printf "  %-18s %s\n", $$1, $$2}'

up: ## Start backend, database and API docs the way a reviewer does
	docker compose up --build

dev: ## Start the backend with the source mounted (changes are live)
	$(DEV) up --build

down: ## Stop the containers
	$(DEV) down

reset: ## Stop the containers and delete the database volume
	$(DEV) down --volumes

backend-test: ## Run PHPUnit against a separate test database
	$(DEV) run --rm api composer test

backend-stan: ## Static analysis (PHPStan, max level)
	$(PHP) composer stan

backend-cs: ## Check PHP code style
	$(PHP) composer cs

backend-cs-fix: ## Fix PHP code style
	$(PHP) composer cs:fix

backend-check: backend-cs backend-stan backend-test ## All backend checks

api-types: ## Regenerate src/api/schema.d.ts from openapi/openapi.yaml
	npm run api:types

check: backend-check ## Every check of the repository, backend and frontend
	npm run lint && npm run format:check && npm run typecheck && npm test
