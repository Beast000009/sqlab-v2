.PHONY: up down build logs ps reset-db test clean

up:
	docker compose up -d --build

down:
	docker compose down

build:
	docker compose build

logs:
	docker compose logs -f --tail=200

ps:
	docker compose ps

reset-db:
	docker compose exec sandbox-pg psql -U sqlab -d sqlab -c "DROP SCHEMA IF EXISTS public CASCADE; CREATE SCHEMA public;"
	docker compose restart api

test:
	docker compose exec api node --test dist/test/

clean:
	docker compose down -v
	rm -rf data/progress.json
