import { execSync } from "node:child_process";
import { PrismaClient } from "@prisma/client";

/** Bring the dedicated test database up to date and wipe its data. */
export default async function setup() {
  const url = process.env.TEST_DATABASE_URL ?? "postgresql://tilawa:tilawa@localhost:5432/tilawa_test";
  if (!/test/i.test(url)) throw new Error("Refusing to run tests against a non-test database");
  execSync("npx prisma migrate deploy", { env: { ...process.env, DATABASE_URL: url }, stdio: "ignore" });
  const prisma = new PrismaClient({ datasourceUrl: url });
  const tables = await prisma.$queryRaw<Array<{ tablename: string }>>`
    SELECT tablename FROM pg_tables WHERE schemaname = 'public' AND tablename <> '_prisma_migrations'`;
  if (tables.length) await prisma.$executeRawUnsafe(`TRUNCATE ${tables.map((t) => `"${t.tablename}"`).join(", ")} CASCADE`);
  await prisma.$disconnect();
}
