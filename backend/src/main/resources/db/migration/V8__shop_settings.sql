-- one row per shop-wide setting; the theme is stored as the JSON the admin screen produces
CREATE TABLE shop_settings (
    name       varchar(40) PRIMARY KEY,
    value      text        NOT NULL,
    updated_at timestamptz NOT NULL DEFAULT now()
);
