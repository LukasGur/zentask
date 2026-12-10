#!/bin/sh
set -e

# Bind-mounted dev checkout without dependencies yet: install them first.
if [ -f composer.json ] && [ ! -d vendor ]; then
    composer install --no-progress --prefer-dist
fi

# Only the web server applies migrations. One-off commands (tests, console)
# must not race it for the schema.
if [ "$1" = "frankenphp" ]; then
    php bin/console doctrine:migrations:migrate --no-interaction --allow-no-migration
fi

exec "$@"
