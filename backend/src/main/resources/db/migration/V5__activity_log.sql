CREATE TABLE activity_log (
    id         bigint       GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    at         timestamptz  NOT NULL DEFAULT now(),
    actor_id   uuid         REFERENCES users (id) ON DELETE SET NULL,
    actor_name varchar(80)  NOT NULL,  -- copied, so the log still reads well if the user is removed
    message    varchar(500) NOT NULL
);

-- the dashboard shows newest first
CREATE INDEX activity_log_newest_idx ON activity_log (at DESC, id DESC);
