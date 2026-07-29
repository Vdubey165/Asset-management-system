const catalogRepository = require('../repositories/catalogRepository');
const AppError = require('../utils/AppError');

function requireField(value, fieldName) {
  if (!value || (typeof value === 'string' && !value.trim())) {
    throw new AppError(`${fieldName} is required.`, 400);
  }
}

// ---- Departments ----
async function listDepartments() {
  return catalogRepository.findAllDepartments();
}
async function addDepartment({ name }) {
  requireField(name, 'Department name');
  return catalogRepository.createDepartment(name.trim());
}

// ---- Locations ----
async function listLocations() {
  return catalogRepository.findAllLocations();
}
async function addLocation(data) {
  requireField(data.name, 'Location name');
  return catalogRepository.createLocation(data);
}

// ---- Manufacturers ----
async function listManufacturers() {
  return catalogRepository.findAllManufacturers();
}
async function addManufacturer(data) {
  requireField(data.name, 'Manufacturer name');
  return catalogRepository.createManufacturer(data);
}

// ---- Vendors ----
async function listVendors() {
  return catalogRepository.findAllVendors();
}
async function addVendor(data) {
  requireField(data.name, 'Vendor name');
  return catalogRepository.createVendor(data);
}

// ---- Categories ----
async function listCategories() {
  return catalogRepository.findAllCategories();
}
async function addCategory(data) {
  requireField(data.name, 'Category name');
  return catalogRepository.createCategory(data);
}

// ---- Models ----
async function listModels() {
  return catalogRepository.findAllModels();
}
async function addModel(data) {
  requireField(data.manufacturerId, 'Manufacturer');
  requireField(data.categoryId, 'Category');
  requireField(data.modelName, 'Model name');
  return catalogRepository.createModel(data);
}

module.exports = {
  listDepartments, addDepartment,
  listLocations, addLocation,
  listManufacturers, addManufacturer,
  listVendors, addVendor,
  listCategories, addCategory,
  listModels, addModel
};
