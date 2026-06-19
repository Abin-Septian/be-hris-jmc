'use strict';

const express = require('express');
const MasterDataController = require('../controllers/masterData.controller');
const { authenticate } = require('../middlewares/auth.middleware');

const router = express.Router();

// Reference lookups used to populate form controls. Auth required.
router.use(authenticate);

router.get('/departments', MasterDataController.departments);
router.get('/positions', MasterDataController.positions);
router.get('/roles', MasterDataController.roles);
router.get('/districts', MasterDataController.districts);
router.get('/employees', MasterDataController.employees);

module.exports = router;
