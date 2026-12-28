-- a gift: customer_name, phone and address belong to the person who gets it, these to the person who pays
ALTER TABLE orders
    ADD COLUMN gift_from    varchar(80),    -- null = not a gift
    ADD COLUMN gift_phone   varchar(10),
    ADD COLUMN gift_message varchar(200),
    ADD CONSTRAINT orders_gift_complete CHECK ((gift_from IS NULL) = (gift_phone IS NULL)
        AND (gift_message IS NULL OR gift_from IS NOT NULL));
