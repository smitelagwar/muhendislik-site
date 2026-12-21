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
  encryptProfile,
  decryptProfile,
} from "@/lib/belge-hesap/server/crypto";
import { handle, Failure } from "@/lib/canli-tur/server/service";
import { InvalidDocument, limit } from "@/lib/canli-tur/validate";
import { TOUR_GUEST_COOKIE } from "@/lib/site-auth/constants";
import { appendTourGuestSessionCookie } from "@/lib/site-auth/server";

async function route(
  request: NextRequest,
  ctx: { params: Promise<{ path?: string[] }> },
) {
  const reply = (data: unknown, status = 200) =>
    Response.json(data, {
      status,
      headers: { "Cache-Control": "private, no-store" },
    });
  try {
    const { id } = await requireSession(request);
    const config = getAccountConfig()!,
      sql = neon(config.databaseUrl);
    const read = request.method === "GET";
    const path = (await ctx.params).path ?? [];
    const signal = path[1] === "signal";
    if (!read && !path.length && process.env.CANLI_TUR_ENABLED !== "true")
      return reply({}, 503);
    if (!read)
      await rateLimit(
        config,
        request,
        "tour-" + (path[0] === "join" ? "join" : signal ? "signal" : "write"),
        id,
        path[0] === "join" ? 40 : signal ? 3600 : 600,
      );
    const data = await handle(
      {
        query: async (text, args) =>
          (await sql.query(text, args)) as Record<string, unknown>[],
        encrypt: (key, value) => encryptProfile(config, "tour:" + key, value),
        decrypt: (key, value) => decryptProfile(config, "tour:" + key, value),
      },
      id,
      path,
      read ? null : await readJson(request, signal ? 96000 : limit),
      read,
    );
    const response = reply(data);
    if (
      !read &&
      path[0] === "join" &&
      data &&
      typeof data === "object" &&
      "id" in data &&
      typeof (data as { id?: unknown }).id === "string"
    ) {
      await appendTourGuestSessionCookie(
        response,
        request,
        request.cookies.get(TOUR_GUEST_COOKIE)?.value,
        (data as { id: string }).id,
      );
    }
    return response;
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
export { route as GET, route as POST };
