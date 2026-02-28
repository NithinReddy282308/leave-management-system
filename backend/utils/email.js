const nodemailer = require('nodemailer');

const createTransporter = () => {
  return nodemailer.createTransport({
    host: process.env.EMAIL_HOST,
    port: process.env.EMAIL_PORT,
    secure: false,
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
  });
};

const sendEmail = async ({ to, subject, html }) => {
  try {
    // Skip email if not configured
    if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS ||
        process.env.EMAIL_USER === 'your_email@gmail.com') {
      console.log(`📧 Email skipped (not configured): To: ${to}, Subject: ${subject}`);
      return { skipped: true };
    }

    const transporter = createTransporter();
    const info = await transporter.sendMail({
      from: `"Leave Management System" <${process.env.EMAIL_USER}>`,
      to,
      subject,
      html,
    });

    console.log(`📧 Email sent: ${info.messageId}`);
    return info;
  } catch (error) {
    console.error(`📧 Email error: ${error.message}`);
    // Don't throw - email failure shouldn't break the app
    return { error: error.message };
  }
};

const emailTemplates = {
  leaveCreated: (employeeName, leaveType, startDate, endDate, reason) => ({
    subject: `New Leave Request from ${employeeName}`,
    html: `
      <div style="font-family: 'Segoe UI', sans-serif; max-width: 600px; margin: 0 auto; background: #f8fafc; border-radius: 12px; overflow: hidden;">
        <div style="background: linear-gradient(135deg, #0f172a, #1e293b); padding: 32px; text-align: center;">
          <h1 style="color: #e2e8f0; margin: 0; font-size: 24px;">📋 New Leave Request</h1>
        </div>
        <div style="padding: 32px;">
          <p style="color: #334155; font-size: 16px; line-height: 1.6;">
            <strong>${employeeName}</strong> has submitted a new leave request that requires your attention.
          </p>
          <div style="background: white; border-radius: 8px; padding: 20px; margin: 20px 0; border-left: 4px solid #3b82f6;">
            <table style="width: 100%; border-collapse: collapse;">
              <tr><td style="padding: 8px 0; color: #64748b; width: 120px;">Type</td><td style="padding: 8px 0; color: #0f172a; font-weight: 600;">${leaveType}</td></tr>
              <tr><td style="padding: 8px 0; color: #64748b;">From</td><td style="padding: 8px 0; color: #0f172a; font-weight: 600;">${new Date(startDate).toLocaleDateString()}</td></tr>
              <tr><td style="padding: 8px 0; color: #64748b;">To</td><td style="padding: 8px 0; color: #0f172a; font-weight: 600;">${new Date(endDate).toLocaleDateString()}</td></tr>
              <tr><td style="padding: 8px 0; color: #64748b;">Reason</td><td style="padding: 8px 0; color: #0f172a;">${reason}</td></tr>
            </table>
          </div>
          <p style="color: #64748b; font-size: 14px;">Please log in to the Leave Management System to review this request.</p>
        </div>
      </div>
    `,
  }),

  leaveStatusUpdate: (employeeName, status, leaveType, comment) => ({
    subject: `Leave Request ${status} - ${leaveType}`,
    html: `
      <div style="font-family: 'Segoe UI', sans-serif; max-width: 600px; margin: 0 auto; background: #f8fafc; border-radius: 12px; overflow: hidden;">
        <div style="background: linear-gradient(135deg, ${status === 'APPROVED' ? '#059669, #10b981' : '#dc2626, #ef4444'}); padding: 32px; text-align: center;">
          <h1 style="color: white; margin: 0; font-size: 24px;">${status === 'APPROVED' ? '✅' : '❌'} Leave ${status}</h1>
        </div>
        <div style="padding: 32px;">
          <p style="color: #334155; font-size: 16px; line-height: 1.6;">
            Hi <strong>${employeeName}</strong>,
          </p>
          <p style="color: #334155; font-size: 16px; line-height: 1.6;">
            Your <strong>${leaveType}</strong> leave request has been <strong style="color: ${status === 'APPROVED' ? '#059669' : '#dc2626'}">${status}</strong>.
          </p>
          ${comment ? `
          <div style="background: white; border-radius: 8px; padding: 20px; margin: 20px 0; border-left: 4px solid ${status === 'APPROVED' ? '#10b981' : '#ef4444'};">
            <p style="color: #64748b; margin: 0 0 8px 0; font-size: 14px;">Comment:</p>
            <p style="color: #0f172a; margin: 0;">${comment}</p>
          </div>` : ''}
          <p style="color: #64748b; font-size: 14px;">Log in to the Leave Management System for more details.</p>
        </div>
      </div>
    `,
  }),

  stageAdvanced: (approverName, leaveType, employeeName, nextStage) => ({
    subject: `Leave Request Forwarded - Action Required`,
    html: `
      <div style="font-family: 'Segoe UI', sans-serif; max-width: 600px; margin: 0 auto; background: #f8fafc; border-radius: 12px; overflow: hidden;">
        <div style="background: linear-gradient(135deg, #7c3aed, #8b5cf6); padding: 32px; text-align: center;">
          <h1 style="color: white; margin: 0; font-size: 24px;">🔄 Approval Required</h1>
        </div>
        <div style="padding: 32px;">
          <p style="color: #334155; font-size: 16px; line-height: 1.6;">
            <strong>${employeeName}</strong>'s <strong>${leaveType}</strong> leave request has been approved at the previous stage and now requires your review.
          </p>
          <p style="color: #64748b; font-size: 14px;">Please log in to review and take action.</p>
        </div>
      </div>
    `,
  }),
};

module.exports = { sendEmail, emailTemplates };
