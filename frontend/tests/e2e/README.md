# API and browser tests

These tests create users and orders, change prices and switch themes. **Never point them at a database you care about.**
They only start when you name the site and confirm it is disposable:

```bash
cd frontend/tests/e2e && npm install
E2E_URL=http://localhost:5190 E2E_DISPOSABLE=yes E2E_ADMIN_EMAIL=... E2E_ADMIN_PASSWORD=... npm test
```
`E2E_CHANNEL=chrome` uses Chrome instead of Edge. Results: `results/api-log.jsonl` (every request, secrets hidden), `results/report.json`, screenshots of failures.
Run them during opening hours: "deliver now" is refused when the shop is closed.
