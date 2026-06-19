'use strict';

const path = require('path');
const swaggerJsdoc = require('swagger-jsdoc');

const spec = swaggerJsdoc({
  definition: {
    openapi: '3.0.3',
    info: {
      title: 'JMC HRIS API - Modul Perhitungan Tunjangan Transport',
      version: '1.0.0',
      description:
        'Dokumentasi API modul perhitungan tunjangan transport (setting tarif, ' +
        'daftar periode, detail, dan perhitungan). Autentikasi memakai JWT Bearer token.',
    },
    servers: [{ url: '/api' }],
    components: {
      securitySchemes: {
        bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
      },
      schemas: {
        TransportSettingInput: {
          type: 'object',
          required: ['base_fare', 'effective_start'],
          properties: {
            base_fare: { type: 'number', example: 5000, description: 'Tarif per km (Rupiah)' },
            effective_start: { type: 'string', format: 'date', example: '2026-01-01' },
            min_km: { type: 'number', example: 5 },
            max_km: { type: 'number', example: 25 },
            is_active: { type: 'boolean', example: true },
          },
        },
        TransportDetail: {
          type: 'object',
          properties: {
            employee_name: { type: 'string' },
            nip: { type: 'string' },
            original_km: { type: 'number' },
            rounded_km: { type: 'integer' },
            attendance_days: { type: 'integer' },
            nominal: { type: 'number' },
            eligibility_status: { type: 'string', enum: ['eligible', 'not_eligible'] },
          },
        },
      },
    },
  },
  apis: [path.join(__dirname, '../routes/transport.routes.js')],
});

module.exports = spec;
