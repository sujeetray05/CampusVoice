-- ============================================================================
-- CampusVoice — MySQL Database Setup Script
-- ============================================================================
-- Creates only the `campusvoice` database and `feedback` table.
-- Does NOT modify or drop any other databases or tables.
-- ============================================================================

CREATE DATABASE IF NOT EXISTS campusvoice
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE campusvoice;

CREATE TABLE IF NOT EXISTS feedback (
  id          INT          NOT NULL AUTO_INCREMENT,
  title       VARCHAR(200) NOT NULL,
  category    VARCHAR(100) NOT NULL,
  description TEXT         NOT NULL,
  votes       INT          NOT NULL DEFAULT 0,
  status      VARCHAR(50)  NOT NULL DEFAULT 'Pending',
  created_at  TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,

  PRIMARY KEY (id),
  INDEX idx_feedback_category (category),
  INDEX idx_feedback_created_at (created_at),
  INDEX idx_feedback_votes (votes),

  CONSTRAINT chk_feedback_votes  CHECK (votes >= 0),
  CONSTRAINT chk_feedback_status CHECK (status IN ('Pending', 'In Progress', 'Resolved'))
) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- Optional: Create a dedicated application database user (recommended)
-- Run as MySQL root/admin and replace <STRONG_PASSWORD> before executing.
-- ============================================================================
-- CREATE USER IF NOT EXISTS 'campusvoice_app'@'%' IDENTIFIED BY '<STRONG_PASSWORD>';
-- GRANT SELECT, INSERT, UPDATE ON campusvoice.feedback TO 'campusvoice_app'@'%';
-- FLUSH PRIVILEGES;
