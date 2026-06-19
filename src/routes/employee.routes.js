'use strict';

const express = require('express');
const EmployeeController = require('../controllers/employee.controller');
const { authenticate } = require('../middlewares/auth.middleware');
const { requirePermission } = require('../middlewares/permission.middleware');
const { audit } = require('../middlewares/audit.middleware');
const { uploadPhoto } = require('../middlewares/upload.middleware');

const router = express.Router();
const M = 'employee';

router.use(authenticate);

// Exports (read permission)
router.get('/export/excel', requirePermission(M, 'read'), EmployeeController.exportListExcel);
router.get('/export/pdf', requirePermission(M, 'read'), EmployeeController.exportListPdf);
router.get('/:id/export/pdf', requirePermission(M, 'read'), EmployeeController.exportDetailPdf);

router.get('/', requirePermission(M, 'read'), audit(M, 'read'), EmployeeController.list);
router.get('/nip/:nip', requirePermission(M, 'read'), EmployeeController.detailByNip);
router.get('/:id', requirePermission(M, 'read'), EmployeeController.detail);

router.post('/', requirePermission(M, 'create'), uploadPhoto, audit(M, 'create'), EmployeeController.create);
router.put('/:id', requirePermission(M, 'update'), uploadPhoto, audit(M, 'update'), EmployeeController.update);
router.patch('/status', requirePermission(M, 'update'), audit(M, 'update'), EmployeeController.setStatus);
router.delete('/:id', requirePermission(M, 'delete'), audit(M, 'delete'), EmployeeController.remove);

module.exports = router;
