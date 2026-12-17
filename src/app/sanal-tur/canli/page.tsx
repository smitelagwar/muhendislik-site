import { BelgeAccountProvider } from "@/components/belge-hesap/account-provider";
import Studio from "./studio";
export default function Page() {
  return (
    <BelgeAccountProvider>
      <Studio />
    </BelgeAccountProvider>
  );
}
