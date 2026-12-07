// Privacy-friendly traffic statistics with PostHog (EU cloud).
//
// Cookieless: nothing is stored on the visitor's device (no cookies, no
// local/session storage); PostHog counts visitors with a daily-rotating hash
// computed on its servers, so no consent banner is needed. Only page views
// and page leaves are sent. Everything else the SDK can do is switched off
// here, in code: click autocapture, session recording, heatmaps, dead/rage
// clicks, exceptions, performance/web vitals, surveys, feature flags, person
// profiles. URLs lose their query strings and fragments, the referrer is
// reduced to its origin, and screen/window size, time zone and language are
// dropped: events carry only the page, the referring site and the browser /
// OS / device type (from the user agent every request sends anyway).
//
// Project settings that belong to this (PostHog → Settings → Project):
// "Enable cookieless tracking" ON (otherwise these events are dropped) and
// "IP data capture configuration" set to discard client IPs.
//
// posthog-js is a separate chunk, fetched only after the page's load event
// once the browser is idle, so it never delays the first render or competes
// with the home page's intro. The app only talks to the facade below, which
// keeps calls in memory until the SDK is there.

type BeforeSend = { properties?: Record<string, unknown> } | null;

const strip = (url: unknown) => {
  if (typeof url !== "string" || !url) return url;
  try {
    const u = new URL(url);
    return u.origin + u.pathname;
  } catch {
    return url.split(/[?#]/)[0];
  }
};
const originOnly = (url: unknown) => {
  if (typeof url !== "string" || !url || url === "$direct") return url;
  try {
    return new URL(url).origin;
  } catch {
    return url;
  }
};

// ── Facade ──────────────────────────────────────────────────────────────────
// The app talks to this, never to posthog-js directly: calls made before the
// SDK has arrived wait in memory (in order) and are replayed once it's ready.
// When analytics is off (local builds, tests, no token) they're dropped.

type Props = Record<string, string | number | boolean | null>;
type Call = { event: string; props?: Props };
let ph: { capture: (event: string, props?: Props) => void } | null = null;
let queue: Call[] | null = []; // null: analytics off, nothing is kept
const MAX_QUEUED = 50;

export const analytics = {
  capture(event: string, props?: Props) {
    if (ph) return ph.capture(event, props);
    if (queue && queue.length < MAX_QUEUED) queue.push({ event, props });
  },
};

/**
 * A page view, recorded with the page it happened on: one on load and one per
 * client-side route change (sent later if the SDK hasn't arrived yet)
 */
export function pageview() {
  analytics.capture("$pageview", { $current_url: location.href, $pathname: location.pathname });
}

const DROP = [
  "$screen_height",
  "$screen_width",
  "$viewport_height",
  "$viewport_width",
  "$timezone",
  "$timezone_offset",
  "$browser_language",
  "$browser_language_prefix",
];

export function startAnalytics() {
  const token = import.meta.env.VITE_POSTHOG_PROJECT_TOKEN as string | undefined;
  const host = import.meta.env.VITE_POSTHOG_HOST as string | undefined;
  const off = () => void (queue = null);
  if (!token || !host || typeof window === "undefined") return off();
  if (!/^(www\.)?mateffy\.me$/.test(location.hostname)) return off(); // no stats from local builds or previews
  if (navigator.webdriver) return off(); // nor from automated browsers (tests)

  const go = () =>
    // the slim core without extensions (replay, surveys, heatmaps…: all off
    // anyway); page views after client-side navigation come from pageview()
    void import("posthog-js/dist/module.slim.no-external").then(({ default: posthog }) => {
      posthog.init(token, {
        api_host: host, // p.mateffy.me: PostHog's managed proxy (EU)
        ui_host: "https://eu.posthog.com",
        defaults: "2026-08-30",
        cookieless_mode: "always",
        persistence: "memory",
        person_profiles: "never",
        capture_pageview: false, // pageview() records them, with the right URL even when queued
        capture_pageleave: true,
        autocapture: false,
        rageclick: false,
        capture_dead_clicks: false,
        capture_heatmaps: false,
        capture_exceptions: false,
        capture_performance: false,
        disable_session_recording: true,
        disable_surveys: true,
        advanced_disable_flags: true,
        respect_dnt: true, // a browser that sends Do Not Track sends nothing here
        before_send: (event: BeforeSend) => {
          const p = event?.properties;
          if (p) {
            // only what any page request carries: no screen/window size, time
            // zone or language read from the device
            for (const k of DROP) delete p[k];
            for (const k of ["$current_url", "$initial_current_url"]) if (k in p) p[k] = strip(p[k]);
            for (const k of ["$referrer", "$initial_referrer"]) if (k in p) p[k] = originOnly(p[k]);
          }
          return event as never;
        },
      });
      ph = posthog;
      const pending = queue ?? [];
      queue = [];
      for (const c of pending) posthog.capture(c.event, c.props);
    }, off); // blocked or failed download: stop queueing

  pageview(); // the landing page, queued until the SDK is here

  const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number };
  const idle = () => (w.requestIdleCallback ? w.requestIdleCallback(go, { timeout: 4000 }) : setTimeout(go, 2000));
  if (document.readyState === "complete") idle();
  else window.addEventListener("load", idle, { once: true });
}
