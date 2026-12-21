import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";

// Testleri izole geçici yerel depoda çalıştır
const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "insa-site-auth-test-"));
process.env.SITE_AUTH_FORCE_LOCAL_STORE = "1";
process.env.SITE_AUTH_LOCAL_STORE_PATH = path.join(tempDir, "store.json");

import {
  signSiteSessionToken,
  signTourGuestToken,
  signTourInviteGateToken,
  verifySiteSessionToken,
  verifyTourGuestToken,
  verifyTourInviteGateToken,
} from "../../src/lib/site-auth/crypto";
import {
  buildLoginRedirectUrl,
  evaluateGuestAccess,
  sanitizeNextPath,
} from "../../src/lib/site-auth/policy";
import {
  computeUserStatus,
  createOtpChallenge,
  createSiteUser,
  deleteSiteUser,
  findUserByUsername,
  getSiteAuthSettings,
  isSessionTokenVersionValid,
  listActiveOtpPreviews,
  markUserLoggedIn,
  revokeAllNonAdminSessions,
  updateSiteAuthSettings,
  updateSiteUser,
  verifyAndConsumeOtpChallenge,
  verifyStoredPassword,
} from "../../src/lib/site-auth/store";

const VALID_TOUR_ID = "11111111-2222-4333-8444-555555555555";
const OTHER_TOUR_ID = "aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee";

test.after(() => {
  fs.rmSync(tempDir, { recursive: true, force: true });
});

test("Varsayılan 3 hesap (admin/5713, hsyn/5713, hsyn1/5555) doğru güvenlik politikalarıyla başlar", async () => {
  const admin = await findUserByUsername("admin");
  const hsyn = await findUserByUsername("hsyn");
  const hsyn1 = await findUserByUsername("hsyn1");

  assert.ok(admin);
  assert.equal(admin.role, "admin");
  assert.equal(admin.rememberAllowed, true);
  assert.equal(admin.requireEmailOtp, false);
  assert.equal(admin.singleUse, false);
  assert.equal(await verifyStoredPassword("5713", admin.passwordHash), true);
  assert.equal(await verifyStoredPassword("0000", admin.passwordHash), false);

  assert.ok(hsyn);
  assert.equal(hsyn.role, "user");
  assert.equal(hsyn.rememberAllowed, false);
  assert.equal(hsyn.requireEmailOtp, true);
  assert.equal(hsyn.singleUse, false);
  assert.equal(await verifyStoredPassword("5713", hsyn.passwordHash), true);

  assert.ok(hsyn1);
  assert.equal(hsyn1.role, "user");
  assert.equal(hsyn1.rememberAllowed, false);
  assert.equal(hsyn1.requireEmailOtp, true);
  assert.equal(hsyn1.singleUse, true);
  assert.equal(await verifyStoredPassword("5555", hsyn1.passwordHash), true);
  assert.equal(await verifyStoredPassword("5713", hsyn1.passwordHash), false);

  const settings = await getSiteAuthSettings();
  assert.equal(settings.alertEmail, "hsyn188@gmail.com");
});

test("4 haneli OTP akışı, yanlış deneme koruması ve tek kullanımlık hesap tüketimi/yenilemesi", async () => {
  const hsyn1 = await findUserByUsername("hsyn1");
  assert.ok(hsyn1);

  const challenge = await createOtpChallenge({
    userId: hsyn1.id,
    username: hsyn1.username,
  });
  assert.match(challenge.code, /^\d{4}$/);

  // Admin paneli aktif şifreli önizlemeyi görebilmeli
  const previews = await listActiveOtpPreviews();
  assert.ok(previews.some((p) => p.challengeId === challenge.challengeId && p.code === challenge.code));

  // Yanlış kod reddedilmeli
  const wrongCode = challenge.code === "1234" ? "4321" : "1234";
  const wrongResult = await verifyAndConsumeOtpChallenge({
    challengeId: challenge.challengeId,
    code: wrongCode,
  });
  assert.equal(wrongResult.ok, false);
  if (!wrongResult.ok) assert.equal(wrongResult.reason, "mismatch");

  // Doğru kod onaylanmalı ve tekrar kullanılamamalı
  const okResult = await verifyAndConsumeOtpChallenge({
    challengeId: challenge.challengeId,
    code: challenge.code,
  });
  assert.equal(okResult.ok, true);

  const replayResult = await verifyAndConsumeOtpChallenge({
    challengeId: challenge.challengeId,
    code: challenge.code,
  });
  assert.equal(replayResult.ok, false);

  // Tek kullanımlık hesap giriş sonrası "used" durumuna geçmeli
  const afterLogin = await markUserLoggedIn(hsyn1.id);
  assert.ok(afterLogin);
  assert.equal(computeUserStatus(afterLogin), "used");

  // Yönetici tekrar aktifleştirebilmeli
  const resetUser = await updateSiteUser(hsyn1.id, { resetSingleUse: true });
  assert.equal(computeUserStatus(resetUser), "active");
  assert.equal(resetUser.usesCount, 0);
});

test("Admin kullanıcı ekleme, oturum iptali (tokenVersion), e-posta güncelleme ve silme koruması", async () => {
  const admin = await findUserByUsername("admin");
  assert.ok(admin);
  await assert.rejects(() => deleteSiteUser(admin.id), /silinemez/i);

  const created = await createSiteUser({
    username: "temp-ofis",
    password: "ab1234",
    singleUse: true,
    requireEmailOtp: true,
    expiresInHours: 24,
    note: "Ofis geçici giriş",
  });
  assert.equal(created.rememberAllowed, false);
  assert.equal(await isSessionTokenVersionValid(created.id, created.tokenVersion), true);

  // Oturum iptali -> eski tokenVersion anında geçersiz olmalı
  const revoked = await updateSiteUser(created.id, { revokeSessions: true });
  assert.equal(revoked.tokenVersion, created.tokenVersion + 1);
  assert.equal(await isSessionTokenVersionValid(created.id, created.tokenVersion), false);
  assert.equal(await isSessionTokenVersionValid(created.id, revoked.tokenVersion), true);

  // Tüm geçici oturumları kapatma -> yeni sürüm de düşmeli
  const affected = await revokeAllNonAdminSessions();
  assert.ok(affected >= 3);
  assert.equal(await isSessionTokenVersionValid(created.id, revoked.tokenVersion), false);

  // Silme
  await deleteSiteUser(created.id);
  assert.equal(await findUserByUsername("temp-ofis"), null);

  // Ayar güncelleme
  const updatedSettings = await updateSiteAuthSettings({ alertEmail: "hsyn188@gmail.com" });
  assert.equal(updatedSettings.alertEmail, "hsyn188@gmail.com");
});

test("JWT oturum türleri, geçici/kalıcı süreler ve misafir token ayrımı", async () => {
  const adminToken = await signSiteSessionToken({
    userId: "u-admin",
    username: "admin",
    role: "admin",
    remember: true,
    ephemeral: false,
    tokenVersion: 1,
    tabKey: null,
  });
  const parsedAdmin = await verifySiteSessionToken(adminToken);
  assert.ok(parsedAdmin);
  assert.equal(parsedAdmin.role, "admin");
  assert.equal(parsedAdmin.remember, true);
  assert.equal(parsedAdmin.ephemeral, false);
  assert.ok(parsedAdmin.exp - parsedAdmin.iat >= 60 * 60 * 24 * 179);

  const ephToken = await signSiteSessionToken({
    userId: "u-hsyn",
    username: "hsyn",
    role: "user",
    remember: true, // ephemeral=true iken remember her zaman zorla false olur
    ephemeral: true,
    singleUse: false,
    tokenVersion: 1,
    tabKey: "abcdef1234567890",
  });
  const parsedEph = await verifySiteSessionToken(ephToken);
  assert.ok(parsedEph);
  assert.equal(parsedEph.role, "user");
  assert.equal(parsedEph.ephemeral, true);
  assert.equal(parsedEph.remember, false);
  assert.equal(parsedEph.tabKey, "abcdef1234567890");
  assert.ok(parsedEph.exp - parsedEph.iat <= 60 * 60 * 2 + 60);

  const tourGuestToken = await signTourGuestToken([VALID_TOUR_ID]);
  assert.equal(await verifySiteSessionToken(tourGuestToken), null);
  assert.deepEqual((await verifyTourGuestToken(tourGuestToken))?.sessionIds, [VALID_TOUR_ID]);

  const inviteGateToken = await signTourInviteGateToken();
  assert.equal(await verifyTourInviteGateToken(inviteGateToken), true);
  assert.equal(await verifySiteSessionToken(inviteGateToken), null);
});

test("Erişim politikası: kapalı site, /ayarlar koruması ve sınırlı paylaşım/tur izinleri", () => {
  assert.equal(sanitizeNextPath("https://evil.example"), "/");
  assert.equal(sanitizeNextPath("/giris"), "/");
  assert.equal(buildLoginRedirectUrl("/", ""), "/giris");

  // Oturumsuz erişimde /ayarlar ve admin API engelli
  const settingsPageGuest = evaluateGuestAccess({
    pathname: "/ayarlar",
    searchParams: new URLSearchParams(),
    method: "GET",
    hasTourInviteGate: false,
    tourGuestSessionIds: [],
  });
  assert.equal(settingsPageGuest.action, "redirect_login");

  const adminApiGuest = evaluateGuestAccess({
    pathname: "/api/site-auth/admin/overview",
    searchParams: new URLSearchParams(),
    method: "GET",
    hasTourInviteGate: false,
    tourGuestSessionIds: [],
  });
  assert.equal(adminApiGuest.action, "deny_api");

  // OTP uçları giriş ekranı için açık
  const verifyOtpPublic = evaluateGuestAccess({
    pathname: "/api/site-auth/dogrula",
    searchParams: new URLSearchParams(),
    method: "POST",
    hasTourInviteGate: false,
    tourGuestSessionIds: [],
  });
  assert.equal(verifyOtpPublic.action, "allow");

  // Giriş ekranı Roma Kolezyumu ve mimari el çizimi herkese açık, diğer özel görseller kapalı olmalı
  assert.equal(
    evaluateGuestAccess({
      pathname: "/home/colosseum-login-sketch.webp",
      searchParams: new URLSearchParams(),
      method: "GET",
      hasTourInviteGate: false,
      tourGuestSessionIds: [],
    }).action,
    "allow",
  );
  assert.equal(
    evaluateGuestAccess({
      pathname: "/home/architectural-colonnade-sketch.webp",
      searchParams: new URLSearchParams(),
      method: "GET",
      hasTourInviteGate: false,
      tourGuestSessionIds: [],
    }).action,
    "allow",
  );
  assert.equal(
    evaluateGuestAccess({
      pathname: "/selvi-8ee10db5/secret.webp",
      searchParams: new URLSearchParams(),
      method: "GET",
      hasTourInviteGate: false,
      tourGuestSessionIds: [],
    }).action,
    "deny_api",
  );

  // Paylaşılan dokümantasyon ve sanal tur davetiyesi sınırlı erişimde kalmaya devam eder
  assert.equal(
    evaluateGuestAccess({
      pathname: "/p/abc123",
      searchParams: new URLSearchParams(),
      method: "GET",
      hasTourInviteGate: false,
      tourGuestSessionIds: [],
    }).action,
    "allow",
  );
  assert.equal(
    evaluateGuestAccess({
      pathname: "/sanal-tur/canli",
      searchParams: new URLSearchParams(`id=${VALID_TOUR_ID}`),
      method: "GET",
      hasTourInviteGate: false,
      tourGuestSessionIds: [VALID_TOUR_ID],
    }).action,
    "allow",
  );
  assert.equal(
    evaluateGuestAccess({
      pathname: "/sanal-tur/canli",
      searchParams: new URLSearchParams(`id=${OTHER_TOUR_ID}`),
      method: "GET",
      hasTourInviteGate: false,
      tourGuestSessionIds: [VALID_TOUR_ID],
    }).action,
    "redirect_login",
  );
});
