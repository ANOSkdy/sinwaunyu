import "server-only";
import { connection } from "next/server";

// Keep the receiver deployable before the CMS is configured. Rebuild to switch modes.
export async function preparePublicPage() {
  if (process.env.SINWA_ISR_ENABLED !== "1") {
    await connection();
    return;
  }
  if (!process.env.REVALIDATE_SECRET?.trim()) {
    throw new Error("SINWA_ISR_ENABLED requires REVALIDATE_SECRET.");
  }
}
