import type { Metadata } from "next";
import { redirect } from "next/navigation";
import {
  AdminSettingsPanel,
  type AdminOverviewData,
} from "@/components/site-auth/admin-settings-panel";
import { getEmailProviderStatus } from "@/lib/site-auth/email";
import { requireAdminSiteSession } from "@/lib/site-auth/server";
import {
  getSiteAuthSettings,
  listActiveOtpPreviews,
  listAllUsers,
  listRecentAuthAudits,
  toPublicUser,
} from "@/lib/site-auth/store";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Yönetici Ayarları | İnşa Blog",
  description:
    "Kullanıcı yönetimi, tek kullanımlık hesaplar ve 4 haneli e-posta doğrulama ayarları.",
  robots: {
    index: false,
    follow: false,
    nocache: true,
    noarchive: true,
  },
};

export default async function AdminSettingsPage() {
  const admin = await requireAdminSiteSession();
  if (!admin) {
    redirect("/");
  }

  const [users, settings, activeOtps, audits] = await Promise.all([
    listAllUsers(),
    getSiteAuthSettings(),
    listActiveOtpPreviews(),
    listRecentAuthAudits(30),
  ]);

  const initialData: AdminOverviewData = {
    currentUser: { username: admin.username, role: admin.role },
    users: users.map(toPublicUser),
    settings,
    emailProvider: getEmailProviderStatus(),
    activeOtps,
    audits,
  };

  return <AdminSettingsPanel initialData={initialData} />;
}
