import rooms from "../../../../public/selvi/rooms.json";
import { SiteWalk } from "../santiye/site-walk";
export const metadata = { title: "Elektrik turu | Mustafa Selvi" };
export default async function SitePage({
  searchParams,
}: {
  searchParams: Promise<{ oda?: string }>;
}) {
  const { oda } = await searchParams;
  return (
    <SiteWalk
      electric
      rooms={rooms}
      initial={rooms.find((r) => r.id === Number(oda)) ?? rooms[9]}
    />
  );
}
