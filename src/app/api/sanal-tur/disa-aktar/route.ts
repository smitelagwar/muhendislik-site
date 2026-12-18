import { neon } from "@neondatabase/serverless";
import type { NextRequest } from "next/server";
import {
  AccountFailure,
  requireSession,
} from "@/lib/belge-hesap/server/service";
import { getAccountConfig } from "@/lib/belge-hesap/server/config";
import { decryptProfile } from "@/lib/belge-hesap/server/crypto";
import { grounded } from "../../../sanal-tur/contact";
import {
  deleted,
  dimensions,
  isCopy,
  lookup,
  origin,
  parked,
  sourceId,
  validLayout,
  type Layout,
} from "../../../sanal-tur/layout-data";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const { id: userId } = await requireSession(request);
    const config = getAccountConfig()!;
    const sql = neon(config.databaseUrl);
    const versionId = request.nextUrl.searchParams.get("versionId")?.trim();

    let layout: Layout = {};
    if (versionId) {
      if (!/^[a-f0-9-]{36}$/i.test(versionId)) {
        return Response.json({}, { status: 404 });
      }
      const [row] = await sql`
        SELECT id, payload
        FROM selvi_layout_versions
        WHERE id = ${versionId} AND user_id = ${userId}
      `;
      if (!row) return Response.json({}, { status: 404 });
      layout = JSON.parse(
        decryptProfile(
          config,
          `selvi-ver:${userId}:${row.id}`,
          String(row.payload),
        ),
      );
    } else {
      const [row] =
        await sql`SELECT payload FROM selvi_layouts WHERE user_id=${userId}`;
      layout = row
        ? JSON.parse(decryptProfile(config, "selvi:" + userId, String(row.payload)))
        : {};
    }

    if (!validLayout(layout)) {
      return Response.json({}, { status: 422 });
    }

    const changes = Object.entries(layout).flatMap(([id, after]) => {
      const p = lookup(id);
      if (!p) return [];
      return [
        {
          id,
          unit: p.unit,
          label: p.label,
          operation: deleted(after) ? "delete" : isCopy(p) ? "add" : "move",
          template: sourceId(p),
          surface: parked(p, after) ? "floor" : p.mode,
          before: origin(p),
          after,
          size: dimensions(p, after),
          renderedCenter: deleted(after)
            ? null
            : grounded(p, after, layout).slice(0, 3),
        },
      ];
    });

    const data = {
      schema: "selvi-layout-v1",
      model: "ca18f928",
      axes: ["x_m", "y_m", "z_m", "rotation_delta_deg"],
      changes,
    };

    const filename =
      "mustafa-selvi-" + new Date().toISOString().replace(/[:.]/g, "-") + ".json";
    return new Response(JSON.stringify(data, null, 2), {
      status: 200,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch (err) {
    return Response.json(
      {},
      {
        status: err instanceof AccountFailure ? err.status : 503,
        headers: { "Cache-Control": "private, no-store" },
      },
    );
  }
}
