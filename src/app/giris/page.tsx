import type { Metadata } from "next";
import { Instrument_Sans, Syne } from "next/font/google";
import { redirect } from "next/navigation";
import { LoginScreen } from "@/components/site-auth/login-screen";
import { sanitizeNextPath } from "@/lib/site-auth/policy";
import { getSiteSession } from "@/lib/site-auth/server";

const instrumentSans = Instrument_Sans({
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-login-sans",
  display: "swap",
});

const syne = Syne({
  subsets: ["latin", "latin-ext"],
  weight: ["500", "600", "700"],
  variable: "--font-login-heading",
  display: "swap",
});

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Giriş | İnşa Blog",
  description: "Mühendis & Mimar Portalı özel çalışma alanı girişi.",
  robots: {
    index: false,
    follow: false,
    nocache: true,
    noarchive: true,
    nosnippet: true,
  },
};

interface LoginPageProps {
  searchParams: Promise<{ next?: string; reason?: string }>;
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const params = await searchParams;
  const nextPath = sanitizeNextPath(params.next);

  const existingSession = await getSiteSession();
  if (existingSession) {
    redirect(nextPath);
  }

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className={`${instrumentSans.variable} ${syne.variable} font-[var(--font-login-sans),var(--font-sans),sans-serif] focus:outline-none`}
    >
      <LoginScreen nextPath={nextPath} reason={params.reason} />
    </main>
  );
}
