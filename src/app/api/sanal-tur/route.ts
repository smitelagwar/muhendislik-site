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
import { validLayout, type Layout } from "../../sanal-tur/layout-data";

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
        await sql`SELECT version,payload,updated_at,last_room_id FROM selvi_layouts WHERE user_id=${id}`;
      const layout: Layout = row
        ? JSON.parse(decryptProfile(config, key, row.payload))
        : {};
      return reply({
        owner: id,
        version: row?.version ?? 0,
        layout,
        updatedAt: row?.updated_at ?? null,
        lastRoomId: row?.last_room_id ?? null,
        hasLayout: !!row,
        changeCount: Object.keys(layout).length,
        projectId: "mustafa-selvi",
        ephemeralStorage: false,
      });
    }
    const data = (await readJson(request, 60000)) as {
      owner: string;
      version: number;
      layout: unknown;
      lastRoomId?: unknown;
    };
    if (data?.owner !== id) return reply({}, 403);
    const { layout, version } = data;
    const lastRoomId =
      typeof data.lastRoomId === "number" &&
      Number.isInteger(data.lastRoomId) &&
      data.lastRoomId >= 1 &&
      data.lastRoomId <= 77
        ? data.lastRoomId
        : null;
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
        ? await sql`INSERT INTO selvi_layouts(user_id,version,payload,last_room_id) VALUES(${id},1,${payload},${lastRoomId}) ON CONFLICT DO NOTHING RETURNING version,updated_at`
        : await sql`UPDATE selvi_layouts SET payload=${payload}, version=version+1, updated_at=now(), last_room_id=COALESCE(${lastRoomId}, last_room_id) WHERE user_id=${id} AND version=${version} RETURNING version,updated_at`;
    return row
      ? reply({ version: row.version, updatedAt: row.updated_at })
      : reply({}, 409);
  } catch (err) {
    return reply({}, err instanceof AccountFailure ? err.status : 503);
  }
}
export { handle as GET, handle as PUT };
