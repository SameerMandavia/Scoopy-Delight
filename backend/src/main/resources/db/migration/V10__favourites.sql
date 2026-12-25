-- the primary key is the pair, so the same favourite cannot be stored twice
CREATE TABLE favourites (
    user_id    uuid        NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    flavour_id varchar(40) NOT NULL REFERENCES flavours (id),
    created_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (user_id, flavour_id)
);
