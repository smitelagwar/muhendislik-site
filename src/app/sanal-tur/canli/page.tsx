import { BelgeAccountProvider } from "@/components/belge-hesap/account-provider";
import Studio from "./studio";
import "../sanal-tur.css";
export default function Page() {
  return (
    <BelgeAccountProvider>
      <Studio />
    </BelgeAccountProvider>
  );
}
