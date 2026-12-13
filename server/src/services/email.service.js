/**
 * Email Delivery Service (Nodemailer SMTP)
 * Sends transactional emails (e.g. Password Reset OTP) using environment variables:
 *   SMTP_HOST (default: smtp.gmail.com)
 *   SMTP_PORT (default: 465)
 *   SMTP_USER (required: sender email / Gmail address)
 *   SMTP_PASS (required: SMTP password / Gmail App Password)
 *   SMTP_FROM (optional: display name & address)
 */

const nodemailer = require('nodemailer');

function getTransporter() {
  const user = (process.env.SMTP_USER || '').trim();
  const pass = (process.env.SMTP_PASS || '').trim();

  if (!user || !pass) {
    const err = new Error(
      'Email service is not configured on the server yet. Please set SMTP_USER and SMTP_PASS (e.g., Gmail App Password) in your Render / server environment variables.'
    );
    err.status = 503;
    throw err;
  }

  const host = (process.env.SMTP_HOST || 'smtp.gmail.com').trim();
  const port = parseInt(process.env.SMTP_PORT || '465', 10);
  const secure = process.env.SMTP_SECURE !== undefined
    ? String(process.env.SMTP_SECURE).toLowerCase() === 'true'
    : port === 465;

  return nodemailer.createTransport({
    host,
    port,
    secure,
    auth: { user, pass }
  });
}

async function sendPasswordResetOtp(toEmail, recipientName, otp) {
  const transporter = getTransporter();
  const from = process.env.SMTP_FROM || `"WorkSphere — SDMCET ISE" <${process.env.SMTP_USER}>`;

  const html = `
    <div style="font-family: Arial, Helvetica, sans-serif; max-width: 520px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden;">
      <div style="background: #1B4332; color: #ffffff; padding: 20px 24px;">
        <h2 style="margin: 0; font-size: 20px;">WorkSphere Password Reset</h2>
        <p style="margin: 4px 0 0; font-size: 12px; opacity: 0.85;">Dept. of Information Science &amp; Engineering, SDMCET</p>
      </div>
      <div style="padding: 24px; color: #1e293b; line-height: 1.6;">
        <p style="margin-top: 0;">Hello <strong>${recipientName || 'User'}</strong>,</p>
        <p>Use the One-Time Password (OTP) below to reset your WorkSphere account password:</p>
        <div style="text-align: center; margin: 22px 0;">
          <span style="display: inline-block; font-size: 30px; font-weight: 800; letter-spacing: 8px; padding: 14px 26px; background: #f1f5f9; border: 2px dashed #1B4332; border-radius: 10px; color: #1B4332;">
            ${otp}
          </span>
        </div>
        <p style="font-size: 13px; color: #475569;">
          This OTP is valid for <strong>10 minutes</strong>. Do not share this code with anyone.
          If you did not request a password reset, you can safely ignore this email.
        </p>
      </div>
    </div>
  `;

  await transporter.sendMail({
    from,
    to: toEmail,
    subject: `${otp} is your WorkSphere Password Reset OTP`,
    text: `Hello ${recipientName || 'User'},\n\nYour WorkSphere Password Reset OTP is: ${otp}\n\nThis OTP is valid for 10 minutes. Do not share it with anyone.\n\n— WorkSphere, Dept. of ISE, SDMCET`,
    html
  });
}

module.exports = {
  sendPasswordResetOtp
};
