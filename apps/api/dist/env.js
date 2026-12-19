// Load .env (Node ≥ 20.12 built-in) before anything reads process.env.
import fs from "node:fs";
if (fs.existsSync(".env"))
    process.loadEnvFile(".env");
//# sourceMappingURL=env.js.map