CREATE TABLE addresses (
    id            bigint       GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id       uuid         NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    label         varchar(30)  NOT NULL,              -- "Home", "Office"
    customer_name varchar(80)  NOT NULL,
    phone         varchar(10)  NOT NULL,
    address       varchar(300) NOT NULL,
    pin           varchar(6)   NOT NULL,
    is_default    boolean      NOT NULL DEFAULT false,
    created_at    timestamptz  NOT NULL DEFAULT now()
);
CREATE INDEX addresses_user_idx ON addresses (user_id);
-- a "partial" unique index: it only looks at default rows, so each user can have at most one
CREATE UNIQUE INDEX addresses_one_default_idx ON addresses (user_id) WHERE is_default;
