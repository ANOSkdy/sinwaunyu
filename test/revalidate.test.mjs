import assert from "node:assert/strict";
import test from "node:test";
import { invalidatePublicPages } from "../src/app/api/revalidate/invalidate.ts";

function request(authorization) {
  return new Request("https://example.invalid/api/revalidate?path=/contact", {
    method: "POST",
    headers: authorization ? { authorization } : {},
    body: JSON.stringify({ path: "/sitemap.xml", tag: "other" }),
  });
}

test("missing configuration and invalid credentials never invalidate pages", async () => {
  const calls = [];
  for (const [secret, authorization, status] of [
    [undefined, "Bearer any", 503],
    ["  ", "Bearer any", 503],
    ["test", undefined, 401],
    ["test", "Bearer fail", 401],
    ["test", "Bearer x", 401],
    ["test", "Basic test", 401],
  ]) {
    const response = invalidatePublicPages(request(authorization), secret, (...args) => calls.push(args));
    assert.equal(response.status, status);
    assert.equal(response.headers.get("cache-control"), "no-store");
    assert.deepEqual(await response.json(), { invalidated: false });
  }
  assert.deepEqual(calls, []);
});

test("retries only invalidate the six public pages and two page patterns", async () => {
  const calls = [];
  const expected = [
    ["/"], ["/company"], ["/service"], ["/rental"], ["/news"], ["/recruit"],
    ["/news/[slug]", "page"], ["/recruit/[slug]", "page"],
  ];
  for (let attempt = 0; attempt < 2; attempt++) {
    const response = invalidatePublicPages(request("Bearer test"), "test", (...args) => calls.push(args));
    assert.equal(response.status, 200);
    assert.equal(response.headers.get("cache-control"), "no-store");
    assert.deepEqual(await response.json(), { invalidated: true });
  }
  assert.deepEqual(calls, [...expected, ...expected]);
});

test("exceptions fail closed without logging the token, body or exception", async (t) => {
  const log = t.mock.method(console, "info", () => {});
  const response = invalidatePublicPages(request("Bearer test"), "test", () => {
    throw new Error("sensitive details");
  });
  assert.equal(response.status, 500);
  assert.deepEqual(await response.json(), { invalidated: false });
  const [entry] = log.mock.calls[0].arguments;
  assert.deepEqual(Object.keys(entry).sort(), ["correlationId", "elapsedMs", "status", "timestamp"]);
  assert.equal(entry.correlationId, response.headers.get("x-request-id"));
  assert.doesNotMatch(JSON.stringify(entry), /test|sensitive|sitemap/);
});
