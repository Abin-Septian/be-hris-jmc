'use strict';

const express = require('express');

const router = express.Router();

router.get('/health', (_req, res) => res.json({ success: true, message: 'OK', uptime: process.uptime() }));

router.use('/auth', require('./auth.routes'));
router.use('/dashboard', require('./dashboard.routes'));
router.use('/roles', require('./role.routes'));
router.use('/users', require('./user.routes'));
router.use('/master', require('./masterData.routes'));
router.use('/employees', require('./employee.routes'));
router.use('/attendances', require('./attendance.routes'));
router.use('/transport', require('./transport.routes'));
router.use('/logs', require('./log.routes'));

module.exports = router;
