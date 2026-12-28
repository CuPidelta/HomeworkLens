-- Creates the tables for sign up, login, rubrics, classes and uploads. Safe to run more than once.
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

-- An instructor's classes. Students join with the code.
CREATE TABLE IF NOT EXISTS classes (
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  name VARCHAR(100) NOT NULL,
  code CHAR(6) NOT NULL UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS classes_user ON classes (user_id);

CREATE TABLE IF NOT EXISTS class_members (
  class_id INTEGER NOT NULL REFERENCES classes (id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (class_id, user_id)
);

CREATE INDEX IF NOT EXISTS class_members_user ON class_members (user_id);

-- The work a class has to hand in, and the rubric it is scored with.
CREATE TABLE IF NOT EXISTS assignments (
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  class_id INTEGER NOT NULL REFERENCES classes (id) ON DELETE CASCADE,
  rubric_id INTEGER NOT NULL REFERENCES rubrics (id),
  title VARCHAR(100) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS assignments_class ON assignments (class_id);
CREATE INDEX IF NOT EXISTS assignments_rubric ON assignments (rubric_id);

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

-- Set when a student hands in their own work; empty for an instructor's uploads.
-- An assignment can't be deleted while files point to it.
ALTER TABLE uploads ADD COLUMN IF NOT EXISTS assignment_id INTEGER REFERENCES assignments (id);

-- One file per student for each assignment.
CREATE UNIQUE INDEX IF NOT EXISTS uploads_assignment_user ON uploads (assignment_id, user_id);

-- Supabase can show tables through a public web API. Row level security without
-- any policies closes that door; the backend connects as the owner and still works.
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE rubrics ENABLE ROW LEVEL SECURITY;
ALTER TABLE criteria ENABLE ROW LEVEL SECURITY;
ALTER TABLE uploads ENABLE ROW LEVEL SECURITY;
ALTER TABLE classes ENABLE ROW LEVEL SECURITY;
ALTER TABLE class_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE assignments ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON users, sessions, rubrics, criteria, uploads, classes, class_members, assignments
  FROM anon, authenticated;

-- A private bucket for the uploaded files.
INSERT INTO storage.buckets (id, name, public)
VALUES ('assignments', 'assignments', FALSE)
ON CONFLICT (id) DO NOTHING;
