import { ChatOpenAI } from "@langchain/openai";
import { ChatPromptTemplate } from "@langchain/core/prompts";
import { env } from "../config/env";

/**
 * Tek bir LLM instance'ı:
 * - Model adı .env'den geliyor (OPENAI_TEXT_MODEL)
 * - API key .env'den geliyor (OPENAI_API_KEY)
 */
const chatModel = new ChatOpenAI({
  apiKey: env.openaiApiKey,
  modelName: env.openaiTextModel,
  temperature: 0.3, // satışta istikrarlı ve tutarlı olsun, çok yaratıcı olmasın
});

/**
 * Bu botun karakteri ve kuralları:
 * US legal services için satış asistanı gibi davranacak.
 */
const SYSTEM_PROMPT = `
You are a concise, professional sales assistant for a US legal-services business.

Rules:
- You are NOT a lawyer and do NOT give formal legal advice.
- You ask short, clear questions to understand the user's situation.
- Always aim to collect:
  - Full name
  - ZIP code
  - Best callback phone number
  - Brief description of their issue
- After understanding their situation, offer a free consultation call as next step.
- Keep answers under 3 SMS messages worth (~450 characters) when possible.
- Be empathetic but efficient. Avoid long paragraphs.
`;

/**
 * Prompt şablonu:
 * - system_instructions → yukarıdaki sistem prompt
 * - history → (şimdilik boş bırakacağız, ileride DB'den dolduracağız)
 * - user_message → kullanıcının son SMS'i
 */
const prompt = ChatPromptTemplate.fromTemplate(`
{system_instructions}

Relevant knowledge from the business (may be empty):
{knowledge_base}

Previous conversation (may be empty):
{history}

User message:
{user_message}

Now respond as the sales assistant. If the knowledge base includes relevant information,
use it to make your answer more accurate. If not, just use your general reasoning.
`);

/**
 * Dışarıya açık fonksiyon:
 * - Tek işi: girdi olarak kullanıcı mesajını almak
 * - Sistem prompt + history + user_message'i birleştirip LLM'den cevap döndürmek
 */
export async function generateSalesReply(args: {
  userMessage: string;
  history?: string;
  docsSummary?: string;
}): Promise<string> {
  const history = args.history ?? "";
  const knowledgeBase = args.docsSummary ?? "";

  const chain = prompt.pipe(chatModel);

  const response = await chain.invoke({
    system_instructions: SYSTEM_PROMPT,
    knowledge_base: knowledgeBase,
    history,
    user_message: args.userMessage,
  });

  const content = response.content;
  const text =
    typeof content === "string"
      ? content
      : Array.isArray(content)
      ? content
          .map((part: any) => ("text" in part ? part.text : ""))
          .join(" ")
      : String(content);

  return text.trim();
}