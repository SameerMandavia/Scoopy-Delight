CREATE TABLE flavours (
    id            varchar(40)  PRIMARY KEY,           -- readable slug, e.g. 'mango-sorbet'
    name          varchar(60)  NOT NULL,
    category      varchar(30)  NOT NULL,
    description   varchar(300) NOT NULL,
    price         integer      NOT NULL CHECK (price > 0),          -- whole rupees
    default_price integer      NOT NULL CHECK (default_price > 0),  -- what "reset menu" goes back to
    stock         integer      NOT NULL DEFAULT 40 CHECK (stock >= 0),
    sold_out      boolean      NOT NULL DEFAULT false,
    rating        numeric(2,1) NOT NULL,
    reviews       integer      NOT NULL,
    bestseller    boolean      NOT NULL DEFAULT false,
    color         varchar(7)   NOT NULL,
    image         varchar(120) NOT NULL,
    vegan         boolean      NOT NULL,
    eggless       boolean      NOT NULL,
    nut_free      boolean      NOT NULL,
    sort_order    integer      NOT NULL,
    updated_at    timestamptz  NOT NULL DEFAULT now()
);
