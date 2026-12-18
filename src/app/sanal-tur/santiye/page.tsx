import rooms from "../../../../public/selvi/rooms.json";
import { SiteWalk } from "./site-walk";
export const metadata = { title: "Şantiye turu | Mustafa Selvi" };
export default async function SitePage({
  searchParams,
}: {
  searchParams: Promise<{ oda?: string }>;
}) {
  const { oda } = await searchParams;
  return (
    <SiteWalk
      rooms={rooms}
      initial={rooms.find((r) => r.id === Number(oda)) ?? rooms[9]}
    />
  );
}
