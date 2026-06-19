'use strict';

const express = require('express');
const LogController = require('../controllers/log.controller');
const { authenticate } = require('../middlewares/auth.middleware');
const { requirePermission } = require('../middlewares/permission.middleware');

const router = express.Router();

router.use(authenticate);
router.get('/', requirePermission('log', 'read'), LogController.list);

module.exports = router;
