import { createHmac } from "node:crypto";

/** "sha256=<hex>" over the exact body; the engine (engine/orkeflow_engine/signing.py) checks the same header. */
export function signBody(body: string, secret: string): string {
  return `sha256=${createHmac("sha256", secret).update(body).digest("hex")}`;
}
