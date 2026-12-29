-- What customers read when they use the coupon. Empty = nothing shown.
ALTER TABLE coupons
    ADD COLUMN title       varchar(60)  NOT NULL DEFAULT '',
    ADD COLUMN description varchar(200) NOT NULL DEFAULT '';

-- Which part of the shop a change belongs to. Older lines are sorted by their text.
ALTER TABLE activity_log ADD COLUMN kind varchar(10);
UPDATE activity_log
   SET kind = CASE
       WHEN message LIKE 'Marked % as %' OR message LIKE '%sample orders' THEN 'ORDERS'
       WHEN message LIKE 'Created coupon %' OR message LIKE 'Changed coupon %' THEN 'COUPONS'
       WHEN message LIKE 'Shop: %' THEN 'SHOP'
       WHEN message LIKE 'Theme %' THEN 'THEMES'
       ELSE 'MENU' END;
ALTER TABLE activity_log
    ALTER COLUMN kind SET NOT NULL,
    ADD CONSTRAINT activity_log_kind_check CHECK (kind IN ('ORDERS', 'MENU', 'COUPONS', 'SHOP', 'THEMES'));
