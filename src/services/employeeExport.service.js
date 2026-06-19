'use strict';

const PDFDocument = require('pdfkit');
const ExcelJS = require('exceljs');
const { tenureFromMonths, EMPLOYMENT_LABELS } = require('../utils/dateHelpers');

/** Stream a single-employee detail PDF to the response. */
function employeeDetailPdf(emp, res) {
  const doc = new PDFDocument({ margin: 40, size: 'A4' });
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="pegawai-${emp.nip}.pdf"`);
  doc.pipe(res);

  doc.fontSize(18).text('Detail Pegawai', { align: 'center' });
  doc.moveDown();

  const rows = [
    ['NIP', emp.nip],
    ['Nama', emp.name],
    ['Email', emp.email],
    ['No. HP', emp.phone],
    ['Jabatan', emp.position_name],
    ['Departemen', emp.department_name],
    ['Status Kontrak', EMPLOYMENT_LABELS[emp.employment_type] || emp.employment_type],
    ['Tempat, Tgl Lahir', `${emp.birth_place || '-'}, ${emp.birth_date || '-'}`],
    ['Usia', emp.age != null ? `${emp.age} tahun` : '-'],
    ['Status Kawin', emp.marital_status === 'kawin' ? 'Kawin' : 'Tidak Kawin'],
    ['Jumlah Anak', emp.children_count],
    ['Alamat', `${emp.full_address || ''} ${emp.district_name || ''}, ${emp.regency_name || ''}, ${emp.province_name || ''}`],
    ['Jarak ke Kantor', `${emp.distance_km} km`],
    ['Tanggal Masuk', emp.joined_at],
    ['Status', emp.status === 'active' ? 'Aktif' : 'Nonaktif'],
  ];

  doc.fontSize(11);
  rows.forEach(([label, value]) => {
    doc.font('Helvetica-Bold').text(`${label}: `, { continued: true });
    doc.font('Helvetica').text(String(value ?? '-'));
  });

  if (Array.isArray(emp.educations) && emp.educations.length) {
    doc.moveDown().font('Helvetica-Bold').text('Riwayat Pendidikan:');
    doc.font('Helvetica');
    emp.educations.forEach((e) => {
      doc.text(`- ${e.education_level} - ${e.school_name} (${e.graduation_year || '-'})`);
    });
  }

  doc.end();
}

/** Stream a list-of-employees Excel workbook to the response. */
async function employeeListExcel(rows, res) {
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet('Daftar Pegawai');
  ws.columns = [
    { header: 'No', key: 'no', width: 6 },
    { header: 'NIP', key: 'nip', width: 16 },
    { header: 'Nama', key: 'name', width: 28 },
    { header: 'Jabatan', key: 'position_name', width: 20 },
    { header: 'Tanggal Masuk', key: 'joined_at', width: 16 },
    { header: 'Masa Kerja', key: 'masa_kerja', width: 18 },
    { header: 'Status Kontrak', key: 'employment_label', width: 16 },
    { header: 'Status', key: 'status', width: 12 },
  ];
  ws.getRow(1).font = { bold: true };
  rows.forEach((r, i) => {
    ws.addRow({
      no: i + 1,
      nip: r.nip,
      name: r.name,
      position_name: r.position_name,
      joined_at: r.joined_at,
      masa_kerja: r.masa_kerja || tenureFromMonths(r.tenure_months),
      employment_label: r.employment_label || EMPLOYMENT_LABELS[r.employment_type],
      status: r.status === 'active' ? 'Aktif' : 'Nonaktif',
    });
  });

  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', 'attachment; filename="daftar-pegawai.xlsx"');
  await wb.xlsx.write(res);
  res.end();
}

/** Stream a list-of-employees PDF to the response. */
function employeeListPdf(rows, res) {
  const doc = new PDFDocument({ margin: 30, size: 'A4', layout: 'landscape' });
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', 'attachment; filename="daftar-pegawai.pdf"');
  doc.pipe(res);

  doc.fontSize(16).text('Daftar Pegawai', { align: 'center' });
  doc.moveDown();

  const headers = ['No', 'NIP', 'Nama', 'Jabatan', 'Tgl Masuk', 'Masa Kerja', 'Status'];
  const colX = [30, 70, 150, 320, 450, 540, 660];
  doc.fontSize(10).font('Helvetica-Bold');
  headers.forEach((h, i) => doc.text(h, colX[i], doc.y, { continued: i < headers.length - 1 }));
  doc.moveDown(0.5).font('Helvetica');

  rows.forEach((r, i) => {
    const y = doc.y;
    doc.text(String(i + 1), colX[0], y);
    doc.text(r.nip || '', colX[1], y);
    doc.text(r.name || '', colX[2], y, { width: 160 });
    doc.text(r.position_name || '', colX[3], y, { width: 120 });
    doc.text(String(r.joined_at || ''), colX[4], y);
    doc.text(r.masa_kerja || tenureFromMonths(r.tenure_months), colX[5], y, { width: 110 });
    doc.text(r.status === 'active' ? 'Aktif' : 'Nonaktif', colX[6], y);
    doc.moveDown(0.5);
  });

  doc.end();
}

module.exports = { employeeDetailPdf, employeeListExcel, employeeListPdf };
