-- Run by setup-db.ps1 as the "postgres" admin user. Safe to run again.
\set ON_ERROR_STOP on
\getenv app_password SCOOPY_DB_PASSWORD

-- the application's own user (not a superuser)
SELECT 'CREATE ROLE scoopy LOGIN' WHERE NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'scoopy') \gexec
SELECT format('ALTER ROLE scoopy LOGIN PASSWORD %L', :'app_password') \gexec

-- CREATE DATABASE has no IF NOT EXISTS, so build the statement only when it is missing
SELECT 'CREATE DATABASE scoopy OWNER scoopy' WHERE NOT EXISTS (SELECT 1 FROM pg_database WHERE datname = 'scoopy') \gexec
SELECT 'CREATE DATABASE scoopy_test OWNER scoopy' WHERE NOT EXISTS (SELECT 1 FROM pg_database WHERE datname = 'scoopy_test') \gexec
