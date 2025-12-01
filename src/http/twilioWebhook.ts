import { Request, Response } from "express";
import { generateSalesReply } from "../llm/salesAgent";
import {
  findOrCreateCustomerByPhone,
  findOrCreateOpenConversation,
  saveMessage,
  getConversationHistoryString,
} from "../db/chatStorage";
import { getLegalDocsSummaryForQuery } from "../db/legalDocs";

export async function twilioSmsWebhook(req: Request, res: Response) {
  const from = req.body.From as string | undefined;
  const body = req.body.Body as string | undefined;

  if (!from || !body) {
    console.warn("Twilio webhook missing From or Body", { from, body });
    return res.status(400).send("Bad Request");
  }

  console.log("Incoming SMS:", { from, body });

  try {
    // 1) Müşteriyi bul / oluştur
    const customer = await findOrCreateCustomerByPhone(from);

    // 2) Açık konuşmayı bul / oluştur
    const conversation = await findOrCreateOpenConversation(customer.id);

    // 3) Kullanıcı mesajını DB'ye yaz
    await saveMessage(conversation.id, "user", body);

    // 4) Son N mesajdan history string üret
    const historyStr = await getConversationHistoryString(conversation.id, 10);

    // 4.5) Kullanıcının mesajına göre legal knowledge base özetini al
    const docsSummary = await getLegalDocsSummaryForQuery(body, 3);

    // 5) LLM'den cevap al
    const replyText = await generateSalesReply({
    userMessage: body,
    history: historyStr,
    docsSummary,
    });

    // 6) Bot cevabını da DB'ye yaz
    await saveMessage(conversation.id, "assistant", replyText);

    // 7) Twilio'ya TwiML ile yanıt ver
    const twiml = `
      <Response>
        <Message>${replyText}</Message>
      </Response>
    `.trim();

    res.type("text/xml").send(twiml);
  } catch (err) {
    console.error("Error while handling Twilio SMS:", err);

    const fallback = `
      <Response>
        <Message>Sorry, the legal assistant is temporarily unavailable. Please try again in a few minutes.</Message>
      </Response>
    `.trim();

    res.type("text/xml").send(fallback);
  }
}