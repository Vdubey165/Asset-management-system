const catalogService = require('../services/catalogService');

// Small helper so every one of these endpoints doesn't repeat the same
// try/catch boilerplate - list() and add() just need a service function.
function listHandler(serviceFn) {
  return async (req, res, next) => {
    try {
      const data = await serviceFn();
      return res.status(200).json({ success: true, data });
    } catch (err) {
      next(err);
    }
  };
}

function addHandler(serviceFn) {
  return async (req, res, next) => {
    try {
      const data = await serviceFn(req.body);
      return res.status(201).json({ success: true, message: 'Created successfully.', data });
    } catch (err) {
      next(err);
    }
  };
}

module.exports = {
  getDepartments: listHandler(catalogService.listDepartments),
  createDepartment: addHandler(catalogService.addDepartment),

  getLocations: listHandler(catalogService.listLocations),
  createLocation: addHandler(catalogService.addLocation),

  getManufacturers: listHandler(catalogService.listManufacturers),
  createManufacturer: addHandler(catalogService.addManufacturer),

  getVendors: listHandler(catalogService.listVendors),
  createVendor: addHandler(catalogService.addVendor),

  getCategories: listHandler(catalogService.listCategories),
  createCategory: addHandler(catalogService.addCategory),

  getModels: listHandler(catalogService.listModels),
  createModel: addHandler(catalogService.addModel)
};
