CREATE TABLE notifications (
    id         bigint      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id    uuid        NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    order_code varchar(12) NOT NULL,
    status     varchar(10) NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    is_read    boolean     NOT NULL DEFAULT false
);
CREATE INDEX notifications_user_newest_idx ON notifications (user_id, created_at DESC);
