-- =========================================================
-- User Authentication & Role-Based Dashboards - Database Schema
-- Asset Database Management System
-- =========================================================

CREATE DATABASE IF NOT EXISTS asset_management_db;
USE asset_management_db;

-- ---------------------------------------------------------
-- Users Table
-- ---------------------------------------------------------
CREATE TABLE IF NOT EXISTS Users (
    UserID        INT AUTO_INCREMENT PRIMARY KEY,
    FullName      VARCHAR(100)  NOT NULL,
    Username      VARCHAR(50)   NOT NULL UNIQUE,
    Email         VARCHAR(100)  NOT NULL UNIQUE,
    Password      VARCHAR(255)  NOT NULL,          -- bcrypt hash
    Role          ENUM('Admin', 'Asset Manager', 'Employee') NOT NULL,
    Status        ENUM('Active', 'Inactive')       NOT NULL DEFAULT 'Active',
    CreatedDate   TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ---------------------------------------------------------
-- LoginLogs Table
-- ---------------------------------------------------------
CREATE TABLE IF NOT EXISTS LoginLogs (
    LogID         INT AUTO_INCREMENT PRIMARY KEY,
    UserID        INT NULL,                        -- NULL if username didn't even exist
    Username      VARCHAR(50)   NOT NULL,
    LoginTime     TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    IPAddress     VARCHAR(45)   NOT NULL,
    Browser       VARCHAR(255)  NULL,
    LoginStatus   ENUM('Success', 'Failure')       NOT NULL,
    CONSTRAINT fk_loginlogs_user
        FOREIGN KEY (UserID) REFERENCES Users(UserID)
        ON DELETE SET NULL
);

-- Helpful indexes for lookups/reporting
CREATE INDEX idx_users_username ON Users(Username);
CREATE INDEX idx_users_email ON Users(Email);
CREATE INDEX idx_loginlogs_userid ON LoginLogs(UserID);
CREATE INDEX idx_loginlogs_logintime ON LoginLogs(LoginTime);
