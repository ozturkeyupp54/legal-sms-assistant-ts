import { createServer } from "./http/server";
import { env } from "./config/env";

const PORT = Number(env.port);

async function main() {
  const app = createServer();

  app.listen(PORT, () => {
    console.log(`HTTP server listening on http://localhost:${PORT}`);
  });
}

main().catch((err) => {
  console.error("Fatal error on startup:", err);
  process.exit(1);
});