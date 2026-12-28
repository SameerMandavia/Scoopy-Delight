ALTER TABLE coupons
    ADD COLUMN min_order   integer     NOT NULL DEFAULT 0 CHECK (min_order >= 0),   -- items total before the discount
    ADD COLUMN expires_on  date,                                                    -- last day it works; null = never ends
    ADD COLUMN usage_limit integer     CHECK (usage_limit > 0),                     -- null = no limit
    ADD COLUMN used        integer     NOT NULL DEFAULT 0 CHECK (used >= 0),
    ADD COLUMN created_at  timestamptz NOT NULL DEFAULT now();

-- count the orders that already used a coupon
UPDATE coupons c
   SET used = (SELECT count(*) FROM orders o WHERE o.coupon_code = c.code AND o.status <> 'CANCELLED');
