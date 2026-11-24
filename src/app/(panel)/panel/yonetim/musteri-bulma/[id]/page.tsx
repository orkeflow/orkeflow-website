import { redirect } from "next/navigation";

export default async function EskiKisi({ params }: PageProps<"/panel/yonetim/musteri-bulma/[id]">) {
  const { id } = await params;
  redirect(`/panel/yonetim/musteri-listesi/${encodeURIComponent(id)}`);
}
