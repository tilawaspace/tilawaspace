import "./env.js";
import { createApp } from "./app.js";
import { config } from "./config.js";
import { prisma } from "./lib/prisma.js";
const app = createApp();
const server = app.listen(config.port, () => {
    console.log(`TilawaSpace API listening on http://localhost:${config.port}/api/v1`);
});
// The web server in front (Apache/LiteSpeed/nginx) reuses connections to this app for longer
// than Node's 5-second default. When Node closes an idle connection first, the proxy's next
// request on it fails (502 / "connection reset") and the app shows a network error or waits.
server.keepAliveTimeout = 65_000;
server.headersTimeout = 66_000;
// Open the database connection now, not on the first visitor's request.
prisma.$queryRaw `SELECT 1`.catch((e) => console.error("database warm-up", e));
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
// Quran competition reminders ("the competition is in N days").
import("./modules/competitions.js").then(({ runCompetitionReminders }) => {
    const tick = () => runCompetitionReminders().catch((e) => console.error("competition reminders", e));
    setInterval(tick, 10 * 60_000).unref();
    setTimeout(tick, 20_000).unref();
});
// Accounts created before canonical emails existed.
import("./lib/email-guard.js").then(({ backfillCanonicalEmails }) => backfillCanonicalEmails()).catch((e) => console.error("canonical email backfill", e));
// Live-site setup: admin password and starter content (each step runs once).
import("./lib/starter-content.js").then(({ runStarterSetup }) => runStarterSetup()).catch((e) => console.error("starter setup", e));
//# sourceMappingURL=server.js.map