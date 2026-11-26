// The survey form's Cloudflare Turnstile check (lib/turnstile), with Cloudflare's
// answers faked so it runs offline: `npm test`. It's checked against Cloudflare
// itself, with its test keys, in lookups.online-test.ts.
import assert from "node:assert/strict";
import { afterEach, describe, test } from "node:test";
import { handleSurveyPost } from "@/lib/surveyRequest";
import { passesTurnstile } from "@/lib/turnstile";

const SECRET = "secret-for-tests";
const realFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = realFetch;
});

/** Makes Cloudflare give `answer` (or fail to answer), and records what it was asked. */
function cloudflareAnswers(answer: { status?: number; body?: unknown } | "unreachable") {
  const asked: Record<string, unknown>[] = [];
  globalThis.fetch = async (_url, init) => {
    asked.push(JSON.parse(String(init?.body)));
    if (answer === "unreachable") throw new TypeError("fetch failed");
    return Response.json(answer.body ?? {}, { status: answer.status ?? 200 });
  };
  return asked;
}

describe("Turnstile lets a request through", () => {
  test("when it isn't set up (no secret key), without asking Cloudflare", async () => {
    const asked = cloudflareAnswers({ body: { success: false } });
    assert.equal(await passesTurnstile(undefined, undefined), true);
    assert.equal(asked.length, 0);
  });
  test("when Cloudflare says the pass is genuine", async () => {
    const asked = cloudflareAnswers({ body: { success: true } });
    assert.equal(await passesTurnstile("a-pass", SECRET, "203.0.113.7"), true);
    assert.deepEqual(asked[0], { secret: SECRET, response: "a-pass", remoteip: "203.0.113.7" });
  });
  test("when Cloudflare can't be reached", async () => {
    cloudflareAnswers("unreachable");
    assert.equal(await passesTurnstile("a-pass", SECRET), true);
  });
  test("when Cloudflare has a problem of its own", async () => {
    cloudflareAnswers({ status: 503 });
    assert.equal(await passesTurnstile("a-pass", SECRET), true);
    cloudflareAnswers({ body: { success: false, "error-codes": ["internal-error"] } });
    assert.equal(await passesTurnstile("a-pass", SECRET), true);
  });
});

describe("Turnstile turns a request away", () => {
  test("without a pass", async () => {
    const asked = cloudflareAnswers({ body: { success: true } });
    for (const pass of [undefined, "", 42, null, "x".repeat(2049)]) {
      assert.equal(await passesTurnstile(pass, SECRET), false, JSON.stringify(pass)?.slice(0, 20));
    }
    assert.equal(asked.length, 0, "without asking Cloudflare");
  });
  test("when Cloudflare says the pass isn't genuine, or has been used", async () => {
    for (const code of ["invalid-input-response", "timeout-or-duplicate"]) {
      cloudflareAnswers({ body: { success: false, "error-codes": [code] } });
      assert.equal(await passesTurnstile("a-pass", SECRET), false, code);
    }
  });
  test("when Cloudflare turns down the request itself (not an outage)", async () => {
    cloudflareAnswers({ status: 400, body: { success: false, "error-codes": ["bad-request"] } });
    assert.equal(await passesTurnstile("a-pass", SECRET), false);
  });
});

describe("the form's server checks Turnstile before anything else", () => {
  test("a request without a pass is turned away, and nothing is looked up or sent", async () => {
    const asked = cloudflareAnswers({ body: { success: true } });
    const request = new Request("http://localhost/api/survey", {
      method: "POST",
      body: JSON.stringify({
        name: "Daniel Szabo",
        business: "Test Ltd",
        email: "jo@gmail.com",
        phone: "07523 817995",
        postcode: "WN7 1AP",
        service: "Not sure yet",
        property: "Office",
      }),
    });
    const response = await handleSurveyPost(request, {
      TURNSTILE_SECRET_KEY: SECRET,
      RESEND_API_KEY: "test",
    });
    assert.equal(response.status, 403);
    assert.deepEqual(await response.json(), { ok: false, robot: true });
    assert.equal(asked.length, 0, "no lookups, no emails");
  });
});
