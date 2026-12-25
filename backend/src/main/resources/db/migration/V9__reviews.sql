CREATE TABLE reviews (
    id          uuid         PRIMARY KEY DEFAULT gen_random_uuid(),
    flavour_id  varchar(40)  NOT NULL REFERENCES flavours (id),
    user_id     uuid         NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    author_name varchar(80)  NOT NULL,
    rating      integer      NOT NULL CHECK (rating BETWEEN 1 AND 5),
    body        varchar(400) NOT NULL,
    created_at  timestamptz  NOT NULL DEFAULT now(),
    CONSTRAINT reviews_one_per_customer UNIQUE (user_id, flavour_id)
);
CREATE INDEX reviews_flavour_newest_idx ON reviews (flavour_id, created_at DESC);
