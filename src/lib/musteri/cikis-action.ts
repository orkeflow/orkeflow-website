"use server";

import { cikisYap } from "./cikis";

export type CikisState = { sonuc?: "tamam" | "yok" | "hata" };

export async function cikisFormu(_prev: CikisState, fd: FormData): Promise<CikisState> {
  return { sonuc: await cikisYap(String(fd.get("jeton") ?? "")) };
}
