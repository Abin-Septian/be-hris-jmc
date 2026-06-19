'use strict';

const express = require('express');
const DashboardService = require('../services/dashboard.service');
const { authenticate } = require('../middlewares/auth.middleware');
const { requirePermission } = require('../middlewares/permission.middleware');
const { asyncHandler, ok } = require('../utils/http');

const router = express.Router();

router.use(authenticate);
router.get(
  '/',
  requirePermission('dashboard', 'read'),
  asyncHandler(async (req, res) => {
    ok(res, await DashboardService.build(req.user), 'Dashboard');
  })
);

module.exports = router;
