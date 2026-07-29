-- =========================================================
-- Password reset support - adds a token + expiry to Users.
-- Safe to re-run (guards with information_schema check, same
-- pattern as schema_extended.sql).
-- =========================================================

SET @dbname = DATABASE();

SET @sql = (
  SELECT IF(
    NOT EXISTS (
      SELECT 1 FROM information_schema.COLUMNS
      WHERE TABLE_SCHEMA = @dbname AND TABLE_NAME = 'Users' AND COLUMN_NAME = 'ResetPasswordToken'
    ),
    'ALTER TABLE Users ADD COLUMN ResetPasswordToken VARCHAR(255) NULL, ADD COLUMN ResetPasswordExpires DATETIME NULL',
    'SELECT 1'
  )
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;
