-- the balance; the CHECK makes spending more than you have impossible
ALTER TABLE users ADD COLUMN points integer NOT NULL DEFAULT 0 CHECK (points >= 0);

-- 1 point = 1 rupee off, so points used are part of the order's sum
ALTER TABLE orders ADD COLUMN points_used integer NOT NULL DEFAULT 0 CHECK (points_used >= 0);
ALTER TABLE orders DROP CONSTRAINT orders_total_adds_up;
ALTER TABLE orders ADD CONSTRAINT orders_total_adds_up CHECK (total = subtotal - discount - points_used + delivery);

-- the history: one row for every change of a balance
CREATE TABLE point_entries (
    id         bigint      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id    uuid        NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    order_id   bigint      NOT NULL REFERENCES orders (id) ON DELETE CASCADE,
    kind       varchar(10) NOT NULL CHECK (kind IN ('EARNED', 'USED', 'RETURNED', 'REMOVED')),
    points     integer     NOT NULL CHECK (points <> 0),   -- minus = taken from the balance
    created_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT point_entries_once UNIQUE (order_id, kind)  -- an order can earn, use, return... only once
);
CREATE INDEX point_entries_user_newest_idx ON point_entries (user_id, id DESC);
