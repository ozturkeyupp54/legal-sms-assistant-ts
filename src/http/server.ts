import express from "express";
import { twilioSmsWebhook } from "./twilioWebhook";

export function createServer() {
  const app = express();

  app.use(express.urlencoded({ extended: false }));
  app.use(express.json());

  app.get("/health", (_req, res) => {
    res.json({ ok: true, service: "legal-sms-bot" });
  });

  app.post("/webhooks/twilio/sms", twilioSmsWebhook);

  return app;
}