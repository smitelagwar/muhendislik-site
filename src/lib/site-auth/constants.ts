// ============================================================================
// SİTE GENELİ OTURUM, ÇOKLU KULLANICI VE SINIRLI MİSAFİR ERİŞİMİ — SABİTLER
// ============================================================================

export const SITE_SESSION_COOKIE = "insa_site_session";
export const TOUR_GUEST_COOKIE = "insa_tour_guest";
export const TOUR_INVITE_GATE_COOKIE = "insa_tour_invite_gate";

// Admin ("admin") için kalıcı oturum: 180 gün + 7 günde bir kayar yenileme
export const SITE_SESSION_REMEMBER_SECONDS = 60 * 60 * 24 * 180;
export const SITE_SESSION_REFRESH_THRESHOLD_SECONDS = 60 * 60 * 24 * 7;

// Geçici / başkasının bilgisayarı oturumu: Max-Age yok (tarayıcı kapanınca silinir) + 2 saat üst sınır
export const SITE_SESSION_EPHEMERAL_SECONDS = 60 * 60 * 2;
// Admin "hatırla" kutusunu özellikle kaldırırsa 24 saatlik tarayıcı oturumu
export const SITE_SESSION_SHORT_SECONDS = 60 * 60 * 24;
// Geçici oturumlarda hareketsizlik otomatik çıkış süresi (25 dakika)
export const EPHEMERAL_IDLE_TIMEOUT_MS = 25 * 60 * 1000;

// 4 haneli e-posta doğrulama kodu ayarları
export const OTP_TTL_SECONDS = 5 * 60; // 5 dakika
export const OTP_MAX_ATTEMPTS = 5;
export const OTP_RESEND_COOLDOWN_SECONDS = 30;
export const DEFAULT_ALERT_EMAIL = "hsyn188@gmail.com";

// Sanal tur davetli misafir kapsamı (30 gün)
export const TOUR_GUEST_MAX_AGE_SECONDS = 60 * 60 * 24 * 30;
export const TOUR_INVITE_GATE_MAX_AGE_SECONDS = 60 * 60 * 2;
export const TOUR_GUEST_MAX_SESSIONS = 12;

// Çoklu sekme oturum senkronizasyonu ve sekme-bağlı geçici oturum kilidi
export const SITE_AUTH_BROADCAST_CHANNEL = "insa-site-auth-v1";
export const SITE_AUTH_STORAGE_EVENT_KEY = "insa_site_auth_event";
export const EPHEMERAL_TAB_KEY_STORAGE = "insa_ephemeral_tab_key";
export const EPHEMERAL_LAST_ACTIVE_STORAGE = "insa_ephemeral_last_active";

// Hız sınırı (brute-force koruması): 10 dakikada IP başına en fazla 15 başarısız deneme
export const SITE_LOGIN_RATE_LIMIT_MAX_FAILURES = 15;
export const SITE_LOGIN_RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000;
