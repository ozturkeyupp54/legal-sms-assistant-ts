# Legal SMS Sales Assistant – TypeScript + LangChain + Prisma

A production-style AI SMS chatbot for a U.S. legal-services business.

It receives inbound SMS via a Twilio-compatible webhook, keeps conversation state in a relational database, enriches responses with a legal knowledge base, and generates answers using LangChain + OpenAI.

This project was built as a portfolio demonstration of:

* Node.js + TypeScript backend skills
* LangChain-based LLM orchestration
* Relational data modeling with Prisma
* Stateful conversation memory
* Simple RAG-style knowledge retrieval
* Twilio-style webhook integration

---

## Features

### Twilio-compatible SMS webhook

* `POST /webhooks/twilio/sms`
* Accepts `From` + `Body` just like Twilio inbound SMS

### LLM-powered legal sales assistant

* Uses OpenAI (e.g. `gpt-4o-mini`) through LangChain
* Tailored system prompt for legal sales (not legal advice)
* Collects:

  * Full name
  * ZIP code
  * Callback phone
  * Brief description of issue

### Conversation memory

Stored in relational tables:

* Customer (phone-based identity)
* Conversation (open/closed + funnel stage)
* Message (role + content)

Last N messages are turned into a “history block” fed into the LLM.

### Legal knowledge base (RAG-lite)

* `LegalDoc` table (slug, title, body, tags, jurisdiction)
* Basic keyword scoring for relevance
* Relevant documents summarized and added to prompt context

### TypeScript-first architecture

* Strict typing
* Clear separation of concerns (`http/`, `db/`, `llm/`, `config/`)

### SQLite for local development, ready for Postgres

* Prisma migrations
* Easy `DATABASE_URL` switch

---

## Tech Stack

* **Runtime:** Node.js + TypeScript
* **HTTP:** Express
* **LLM:** LangChain (`@langchain/openai`, `@langchain/core`)
* **Database:** Prisma ORM + SQLite (switchable to Postgres)
* **Config:** dotenv
* **Dev Tools:** ts-node-dev, TypeScript strict mode

---

## Project Structure

```
src/
  config/
    env.ts             # Loads .env and exposes config
  db/
    client.ts          # PrismaClient
    chatStorage.ts     # Customer/Conversation/Message CRUD
    legalDocs.ts       # LegalDoc retrieval + RAG-lite helper
  http/
    server.ts          # Express app + routes
    twilioWebhook.ts   # Twilio SMS webhook handler
  llm/
    salesAgent.ts      # LangChain + OpenAI logic
  index.ts             # Entrypoint
prisma/
  schema.prisma        # Prisma data models
```

---

## Data Model

### Customer

* id
* phone (unique)
* name
* createdAt, lastSeenAt

### Conversation

* id
* customerId → Customer
* status (open | closed)
* funnelStage (lead | qualified | booked)
* createdAt, updatedAt

### Message

* id
* conversationId → Conversation
* role (user | assistant | system)
* content
* createdAt

### LegalDoc

* id
* slug (unique)
* title
* body
* tags
* jurisdiction
* createdAt

---

## Local Setup

### 1. Install dependencies

```
npm install
```

### 2. Environment variables

Create `.env`:

```
PORT=3000
NODE_ENV=development

OPENAI_API_KEY=sk-...
OPENAI_TEXT_MODEL=gpt-4o-mini

DATABASE_URL=file:./dev.db

TWILIO_ACCOUNT_SID=ACxxxxxxxx
TWILIO_AUTH_TOKEN=xxxxxxxx
TWILIO_MESSAGING_SERVICE_SID=MGxxxxxxxx
TWILIO_FROM_NUMBER=+1xxxxxxxxxx
USE_TWILIO_SMS=0
TWILIO_TEST_OVERRIDE_TO=+1xxxxxxxxxx
```

### 3. Initialize database

```
npx prisma migrate dev --name init
```

Optional UI:

```
npx prisma studio
```

---

## Running the Dev Server

```
npm run dev
```

Endpoints:

* `GET /health`
* `POST /webhooks/twilio/sms`

---

## Testing with curl

```
curl -X POST http://localhost:3000/webhooks/twilio/sms \
  -d "From=+16470000000" \
  -d "Body=I got a speeding ticket in New York and I'm not sure what happens if I ignore it."
```

Expected response:

```
<Response>
  <Message>
    Ignoring a speeding ticket can lead to serious consequences...
  </Message>
</Response>
```

Follow-up message:

```
curl -X POST http://localhost:3000/webhooks/twilio/sms \
  -d "From=+16470000000" \
  -d "Body=Do I need to bring any documents to a consultation about this ticket?"
```

---

## Conversation Flow (Mermaid Diagram)

```mermaid
flowchart LR
  User[User SMS]
  Twilio[Twilio Gateway]
  Server[Express App]
  Webhook[/POST /webhooks/twilio/sms/]
  DB[(Prisma ORM\nSQLite/Postgres)]
  KB[(LegalDoc Knowledge Base)]
  LLM[LangChain\nOpenAI]

  User --> Twilio
  Twilio --> Server
  Server --> Webhook

  Webhook --> DB
  Webhook --> KB
  Webhook --> LLM

  LLM --> Webhook
  Webhook --> Twilio
  Twilio --> User
```

---

## How It Works (Step-by-Step)

1. Inbound SMS hits `/webhooks/twilio/sms`.
2. Find or create a Customer by phone.
3. Find or create an open Conversation.
4. Save the user message.
5. Build conversation history.
6. Retrieve relevant LegalDoc snippets (RAG-lite).
7. LangChain combines system prompt + knowledge + history + message.
8. Save assistant reply.
9. Return TwiML XML.

---

## Next Steps / Extensions

* Embedding-based retrieval (OpenAI + pgvector)
* Switch to Postgres
* Logging + analytics
* Real Twilio integration
* Web chat frontend
* Docker + CI/CD

---

## Status

Minimal but complete architecture for a production-ready AI SMS assistant.

Suitable as a portfolio example or foundation for real-world deployments.
