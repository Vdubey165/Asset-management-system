-- =========================================================
-- Software license tracking.
-- Separate from Assets on purpose: a license is bought in bulk
-- (N seats), multiple people use the same license concurrently up to
-- that seat count, and it has its own renewal/expiry cycle - none of
-- which fits the "one physical unit, one status" shape Assets uses.
--
-- Safe to re-run - every table/index/trigger checks first, same
-- pattern as schema_extended.sql and schema_password_reset.sql.
-- =========================================================

USE asset_management_db;

CREATE TABLE IF NOT EXISTS SoftwareLicenses (
    LicenseID      INT AUTO_INCREMENT PRIMARY KEY,
    ProductName    VARCHAR(150) NOT NULL,
    VendorID       INT NULL,
    TotalSeats     INT NOT NULL DEFAULT 1,
    PurchaseDate   DATE NULL,
    ExpiryDate     DATE NULL,
    Cost           DECIMAL(12,2) NULL,
    Notes          TEXT NULL,
    CreatedDate    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UpdatedDate    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    DeletedDate    TIMESTAMP NULL,

    CONSTRAINT fk_license_vendor FOREIGN KEY (VendorID) REFERENCES Vendors(VendorID) ON DELETE SET NULL,
    CONSTRAINT chk_license_seats CHECK (TotalSeats >= 1)
);

CREATE TABLE IF NOT EXISTS LicenseAssignments (
    LicenseAssignmentID INT AUTO_INCREMENT PRIMARY KEY,
    LicenseID       INT NOT NULL,
    UserID          INT NOT NULL,
    AssignedByUserID INT NOT NULL,
    AssignedDate    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    RevokedDate     DATETIME NULL,

    CONSTRAINT fk_licenseassign_license FOREIGN KEY (LicenseID) REFERENCES SoftwareLicenses(LicenseID) ON DELETE CASCADE,
    CONSTRAINT fk_licenseassign_user FOREIGN KEY (UserID) REFERENCES Users(UserID) ON DELETE CASCADE,
    CONSTRAINT fk_licenseassign_by FOREIGN KEY (AssignedByUserID) REFERENCES Users(UserID) ON DELETE RESTRICT
);

-- ---- Indexes (guarded - CREATE INDEX has no IF NOT EXISTS in MySQL) ----

DROP PROCEDURE IF EXISTS _lic_add_index_if_missing;
DELIMITER //
CREATE PROCEDURE _lic_add_index_if_missing(IN tbl VARCHAR(64), IN idx_name VARCHAR(64), IN idx_cols VARCHAR(255))
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.STATISTICS
        WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = tbl AND INDEX_NAME = idx_name
    ) THEN
        SET @sql = CONCAT('CREATE INDEX ', idx_name, ' ON ', tbl, '(', idx_cols, ')');
        PREPARE stmt FROM @sql;
        EXECUTE stmt;
        DEALLOCATE PREPARE stmt;
    END IF;
END//
DELIMITER ;

CALL _lic_add_index_if_missing('LicenseAssignments', 'idx_licenseassign_license', 'LicenseID');
CALL _lic_add_index_if_missing('LicenseAssignments', 'idx_licenseassign_user', 'UserID');
CALL _lic_add_index_if_missing('SoftwareLicenses', 'idx_licenses_expiry', 'ExpiryDate');

DROP PROCEDURE IF EXISTS _lic_add_index_if_missing;

-- ---- Audit triggers (same AuditLogs table the rest of the app already uses) ----

DROP TRIGGER IF EXISTS trg_licenses_after_insert;
DROP TRIGGER IF EXISTS trg_licenses_after_update;
DROP TRIGGER IF EXISTS trg_licenses_after_delete;
DROP TRIGGER IF EXISTS trg_licenseassign_after_insert;
DROP TRIGGER IF EXISTS trg_licenseassign_after_update;

DELIMITER //

CREATE TRIGGER trg_licenses_after_insert
AFTER INSERT ON SoftwareLicenses
FOR EACH ROW
BEGIN
    INSERT INTO AuditLogs (EntityType, EntityID, Action, ChangedByUserID, NewValues)
    VALUES ('SoftwareLicenses', NEW.LicenseID, 'INSERT', @current_user_id,
        JSON_OBJECT('ProductName', NEW.ProductName, 'TotalSeats', NEW.TotalSeats));
END//

CREATE TRIGGER trg_licenses_after_update
AFTER UPDATE ON SoftwareLicenses
FOR EACH ROW
BEGIN
    INSERT INTO AuditLogs (EntityType, EntityID, Action, ChangedByUserID, OldValues, NewValues)
    VALUES ('SoftwareLicenses', NEW.LicenseID, 'UPDATE', @current_user_id,
        JSON_OBJECT('TotalSeats', OLD.TotalSeats, 'ExpiryDate', OLD.ExpiryDate),
        JSON_OBJECT('TotalSeats', NEW.TotalSeats, 'ExpiryDate', NEW.ExpiryDate));
END//

CREATE TRIGGER trg_licenses_after_delete
AFTER DELETE ON SoftwareLicenses
FOR EACH ROW
BEGIN
    INSERT INTO AuditLogs (EntityType, EntityID, Action, ChangedByUserID, OldValues)
    VALUES ('SoftwareLicenses', OLD.LicenseID, 'DELETE', @current_user_id,
        JSON_OBJECT('ProductName', OLD.ProductName));
END//

CREATE TRIGGER trg_licenseassign_after_insert
AFTER INSERT ON LicenseAssignments
FOR EACH ROW
BEGIN
    INSERT INTO AuditLogs (EntityType, EntityID, Action, ChangedByUserID, NewValues)
    VALUES ('LicenseAssignments', NEW.LicenseAssignmentID, 'INSERT', @current_user_id,
        JSON_OBJECT('LicenseID', NEW.LicenseID, 'UserID', NEW.UserID));
END//

CREATE TRIGGER trg_licenseassign_after_update
AFTER UPDATE ON LicenseAssignments
FOR EACH ROW
BEGIN
    INSERT INTO AuditLogs (EntityType, EntityID, Action, ChangedByUserID, OldValues, NewValues)
    VALUES ('LicenseAssignments', NEW.LicenseAssignmentID, 'UPDATE', @current_user_id,
        JSON_OBJECT('RevokedDate', OLD.RevokedDate),
        JSON_OBJECT('RevokedDate', NEW.RevokedDate));
END//

DELIMITER ;
