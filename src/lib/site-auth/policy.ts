// ============================================================================
// SİTE GENELİ ERİŞİM POLİTİKASI VE SINIRLI MİSAFİR YÖNLENDİRME KURALLARI
// ============================================================================

export type GuestAccessDecision =
  | { action: "allow"; reason: string; issueTourInviteGate?: boolean }
  | { action: "deny_api"; reason: string }
  | { action: "redirect_login"; reason: string };

export interface GuestAccessContext {
  pathname: string;
  searchParams: URLSearchParams;
  method: string;
  hasTourInviteGate: boolean;
  tourGuestSessionIds: string[];
}

const SINGLE_SEGMENT_DOC_SHARE = /^\/p\/[^/]+$/;
const SINGLE_SEGMENT_BELGE_SHARE = /^\/b\/[^/]+$/;
const BELGE_SHARE_API_TOKEN = /^\/api\/belgeler\/paylasim\/([^/]+)(\/pdf)?$/;
const DOK_PUBLIC_DOWNLOAD = /^\/api\/dokumantasyon\/public\/download\/[^/]+\/[^/]+$/;
const DOK_PUBLIC_ZIP = /^\/api\/dokumantasyon\/public\/zip\/[^/]+$/;
const TOUR_SESSION_API = /^\/api\/sanal-tur\/canli\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})(?:\/.*)?$/i;
const TOUR_ALLOWED_ACCOUNT_ACTIONS = new Set([
  "/api/belgeler/hesap/oturum",
  "/api/belgeler/hesap/giris",
  "/api/belgeler/hesap/kayit",
  "/api/belgeler/hesap/cikis",
]);

const STATIC_ASSET_EXTENSIONS =
  /\.(?:glb|hdr|webp|png|jpe?g|gif|svg|ico|pdf|json|wasm|mp3|data|m?js|css|webmanifest|txt|xml|zip|dwg|dxf|woff2?|ttf|otf)$/i;

const PUBLIC_VIEWER_PREFIXES = [
  "/_next/static/",
  "/_next/image",
  "/fonts/",
  "/vendor/pdfjs/",
  "/cad-v2/",
  "/logos/",
  // İngilizce stüdyosunun çevrimdışı ikilileri (Piper WASM/eSpeak, ses örnekleri,
  // sözlük JSON'u, PWA ikon/manifesti ve servis çalışanısı). Bunlar kullanıcı
  // verisi içermez; oturum duvarına takılırsa WASM/JSON önbelleği zehirlenir ve
  // çevrimdışı ses motoru bozulur (ADR-062 / kaynak rehber §3.1).
  "/piper-wasm/",
  "/voice-samples/",
  "/data/ingilizce-lexicon.v1.json",
  "/ingilizce/assets/",
  "/ingilizce-pwa-icon/",
  "/ingilizce-sw.js",
  "/ingilizce-pwa.webmanifest",
];

const PUBLIC_EXACT_PATHS = new Set([
  "/giris",
  "/home/architectural-colonnade-sketch.webp",
  "/home/colosseum-login-sketch.webp",
  "/favicon.ico",
  "/icon.svg",
  "/robots.txt",
  "/file.svg",
  "/globe.svg",
  "/window.svg",
  "/next.svg",
  "/vercel.svg",
  "/api/site-auth/giris",
  "/api/site-auth/dogrula",
  "/api/site-auth/kod-yenile",
  "/api/site-auth/cikis",
  "/api/site-auth/oturum",
]);

/**
 * Giriş sonrası yönlendirilecek hedef yolu açık yönlendirme (open redirect)
 * saldırılarına ve sonsuz döngülere karşı temizler.
 */
export function sanitizeNextPath(rawNext: string | null | undefined): string {
  if (!rawNext) return "/";
  const trimmed = rawNext.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//") || trimmed.startsWith("/\\")) {
    return "/";
  }
  if (/[\r\n\0\\]/.test(trimmed)) {
    return "/";
  }

  try {
    const parsed = new URL(trimmed, "https://insa.local");
    if (parsed.origin !== "https://insa.local") return "/";
    const path = parsed.pathname;
    if (
      path === "/giris" ||
      path.startsWith("/giris/") ||
      path === "/kayit" ||
      path.startsWith("/kayit/") ||
      path.startsWith("/api/") ||
      path.startsWith("/_next/")
    ) {
      return "/";
    }
    return `${path}${parsed.search}`;
  } catch {
    return "/";
  }
}

export function buildLoginRedirectUrl(pathname: string, search: string): string {
  const fullTarget = `${pathname}${search}`;
  const safeTarget = sanitizeNextPath(fullTarget);
  if (safeTarget === "/") return "/giris";
  return `/giris?next=${encodeURIComponent(safeTarget)}`;
}

/**
 * Site oturumu olmayan bir isteğin izinli misafir kapsamında olup olmadığını belirler.
 */
export function evaluateGuestAccess(ctx: GuestAccessContext): GuestAccessDecision {
  const { pathname, searchParams, method, hasTourInviteGate, tourGuestSessionIds } = ctx;
  const upperMethod = method.toUpperCase();
  const isReadMethod = upperMethod === "GET" || upperMethod === "HEAD";

  // 1. Giriş ekranı, oturum API'leri, temel ikonlar ve robots.txt
  if (PUBLIC_EXACT_PATHS.has(pathname)) {
    return { action: "allow", reason: "public_core" };
  }

  // 2. Salt arayüz ve görüntüleyici statik varlıkları (kullanıcı verisi içermez)
  if (PUBLIC_VIEWER_PREFIXES.some((prefix) => pathname.startsWith(prefix))) {
    return { action: "allow", reason: "public_viewer_asset" };
  }

  // 3. Cron uçları (route handler kendi Bearer CRON_SECRET doğrulamasını uygular)
  if (pathname.startsWith("/api/cron/")) {
    return { action: "allow", reason: "cron_bearer_protected" };
  }

  // 4. Dokümantasyon paylaşılan dosya bağlantıları (/p/[token] ve herkese açık token API'leri)
  if (SINGLE_SEGMENT_DOC_SHARE.test(pathname)) {
    return { action: "allow", reason: "doc_share_page" };
  }
  if (
    pathname === "/api/dokumantasyon/public/verify-password" ||
    DOK_PUBLIC_DOWNLOAD.test(pathname) ||
    DOK_PUBLIC_ZIP.test(pathname) ||
    pathname.startsWith("/api/public/cad-v2/")
  ) {
    return { action: "allow", reason: "doc_share_api" };
  }

  // 5. Belgeler paylaşılan PDF bağlantıları (/b/[token] ve salt okunur token API'leri)
  if (SINGLE_SEGMENT_BELGE_SHARE.test(pathname)) {
    return { action: "allow", reason: "belge_share_page" };
  }
  if (isReadMethod) {
    const belgeShareMatch = BELGE_SHARE_API_TOKEN.exec(pathname);
    if (
      belgeShareMatch &&
      belgeShareMatch[1] !== "kota" &&
      belgeShareMatch[1] !== "islem"
    ) {
      return { action: "allow", reason: "belge_share_api" };
    }
  }

  // 6. Sanal Tur davetiye giriş sayfası (/sanal-tur/katil#davet=...)
  if (pathname === "/sanal-tur/katil") {
    return {
      action: "allow",
      reason: "tour_invite_entry",
      issueTourInviteGate: true,
    };
  }

  // 7. Sanal Tur davet kabul ucu (veritabanı davet token'ı doğrulamasını route handler yapar)
  if (pathname === "/api/sanal-tur/canli/join" && upperMethod === "POST") {
    return { action: "allow", reason: "tour_invite_join" };
  }

  // 8. Sanal Tur misafir katılımcı kimlik uçları (yalnız davet kapısı veya aktif tur oturumuyla)
  const hasTourContext = hasTourInviteGate || tourGuestSessionIds.length > 0;
  if (hasTourContext && TOUR_ALLOWED_ACCOUNT_ACTIONS.has(pathname)) {
    return { action: "allow", reason: "tour_participant_account" };
  }

  // 9. Sanal Tur canlı oturum sayfası — yalnızca davetle katılınmış exact ?id=<uuid> için
  if (pathname === "/sanal-tur/canli") {
    const requestedId = searchParams.get("id")?.trim().toLowerCase();
    if (requestedId && tourGuestSessionIds.includes(requestedId)) {
      return { action: "allow", reason: "tour_guest_session_page" };
    }
    return { action: "redirect_login", reason: "tour_session_unauthorized" };
  }

  // 10. Sanal Tur canlı oturum API'si — yalnızca katılınmış sessionId için
  const tourApiMatch = TOUR_SESSION_API.exec(pathname);
  if (tourApiMatch) {
    const requestedSessionId = tourApiMatch[1].toLowerCase();
    if (tourGuestSessionIds.includes(requestedSessionId)) {
      return { action: "allow", reason: "tour_guest_session_api" };
    }
    return { action: "deny_api", reason: "tour_session_api_unauthorized" };
  }

  // 11. Canlı tur sahne varlıkları (/selvi-8ee10db5/*) — yalnızca doğrulanmış davetli tur oturumunda
  if (pathname.startsWith("/selvi-8ee10db5/") && tourGuestSessionIds.length > 0) {
    return { action: "allow", reason: "tour_guest_scene_asset" };
  }

  // 12. Diğer tüm API uçları ve özel statik/medya dosyaları -> 401 JSON
  if (
    pathname.startsWith("/api/") ||
    pathname.startsWith("/deprem-visual/") ||
    pathname.startsWith("/belgeler-pwa-icon/") ||
    pathname.startsWith("/ingilizce-pwa-icon/") ||
    pathname === "/opengraph-image" ||
    pathname === "/sitemap.xml" ||
    STATIC_ASSET_EXTENSIONS.test(pathname)
  ) {
    return { action: "deny_api", reason: "site_auth_required_api" };
  }

  // 13. Diğer tüm sayfalar -> /giris yönlendirmesi
  return { action: "redirect_login", reason: "site_auth_required_page" };
}
