// Cloudflare Turnstile, which keeps bots off the survey form. In the visitor's
// browser, Cloudflare checks they're a person and gives the form a one-time
// pass (components/contact/turnstile.ts); here the server asks Cloudflare
// whether the pass is genuine before doing anything with the request. Set up
// by two settings (see .env.example): NEXT_PUBLIC_TURNSTILE_SITE_KEY for the
// browser and TURNSTILE_SECRET_KEY for this check. Without the secret, there's
// no check. Nothing but fetch, so it runs on Vercel and in a Cloudflare Worker.

const VERIFY = "https://challenges.cloudflare.com/turnstile/v0/siteverify";

/**
 * Whether a request's Turnstile pass lets it through: always when Turnstile
 * isn't set up (no secret key), never without a pass, and otherwise when
 * Cloudflare says it's genuine. Each pass works once and for five minutes.
 *
 * If Cloudflare can't be asked (it's down or slow), the request goes through:
 * better than turning a customer away because of a hiccup. A bot can't cause
 * that by sending a bad pass: that's a "no" from Cloudflare, not an outage.
 */
export async function passesTurnstile(
  pass: unknown,
  secret: string | undefined,
  ip?: string | null,
): Promise<boolean> {
  if (!secret) return true;
  if (typeof pass !== "string" || pass === "" || pass.length > 2048) return false;

  let response: Response;
  try {
    response = await fetch(VERIFY, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ secret, response: pass, ...(ip ? { remoteip: ip } : {}) }),
      signal: AbortSignal.timeout(5000),
    });
  } catch {
    return true;
  }
  if (response.status >= 500) return true;
  const result = (await response.json().catch(() => ({}))) as {
    success?: boolean;
    "error-codes"?: string[];
  };
  // "internal-error" is a problem at Cloudflare's end, not the visitor's.
  return result.success === true || (result["error-codes"] ?? []).includes("internal-error");
}
