CREATE TABLE orders (
    id              bigint       GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    code            varchar(12)  NOT NULL UNIQUE,      -- what the customer sees; random, so it cannot be guessed
    user_id         uuid         REFERENCES users (id) ON DELETE SET NULL,  -- null = guest
    idempotency_key uuid         NOT NULL UNIQUE,      -- the same checkout sent twice makes one order
    request_hash    varchar(64)  NOT NULL,
    customer_name   varchar(80)  NOT NULL,
    phone           varchar(10)  NOT NULL,
    address         varchar(300) NOT NULL,
    pin             varchar(6)   NOT NULL,
    subtotal        integer      NOT NULL CHECK (subtotal >= 0),
    discount        integer      NOT NULL CHECK (discount >= 0),
    delivery        integer      NOT NULL CHECK (delivery >= 0),
    total           integer      NOT NULL,
    coupon_code     varchar(20)  REFERENCES coupons (code),
    status          varchar(10)  NOT NULL CHECK (status IN ('PLACED', 'PREPARING', 'OUT', 'DELIVERED', 'CANCELLED')),
    sample          boolean      NOT NULL DEFAULT false,  -- demo data, never touched stock
    placed_at       timestamptz  NOT NULL DEFAULT now(),
    CONSTRAINT orders_total_adds_up CHECK (total = subtotal - discount + delivery)
);

CREATE TABLE order_items (
    id         bigint       GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    order_id   bigint       NOT NULL REFERENCES orders (id) ON DELETE CASCADE,
    flavour_id varchar(40)  REFERENCES flavours (id),   -- null for a custom sundae
    name       varchar(60)  NOT NULL,                   -- name and price are copied:
    unit_price integer      NOT NULL CHECK (unit_price > 0),  -- old orders must not change with the menu
    size       varchar(10)  NOT NULL,
    toppings   varchar(200) NOT NULL DEFAULT '',        -- comma separated ids
    scoops     varchar(130) NOT NULL DEFAULT '',        -- sundae flavour ids, comma separated
    qty        integer      NOT NULL CHECK (qty BETWEEN 1 AND 10)
);

-- one index per way the app reads orders
CREATE INDEX orders_user_newest_idx   ON orders (user_id, placed_at DESC);  -- "my orders"
CREATE INDEX orders_newest_idx        ON orders (placed_at DESC);           -- admin list, reports
CREATE INDEX orders_status_newest_idx ON orders (status, placed_at DESC);   -- admin status filter
CREATE INDEX order_items_order_idx    ON order_items (order_id);
