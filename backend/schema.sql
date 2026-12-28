-- Creates the tables for sign up, login, rubrics and uploads. Safe to run more than once.
-- Run it in the Supabase dashboard: SQL Editor > paste > Run.

CREATE TABLE IF NOT EXISTS users (
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  username VARCHAR(50) NOT NULL,
  email VARCHAR(255) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role VARCHAR(20) NOT NULL CHECK (role IN ('instructor', 'student')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- LOWER() makes "Ana" and "ana" count as the same name.
CREATE UNIQUE INDEX IF NOT EXISTS users_username ON users (LOWER(username));
CREATE UNIQUE INDEX IF NOT EXISTS users_email ON users (LOWER(email));

-- One row per logged-in browser. Only a hash of the cookie is stored.
CREATE TABLE IF NOT EXISTS sessions (
  token_hash CHAR(64) PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  expires_at TIMESTAMPTZ NOT NULL
);

CREATE INDEX IF NOT EXISTS sessions_user ON sessions (user_id);

-- Each user can save several rubrics, told apart by their titles.
CREATE TABLE IF NOT EXISTS rubrics (
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  title VARCHAR(100) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS rubrics_user_title ON rubrics (user_id, LOWER(title));

-- The rows of a rubric, in display order.
CREATE TABLE IF NOT EXISTS criteria (
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  rubric_id INTEGER NOT NULL REFERENCES rubrics (id) ON DELETE CASCADE,
  position SMALLINT NOT NULL,
  criterion VARCHAR(100) NOT NULL,
  description VARCHAR(500) NOT NULL,
  score SMALLINT NOT NULL,
  UNIQUE (rubric_id, position)
);

-- Uploaded assignments. The files themselves are in the "assignments" bucket.
CREATE TABLE IF NOT EXISTS uploads (
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  student_code VARCHAR(20) NULL,
  file_name VARCHAR(255) NOT NULL,
  file_type VARCHAR(10) NOT NULL,
  stored_name CHAR(36) NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'ready',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS uploads_user ON uploads (user_id);

-- Supabase can show tables through a public web API. Row level security without
-- any policies closes that door; the backend connects as the owner and still works.
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE rubrics ENABLE ROW LEVEL SECURITY;
ALTER TABLE criteria ENABLE ROW LEVEL SECURITY;
ALTER TABLE uploads ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON users, sessions, rubrics, criteria, uploads FROM anon, authenticated;

-- A private bucket for the uploaded files.
INSERT INTO storage.buckets (id, name, public)
VALUES ('assignments', 'assignments', FALSE)
ON CONFLICT (id) DO NOTHING;
