ALTER TABLE orders ADD COLUMN slot_start timestamptz;   -- null = deliver now

-- one counter per slot that has been booked at least once
CREATE TABLE delivery_slots (
    slot_start timestamptz PRIMARY KEY,
    booked     integer     NOT NULL CHECK (booked >= 0)
);
