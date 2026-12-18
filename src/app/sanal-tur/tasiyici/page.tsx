import Link from "next/link";
import { ArrowLeft, HardHat } from "lucide-react";

export const metadata = { title: "Taşıyıcı sistem | Mustafa Selvi" };
export default function Structure() {
  return (
    <div
      style={{
        height: "100dvh",
        display: "flex",
        flexDirection: "column",
        background: "#132f3e",
        color: "white",
      }}
    >
      <nav
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          padding: "12px 3vw",
          fontSize: 14,
        }}
      >
        <Link href="/sanal-tur" className="inline-flex items-center gap-2">
          <ArrowLeft size={17} /> Sanal Tur
        </Link>
        <Link
          href="/sanal-tur/santiye"
          className="inline-flex items-center gap-2"
        >
          <HardHat size={18} /> Şantiyeyi gez
        </Link>
      </nav>
      <iframe
        title="Mustafa Selvi kiriş ve duvar yerleşimi"
        src="/selvi-santiye/kirisler.html"
        style={{ border: 0, width: "100%", flex: 1, minHeight: 0 }}
      />
    </div>
  );
}
