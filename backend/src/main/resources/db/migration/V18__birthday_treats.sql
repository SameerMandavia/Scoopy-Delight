-- day and month only: the year of birth is nobody's business here
ALTER TABLE users
    ADD COLUMN birth_month integer CHECK (birth_month BETWEEN 1 AND 12),
    ADD COLUMN birth_day   integer CHECK (birth_day BETWEEN 1 AND 31),
    ADD CONSTRAINT users_birthday_complete CHECK ((birth_month IS NULL) = (birth_day IS NULL));

-- who owns a birthday coupon; the primary key allows one treat a year, even if the birthday is changed
CREATE TABLE birthday_treats (
    user_id     uuid        NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    year        integer     NOT NULL,
    coupon_code varchar(20) NOT NULL UNIQUE REFERENCES coupons (code),
    PRIMARY KEY (user_id, year)
);
