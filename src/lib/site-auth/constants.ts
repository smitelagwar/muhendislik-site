// ============================================================================
// SİTE GENELİ OTURUM VE SINIRLI MİSAFİR ERİŞİMİ — SABİTLER
// ============================================================================

export const SITE_SESSION_COOKIE = "insa_site_session";
export const TOUR_GUEST_COOKIE = "insa_tour_guest";
export const TOUR_INVITE_GATE_COOKIE = "insa_tour_invite_gate";

// "Bu cihazı hatırla" seçiliyken 180 gün kalıcı oturum
export const SITE_SESSION_REMEMBER_SECONDS = 60 * 60 * 24 * 180;
// Seçili değilse 24 saatlik tarayıcı oturumu (Max-Age olmadan session cookie)
export const SITE_SESSION_SHORT_SECONDS = 60 * 60 * 24;
// Kalıcı oturum 7 günden eskiyse kayar süre (sliding refresh) yenilenir
export const SITE_SESSION_REFRESH_THRESHOLD_SECONDS = 60 * 60 * 24 * 7;

// Sanal tur davetli misafir kapsamı (30 gün)
export const TOUR_GUEST_MAX_AGE_SECONDS = 60 * 60 * 24 * 30;
// Davet sayfasından katılım akışı penceresi (2 saat)
export const TOUR_INVITE_GATE_MAX_AGE_SECONDS = 60 * 60 * 2;
export const TOUR_GUEST_MAX_SESSIONS = 12;

// Çoklu sekme oturum senkronizasyonu
export const SITE_AUTH_BROADCAST_CHANNEL = "insa-site-auth-v1";
export const SITE_AUTH_STORAGE_EVENT_KEY = "insa_site_auth_event";

// Rate limit: 10 dakikada IP başına en fazla 15 hatalı giriş denemesi
export const SITE_LOGIN_RATE_LIMIT_MAX_FAILURES = 15;
export const SITE_LOGIN_RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000;
