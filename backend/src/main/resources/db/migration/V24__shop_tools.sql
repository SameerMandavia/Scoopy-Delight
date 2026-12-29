-- Flavours the admin adds. Old orders refer to a flavour, so it is taken off the menu instead of deleted.
ALTER TABLE flavours
    ADD COLUMN hidden         boolean      NOT NULL DEFAULT false,
    ADD COLUMN name_hi        varchar(60)  NOT NULL DEFAULT '',   -- empty = the app's own Hindi text, or English
    ADD COLUMN description_hi varchar(300) NOT NULL DEFAULT '';
CREATE UNIQUE INDEX flavours_name_idx ON flavours (lower(name));

-- In the database, because the disk of the server is emptied with every deploy. A new photo gets a new id, so browsers can keep a photo forever.
CREATE TABLE flavour_photos (
    id         uuid        PRIMARY KEY,
    flavour_id varchar(40) NOT NULL UNIQUE REFERENCES flavours (id) ON DELETE CASCADE,
    bytes      bytea       NOT NULL
);

ALTER TABLE users
    DROP CONSTRAINT users_role_valid,
    ADD CONSTRAINT users_role_valid CHECK (role IN ('CUSTOMER', 'ADMIN', 'KITCHEN'));

ALTER TABLE activity_log
    DROP CONSTRAINT activity_log_kind_check,
    ADD CONSTRAINT activity_log_kind_check CHECK (kind IN ('ORDERS', 'MENU', 'COUPONS', 'SHOP', 'THEMES', 'STAFF'));
