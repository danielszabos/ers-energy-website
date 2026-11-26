// Cloudflare Turnstile in the visitor's browser: Cloudflare checks they're a
// person and gives the survey form a one-time pass to send, which the server
// checks (lib/turnstile). "Interaction-only": most people see nothing, and only
// visitors Cloudflare isn't sure about are shown a box to tick.
import { useCallback, useEffect, useRef } from "react";

type TurnstileApi = {
  render(container: HTMLElement, options: Record<string, unknown>): string;
  reset(widgetId: string): void;
  remove(widgetId: string): void;
};

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

const SCRIPT = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
// How long sending waits for a pass that isn't ready yet: long enough for a
// visitor to tick the box if Cloudflare asks them to.
const WAIT_MS = 30_000;

let loading: Promise<TurnstileApi> | undefined;

/** Loads Cloudflare's script once, however many times it's asked for. */
function loadTurnstile(): Promise<TurnstileApi> {
  loading ??= new Promise((resolve, reject) => {
    if (window.turnstile) return resolve(window.turnstile);
    const script = document.createElement("script");
    script.src = SCRIPT;
    script.async = true;
    script.onload = () =>
      window.turnstile ? resolve(window.turnstile) : reject(new Error("Turnstile didn't load"));
    script.onerror = () => {
      loading = undefined;
      reject(new Error("Turnstile didn't load"));
    };
    document.head.append(script);
  });
  return loading;
}

/**
 * Puts Turnstile in `containerRef`'s element while `active`. `getPass` gives
 * the pass to send with the form, waiting for it if it isn't ready yet: "" when
 * Turnstile isn't set up (no site key), undefined if no pass came. Each pass
 * works once, so `reset` asks for a new one after the form has been sent.
 */
export function useTurnstile(siteKey: string | undefined, active: boolean) {
  const containerRef = useRef<HTMLDivElement>(null);
  const widget = useRef<{ api: TurnstileApi; id: string } | null>(null);
  const pass = useRef<string | undefined>(undefined);
  const waiting = useRef<((pass: string | undefined) => void)[]>([]);

  useEffect(() => {
    const container = containerRef.current;
    if (!siteKey || !active || !container) return;
    let cancelled = false;
    loadTurnstile()
      .then((api) => {
        if (cancelled) return;
        const id = api.render(container, {
          sitekey: siteKey,
          appearance: "interaction-only",
          size: "flexible",
          theme: "light",
          callback: (token: string) => {
            pass.current = token;
            for (const resolve of waiting.current.splice(0)) resolve(token);
          },
          "expired-callback": () => {
            pass.current = undefined;
          },
          // Cloudflare couldn't vouch for the visitor (it keeps trying on its
          // own). Anyone waiting to send is told straight away, rather than
          // after the full wait. Handling it here also stops Turnstile
          // reporting it as an error in the browser.
          "error-callback": () => {
            pass.current = undefined;
            for (const resolve of waiting.current.splice(0)) resolve(undefined);
            return true;
          },
        });
        widget.current = { api, id };
      })
      // No pass will come: sending says so once it's waited.
      .catch(() => {});
    return () => {
      cancelled = true;
      widget.current?.api.remove(widget.current.id);
      widget.current = null;
      pass.current = undefined;
    };
  }, [siteKey, active]);

  const getPass = useCallback((): Promise<string | undefined> => {
    if (!siteKey) return Promise.resolve("");
    if (pass.current) return Promise.resolve(pass.current);
    return new Promise((resolve) => {
      waiting.current.push(resolve);
      setTimeout(() => resolve(undefined), WAIT_MS);
    });
  }, [siteKey]);

  const reset = useCallback(() => {
    pass.current = undefined;
    if (widget.current) widget.current.api.reset(widget.current.id);
  }, []);

  return { containerRef, getPass, reset };
}
