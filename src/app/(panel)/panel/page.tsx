import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth/dal";
import { panelHomeFor } from "@/lib/auth/redirects";

export default async function PanelHome() {
  const user = await requireUser();
  redirect(panelHomeFor(user.role));
}
