-- Creates the tables for sign up, login and rubrics. Safe to run more than once.
CREATE DATABASE IF NOT EXISTS school_db CHARACTER SET utf8mb4;
USE school_db;

CREATE TABLE IF NOT EXISTS users (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(50) NOT NULL,
  email VARCHAR(255) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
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

-- Each user's rubric, one row per criterion, in display order.
CREATE TABLE IF NOT EXISTS rubric_criteria (
  user_id INT UNSIGNED NOT NULL,
  position SMALLINT UNSIGNED NOT NULL,
  criterion VARCHAR(100) NOT NULL,
  description VARCHAR(500) NOT NULL,
  score SMALLINT UNSIGNED NOT NULL,
  PRIMARY KEY (user_id, position),
  FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB;
