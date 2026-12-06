import { ImageResponse } from "next/og";
import type { NextRequest } from "next/server";

// Node runtime Hobby plandaki 1 MB Edge Function paket sınırını aşmamak için kullanılır.
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ size: string }> },
) {
  const { size: rawSize } = await params;
  const size = Number(rawSize);
  if (![180, 192, 512].includes(size)) return new Response("Not found", { status: 404 });

  return new ImageResponse(
    (
      <div
        style={{
          display: "flex",
          width: "100%",
          height: "100%",
          alignItems: "center",
          justifyContent: "center",
          background: "#0a0a0a",
          borderRadius: size * 0.17,
        }}
      >
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            width: "72%",
            height: "72%",
            border: `${Math.max(4, Math.round(size * 0.024))}px solid #f59e0b`,
            borderRadius: size * 0.12,
            background: "#111111",
            color: "#fbbf24",
          }}
        >
          <div
            style={{
              display: "flex",
              fontSize: Math.round(size * 0.32),
              fontWeight: 800,
              letterSpacing: -1,
              lineHeight: 1,
            }}
          >
            EN
          </div>
          <div
            style={{
              display: "flex",
              marginTop: Math.max(4, Math.round(size * 0.045)),
              width: "42%",
              height: Math.max(3, Math.round(size * 0.024)),
              background: "#f59e0b",
              borderRadius: 999,
            }}
          />
        </div>
      </div>
    ),
    { width: size, height: size, headers: { "Cache-Control": "public, max-age=3600" } },
  );
}
