import { neon } from "@neondatabase/serverless";
import type { NextRequest } from "next/server";
import {
  AccountFailure,
  requireSession,
} from "@/lib/belge-hesap/server/service";
import { getAccountConfig } from "@/lib/belge-hesap/server/config";
import { decryptProfile } from "@/lib/belge-hesap/server/crypto";
import { validLayout, type Layout } from "../../../../sanal-tur/layout-data";
import { computeLayoutDiff } from "@/lib/sanal-tur/layout-diff";

export const dynamic = "force-dynamic";

const reply = (body: unknown, status = 200) =>
  Response.json(body, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });

function toIso(value: unknown): string {
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return value.toISOString();
  }
  const d = new Date(String(value ?? ""));
  return Number.isNaN(d.getTime()) ? new Date().toISOString() : d.toISOString();
}

export async function GET(
  request: NextRequest,
  ctx: { params: Promise<{ id: string }> },
) {
  try {
    const { id: userId } = await requireSession(request);
    const { id: versionId } = await ctx.params;
    if (!/^[a-f0-9-]{36}$/i.test(versionId)) {
      return reply({}, 404);
    }
    const config = getAccountConfig()!;
    const sql = neon(config.databaseUrl);
    const [row] = await sql`
      SELECT id, project_id, scene_version, name, kind, last_room_id, change_count, payload, created_at
      FROM selvi_layout_versions
      WHERE id = ${versionId} AND user_id = ${userId}
    `;
    if (!row) return reply({}, 404);

    const layout: Layout = JSON.parse(
      decryptProfile(
        config,
        `selvi-ver:${userId}:${row.id}`,
        String(row.payload),
      ),
    );
    if (!validLayout(layout)) return reply({}, 422);

    return reply({
      id: String(row.id),
      projectId: String(row.project_id),
      sceneVersion: String(row.scene_version),
      name: String(row.name),
      kind: String(row.kind),
      lastRoomId: row.last_room_id ? Number(row.last_room_id) : null,
      changeCount: Number(row.change_count ?? Object.keys(layout).length),
      createdAt: toIso(row.created_at),
      layout,
      diff: computeLayoutDiff(layout),
    });
  } catch (err) {
    return reply({}, err instanceof AccountFailure ? err.status : 503);
  }
}

export async function DELETE(
  request: NextRequest,
  ctx: { params: Promise<{ id: string }> },
) {
  try {
    const { id: userId } = await requireSession(request);
    const { id: versionId } = await ctx.params;
    if (!/^[a-f0-9-]{36}$/i.test(versionId)) {
      return reply({}, 404);
    }
    const config = getAccountConfig()!;
    const sql = neon(config.databaseUrl);
    const rows = await sql`
      DELETE FROM selvi_layout_versions
      WHERE id = ${versionId} AND user_id = ${userId}
      RETURNING id
    `;
    if (!rows.length) return reply({}, 404);
    return reply({ ok: true });
  } catch (err) {
    return reply({}, err instanceof AccountFailure ? err.status : 503);
  }
}
