# Load and lock tests

Both reset the event and add, then remove, teams. Point them only at a testing database, never the live site.

```bash
# .env.local holds the testing database's UPSTASH_REDIS_REST_URL/TOKEN, GM_KEY and SESSION_SECRET
npm run build
REDIS_COUNT_FILE=/tmp/redis-count.json NODE_OPTIONS="--import ./audit/load/count-redis.mjs" npx next start -p 3100

npx tsx --env-file=.env.local audit/load/lock-race.ts --teams 20      # #12: no save lands once the lock is stored
REDIS_COUNT_FILE=/tmp/redis-count.json npx tsx --env-file=.env.local audit/load/load.ts --teams 20 --laptops 2 --minutes 5
```

`count-redis.mjs` counts the Redis commands the server sends, without changing the app, so the load test can print commands a minute.
