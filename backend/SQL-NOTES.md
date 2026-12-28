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

## V8 to V11: theme, reviews, favourites, notifications
- **V8 `shop_settings`** is a key/value table. `ON CONFLICT (name) DO UPDATE` is an "upsert": insert, or update if the row exists.
- **V9 `reviews`** uses `UNIQUE (user_id, flavour_id)`, so one customer reviews a flavour once, even if two requests arrive together. The menu rating comes from one `GROUP BY flavour_id` query.
- **V10 `favourites`** is a many-to-many link table. Its primary key is the pair, and `ON CONFLICT DO NOTHING` makes adding twice harmless.
- **V11 `notifications`** has an index on `(user_id, created_at DESC)`, matching "my latest 30".

Try it: `SELECT flavour_id, count(*), avg(rating) FROM reviews GROUP BY flavour_id;`

## V12: saved addresses
- **Partial unique index**: `CREATE UNIQUE INDEX ... ON addresses (user_id) WHERE is_default` only contains the default rows.
  So a user can have many addresses but only one default, and the database itself guarantees it.
- **`SELECT ... FOR UPDATE`** on the user's row makes two changes by the same user wait for each other. Without it, two requests could both see 9 addresses and both add a 10th.
- Every query has `AND user_id = ?`. That is the security check: a guessed id of someone else's address matches 0 rows.
- Orders keep their own copy of the address, so editing one never changes an old order.

## V13: delivery slots
- `orders.slot_start` is `NULL` for "deliver now". `delivery_slots` keeps one counter per booked hour.
- **Never overbooked** (`SlotService.book`): insert, or add one *only if there is room*, in a single statement.
```sql
INSERT INTO delivery_slots AS s (slot_start, booked) VALUES (:start, 1)
ON CONFLICT (slot_start) DO UPDATE SET booked = s.booked + 1 WHERE s.booked < :capacity;
```
  0 rows changed = the slot is full. `SELECT count(*)` first and `INSERT` later would let two people take the last place.
- Cancelling an order gives its place back. The limit is `SLOT_CAPACITY` in `.env` (8 if missing).

## V14: scoop points
- `users.points` is the balance (fast to read). `point_entries` is the history: one row per change, never edited. The two always change together.
- **No double earning**: `UNIQUE (order_id, kind)` allows one `EARNED` row per order, even if an admin marks it delivered twice.
- **No double spending**: the order locks the balance (`FOR UPDATE`) before it calculates. `CHECK (points >= 0)` is the last safety net.
- **`WITH ... INSERT ... RETURNING` + `UPDATE`** (`PointsService.add`): if the history row already exists, the insert returns nothing, so the update changes nothing.
```sql
SELECT u.email, u.points, sum(e.points) AS from_history   -- both numbers must match
  FROM users u LEFT JOIN point_entries e ON e.user_id = u.id GROUP BY u.id;
```

## V15: coupon rules
- New columns: `min_order`, `expires_on` (`NULL` = never ends), `usage_limit` (`NULL` = no limit), `used`.
- **The last use goes to one order** (`CouponService.use`), the same idea as stock and slots:
```sql
UPDATE coupons SET used = used + 1 WHERE code = :code AND active AND (usage_limit IS NULL OR used < usage_limit);
```
- Watch out for `NULL`: `used < NULL` is neither true nor false, so `usage_limit IS NULL OR ...` must be written out.
- The migration fills `used` for old orders with a **correlated subquery**: for each coupon, count its orders.
- An order takes its locks always in the same order: points, slot, coupon, stock. Cancelling does the same. Different orders could make two transactions wait for each other forever (a deadlock).

## V16: cone or cup
- New column `order_items.vessel`. `NOT NULL DEFAULT 'cone'` also fills every old row, so no `UPDATE` is needed.
- `CHECK (vessel IN ('cone', 'cup'))`: the database refuses anything else, even if the Java check is forgotten one day.
```sql
SELECT vessel, sum(qty) FROM order_items WHERE flavour_id IS NULL GROUP BY vessel;   -- how many sundaes in each
```

## Dashboard queries (`ReportRepository`)
- **Scoops inside sundaes**: a sundae stores `mint-chip,rose-kulfi` as text. `unnest(string_to_array(scoops, ','))` turns that into one row per scoop.
  `LEFT JOIN LATERAL` runs it for each order item and keeps the items that are not sundaes.
- **Low stock**: `stock * 7.0 / sold_in_7_days` = days left. With `7.0` instead of `7` the division keeps its decimals.
