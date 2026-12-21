import { BelgeAccountProvider } from "@/components/belge-hesap/account-provider";
import { getSiteSession } from "@/lib/site-auth/server";
import Studio from "./studio";

export const dynamic = "force-dynamic";

export default async function Page() {
  const siteSession = await getSiteSession();
  return (
    <BelgeAccountProvider>
      <Studio isSiteAdmin={Boolean(siteSession)} />
    </BelgeAccountProvider>
  );
}
