import { revalidatePath } from "next/cache";
import { invalidatePublicPages } from "./invalidate";

export const runtime = "nodejs";

export function POST(request: Request) {
  return invalidatePublicPages(request, process.env.REVALIDATE_SECRET, revalidatePath);
}

function methodNotAllowed() {
  return new Response(null, {
    status: 405,
    headers: { Allow: "POST", "Cache-Control": "no-store" },
  });
}

export {
  methodNotAllowed as GET,
  methodNotAllowed as HEAD,
  methodNotAllowed as PUT,
  methodNotAllowed as PATCH,
  methodNotAllowed as DELETE,
  methodNotAllowed as OPTIONS,
};
