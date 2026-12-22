import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  compress: true,
  devIndicators: false,
  distDir: process.env.NEXT_DIST_DIR || ".next",
  allowedDevOrigins: ["localhost", "127.0.0.1"],
  serverExternalPackages: [
    "@node-projects/acad-ts",
    "@mlightcad/libredwg-web",
    "@mlightcad/libredwg-converter",
  ],
  outputFileTracingIncludes: {
    "/api/document-template/\\[id\\]": ["./public/belgeler/*.pdf"],
    "/api/belgeler/paylasim": [
      "./public/belgeler/beton-dokum-tutanagi.pdf",
      "./public/belgeler/insaat-ruhsati-dilekcesi.pdf",
      "./public/belgeler/santiye-sefi-istifa-dilekcesi.pdf",
      "./public/belgeler/yapim-isleri-santiye-sefligi-hizmet-sozlesmesi.pdf",
      "./public/belgeler/santiye-sefi-sozlesmesi.pdf",
      "./public/belgeler/santiye-sefi-taahhutnamesi.pdf",
      "./public/fonts/Arial-Bold.ttf",
      "./public/fonts/Arial-Regular.ttf",
      "./public/fonts/IBMPlexSerif-Bold.ttf",
      "./public/fonts/IBMPlexSerif-Regular.ttf",
    ],
  },
  typescript: {
    tsconfigPath: "tsconfig.next.json",
  },
  experimental: {
    agentUpgrade: "security",
    optimizePackageImports: ["lucide-react", "recharts"],
  },

  images: {
    dangerouslyAllowSVG: true,
    contentDispositionType: "attachment",
    contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;",
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
      {
        protocol: "https",
        hostname: "plus.unsplash.com",
      },
    ],
    formats: ["image/avif", "image/webp"],
    minimumCacheTTL: 60 * 60 * 24 * 30,
  },
  async redirects() {
    return [
      {
        source: "/kategori/bina-asamalari/:path+",
        destination: "/rehber/:path+",
        permanent: true,
      },
      {
        source: "/araclar",
        destination: "/kategori/araclar",
        permanent: true,
      },
      {
        source: "/araclar/:path*",
        destination: "/kategori/araclar/:path*",
        permanent: true,
      },
    ];
  },
  async headers() {
    return [
      {
        source: "/belgeler-home-sw.js",
        headers: [
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Content-Type", value: "application/javascript; charset=utf-8" },
        ],
      },
      {
        source: "/belgeler-home-offline.html",
        headers: [
          { key: "Cache-Control", value: "public, max-age=300, must-revalidate" },
          { key: "Content-Type", value: "text/html; charset=utf-8" },
        ],
      },
      {
        source: "/belgeler-sw.js",
        headers: [
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Content-Type", value: "application/javascript; charset=utf-8" },
        ],
      },
      {
        source: "/belgeler-pwa.webmanifest",
        headers: [
          { key: "Cache-Control", value: "public, max-age=300, must-revalidate" },
          { key: "Content-Type", value: "application/manifest+json" },
        ],
      },
      {
        source: "/ingilizce-pwa.webmanifest",
        headers: [
          { key: "Cache-Control", value: "public, max-age=3600" },
          { key: "Content-Type", value: "application/manifest+json" },
        ],
      },
      {
        source: "/ingilizce-sw.js",
        headers: [
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Content-Type", value: "application/javascript; charset=utf-8" },
        ],
      },
      {
        source: "/belgeler-offline.html",
        headers: [{ key: "Cache-Control", value: "public, max-age=300, must-revalidate" }],
      },
      {
        source: "/(.*)",
        headers: [
          {
            key: "X-Content-Type-Options",
            value: "nosniff",
          },
          {
            key: "X-Frame-Options",
            value: "SAMEORIGIN",
          },
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
          {
            key: "Strict-Transport-Security",
            value: "max-age=63072000; includeSubDomains; preload",
          },
        ],
      },
      ...["/sanal-tur/canli/:path*", "/sanal-tur/katil/:path*"].map((source) => ({
        source,
        headers: [{ key: "Permissions-Policy", value: "camera=(), microphone=(self), geolocation=()" }],
      })),
      // /ingilizce stüdyosu: genel /(.*) kuralındaki microphone=() bu rotada geçersiz
      // kılınır; mikrofon izni yalnızca kullanıcı kayıt düğmesine bastığında istenir.
      // Aynı başlık anahtarında son eşleşen kural kazandığı için bu blok genel
      // /(.*) kuralından SONRA gelmelidir. Referrer-Policy genel kuralda korunur;
      // Cross-Origin-Embedder-Policy bu rotada AÇILMAZ (YouTube iframe'i kilitler).
      ...["/ingilizce", "/ingilizce/:path*"].map((source) => ({
        source,
        headers: [{ key: "Permissions-Policy", value: "camera=(), microphone=(self), geolocation=()" }],
      })),
      {
        source: "/_next/static/(.*)",
        headers: [
          {
            key: "Cache-Control",
            // Development chunk names are stable across edits. An immutable
            // response can hydrate new HTML with an old workbench bundle.
            value: process.env.NODE_ENV === "development" ? "no-store, max-age=0" : "public, max-age=31536000, immutable",
          },
        ],
      },
      {
        source: "/cad-upstream/(.*)",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      },
      {
        source: "/vendor/pdfjs/(.*)",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      },
      {
        source: "/fonts/(.*)",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      },
      {
        source: "/data/ingilizce-lexicon.v1.json",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
          {
            key: "Content-Type",
            value: "application/json; charset=utf-8",
          },
        ],
      },
      {
        source: "/piper-wasm/(.*)\\.mjs",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
          {
            key: "Content-Type",
            value: "text/javascript; charset=utf-8",
          },
        ],
      },
      {
        source: "/piper-wasm/(.*)\\.wasm",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
          {
            key: "Content-Type",
            value: "application/wasm",
          },
        ],
      },
      {
        source: "/piper-wasm/(.*)\\.data",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
          {
            key: "Content-Type",
            value: "application/octet-stream",
          },
        ],
      },
      {
        source: "/voice-samples/(.*)\\.mp3",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
          {
            key: "Content-Type",
            value: "audio/mpeg",
          },
        ],
      },
      {
        source: "/belgeler/(.*)",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=86400, stale-while-revalidate=604800",
          },
        ],
      },
      {
        source: "/(.*)\\.(ico|png|jpg|jpeg|svg|webp|avif)",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=2592000, stale-while-revalidate=86400",
          },
        ],
      },
      {
        source: "/selvi-cephe/manifest.json",
        headers: [{ key: "Cache-Control", value: "public, max-age=0, must-revalidate" }],
      },
      {
        source: "/selvi-cephe/kapak.webp",
        headers: [{ key: "Cache-Control", value: "public, max-age=0, must-revalidate" }],
      },
      {
        source: "/selvi-cephe/:asset([a-z]+-[a-f0-9]{14})\\.(glb|hdr)",
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
      {
        source: "/suheyla-kara/manifest.json",
        headers: [{ key: "Cache-Control", value: "public, max-age=0, must-revalidate" }],
      },
      {
        source: "/suheyla-kara/:asset([a-z0-9-]+-[a-f0-9]{16})\\.(glb|webp|json)",
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
      {
        source: "/ihsan-erbulut/manifest.json",
        headers: [{ key: "Cache-Control", value: "public, max-age=0, must-revalidate" }],
      },
      {
        source: "/ihsan-erbulut/:asset([a-z0-9-]+-[a-f0-9]{16})\\.(glb|webp|json)",
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
      {
        source: "/api/belgeler/paylasim/:path*",
        headers: [
          { key: "Cache-Control", value: "private, no-store, no-cache, must-revalidate" },
          { key: "Referrer-Policy", value: "no-referrer" },
          { key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" },
          { key: "X-Content-Type-Options", value: "nosniff" },
        ],
      },
      {
        source: "/b/:path*",
        headers: [
          { key: "Cache-Control", value: "private, no-store, no-cache, must-revalidate" },
          { key: "Referrer-Policy", value: "no-referrer" },
          { key: "X-Robots-Tag", value: "noindex, nofollow, noarchive, nosnippet" },
          { key: "X-Content-Type-Options", value: "nosniff" },
        ],
      },
      {
        source: "/dokumantasyon/dosya/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "private, no-cache, no-store, must-revalidate",
          },
          {
            key: "Referrer-Policy",
            value: "no-referrer",
          },
          {
            key: "X-Robots-Tag",
            value: "noindex, noarchive, nosnippet",
          },
          {
            key: "X-Content-Type-Options",
            value: "nosniff",
          },
          {
            key: "X-Frame-Options",
            value: "DENY",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
