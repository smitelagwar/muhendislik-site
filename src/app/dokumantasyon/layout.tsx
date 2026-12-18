import { DokWorkspaceSessionProvider } from "@/components/dokumantasyon/drive-v3/workspace-session";
import "./dokumantasyon.css";
export default function DokumantasyonLayout({ children }: { children: React.ReactNode }) {
  return <DokWorkspaceSessionProvider>{children}</DokWorkspaceSessionProvider>;
}
