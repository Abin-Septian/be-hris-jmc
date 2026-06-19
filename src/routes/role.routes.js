'use strict';

const express = require('express');
const RoleController = require('../controllers/role.controller');
const { authenticate } = require('../middlewares/auth.middleware');
const { requirePermission } = require('../middlewares/permission.middleware');
const { audit } = require('../middlewares/audit.middleware');

const router = express.Router();

router.use(authenticate);

// Kelola Role is read-only per the brief (Superadmin: R).
router.get('/', requirePermission('role', 'read'), audit('role', 'read'), RoleController.list);
router.get('/:id', requirePermission('role', 'read'), audit('role', 'read'), RoleController.detail);

module.exports = router;
