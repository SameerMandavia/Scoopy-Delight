-- What a coupon works on. Both empty = everything. Comma separated, like the toppings of an order.
ALTER TABLE coupons
    ADD COLUMN categories varchar(200)  NOT NULL DEFAULT '',
    ADD COLUMN flavours   varchar(2000) NOT NULL DEFAULT '',
    ADD CONSTRAINT coupons_one_limit CHECK (categories = '' OR flavours = '');

-- So the shop and the customer can see who cancelled.
ALTER TABLE orders
    ADD COLUMN cancelled_by_customer boolean NOT NULL DEFAULT false,
    ADD CONSTRAINT orders_customer_cancelled CHECK (NOT cancelled_by_customer OR status = 'CANCELLED');
