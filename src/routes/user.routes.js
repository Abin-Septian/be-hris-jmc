'use strict';

const express = require('express');
const UserController = require('../controllers/user.controller');
const validate = require('../middlewares/validate.middleware');
const userValidator = require('../validators/user.validator');
const { authenticate } = require('../middlewares/auth.middleware');
const { requirePermission } = require('../middlewares/permission.middleware');
const { audit } = require('../middlewares/audit.middleware');

const router = express.Router();
const M = 'user';

router.use(authenticate);

router.get('/check-username', requirePermission(M, 'read'), UserController.checkUsername);
router.get('/suggest-password', requirePermission(M, 'create'), UserController.suggestPassword);

router.get('/', requirePermission(M, 'read'), audit(M, 'read'), UserController.list);
router.get('/:id', requirePermission(M, 'read'), UserController.detail);

router.post('/', requirePermission(M, 'create'), userValidator.create, validate, audit(M, 'create'), UserController.create);
router.put('/:id', requirePermission(M, 'update'), userValidator.update, validate, audit(M, 'update'), UserController.update);
router.patch('/:id/status', requirePermission(M, 'update'), audit(M, 'update'), UserController.setStatus);
router.delete('/:id', requirePermission(M, 'delete'), audit(M, 'delete'), UserController.remove);

module.exports = router;
