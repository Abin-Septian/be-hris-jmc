'use strict';

const EmployeeModel = require('../models/employee.model');
const { EMPLOYMENT_LABELS } = require('../utils/dateHelpers');

const DashboardService = {
  /** Role-aware dashboard payload. Manager HRD gets the full widget set. */
  async build(user) {
    const greeting = `Selamat Datang ${user.name} - ${user.role_name}`;

    if (user.role_code !== 'manager_hrd') {
      return { role: user.role_code, greeting, widgets: null };
    }

    const { totals, latest } = await EmployeeModel.dashboardStats();
    return {
      role: user.role_code,
      greeting,
      widgets: {
        totalPegawai: Number(totals.total || 0),
        totalKontrak: Number(totals.kontrak || 0),
        totalTetap: Number(totals.tetap || 0),
        totalMagang: Number(totals.magang || 0),
        statusChart: {
          labels: ['PKWT', 'PKWTT', 'Magang'],
          series: [Number(totals.kontrak || 0), Number(totals.tetap || 0), Number(totals.magang || 0)],
        },
        genderChart: {
          labels: ['Laki-laki', 'Perempuan'],
          series: [Number(totals.pria || 0), Number(totals.wanita || 0)],
        },
        latestEmployees: latest.map((e) => ({
          id: e.id, nip: e.nip, name: e.name, joined_at: e.joined_at,
          photo_path: e.photo_path,
          employment_label: EMPLOYMENT_LABELS[e.employment_type] || e.employment_type,
        })),
      },
    };
  },
};

module.exports = DashboardService;
