"use client";

import { useEffect, useRef } from "react";

// Client half of lib/formGuard.ts: the honeypot field and the Turnstile widget.

/**
 * A field humans never see. It is moved off-screen with CSS (not type="hidden",
 * which bots skip), kept out of the tab order and hidden from screen readers.
 * Bots that fill every input fill this too, and the server drops the submission.
 */
export function Honeypot({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return (
    <div aria-hidden="true" style={{ position: "absolute", left: "-10000px", top: "auto", width: 1, height: 1, overflow: "hidden" }}>
      <label>
        Website
        <input type="text" name="website" tabIndex={-1} autoComplete="off" value={value} onChange={(e) => onChange(e.target.value)} />
      </label>
    </div>
  );
}

const SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
const SCRIPT_URL = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";

interface TurnstileApi {
  render: (el: HTMLElement, options: Record<string, unknown>) => string;
  reset: (id: string) => void;
  remove: (id: string) => void;
}
declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

let scriptPromise: Promise<TurnstileApi> | null = null;
function loadTurnstile() {
  scriptPromise ??= new Promise((resolve, reject) => {
    if (window.turnstile) return resolve(window.turnstile);
    const script = document.createElement("script");
    script.src = SCRIPT_URL;
    script.async = true;
    script.onload = () => (window.turnstile ? resolve(window.turnstile) : reject(new Error("Turnstile failed to load")));
    script.onerror = () => {
      scriptPromise = null;
      reject(new Error("Turnstile failed to load"));
    };
    document.head.appendChild(script);
  });
  return scriptPromise;
}

/** True when the site key is set, i.e. the forms should wait for a Turnstile token. */
export const turnstileEnabled = Boolean(SITE_KEY);

/**
 * Cloudflare Turnstile in managed mode: invisible for most visitors, showing a
 * checkbox only when Cloudflare isn't sure. Hands the token to `onToken`
 * ("" when it expires). Change `resetKey` after each submit: tokens work once.
 */
export function Turnstile({
  onToken,
  resetKey,
  action,
  className = "",
}: {
  onToken: (token: string) => void;
  resetKey: number;
  action: string;
  className?: string;
}) {
  const container = useRef<HTMLDivElement>(null);
  const callback = useRef(onToken);
  callback.current = onToken;

  useEffect(() => {
    if (!SITE_KEY || !container.current) return;
    let widgetId: string | null = null;
    let cancelled = false;

    loadTurnstile()
      .then((turnstile) => {
        if (cancelled || !container.current) return;
        widgetId = turnstile.render(container.current, {
          sitekey: SITE_KEY,
          action,
          appearance: "interaction-only",
          callback: (token: string) => callback.current(token),
          "expired-callback": () => callback.current(""),
          "error-callback": () => callback.current(""),
        });
      })
      .catch((error) => console.error(error));

    return () => {
      cancelled = true;
      callback.current("");
      if (widgetId && window.turnstile) window.turnstile.remove(widgetId);
    };
  }, [resetKey, action]);

  if (!SITE_KEY) return null;
  return <div ref={container} className={`flex justify-center empty:hidden ${className}`} />;
}
