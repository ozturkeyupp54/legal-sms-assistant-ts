import { prisma } from "./client";

/**
 * LegalDoc kaydının hafifletilmiş versiyonu.
 */
type LegalDocLite = {
  id: number;
  slug: string;
  title: string;
  body: string;
  tags: string | null;
  jurisdiction: string | null;
};

/**
 * Çok basit bir "keyword match" skorlayıcı.
 * - query'yi kelimelere böler
 * - doc içinde geçen kelime sayısına göre skor verir
 */
function scoreDoc(query: string, doc: LegalDocLite): number {
  const text =
    `${doc.title} ${doc.body} ${doc.tags ?? ""} ${doc.jurisdiction ?? ""}`.toLowerCase();
  const terms = query.toLowerCase().split(/\s+/).filter((t) => t.length > 2);

  if (terms.length === 0) return 0;

  let score = 0;
  for (const term of terms) {
    if (text.includes(term)) {
      score += 1;
    }
  }
  return score;
}

/**
 * Kullanıcının mesajına göre en alakalı legal dokümanları getirir.
 * Şimdilik basit keyword skoru ile çalışıyor (embedding yok).
 */
export async function findRelevantLegalDocs(
  query: string,
  limit: number = 3,
): Promise<LegalDocLite[]> {
  const docs = await prisma.legalDoc.findMany({
    orderBy: { createdAt: "asc" },
  });

  const scored = docs
    .map((doc: LegalDocLite) => ({
      doc,
      score: scoreDoc(query, doc as LegalDocLite),
    }))
    .filter((item: { doc: LegalDocLite; score: number }) => item.score > 0)
    .sort((a: { doc: LegalDocLite; score: number }, b: { doc: LegalDocLite; score: number }) => b.score - a.score)
    .slice(0, limit)
    .map((item: { doc: LegalDocLite; score: number }) => item.doc as LegalDocLite);

  return scored;
}

/**
 * LLM'e vereceğimiz "knowledge base özeti" string'ini üretir.
 * Örnek format:
 *
 * [Doc: New York Traffic Ticket – Basic Process]
 * In New York, ...
 *
 * [Doc: How to Prepare for a Legal Consultation]
 * Before a legal consultation, ...
 */
export async function getLegalDocsSummaryForQuery(
  query: string,
  limit: number = 3,
): Promise<string> {
  const docs = await findRelevantLegalDocs(query, limit);

  if (docs.length === 0) {
    return "";
  }

  const chunks = docs.map((doc) => {
    const bodyPreview =
      doc.body.length > 600 ? doc.body.slice(0, 600) + "..." : doc.body;

    return `[Doc: ${doc.title}] (${doc.slug})
${bodyPreview}`;
  });

  return chunks.join("\n\n");
}