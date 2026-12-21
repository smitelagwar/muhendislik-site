// ============================================================================
// PUBLIC PAYLAŞIM VE İNDİRME SAYFASI (/p/[token]) — SINIRLI MİSAFİR GÖRÜNÜMÜ
// ============================================================================

import { Metadata } from "next";
import { cookies } from "next/headers";
import Link from "next/link";
import {
  ArrowLeft,
  Ban,
  Clock,
  FileQuestion,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import {
  getPublicShareInfo,
  verifyShareAccessJwt,
  type PublicShareResult,
} from "@/lib/dokumantasyon/public-share";
import { getSiteSession } from "@/lib/site-auth/server";
import { SharePasswordScreen } from "@/components/dokumantasyon/public/password-screen";
import { PublicShareDownloadView } from "@/components/dokumantasyon/public/download-view";
import { Button } from "@/components/ui/button";
import "../../dokumantasyon/dokumantasyon.css";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Dosya Paylaşımı | İnşa Blog",
  description: "Güvenli süreli dosya indirme bağlantısı",
  robots: {
    index: false,
    follow: false,
    nocache: true,
    noarchive: true,
    nosnippet: true,
  },
};

interface PublicSharePageProps {
  params: Promise<{ token: string }>;
}

function SharedHeader({ isSiteAdmin }: { isSiteAdmin: boolean }) {
  return (
    <header className="sticky top-0 z-30 border-b border-border/70 bg-background/90 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-2.5">
          <span className="flex h-7 w-7 items-center justify-center rounded border border-border bg-card font-mono text-xs font-bold text-foreground">
            İB
          </span>
          <span className="text-sm font-semibold text-foreground">İnşa Blog</span>
          <span className="hidden text-xs text-muted-foreground sm:inline">
            • Dosya Paylaşımı
          </span>
        </div>

        {isSiteAdmin ? (
          <Link
            href="/dokumantasyon"
            className="inline-flex items-center gap-1.5 rounded-md border border-border bg-card px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:border-amber-500/40 hover:text-amber-500"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Portala Dön</span>
          </Link>
        ) : (
          <span
            data-testid="public-share-limited-badge"
            className="inline-flex items-center gap-1.5 rounded-full border border-border bg-secondary/50 px-2.5 py-1 font-mono text-[11px] font-medium text-muted-foreground"
          >
            <ShieldCheck className="h-3.5 w-3.5 text-amber-500" aria-hidden="true" />
            <span>Sınırlı Paylaşım</span>
          </span>
        )}
      </div>
    </header>
  );
}

export default async function PublicSharePage({ params }: PublicSharePageProps) {
  const [{ token }, siteSession] = await Promise.all([params, getSiteSession()]);
  const isSiteAdmin = Boolean(siteSession);
  const shareInfo: PublicShareResult = await getPublicShareInfo(token).catch(
    () => ({
      status: "not_found",
      errorMessage: "Bu paylaşım bağlantısına şu anda erişilemiyor.",
    }),
  );

  // 1. Hata ve Geçersiz Durum Ekranları
  if (shareInfo.status !== "ok" || !shareInfo.link || !shareInfo.items) {
    return (
      <div className="min-h-screen bg-background">
        <SharedHeader isSiteAdmin={isSiteAdmin} />
        <div className="flex min-h-[75vh] items-center justify-center px-4 py-16">
          <div className="mx-auto w-full max-w-md space-y-4 rounded-2xl border border-border bg-card p-6 text-center shadow-2xl backdrop-blur-md sm:p-8">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-red-500/30 bg-red-500/10 text-red-500">
              {shareInfo.status === "expired" ? (
                <Clock className="h-7 w-7" />
              ) : shareInfo.status === "revoked" ? (
                <Ban className="h-7 w-7" />
              ) : shareInfo.status === "limit_reached" ? (
                <ShieldAlert className="h-7 w-7" />
              ) : (
                <FileQuestion className="h-7 w-7" />
              )}
            </div>

            <div className="space-y-1">
              <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
                {shareInfo.status === "expired"
                  ? "Bağlantının Süresi Doldu"
                  : shareInfo.status === "revoked"
                    ? "Bağlantı İptal Edildi"
                    : shareInfo.status === "limit_reached"
                      ? "İndirme Sınırına Ulaşıldı"
                      : "Bağlantı Bulunamadı"}
              </h1>
              <p className="text-xs text-muted-foreground sm:text-sm">
                {shareInfo.errorMessage ||
                  "Bu paylaşım bağlantısına şu anda erişilemiyor."}
              </p>
            </div>

            <div className="pt-2">
              <Link href={isSiteAdmin ? "/dokumantasyon" : "/giris"}>
                <Button variant="outline" size="sm" className="text-xs font-semibold">
                  {isSiteAdmin ? "Dokümantasyona Dön" : "Portal Girişi"}
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const link = shareInfo.link;

  // 2. Şifre Doğrulama Kontrolü
  if (link.password_hash) {
    const cookieStore = await cookies();
    const cookieJwt = cookieStore.get(`dok_share_${link.id}`)?.value;
    const isAuthorized = await verifyShareAccessJwt(cookieJwt, link.id);

    if (!isAuthorized) {
      return (
        <div className="min-h-screen bg-background">
          <SharedHeader isSiteAdmin={isSiteAdmin} />
          <div className="flex min-h-[75vh] items-center justify-center px-4 py-16">
            <SharePasswordScreen
              rawToken={token}
              title={link.title}
              totalFiles={shareInfo.totalFiles || 0}
            />
          </div>
        </div>
      );
    }
  }

  // 3. Doğrulanmış İndirme Görünümü
  return (
    <div className="min-h-screen bg-background">
      <SharedHeader isSiteAdmin={isSiteAdmin} />
      <div className="min-h-[75vh] px-4 py-8 sm:px-6 lg:px-8">
        <PublicShareDownloadView
          rawToken={token}
          link={link}
          items={shareInfo.items}
          totalFiles={shareInfo.totalFiles || 0}
          totalSizeBytes={shareInfo.totalSizeBytes || 0}
        />
      </div>
    </div>
  );
}
