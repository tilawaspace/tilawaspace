import os from "node:os";
import path from "node:path";

process.env.NODE_ENV = "test";
process.env.DATABASE_URL = process.env.TEST_DATABASE_URL ?? "postgresql://tilawa:tilawa@localhost:5432/tilawa_test";
process.env.JWT_SECRET = "test-secret";
process.env.UPLOAD_DIR = path.join(os.tmpdir(), "tilawa-test-uploads");
