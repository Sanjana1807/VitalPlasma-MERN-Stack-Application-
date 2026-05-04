const sendSMS = async ({ to, message }) => {
  try {
    if (process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN && process.env.TWILIO_PHONE) {
      // TODO: integrate Twilio SDK here
      console.log("[SMS] Would send to", to, ":", message);
      return { sent: true };
    }
    console.log("[SMS Mock]", { to, message });
    return { mocked: true };
  } catch (error) {
    console.error("[SMS Error]", error.message);
    return { sent: false, error: error.message };
  }
};

module.exports = { sendSMS };
