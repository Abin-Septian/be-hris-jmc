'use strict';

const express = require('express');
const TransportController = require('../controllers/transport.controller');
const { authenticate } = require('../middlewares/auth.middleware');
const { requirePermission } = require('../middlewares/permission.middleware');
const { audit } = require('../middlewares/audit.middleware');

const router = express.Router();
const SET = 'transport_setting';
const ALW = 'transport_allowance';

router.use(authenticate);

/**
 * @openapi
 * /transport/settings:
 *   get:
 *     tags: [Transport - Setting]
 *     summary: Daftar setting tunjangan transport
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: Daftar setting }
 *   post:
 *     tags: [Transport - Setting]
 *     summary: Tambah setting tunjangan transport (Admin HRD)
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: { $ref: '#/components/schemas/TransportSettingInput' }
 *     responses:
 *       201: { description: Setting dibuat }
 */
router.get('/settings', requirePermission(SET, 'read'), TransportController.listSettings);
router.post('/settings', requirePermission(SET, 'create'), audit(SET, 'create'), TransportController.createSetting);

/**
 * @openapi
 * /transport/settings/{id}:
 *   put:
 *     tags: [Transport - Setting]
 *     summary: Ubah setting tunjangan transport
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: integer } }
 *     requestBody:
 *       content:
 *         application/json:
 *           schema: { $ref: '#/components/schemas/TransportSettingInput' }
 *     responses:
 *       200: { description: Setting diperbarui }
 *   delete:
 *     tags: [Transport - Setting]
 *     summary: Hapus setting tunjangan transport
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: integer } }
 *     responses:
 *       200: { description: Setting dihapus }
 */
router.put('/settings/:id', requirePermission(SET, 'update'), audit(SET, 'update'), TransportController.updateSetting);
router.delete('/settings/:id', requirePermission(SET, 'delete'), audit(SET, 'delete'), TransportController.deleteSetting);

/**
 * @openapi
 * /transport/periods:
 *   get:
 *     tags: [Transport - Tunjangan]
 *     summary: Daftar bulan berjalan beserta total penerima & tunjangan
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: query, name: year, schema: { type: integer }, description: Filter tahun }
 *     responses:
 *       200: { description: Daftar periode }
 */
router.get('/periods', requirePermission(ALW, 'read'), audit(ALW, 'read'), TransportController.listPeriods);

/**
 * @openapi
 * /transport/periods/{year}/{month}:
 *   get:
 *     tags: [Transport - Tunjangan]
 *     summary: Detail penerima tunjangan pada satu periode
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: path, name: year, required: true, schema: { type: integer } }
 *       - { in: path, name: month, required: true, schema: { type: integer } }
 *     responses:
 *       200: { description: Detail tunjangan periode }
 */
router.get('/periods/:year/:month', requirePermission(ALW, 'read'), TransportController.periodDetail);

/**
 * @openapi
 * /transport/periods/{year}/{month}/calculate:
 *   post:
 *     tags: [Transport - Tunjangan]
 *     summary: Hitung tunjangan transport seluruh pegawai berhak pada periode
 *     description: >
 *       Rumus = base_fare x km (dibulatkan) x jumlah hari masuk kerja.
 *       Syarat: pegawai tetap (PKWTT), hari kerja >= 19, jarak > 5km (maks 25km).
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: path, name: year, required: true, schema: { type: integer } }
 *       - { in: path, name: month, required: true, schema: { type: integer } }
 *     responses:
 *       200: { description: Hasil perhitungan }
 */
router.post('/periods/:year/:month/calculate', requirePermission(ALW, 'read'), audit(ALW, 'update'), TransportController.calculate);

module.exports = router;
