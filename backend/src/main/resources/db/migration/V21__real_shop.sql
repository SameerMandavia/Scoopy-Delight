-- The menu started with invented ratings. From here on they come only from customers' reviews (table reviews).
UPDATE flavours SET rating = 0, reviews = 0;

-- What people send with the contact form.
CREATE TABLE contact_messages (
    id         bigint        GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name       varchar(80)   NOT NULL,
    email      varchar(254)  NOT NULL,
    body       varchar(1000) NOT NULL,
    created_at timestamptz   NOT NULL DEFAULT now(),
    is_done    boolean       NOT NULL DEFAULT false
);
CREATE INDEX contact_messages_open_newest_idx ON contact_messages (is_done, created_at DESC);  -- open ones first
