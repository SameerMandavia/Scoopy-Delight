-- what a sundae is served in; every order from before this choice was a cone
ALTER TABLE order_items
    ADD COLUMN vessel varchar(10) NOT NULL DEFAULT 'cone' CHECK (vessel IN ('cone', 'cup'));
