import { neon } from "@neondatabase/serverless";
import type { NextRequest } from "next/server";
import {
  AccountFailure,
  readJson,
  requireSession,
} from "@/lib/belge-hesap/server/service";
import { getAccountConfig } from "@/lib/belge-hesap/server/config";
import {
  encryptProfile,
  decryptProfile,
} from "@/lib/belge-hesap/server/crypto";
import { validLayout } from "../../sanal-tur/layout-data";

export const dynamic = "force-dynamic";
const reply = (body: unknown, status = 200) =>
  Response.json(body, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
async function handle(request: NextRequest) {
  try {
    const { id } = await requireSession(request);
    const config = getAccountConfig()!;
    const sql = neon(config.databaseUrl),
      key = "selvi:" + id;
    if (request.method === "GET") {
      const [row] =
        await sql`SELECT version,payload FROM selvi_layouts WHERE user_id=${id}`;
      return reply({
        owner: id,
        version: row?.version ?? 0,
        layout: row ? JSON.parse(decryptProfile(config, key, row.payload)) : {},
      });
    }
    const data = (await readJson(request, 60000)) as {
      owner: string;
      version: number;
      layout: unknown;
    };
    if (data?.owner !== id) return reply({}, 403);
    const { layout, version } = data;
    if (
      !Number.isSafeInteger(version) ||
      version < 0 ||
      version >= 2147483647 ||
      !validLayout(layout)
    )
      return reply({}, 422);
    const payload = encryptProfile(config, key, JSON.stringify(layout));
    const [row] =
      version === 0
        ? await sql`INSERT INTO selvi_layouts(user_id,version,payload) VALUES(${id},1,${payload}) ON CONFLICT DO NOTHING RETURNING version`
        : await sql`UPDATE selvi_layouts SET payload=${payload}, version=version+1, updated_at=now() WHERE user_id=${id} AND version=${version} RETURNING version`;
    return row ? reply({ version: row.version }) : reply({}, 409);
  } catch (err) {
    return reply({}, err instanceof AccountFailure ? err.status : 503);
  }
}
export { handle as GET, handle as PUT };
