import dotenv from "dotenv";

dotenv.config();

export const env = {
  port: process.env.PORT || "3000",
  nodeEnv: process.env.NODE_ENV || "development",

  openaiApiKey: process.env.OPENAI_API_KEY || "",
  openaiTextModel: process.env.OPENAI_TEXT_MODEL || "gpt-4o-mini",

  twilioAccountSid: process.env.TWILIO_ACCOUNT_SID || "",
  twilioAuthToken: process.env.TWILIO_AUTH_TOKEN || "",
  twilioMessagingServiceSid: process.env.TWILIO_MESSAGING_SERVICE_SID || "",
  twilioFromNumber: process.env.TWILIO_FROM_NUMBER || "",
  useTwilioSms: process.env.USE_TWILIO_SMS === "1",
  twilioTestOverrideTo: process.env.TWILIO_TEST_OVERRIDE_TO || "",
};