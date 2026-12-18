import { neon } from "@neondatabase/serverless";
import type { NextRequest } from "next/server";
import { ZodError } from "zod";
import {
  AccountFailure,
  rateLimit,
  readJson,
  requireSession,
} from "@/lib/belge-hesap/server/service";
import { getAccountConfig } from "@/lib/belge-hesap/server/config";
import {
  decryptProfile,
  encryptProfile,
} from "@/lib/belge-hesap/server/crypto";
import { begin, type Snapshot } from "@/lib/canli-tur/document";
import { Failure, handle } from "@/lib/canli-tur/server/service";
import { InvalidDocument } from "@/lib/canli-tur/validate";
import { validLayout } from "../../../sanal-tur/layout-data";

export const dynamic = "force-dynamic";

const ALLOWED_LAYERS = new Set(["electrical", "decor", "site"]);
const ALLOWED_UNITS = new Set([0, 10, 11, 12, 13, 14, 15]);

const reply = (body: unknown, status = 200) =>
  Response.json(body, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });

export async function POST(request: NextRequest) {
  try {
    if (process.env.CANLI_TUR_ENABLED !== "true") {
      return reply({ error: "Canlı Tur şu an devre dışı." }, 503);
    }
    const { id: userId } = await requireSession(request);
    const config = getAccountConfig()!;
    await rateLimit(config, request, "tour-write", userId, 600);
    const sql = neon(config.databaseUrl);

    const body = (await readJson(request, 16000)) as {
      projectId?: unknown;
      title?: unknown;
      units?: unknown;
      layers?: unknown;
      layoutSource?: unknown;
      versionId?: unknown;
    };

    const projectId =
      typeof body.projectId === "string" ? body.projectId.trim() : "mustafa-selvi";
    if (projectId !== "mustafa-selvi") {
      return reply({ error: "Bu proje için Canlı Tur henüz desteklenmiyor." }, 422);
    }

    const title = typeof body.title === "string" ? body.title.trim() : "";
    if (!title || title.length > 120) {
      return reply({ error: "Görüşme başlığı 1–120 karakter olmalıdır." }, 422);
    }

    const rawUnits = Array.isArray(body.units) ? body.units : [];
    const units = [
      ...new Set(
        rawUnits
          .map((u) => Number(u))
          .filter((u) => Number.isInteger(u) && ALLOWED_UNITS.has(u)),
      ),
    ];
    if (!units.length) {
      return reply({ error: "En az bir daire veya kat holü seçin." }, 422);
    }

    const rawLayers = Array.isArray(body.layers) ? body.layers : [];
    const layers = [
      ...new Set(
        rawLayers.filter(
          (l): l is "electrical" | "decor" | "site" =>
            typeof l === "string" && ALLOWED_LAYERS.has(l),
        ),
      ),
    ];
    if (!layers.length) {
      return reply({ error: "En az bir katman seçin." }, 422);
    }

    let sourceLayout: Snapshot["layout"] = {};
    const layoutSource =
      typeof body.layoutSource === "string" ? body.layoutSource : "original";

    if (layoutSource === "current") {
      const [row] =
        await sql`SELECT payload FROM selvi_layouts WHERE user_id=${userId}`;
      if (row) {
        const parsed = JSON.parse(
          decryptProfile(config, "selvi:" + userId, String(row.payload)),
        );
        if (!validLayout(parsed)) return reply({ error: "Kişisel düzen geçersiz." }, 422);
        sourceLayout = parsed;
      }
    } else if (layoutSource === "version") {
      const versionId =
        typeof body.versionId === "string" ? body.versionId.trim() : "";
      if (!/^[a-f0-9-]{36}$/i.test(versionId)) {
        return reply({ error: "Geçersiz sürüm kimliği." }, 422);
      }
      const [row] = await sql`
        SELECT id, payload
        FROM selvi_layout_versions
        WHERE id = ${versionId} AND user_id = ${userId} AND project_id = ${projectId}
      `;
      if (!row) {
        return reply({ error: "Seçilen sürüm bulunamadı." }, 404);
      }
      const parsed = JSON.parse(
        decryptProfile(
          config,
          `selvi-ver:${userId}:${row.id}`,
          String(row.payload),
        ),
      );
      if (!validLayout(parsed)) return reply({ error: "Sürüm verisi geçersiz." }, 422);
      sourceLayout = parsed;
    }

    const doc = begin(title, { units, layers }, sourceLayout);
    const result = await handle(
      {
        query: async (text, args) =>
          (await sql.query(text, args)) as Record<string, unknown>[],
        encrypt: (key, value) => encryptProfile(config, "tour:" + key, value),
        decrypt: (key, value) => decryptProfile(config, "tour:" + key, value),
      },
      userId,
      [],
      doc,
      false,
    );
    return reply(result, 201);
  } catch (e) {
    return reply(
      {},
      e instanceof AccountFailure || e instanceof Failure
        ? e.status
        : e instanceof ZodError || e instanceof InvalidDocument
          ? 422
          : 503,
    );
  }
}
