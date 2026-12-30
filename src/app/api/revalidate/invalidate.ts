import { randomUUID, timingSafeEqual } from "node:crypto";

const fixedPages = ["/", "/company", "/service", "/rental", "/news", "/recruit"];
const detailPages = ["/news/[slug]", "/recruit/[slug]"];

export function invalidatePublicPages(
  request: Request,
  secret: string | undefined,
  invalidate: (path: string, type?: "page") => void,
) {
  const start = performance.now();
  const correlationId = randomUUID();

  function reply(status: number) {
    console.info({
      timestamp: new Date().toISOString(),
      status,
      elapsedMs: Math.round(performance.now() - start),
      correlationId,
    });
    return Response.json({ invalidated: status === 200 }, {
      status,
      headers: { "Cache-Control": "no-store", "X-Request-Id": correlationId },
    });
  }

  if (!secret?.trim()) return reply(503);
  const expected = Buffer.from(`Bearer ${secret}`);
  const actual = Buffer.from(request.headers.get("authorization") ?? "");
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) {
    return reply(401);
  }

  // The CMS never chooses a path. Include cached 404s and previously used slugs.
  try {
    for (const path of fixedPages) invalidate(path);
    for (const path of detailPages) invalidate(path, "page");
  } catch {
    return reply(500);
  }
  return reply(200);
}
