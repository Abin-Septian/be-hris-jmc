'use strict';

const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const multer = require('multer');
const env = require('../config/env');
const ApiError = require('../utils/ApiError');

function makeStorage(subdir) {
  const dir = path.join(process.cwd(), env.uploadDir, subdir);
  fs.mkdirSync(dir, { recursive: true });
  return multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, dir),
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase();
      cb(null, `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`);
    },
  });
}

const imageFilter = (_req, file, cb) => {
  const allowed = ['image/png', 'image/jpeg', 'image/jpg'];
  if (allowed.includes(file.mimetype)) return cb(null, true);
  cb(ApiError.badRequest('Foto hanya boleh format PNG/JPEG/JPG'));
};

const excelFilter = (_req, file, cb) => {
  const allowed = [
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'application/vnd.ms-excel',
  ];
  if (allowed.includes(file.mimetype)) return cb(null, true);
  cb(ApiError.badRequest('File harus berformat Excel (.xlsx)'));
};

const uploadPhoto = multer({
  storage: makeStorage('photos'),
  fileFilter: imageFilter,
  limits: { fileSize: 2 * 1024 * 1024 },
}).single('photo');

const uploadExcel = multer({
  storage: makeStorage('imports'),
  fileFilter: excelFilter,
  limits: { fileSize: 5 * 1024 * 1024 },
}).single('file');

module.exports = { uploadPhoto, uploadExcel };
