const pool = require('../config/db');

/**
 * Reference-data tables (Departments, Locations, Manufacturers, Vendors,
 * AssetCategories, AssetModels). None of these are audited or need
 * session-user context - they're just lookup tables, so plain pool
 * queries are fine here (unlike assetRepository/assignmentRepository).
 */

// ---- Departments ----
async function findAllDepartments() {
  const [rows] = await pool.query('SELECT * FROM Departments ORDER BY Name');
  return rows;
}
async function createDepartment(name) {
  const [result] = await pool.query('INSERT INTO Departments (Name) VALUES (?)', [name]);
  return { DepartmentID: result.insertId, Name: name };
}

// ---- Locations ----
async function findAllLocations() {
  const [rows] = await pool.query('SELECT * FROM Locations ORDER BY Name');
  return rows;
}
async function createLocation({ name, addressLine, city, country }) {
  const [result] = await pool.query(
    'INSERT INTO Locations (Name, AddressLine, City, Country) VALUES (?, ?, ?, ?)',
    [name, addressLine || null, city || null, country || null]
  );
  return { LocationID: result.insertId, Name: name, AddressLine: addressLine, City: city, Country: country };
}

// ---- Manufacturers ----
async function findAllManufacturers() {
  const [rows] = await pool.query('SELECT * FROM Manufacturers ORDER BY Name');
  return rows;
}
async function createManufacturer({ name, supportUrl }) {
  const [result] = await pool.query(
    'INSERT INTO Manufacturers (Name, SupportUrl) VALUES (?, ?)',
    [name, supportUrl || null]
  );
  return { ManufacturerID: result.insertId, Name: name, SupportUrl: supportUrl };
}

// ---- Vendors ----
async function findAllVendors() {
  const [rows] = await pool.query('SELECT * FROM Vendors ORDER BY Name');
  return rows;
}
async function createVendor({ name, contactEmail, contactPhone, address }) {
  const [result] = await pool.query(
    'INSERT INTO Vendors (Name, ContactEmail, ContactPhone, Address) VALUES (?, ?, ?, ?)',
    [name, contactEmail || null, contactPhone || null, address || null]
  );
  return { VendorID: result.insertId, Name: name, ContactEmail: contactEmail, ContactPhone: contactPhone, Address: address };
}

// ---- Asset Categories ----
async function findAllCategories() {
  const [rows] = await pool.query(
    `SELECT c.*, p.Name AS ParentCategoryName
     FROM AssetCategories c
     LEFT JOIN AssetCategories p ON c.ParentCategoryID = p.CategoryID
     ORDER BY c.Name`
  );
  return rows;
}
async function createCategory({ name, parentCategoryId }) {
  const [result] = await pool.query(
    'INSERT INTO AssetCategories (Name, ParentCategoryID) VALUES (?, ?)',
    [name, parentCategoryId || null]
  );
  return { CategoryID: result.insertId, Name: name, ParentCategoryID: parentCategoryId || null };
}

// ---- Asset Models ----
async function findAllModels() {
  const [rows] = await pool.query(
    `SELECT m.*, mf.Name AS ManufacturerName, c.Name AS CategoryName
     FROM AssetModels m
     JOIN Manufacturers mf ON m.ManufacturerID = mf.ManufacturerID
     JOIN AssetCategories c ON m.CategoryID = c.CategoryID
     ORDER BY mf.Name, m.ModelName`
  );
  return rows;
}
async function createModel({ manufacturerId, categoryId, modelName, modelNumber }) {
  const [result] = await pool.query(
    'INSERT INTO AssetModels (ManufacturerID, CategoryID, ModelName, ModelNumber) VALUES (?, ?, ?, ?)',
    [manufacturerId, categoryId, modelName, modelNumber || null]
  );
  return { ModelID: result.insertId, ManufacturerID: manufacturerId, CategoryID: categoryId, ModelName: modelName, ModelNumber: modelNumber };
}

module.exports = {
  findAllDepartments, createDepartment,
  findAllLocations, createLocation,
  findAllManufacturers, createManufacturer,
  findAllVendors, createVendor,
  findAllCategories, createCategory,
  findAllModels, createModel
};
