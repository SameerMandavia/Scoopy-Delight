CREATE TABLE coupons (
    code    varchar(20) PRIMARY KEY CHECK (code = upper(code)),
    percent integer     NOT NULL CHECK (percent BETWEEN 1 AND 90),
    active  boolean     NOT NULL DEFAULT true
);

INSERT INTO coupons (code, percent) VALUES ('SCOOP10', 10), ('RAIN10', 10), ('XMAS10', 10);
