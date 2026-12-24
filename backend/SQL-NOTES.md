# SQL notes: the migrations in plain words

Flyway runs the files in `src/main/resources/db/migration` once each, in version order, and records them in the
table `flyway_schema_history`. **Never edit a file that has already run**; add the next version instead.

## V2 users and refresh tokens
- `PRIMARY KEY`: the row's identity. `uuid` cannot be guessed; `GENERATED ALWAYS AS IDENTITY` is a counter.
- `UNIQUE (email)`: the database itself refuses a second account, even if two requests arrive together.
- `CHECK (...)`: a rule every row must pass.
- `REFERENCES users (id) ON DELETE CASCADE` (foreign key): a token must belong to a real user; deleting the user deletes their tokens.
- `timestamptz`: a moment in time, safe across time zones.

## V3 + V4 flavours and seed data
- `price integer`: money as whole rupees, so no rounding errors.
- `CHECK (stock >= 0)`: last safety net against overselling.
- V4 is one `INSERT` with many rows. Data a fresh database needs belongs in a migration too.

## V5 activity log
- `CREATE INDEX ... (at DESC, id DESC)`: the rows are kept sorted the way the screen reads them, so "newest 50" does not scan the table.
- `ON DELETE SET NULL`: keep the history, forget the link.

## V6 + V7 coupons and orders
- `orders` 1 to many `order_items`. Name and price are **copied** into the item, so old bills never change.
- `UNIQUE (idempotency_key)`: the same checkout sent twice cannot make two orders.
- `CHECK (total = subtotal - discount + delivery)`: a rule across columns.
- Indexes follow the queries: `(user_id, placed_at DESC)` serves `WHERE user_id = ? ORDER BY placed_at DESC`.
  Each index makes writes a bit slower, so add one only for a real query.

## Queries worth reading
**Last scoop, two buyers** (`FlavourRepository.take`): check and decrement in one statement.
```sql
UPDATE flavours SET stock = stock - :n WHERE id = :id AND sold_out = false AND stock >= :n;
```
The second buyer waits for the first to commit, then the `WHERE` is checked again. 0 rows changed = not enough.
Reading the stock first and writing later (in Java) would let both pass.

**Revenue per day** (`ReportRepository.revenue`):
```sql
SELECT date_trunc('day', placed_at, 'Asia/Kolkata') AS bucket, sum(total)
  FROM orders WHERE placed_at >= :from AND status <> 'CANCELLED'
 GROUP BY bucket ORDER BY bucket;
```
`WHERE` filters rows, `GROUP BY` makes one group per day, `sum` adds inside each group. Days with no orders give no row.

**Orders per customer** (`ReportRepository.customers`):
```sql
SELECT u.name, count(o.id) FROM users u LEFT JOIN orders o ON o.user_id = u.id GROUP BY u.id;
```
`LEFT JOIN` keeps users with no orders. `count(o.id)` gives them 0; `count(*)` would wrongly give 1.

## Try it yourself
```
"C:\Program Files\PostgreSQL\18\bin\psql.exe" -h localhost -U scoopy -d scoopy     (password: DB_PASSWORD in .env)
\dt                          list tables
\d orders                    columns, constraints, indexes
EXPLAIN ANALYZE SELECT * FROM orders WHERE user_id IS NULL ORDER BY placed_at DESC LIMIT 10;
```
With only a few rows Postgres may read the whole table and ignore an index. That is correct.
