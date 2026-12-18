import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import { randomBytes } from "node:crypto";
if (
  process.env.VERCEL ||
  (process.env.DATABASE_URL &&
    !process.env.DATABASE_URL.includes("@ep-test.invalid/"))
)
  throw Error("Requires isolated local process");
Object.assign(process.env, {
  DATABASE_URL: "postgresql://user:local@ep-test.invalid/local",
  BELGE_ACCOUNT_ENABLED: "true",
  CANLI_TUR_ENABLED: "true",
  BELGE_ACCOUNT_PROFILE_KEY: randomBytes(32).toString("base64"),
  BELGE_ACCOUNT_RATE_SALT: randomBytes(32).toString("hex"),
});
const db = new PGlite();
const sql = (file) => readFileSync(file, "utf8");
await db.exec(sql("db/migrations/010_belge_hesap.sql"));
await db.exec(sql("db/migrations/012_selvi_layout.sql"));
const versions = sql("scripts/prepare-belge-account.mjs")
  .match(/DO \$versions\$[\s\S]*?END \$versions\$/)[0]
  .replace("${versions}", () => sql("db/migrations/014_selvi_layout_versions.sql"));
await db.exec(versions);
await db.exec(versions);
const migration = sql("scripts/prepare-belge-account.mjs")
  .match(/DO \$tour_install\$[\s\S]*?END \$tour_install\$/)[0]
  .replace("${migration}", () => sql("db/migrations/013_canli_tur.sql"));
await db.exec(migration);
await db.exec(migration);

const network = globalThis.fetch;
globalThis.fetch = async (url, options) => {
  if (new URL(url.url ?? url, "http://localhost").hostname !== "api.invalid")
    return network(url, options);
  const { query, params } = JSON.parse(options.body);
  try {
    const { fields, rows, affectedRows } = await db.query(query, params, {
      rowMode: "array",
    });
    return Response.json({
      fields,
      rows: rows.map((row) =>
        row.map((v) =>
          v === null
            ? null
            : v instanceof Date
              ? v.toISOString()
              : typeof v === "object"
                ? JSON.stringify(v)
                : typeof v === "boolean"
                  ? v
                    ? "t"
                    : "f"
                  : String(v),
        ),
      ),
      rowCount: affectedRows,
    });
  } catch (e) {
    console.error("Local DB error", e.code);
    return Response.json(
      { message: "Query failed", code: e.code },
      { status: 400 },
    );
  }
};
