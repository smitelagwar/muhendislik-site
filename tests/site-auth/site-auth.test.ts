import assert from "node:assert/strict";
import test from "node:test";
import {
  signSiteSessionToken,
  signTourGuestToken,
  signTourInviteGateToken,
  verifySiteCredentials,
  verifySiteSessionToken,
  verifyTourGuestToken,
  verifyTourInviteGateToken,
} from "../../src/lib/site-auth/crypto";
import {
  buildLoginRedirectUrl,
  evaluateGuestAccess,
  sanitizeNextPath,
} from "../../src/lib/site-auth/policy";

const VALID_TOUR_ID = "11111111-2222-4333-8444-555555555555";
const OTHER_TOUR_ID = "aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee";

test("verifySiteCredentials varsayılan admin / 5713 bilgilerini doğrular ve hatalıları reddeder", async () => {
  const ok1 = await verifySiteCredentials("admin", "5713");
  assert.equal(ok1.valid, true);
  assert.equal(ok1.canonicalUsername, "admin");

  const okCase = await verifySiteCredentials("  Admin ", "5713");
  assert.equal(okCase.valid, true);

  const wrongPass = await verifySiteCredentials("admin", "5714");
  assert.equal(wrongPass.valid, false);

  const wrongUser = await verifySiteCredentials("root", "5713");
  assert.equal(wrongUser.valid, false);

  const empty = await verifySiteCredentials("", "");
  assert.equal(empty.valid, false);
});

test("JWT oturum ve misafir token türleri birbirinden kesin olarak ayrılır", async () => {
  const rememberToken = await signSiteSessionToken({ username: "admin", remember: true });
  const verifiedRemember = await verifySiteSessionToken(rememberToken);
  assert.ok(verifiedRemember);
  assert.equal(verifiedRemember.username, "admin");
  assert.equal(verifiedRemember.remember, true);
  assert.ok(verifiedRemember.exp - verifiedRemember.iat >= 60 * 60 * 24 * 179);

  const shortToken = await signSiteSessionToken({ username: "admin", remember: false });
  const verifiedShort = await verifySiteSessionToken(shortToken);
  assert.ok(verifiedShort);
  assert.equal(verifiedShort.remember, false);
  assert.ok(verifiedShort.exp - verifiedShort.iat <= 60 * 60 * 25);

  const tourGuestToken = await signTourGuestToken([VALID_TOUR_ID]);
  assert.equal(await verifySiteSessionToken(tourGuestToken), null);
  const verifiedGuest = await verifyTourGuestToken(tourGuestToken);
  assert.deepEqual(verifiedGuest?.sessionIds, [VALID_TOUR_ID]);

  const inviteGateToken = await signTourInviteGateToken();
  assert.equal(await verifySiteSessionToken(inviteGateToken), null);
  assert.equal(await verifyTourGuestToken(inviteGateToken), null);
  assert.equal(await verifyTourInviteGateToken(inviteGateToken), true);

  assert.equal(await verifySiteSessionToken(`${rememberToken}tampered`), null);
});

test("sanitizeNextPath açık yönlendirmeleri ve giriş döngülerini engeller", () => {
  assert.equal(sanitizeNextPath("/hesaplamalar/tahmini-insaat-alani?il=istanbul"), "/hesaplamalar/tahmini-insaat-alani?il=istanbul");
  assert.equal(sanitizeNextPath("https://evil.example/steal"), "/");
  assert.equal(sanitizeNextPath("//evil.example/steal"), "/");
  assert.equal(sanitizeNextPath("/\\evil.example"), "/");
  assert.equal(sanitizeNextPath("/giris?next=/"), "/");
  assert.equal(sanitizeNextPath("/kayit"), "/");
  assert.equal(sanitizeNextPath("/api/dokumantasyon/items"), "/");
  assert.equal(buildLoginRedirectUrl("/", ""), "/giris");
  assert.equal(
    buildLoginRedirectUrl("/hesaplamalar", "?tab=1"),
    "/giris?next=%2Fhesaplamalar%3Ftab%3D1",
  );
});

test("Oturumsuz ziyaretçi site sayfalarına ve dahili API'lere giremez", () => {
  const blockedPages = [
    "/",
    "/hesaplamalar",
    "/hesaplamalar/tahmini-insaat-alani",
    "/dokumantasyon",
    "/dokumantasyon/dosya/file-123",
    "/sanal-tur",
    "/sanal-tur/proje/mustafa-selvi",
    "/sanal-tur/elektrik",
    "/sanal-tur/canli",
    "/belgeler",
    "/3d-kutuphane",
    "/ingilizce",
    "/kategori/araclar",
    "/mevzuat/arsiv/tbdy-2018",
    "/iletisim",
    "/p/",
    "/p/a/b",
    "/b/",
  ];

  for (const pathname of blockedPages) {
    const decision = evaluateGuestAccess({
      pathname,
      searchParams: new URLSearchParams(),
      method: "GET",
      hasTourInviteGate: false,
      tourGuestSessionIds: [],
    });
    assert.equal(decision.action, "redirect_login", `Beklenen yönlendirme: ${pathname}`);
  }

  const blockedApisAndAssets = [
    { path: "/api/dokumantasyon/items", method: "GET" },
    { path: "/api/dokumantasyon/files/123", method: "GET" },
    { path: "/api/sanal-tur", method: "GET" },
    { path: "/api/sanal-tur/canli", method: "GET" },
    { path: "/api/sanal-tur/canli", method: "POST" },
    { path: "/api/sanal-tur/canli-baslat", method: "POST" },
    { path: "/api/sanal-tur/surumler", method: "GET" },
    { path: "/api/belgeler/paylasim", method: "POST" },
    { path: "/api/belgeler/paylasim/kota", method: "GET" },
    { path: "/api/belgeler/paylasim/islem/req-1", method: "GET" },
    { path: "/api/belgeler/hesap/oturum", method: "GET" },
    { path: "/api/belgeler/hesap/profil", method: "GET" },
    { path: "/api/belgeler/hesap/kullanicilar", method: "GET" },
    { path: "/api/search", method: "GET" },
    { path: "/sitemap.xml", method: "GET" },
    { path: "/selvi-8ee10db5/rooms.json", method: "GET" },
    { path: "/selvi-cephe/cephe.glb", method: "GET" },
    { path: "/home/architectural-colonnade-sketch.webp", method: "GET" },
  ];

  for (const item of blockedApisAndAssets) {
    const decision = evaluateGuestAccess({
      pathname: item.path,
      searchParams: new URLSearchParams(),
      method: item.method,
      hasTourInviteGate: false,
      tourGuestSessionIds: [],
    });
    assert.equal(decision.action, "deny_api", `Beklenen 401: ${item.method} ${item.path}`);
  }
});

test("Dokümantasyon ve Belgeler paylaşım bağlantıları sınırlı şekilde açılır", () => {
  const allowedShareRequests = [
    { path: "/p/abc123token", method: "GET" },
    { path: "/api/dokumantasyon/public/verify-password", method: "POST" },
    { path: "/api/dokumantasyon/public/download/abc123token/item-1", method: "GET" },
    { path: "/api/dokumantasyon/public/zip/abc123token", method: "GET" },
    { path: "/api/public/cad-v2/prepare", method: "POST" },
    { path: "/b/belgeToken999", method: "GET" },
    { path: "/api/belgeler/paylasim/belgeToken999", method: "GET" },
    { path: "/api/belgeler/paylasim/belgeToken999/pdf", method: "GET" },
  ];

  for (const req of allowedShareRequests) {
    const decision = evaluateGuestAccess({
      pathname: req.path,
      searchParams: new URLSearchParams(),
      method: req.method,
      hasTourInviteGate: false,
      tourGuestSessionIds: [],
    });
    assert.equal(decision.action, "allow", `Beklenen izin: ${req.method} ${req.path}`);
  }

  // Paylaşım token ucu üzerinde yazma isteği engellenir
  const postBelgeShare = evaluateGuestAccess({
    pathname: "/api/belgeler/paylasim/belgeToken999",
    searchParams: new URLSearchParams(),
    method: "POST",
    hasTourInviteGate: false,
    tourGuestSessionIds: [],
  });
  assert.equal(postBelgeShare.action, "deny_api");
});

test("Sanal Tur davet bağlantısı yalnızca ilgili canlı tura sınırlı erişim verir", () => {
  // 1. Davet giriş sayfası izinli ve davet kapısı çerezi tetikler
  const katil = evaluateGuestAccess({
    pathname: "/sanal-tur/katil",
    searchParams: new URLSearchParams(),
    method: "GET",
    hasTourInviteGate: false,
    tourGuestSessionIds: [],
  });
  assert.equal(katil.action, "allow");
  assert.equal(katil.issueTourInviteGate, true);

  // 2. Davet kapısı varken katılımcı giriş/kayıt izinli ama profil/admin engelli
  const guestAuth = evaluateGuestAccess({
    pathname: "/api/belgeler/hesap/giris",
    searchParams: new URLSearchParams(),
    method: "POST",
    hasTourInviteGate: true,
    tourGuestSessionIds: [],
  });
  assert.equal(guestAuth.action, "allow");

  const guestProfileBlocked = evaluateGuestAccess({
    pathname: "/api/belgeler/hesap/profil",
    searchParams: new URLSearchParams(),
    method: "GET",
    hasTourInviteGate: true,
    tourGuestSessionIds: [VALID_TOUR_ID],
  });
  assert.equal(guestProfileBlocked.action, "deny_api");

  // 3. Katılınan tur kimliğiyle /sanal-tur/canli?id=... ve sahne varlıkları izinli
  const allowedTourPage = evaluateGuestAccess({
    pathname: "/sanal-tur/canli",
    searchParams: new URLSearchParams(`id=${VALID_TOUR_ID}`),
    method: "GET",
    hasTourInviteGate: false,
    tourGuestSessionIds: [VALID_TOUR_ID],
  });
  assert.equal(allowedTourPage.action, "allow");

  const allowedTourApi = evaluateGuestAccess({
    pathname: `/api/sanal-tur/canli/${VALID_TOUR_ID}/signal`,
    searchParams: new URLSearchParams(),
    method: "POST",
    hasTourInviteGate: false,
    tourGuestSessionIds: [VALID_TOUR_ID],
  });
  assert.equal(allowedTourApi.action, "allow");

  const allowedSceneAsset = evaluateGuestAccess({
    pathname: "/selvi-8ee10db5/rooms.json",
    searchParams: new URLSearchParams(),
    method: "GET",
    hasTourInviteGate: false,
    tourGuestSessionIds: [VALID_TOUR_ID],
  });
  assert.equal(allowedSceneAsset.action, "allow");

  // 4. Farklı tur kimliği veya portalın geri kalanı KESİNLİKLE engelli
  const otherTourPage = evaluateGuestAccess({
    pathname: "/sanal-tur/canli",
    searchParams: new URLSearchParams(`id=${OTHER_TOUR_ID}`),
    method: "GET",
    hasTourInviteGate: false,
    tourGuestSessionIds: [VALID_TOUR_ID],
  });
  assert.equal(otherTourPage.action, "redirect_login");

  const otherTourApi = evaluateGuestAccess({
    pathname: `/api/sanal-tur/canli/${OTHER_TOUR_ID}`,
    searchParams: new URLSearchParams(),
    method: "GET",
    hasTourInviteGate: false,
    tourGuestSessionIds: [VALID_TOUR_ID],
  });
  assert.equal(otherTourApi.action, "deny_api");

  const escapeToHome = evaluateGuestAccess({
    pathname: "/",
    searchParams: new URLSearchParams(),
    method: "GET",
    hasTourInviteGate: true,
    tourGuestSessionIds: [VALID_TOUR_ID],
  });
  assert.equal(escapeToHome.action, "redirect_login");

  const escapeToSanalTur = evaluateGuestAccess({
    pathname: "/sanal-tur",
    searchParams: new URLSearchParams(),
    method: "GET",
    hasTourInviteGate: true,
    tourGuestSessionIds: [VALID_TOUR_ID],
  });
  assert.equal(escapeToSanalTur.action, "redirect_login");
});
