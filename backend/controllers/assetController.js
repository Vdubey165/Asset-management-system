const assetService = require('../services/assetService');

async function getAssets(req, res, next) {
  try {
    const { status, categoryId, assignedTo, page, pageSize } = req.query;
    const result = await assetService.listAssets({ status, categoryId, assignedTo, page, pageSize });

    // Paginated calls get back { rows, total, page, pageSize } from the
    // repository; unpaginated calls (no ?page in the query string) still
    // get back a plain array, so both response shapes are supported here.
    if (Array.isArray(result)) {
      return res.status(200).json({ success: true, data: result });
    }
    return res.status(200).json({
      success: true,
      data: result.rows,
      pagination: { total: result.total, page: result.page, pageSize: result.pageSize }
    });
  } catch (err) {
    next(err);
  }
}

async function getMyAssets(req, res, next) {
  try {
    const assets = await assetService.listMyAssets(req.session.user.id);
    return res.status(200).json({ success: true, data: assets });
  } catch (err) {
    next(err);
  }
}

async function getAssetById(req, res, next) {
  try {
    const asset = await assetService.getAssetById(req.params.id);
    return res.status(200).json({ success: true, data: asset });
  } catch (err) {
    next(err);
  }
}

async function createAsset(req, res, next) {
  try {
    const asset = await assetService.createAsset(req.body, req.session.user.id);
    return res.status(201).json({ success: true, message: 'Asset created.', data: asset });
  } catch (err) {
    next(err);
  }
}

async function updateAsset(req, res, next) {
  try {
    const asset = await assetService.updateAsset(req.params.id, req.body, req.session.user.id);
    return res.status(200).json({ success: true, message: 'Asset updated.', data: asset });
  } catch (err) {
    next(err);
  }
}

async function deleteAsset(req, res, next) {
  try {
    await assetService.deleteAsset(req.params.id, req.session.user.id);
    return res.status(200).json({ success: true, message: 'Asset marked as disposed.' });
  } catch (err) {
    next(err);
  }
}

module.exports = { getAssets, getMyAssets, getAssetById, createAsset, updateAsset, deleteAsset };
