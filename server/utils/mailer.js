const nodemailer = require("nodemailer");

const hasSmtpConfig = Boolean(
  process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS
);

const transporter = hasSmtpConfig
  ? nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT || 587),
      secure: false,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS
      },
      connectionTimeout: 5000,
      greetingTimeout: 5000,
      socketTimeout: 5000
    })
  : null;

const sendEmail = async ({ to, subject, text }) => {
  if (!transporter) {
    console.log("[Mail Mock]", { to, subject });
    return { mocked: true };
  }
  try {
    const info = await transporter.sendMail({
      from: process.env.SMTP_FROM || process.env.SMTP_USER,
      to,
      subject,
      text
    });
    return { sent: true, messageId: info.messageId };
  } catch (error) {
    console.error("[Mail Error]", error.message);
    return { sent: false, error: error.message };
  }
};

module.exports = { sendEmail };
