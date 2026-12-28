-- packed, waiting for the rider: between "Scooping" and "On the way"
ALTER TABLE orders DROP CONSTRAINT orders_status_check;
ALTER TABLE orders ADD CONSTRAINT orders_status_check
    CHECK (status IN ('PLACED', 'PREPARING', 'READY', 'OUT', 'DELIVERED', 'CANCELLED'));
