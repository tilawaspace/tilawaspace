import "./env.js";
import { createApp } from "./app.js";
import { config } from "./config.js";
import { prisma } from "./lib/prisma.js";

const app = createApp();
const server = app.listen(config.port, () => {
  console.log(`TilawaSpace API listening on http://localhost:${config.port}/api/v1`);
});

const shutdown = async () => {
  server.close();
  await prisma.$disconnect();
  process.exit(0);
};
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

// Scheduled push campaigns.
import("./modules/push.js").then(({ runDueCampaigns }) => {
  const tick = () => runDueCampaigns().catch((e) => console.error("push scheduler", e));
  setInterval(tick, 30_000).unref();
  setTimeout(tick, 5_000).unref();
});

// Accounts created before canonical emails existed.
import("./lib/email-guard.js").then(({ backfillCanonicalEmails }) => backfillCanonicalEmails()).catch((e) => console.error("canonical email backfill", e));

// Live-site setup: admin password and starter content (each step runs once).
import("./lib/starter-content.js").then(({ runStarterSetup }) => runStarterSetup()).catch((e) => console.error("starter setup", e));
