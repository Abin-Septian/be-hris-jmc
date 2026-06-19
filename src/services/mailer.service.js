'use strict';

const nodemailer = require('nodemailer');
const env = require('../config/env');

let transporter = null;

function getTransporter() {
  if (transporter) return transporter;
  if (env.mail.host) {
    transporter = nodemailer.createTransport({
      host: env.mail.host,
      port: env.mail.port,
      secure: env.mail.secure,
      auth: env.mail.user ? { user: env.mail.user, pass: env.mail.password } : undefined,
    });
  } else {
    // Dev fallback: log the message instead of sending.
    transporter = {
      sendMail: async (msg) => {
        // eslint-disable-next-line no-console
        console.log('\n========== [DEV MAIL] ==========');
        console.log(`To:      ${msg.to}`);
        console.log(`Subject: ${msg.subject}`);
        console.log(`Body:    ${msg.text}`);
        console.log('================================\n');
        return { messageId: 'dev-console' };
      },
    };
  }
  return transporter;
}

async function sendOtpEmail(to, otp, ttlSeconds) {
  const minutes = Math.round(ttlSeconds / 60);
  return getTransporter().sendMail({
    from: env.mail.from,
    to,
    subject: 'Kode OTP Login JMC HRIS',
    text: `Kode OTP Anda adalah ${otp}. Berlaku selama ${minutes} menit. Jangan bagikan kode ini kepada siapa pun.`,
  });
}

module.exports = { sendOtpEmail };
