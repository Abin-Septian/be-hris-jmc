'use strict';

const express = require('express');
const AttendanceController = require('../controllers/attendance.controller');
const { authenticate } = require('../middlewares/auth.middleware');
const { requirePermission } = require('../middlewares/permission.middleware');
const { audit } = require('../middlewares/audit.middleware');
const { uploadExcel } = require('../middlewares/upload.middleware');

const router = express.Router();
const M = 'attendance';

router.use(authenticate);

router.get('/template', requirePermission(M, 'read'), AttendanceController.template);
router.get('/imports/:id', requirePermission(M, 'read'), AttendanceController.importStatus);
router.get('/', requirePermission(M, 'read'), audit(M, 'read'), AttendanceController.recap);
router.get('/:employeeId', requirePermission(M, 'read'), AttendanceController.detail);

router.post('/import', requirePermission(M, 'create'), uploadExcel, audit(M, 'create'), AttendanceController.import);

module.exports = router;
