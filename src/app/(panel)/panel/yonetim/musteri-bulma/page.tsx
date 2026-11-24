import { redirect } from "next/navigation";

// Müşteri Bulma became Müşteri Listesi; old bookmarks land on the new page.
export default function EskiMusteriBulma() {
  redirect("/panel/yonetim/musteri-listesi");
}
