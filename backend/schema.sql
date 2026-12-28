-- Creates the tables for sign up, login, rubrics and uploads. Safe to run more than once.
CREATE DATABASE IF NOT EXISTS school_db CHARACTER SET utf8mb4;
USE school_db;

CREATE TABLE IF NOT EXISTS users (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(50) NOT NULL,
  email VARCHAR(255) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('instructor', 'student') NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY users_username (username),
  UNIQUE KEY users_email (email)
) ENGINE=InnoDB;

-- One row per logged-in browser. Only a hash of the cookie is stored.
CREATE TABLE IF NOT EXISTS sessions (
  token_hash CHAR(64) PRIMARY KEY,
  user_id INT UNSIGNED NOT NULL,
  expires_at DATETIME NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- Each user can save several rubrics, told apart by their titles.
CREATE TABLE IF NOT EXISTS rubrics (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNSIGNED NOT NULL,
  title VARCHAR(100) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY rubrics_user_title (user_id, title),
  FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- The rows of a rubric, in display order.
CREATE TABLE IF NOT EXISTS criteria (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  rubric_id INT UNSIGNED NOT NULL,
  position SMALLINT UNSIGNED NOT NULL,
  criterion VARCHAR(100) NOT NULL,
  description VARCHAR(500) NOT NULL,
  score SMALLINT UNSIGNED NOT NULL,
  UNIQUE KEY criteria_rubric_position (rubric_id, position),
  FOREIGN KEY (rubric_id) REFERENCES rubrics (id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- Uploaded assignments. The files themselves are in backend/uploads.
CREATE TABLE IF NOT EXISTS uploads (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNSIGNED NOT NULL,
  student_code VARCHAR(20) NULL,
  file_name VARCHAR(255) NOT NULL,
  file_type VARCHAR(10) NOT NULL,
  stored_name CHAR(36) NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'ready',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB;
