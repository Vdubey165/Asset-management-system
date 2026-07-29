-- =========================================================
-- Asset Database Management System — Extended ITAM Schema
-- Builds on the existing Users / LoginLogs tables.
-- Naming convention matches the current codebase (PascalCase).
-- Target: MySQL 8+ (Aiven) — uses JSON columns and triggers.
--
-- This entire file is safe to re-run from scratch at any time,
-- regardless of what previously succeeded or failed partway -
-- every CREATE TABLE, column, foreign key, index, and trigger
-- checks whether it already exists before creating it.
-- =========================================================

USE asset_management_db;

-- ---------------------------------------------------------
-- Helper procedures (dropped again at the end of this file -
-- they're just tools for this migration, not part of the schema)
-- ---------------------------------------------------------

DROP PROCEDURE IF EXISTS _add_column_if_missing;
DROP PROCEDURE IF EXISTS _add_fk_if_missing;
DROP PROCEDURE IF EXISTS _add_index_if_missing;

DELIMITER //

CREATE PROCEDURE _add_column_if_missing(
    IN tbl VARCHAR(64), IN col VARCHAR(64), IN col_def TEXT
)
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.COLUMNS
        WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = tbl AND COLUMN_NAME = col
    ) THEN
        SET @sql = CONCAT('ALTER TABLE ', tbl, ' ADD COLUMN ', col, ' ', col_def);
        PREPARE stmt FROM @sql;
        EXECUTE stmt;
        DEALLOCATE PREPARE stmt;
    END IF;
END//

CREATE PROCEDURE _add_fk_if_missing(
    IN tbl VARCHAR(64), IN constraint_name VARCHAR(64), IN constraint_def TEXT
)
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.TABLE_CONSTRAINTS
        WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = tbl AND CONSTRAINT_NAME = constraint_name
    ) THEN
        SET @sql = CONCAT('ALTER TABLE ', tbl, ' ADD CONSTRAINT ', constraint_name, ' ', constraint_def);
        PREPARE stmt FROM @sql;
        EXECUTE stmt;
        DEALLOCATE PREPARE stmt;
    END IF;
END//

CREATE PROCEDURE _add_index_if_missing(
    IN tbl VARCHAR(64), IN idx_name VARCHAR(64), IN idx_cols VARCHAR(255)
)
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


-- =========================================================
-- SECTION 1: ORG STRUCTURE
-- Assets and Users both need a "home" in the org.
-- =========================================================

CREATE TABLE IF NOT EXISTS Departments (
    DepartmentID   INT AUTO_INCREMENT PRIMARY KEY,
    Name           VARCHAR(100) NOT NULL UNIQUE,
    CreatedDate    TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS Locations (
    LocationID     INT AUTO_INCREMENT PRIMARY KEY,
    Name           VARCHAR(100) NOT NULL,
    AddressLine    VARCHAR(255) NULL,
    City           VARCHAR(100) NULL,
    Country        VARCHAR(100) NULL,
    CreatedDate    TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CALL _add_column_if_missing('Users', 'DepartmentID', 'INT NULL AFTER Role');
CALL _add_column_if_missing('Users', 'LocationID',   'INT NULL AFTER DepartmentID');
CALL _add_column_if_missing('Users', 'Phone',        'VARCHAR(20) NULL AFTER Email');
CALL _add_column_if_missing('Users', 'UpdatedDate',  'TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP AFTER CreatedDate');
CALL _add_column_if_missing('Users', 'DeletedDate',  'TIMESTAMP NULL AFTER UpdatedDate');

CALL _add_fk_if_missing('Users', 'fk_users_department', 'FOREIGN KEY (DepartmentID) REFERENCES Departments(DepartmentID) ON DELETE SET NULL');
CALL _add_fk_if_missing('Users', 'fk_users_location',   'FOREIGN KEY (LocationID) REFERENCES Locations(LocationID) ON DELETE SET NULL');


-- =========================================================
-- SECTION 2: CATALOG
-- =========================================================

CREATE TABLE IF NOT EXISTS Manufacturers (
    ManufacturerID INT AUTO_INCREMENT PRIMARY KEY,
    Name           VARCHAR(100) NOT NULL UNIQUE,
    SupportUrl     VARCHAR(255) NULL,
    CreatedDate    TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS AssetCategories (
    CategoryID       INT AUTO_INCREMENT PRIMARY KEY,
    Name             VARCHAR(100) NOT NULL,
    ParentCategoryID INT NULL,
    CreatedDate      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_category_parent FOREIGN KEY (ParentCategoryID) REFERENCES AssetCategories(CategoryID) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS AssetModels (
    ModelID         INT AUTO_INCREMENT PRIMARY KEY,
    ManufacturerID  INT NOT NULL,
    CategoryID      INT NOT NULL,
    ModelName       VARCHAR(150) NOT NULL,
    ModelNumber     VARCHAR(100) NULL,
    CreatedDate     TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_model_manufacturer FOREIGN KEY (ManufacturerID) REFERENCES Manufacturers(ManufacturerID) ON DELETE RESTRICT,
    CONSTRAINT fk_model_category FOREIGN KEY (CategoryID) REFERENCES AssetCategories(CategoryID) ON DELETE RESTRICT,
    UNIQUE KEY uq_model (ManufacturerID, ModelName, ModelNumber)
);


-- =========================================================
-- SECTION 3: PROCUREMENT
-- =========================================================

CREATE TABLE IF NOT EXISTS Vendors (
    VendorID       INT AUTO_INCREMENT PRIMARY KEY,
    Name           VARCHAR(150) NOT NULL,
    ContactEmail   VARCHAR(100) NULL,
    ContactPhone   VARCHAR(20)  NULL,
    Address        VARCHAR(255) NULL,
    CreatedDate    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);


-- =========================================================
-- SECTION 4: INVENTORY (the core entity)
-- =========================================================

CREATE TABLE IF NOT EXISTS Assets (
    AssetID          INT AUTO_INCREMENT PRIMARY KEY,
    AssetTag         VARCHAR(50)  NOT NULL UNIQUE,
    ModelID          INT NOT NULL,
    SerialNumber     VARCHAR(150) NULL UNIQUE,
    Status           ENUM('In Stock', 'Assigned', 'In Repair', 'Reserved', 'Retired', 'Lost', 'Disposed')
                         NOT NULL DEFAULT 'In Stock',
    ConditionGrade   ENUM('New', 'Good', 'Fair', 'Damaged') NOT NULL DEFAULT 'New',
    LocationID       INT NULL,
    AssignedTo       INT NULL,
    VendorID         INT NULL,
    PurchaseDate     DATE NULL,
    PurchaseCost     DECIMAL(12,2) NULL,
    WarrantyExpiry   DATE NULL,
    CustomFields     JSON NULL,
    Notes            TEXT NULL,
    CreatedDate      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UpdatedDate      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    DeletedDate      TIMESTAMP NULL,

    CONSTRAINT fk_asset_model FOREIGN KEY (ModelID) REFERENCES AssetModels(ModelID) ON DELETE RESTRICT,
    CONSTRAINT fk_asset_location FOREIGN KEY (LocationID) REFERENCES Locations(LocationID) ON DELETE SET NULL,
    CONSTRAINT fk_asset_assignee FOREIGN KEY (AssignedTo) REFERENCES Users(UserID) ON DELETE SET NULL,
    CONSTRAINT fk_asset_vendor FOREIGN KEY (VendorID) REFERENCES Vendors(VendorID) ON DELETE SET NULL
);

CALL _add_index_if_missing('Assets', 'idx_assets_status', 'Status');
CALL _add_index_if_missing('Assets', 'idx_assets_assignedto', 'AssignedTo');
CALL _add_index_if_missing('Assets', 'idx_assets_model', 'ModelID');


-- =========================================================
-- SECTION 5: LIFECYCLE — Assignments (checkout/checkin history)
-- =========================================================

CREATE TABLE IF NOT EXISTS AssetAssignments (
    AssignmentID     INT AUTO_INCREMENT PRIMARY KEY,
    AssetID          INT NOT NULL,
    AssignedToUserID INT NOT NULL,
    AssignedByUserID INT NOT NULL,
    AssignedDate     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    DueDate          DATE NULL,
    ReturnedDate     DATETIME NULL,
    ReturnCondition  ENUM('Good', 'Fair', 'Damaged', 'Lost') NULL,
    Notes            TEXT NULL,

    CONSTRAINT fk_assignment_asset FOREIGN KEY (AssetID) REFERENCES Assets(AssetID) ON DELETE CASCADE,
    CONSTRAINT fk_assignment_user FOREIGN KEY (AssignedToUserID) REFERENCES Users(UserID) ON DELETE RESTRICT,
    CONSTRAINT fk_assignment_by FOREIGN KEY (AssignedByUserID) REFERENCES Users(UserID) ON DELETE RESTRICT
);

CALL _add_index_if_missing('AssetAssignments', 'idx_assignments_asset', 'AssetID');
CALL _add_index_if_missing('AssetAssignments', 'idx_assignments_user', 'AssignedToUserID');


-- =========================================================
-- SECTION 6: LIFECYCLE — Maintenance / Repair records
-- =========================================================

CREATE TABLE IF NOT EXISTS MaintenanceRecords (
    MaintenanceID    INT AUTO_INCREMENT PRIMARY KEY,
    AssetID          INT NOT NULL,
    ReportedByUserID INT NOT NULL,
    AssignedToUserID INT NULL,
    VendorID         INT NULL,
    IssueDescription TEXT NOT NULL,
    Status           ENUM('Open', 'In Progress', 'Completed', 'Cancelled') NOT NULL DEFAULT 'Open',
    Cost             DECIMAL(12,2) NULL,
    StartDate        DATE NULL,
    CompletedDate    DATE NULL,
    Notes            TEXT NULL,
    CreatedDate      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UpdatedDate      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    CONSTRAINT fk_maintenance_asset FOREIGN KEY (AssetID) REFERENCES Assets(AssetID) ON DELETE CASCADE,
    CONSTRAINT fk_maintenance_reporter FOREIGN KEY (ReportedByUserID) REFERENCES Users(UserID) ON DELETE RESTRICT,
    CONSTRAINT fk_maintenance_assignee FOREIGN KEY (AssignedToUserID) REFERENCES Users(UserID) ON DELETE SET NULL,
    CONSTRAINT fk_maintenance_vendor FOREIGN KEY (VendorID) REFERENCES Vendors(VendorID) ON DELETE SET NULL
);

CALL _add_index_if_missing('MaintenanceRecords', 'idx_maintenance_asset', 'AssetID');
CALL _add_index_if_missing('MaintenanceRecords', 'idx_maintenance_status', 'Status');


-- =========================================================
-- SECTION 7: WORKFLOW — Employee requests asset, Manager approves
-- =========================================================

CREATE TABLE IF NOT EXISTS AssetRequests (
    RequestID          INT AUTO_INCREMENT PRIMARY KEY,
    RequestedByUserID  INT NOT NULL,
    CategoryID         INT NOT NULL,
    Justification      TEXT NULL,
    Status             ENUM('Pending', 'Approved', 'Rejected', 'Fulfilled') NOT NULL DEFAULT 'Pending',
    DecidedByUserID    INT NULL,
    DecisionNotes      TEXT NULL,
    FulfilledAssetID   INT NULL,
    RequestedDate      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    DecisionDate       TIMESTAMP NULL,

    CONSTRAINT fk_request_user FOREIGN KEY (RequestedByUserID) REFERENCES Users(UserID) ON DELETE CASCADE,
    CONSTRAINT fk_request_category FOREIGN KEY (CategoryID) REFERENCES AssetCategories(CategoryID) ON DELETE RESTRICT,
    CONSTRAINT fk_request_decider FOREIGN KEY (DecidedByUserID) REFERENCES Users(UserID) ON DELETE SET NULL,
    CONSTRAINT fk_request_asset FOREIGN KEY (FulfilledAssetID) REFERENCES Assets(AssetID) ON DELETE SET NULL
);

CALL _add_index_if_missing('AssetRequests', 'idx_requests_status', 'Status');
CALL _add_index_if_missing('AssetRequests', 'idx_requests_user', 'RequestedByUserID');


-- =========================================================
-- SECTION 8: COMPLIANCE — Attachments & generic Audit Log
-- =========================================================

CREATE TABLE IF NOT EXISTS Attachments (
    AttachmentID   INT AUTO_INCREMENT PRIMARY KEY,
    EntityType     ENUM('Asset', 'MaintenanceRecord', 'AssetRequest') NOT NULL,
    EntityID       INT NOT NULL,
    FileName       VARCHAR(255) NOT NULL,
    FileUrl        VARCHAR(500) NOT NULL,
    UploadedByUserID INT NOT NULL,
    UploadedDate   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_attachment_uploader FOREIGN KEY (UploadedByUserID) REFERENCES Users(UserID) ON DELETE RESTRICT
);

CALL _add_index_if_missing('Attachments', 'idx_attachments_entity', 'EntityType, EntityID');

CREATE TABLE IF NOT EXISTS AuditLogs (
    AuditID        BIGINT AUTO_INCREMENT PRIMARY KEY,
    EntityType     VARCHAR(50) NOT NULL,
    EntityID       INT NOT NULL,
    Action         ENUM('INSERT', 'UPDATE', 'DELETE') NOT NULL,
    ChangedByUserID INT NULL,
    OldValues      JSON NULL,
    NewValues      JSON NULL,
    ChangedDate    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CALL _add_index_if_missing('AuditLogs', 'idx_auditlogs_entity', 'EntityType, EntityID');
CALL _add_index_if_missing('AuditLogs', 'idx_auditlogs_date', 'ChangedDate');


-- Helper procedures are only needed for this migration run - remove them.
DROP PROCEDURE IF EXISTS _add_column_if_missing;
DROP PROCEDURE IF EXISTS _add_fk_if_missing;
DROP PROCEDURE IF EXISTS _add_index_if_missing;


-- =========================================================
-- SECTION 9: AUDIT TRIGGERS
-- Auto-populate AuditLogs on the tables that matter most.
-- ChangedByUserID is set from a session variable (@current_user_id)
-- that the app sets per-request - see backend integration note
-- at the bottom of this file.
-- Each trigger is dropped first if it exists, so this section is
-- safe to re-run.
-- =========================================================

DROP TRIGGER IF EXISTS trg_assets_after_insert;
DROP TRIGGER IF EXISTS trg_assets_after_update;
DROP TRIGGER IF EXISTS trg_assets_after_delete;
DROP TRIGGER IF EXISTS trg_assignments_after_insert;
DROP TRIGGER IF EXISTS trg_assignments_after_update;
DROP TRIGGER IF EXISTS trg_users_after_update;

DELIMITER //

CREATE TRIGGER trg_assets_after_insert
AFTER INSERT ON Assets
FOR EACH ROW
BEGIN
    INSERT INTO AuditLogs (EntityType, EntityID, Action, ChangedByUserID, NewValues)
    VALUES ('Assets', NEW.AssetID, 'INSERT', @current_user_id,
        JSON_OBJECT('AssetTag', NEW.AssetTag, 'Status', NEW.Status, 'AssignedTo', NEW.AssignedTo));
END//

CREATE TRIGGER trg_assets_after_update
AFTER UPDATE ON Assets
FOR EACH ROW
BEGIN
    INSERT INTO AuditLogs (EntityType, EntityID, Action, ChangedByUserID, OldValues, NewValues)
    VALUES ('Assets', NEW.AssetID, 'UPDATE', @current_user_id,
        JSON_OBJECT('Status', OLD.Status, 'AssignedTo', OLD.AssignedTo, 'LocationID', OLD.LocationID),
        JSON_OBJECT('Status', NEW.Status, 'AssignedTo', NEW.AssignedTo, 'LocationID', NEW.LocationID));
END//

CREATE TRIGGER trg_assets_after_delete
AFTER DELETE ON Assets
FOR EACH ROW
BEGIN
    INSERT INTO AuditLogs (EntityType, EntityID, Action, ChangedByUserID, OldValues)
    VALUES ('Assets', OLD.AssetID, 'DELETE', @current_user_id,
        JSON_OBJECT('AssetTag', OLD.AssetTag, 'Status', OLD.Status));
END//

CREATE TRIGGER trg_assignments_after_insert
AFTER INSERT ON AssetAssignments
FOR EACH ROW
BEGIN
    INSERT INTO AuditLogs (EntityType, EntityID, Action, ChangedByUserID, NewValues)
    VALUES ('AssetAssignments', NEW.AssignmentID, 'INSERT', @current_user_id,
        JSON_OBJECT('AssetID', NEW.AssetID, 'AssignedToUserID', NEW.AssignedToUserID));
END//

CREATE TRIGGER trg_assignments_after_update
AFTER UPDATE ON AssetAssignments
FOR EACH ROW
BEGIN
    INSERT INTO AuditLogs (EntityType, EntityID, Action, ChangedByUserID, OldValues, NewValues)
    VALUES ('AssetAssignments', NEW.AssignmentID, 'UPDATE', @current_user_id,
        JSON_OBJECT('ReturnedDate', OLD.ReturnedDate, 'ReturnCondition', OLD.ReturnCondition),
        JSON_OBJECT('ReturnedDate', NEW.ReturnedDate, 'ReturnCondition', NEW.ReturnCondition));
END//

CREATE TRIGGER trg_users_after_update
AFTER UPDATE ON Users
FOR EACH ROW
BEGIN
    INSERT INTO AuditLogs (EntityType, EntityID, Action, ChangedByUserID, OldValues, NewValues)
    VALUES ('Users', NEW.UserID, 'UPDATE', @current_user_id,
        JSON_OBJECT('Role', OLD.Role, 'Status', OLD.Status),
        JSON_OBJECT('Role', NEW.Role, 'Status', NEW.Status));
END//

DELIMITER ;

-- =========================================================
-- Backend integration note (for services/repositories layer):
-- At the start of any request that mutates data, run:
--     SET @current_user_id = <req.session.user.id>;
-- on the same DB connection before the INSERT/UPDATE/DELETE,
-- so triggers can attribute the change to a real user.
-- With a connection pool, do this as the first query inside
-- whichever service function performs the write.
-- =========================================================
