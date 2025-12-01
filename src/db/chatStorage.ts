import { prisma } from "./client";

/**
 * Telefon numarasına göre müşteri kaydı bulur veya oluşturur.
 */
export async function findOrCreateCustomerByPhone(phone: string) {
  const normalized = phone.trim();

  return prisma.customer.upsert({
    where: { phone: normalized },
    update: {
      // İstersen burada lastSeenAt vs. güncelleyebilirsin
    },
    create: {
      phone: normalized,
    },
  });
}

/**
 * Müşteriye ait açık (open) konuşma bulur, yoksa yenisini oluşturur.
 */
export async function findOrCreateOpenConversation(customerId: number) {
  const existing = await prisma.conversation.findFirst({
    where: {
      customerId,
      status: "open",
    },
    orderBy: { createdAt: "desc" },
  });

  if (existing) return existing;

  return prisma.conversation.create({
    data: {
      customerId,
      status: "open",
      funnelStage: "lead",
    },
  });
}

/**
 * Tek bir mesaj kaydı oluşturur.
 */
export async function saveMessage(
  conversationId: number,
  role: "user" | "assistant" | "system",
  content: string,
) {
  return prisma.message.create({
    data: {
      conversationId,
      role,
      content,
    },
  });
}

/**
 * DB'den sadece ihtiyacımız olan alanları (role + content) çeken basit tip.
 */
type SimpleMessage = {
  role: string;
  content: string;
};

/**
 * Son N mesajı alıp LangChain'e vereceğimiz bir "history" string'ine çevirir.
 * Örnek format:
 *
 * USER: ...
 * ASSISTANT: ...
 */
export async function getConversationHistoryString(
  conversationId: number,
  limit: number = 10,
): Promise<string> {
  const messages: SimpleMessage[] = await prisma.message.findMany({
    where: { conversationId },
    orderBy: { createdAt: "asc" },
    take: limit,
    select: {
      role: true,
      content: true,
    },
  });

  const lines = messages.map((m) => {
    const role = m.role.toUpperCase();
    return `${role}: ${m.content}`;
  });

  return lines.join("\n");
}