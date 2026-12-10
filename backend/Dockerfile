# syntax=docker/dockerfile:1

# ---- base: PHP runtime + extensions shared by every stage -------------------
FROM dunglas/frankenphp:1-php8.5 AS base

WORKDIR /app

RUN install-php-extensions pdo_pgsql intl zip

COPY --from=composer:2 /usr/bin/composer /usr/bin/composer

# Plain HTTP on :8080. TLS belongs to whatever sits in front of the container.
ENV SERVER_NAME=:8080 \
    COMPOSER_ALLOW_SUPERUSER=1

COPY docker/entrypoint.sh /usr/local/bin/docker-entrypoint
RUN chmod +x /usr/local/bin/docker-entrypoint

EXPOSE 8080
ENTRYPOINT ["docker-entrypoint"]
CMD ["frankenphp", "run", "--config", "/etc/frankenphp/Caddyfile"]

# ---- dev: source is bind-mounted, dev dependencies available ----------------
FROM base AS dev

ENV APP_ENV=dev

# ---- prod: self-contained image, no dev dependencies ------------------------
FROM base AS prod

ENV APP_ENV=prod

# Production php.ini: errors go to the log, never to the response.
RUN cp "$PHP_INI_DIR/php.ini-production" "$PHP_INI_DIR/php.ini" \
    && echo "expose_php = Off" > "$PHP_INI_DIR/conf.d/zz-app.ini"

COPY composer.json composer.lock symfony.lock ./
RUN composer install --no-dev --no-scripts --no-progress --prefer-dist

COPY . .
RUN composer dump-autoload --no-dev --classmap-authoritative \
    && php bin/console cache:warmup
