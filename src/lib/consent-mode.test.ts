import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";

import {
  EEA_UK_REGIONS,
  buildConsentBootstrap,
  pickStoredConsent,
  normaliseStoredConsent,
  gaClientIdFromCookies,
  syncConsentOnMount,
  updateConsentMode,
} from "./consent-mode.ts";
import { trackEvent } from "./analytics.ts";

function runBootstrap(opts: {
  stored?: string;
  gtmOnly?: boolean;
  cookie?: string;
  nonce?: string;
  cookiesEnabled?: boolean;
  /** Document state when the bootstrap runs; "complete" by default. */
  readyState?: string;
  /** Leaves the load listener and idle callbacks pending (see deferral test). */
  hold?: boolean;
}) {
  const requests: unknown[] = [];
  const loadListeners: (() => void)[] = [];
  const storageListeners: ((e: { key: string }) => void)[] = [];
  const pageshowListeners: (() => void)[] = [];
  const idleQueue: (() => void)[] = [];
  const interactionListeners: (() => void)[] = [];
  const timers: (() => void)[] = [];
  const idleOptions: unknown[] = [];
  const dataLayer: unknown[] = [];
  const scripts: { src: string; nonce?: string }[] = [];
  const policies: string[] = [];
  let reloads = 0;
  const head = {
    appendChild(el: { src: string; nonce?: string; httpEquiv?: string; content: string }) {
      if (el.httpEquiv === "Content-Security-Policy") policies.push(el.content);
      else scripts.push(el);
    },
  };
  const sandbox = {
    window: {
      location: { reload() { reloads++; } },
      fetch: async (input: unknown) => {
        requests.push(input);
        return new Response("ok");
      },
      addEventListener: (type: string, fn: () => void) => {
        if (type === "load") loadListeners.push(fn);
        else if (type === "storage") storageListeners.push(fn);
        else if (type === "pageshow") pageshowListeners.push(fn);
        else interactionListeners.push(fn);
      },
      removeEventListener: () => {},
      setTimeout: (fn: () => void) => {
        timers.push(fn);
        return timers.length;
      },
      requestIdleCallback: (fn: () => void, options: unknown) => {
        idleOptions.push(options);
        idleQueue.push(fn);
      },
    },
    document: {
      baseURI: "https://ridger.ch/fr/",
      cookie: opts.cookie || "",
      head,
      documentElement: head,
      readyState: opts.readyState ?? "complete",
      currentScript: opts.nonce ? { nonce: opts.nonce } : null,
      createElement: () => ({ src: "", async: false }),
    },
    navigator: {
      cookieEnabled: opts.cookiesEnabled !== false,
      sendBeacon: (url: string | URL) => {
        requests.push(url);
        return true;
      },
    },
    URL,
    Response,
    Date,
    encodeURIComponent,
  };
  const win = Object.assign(sandbox.window, {
    dataLayer,
    localStorage: { getItem: () => opts.stored ?? null },
  }) as typeof sandbox.window & Window & Record<string, unknown>;
  vm.runInNewContext(buildConsentBootstrap(opts.gtmOnly ? null : "G-TEST1234"), sandbox);
  const fireLoad = () => loadListeners.splice(0).forEach((fn) => fn());
  const flushIdle = () => idleQueue.splice(0).forEach((fn) => fn());
  const interact = () => interactionListeners.slice().forEach((fn) => fn());
  const fireTimers = () => timers.splice(0).forEach((fn) => fn());
  if (!opts.hold) {
    fireLoad();
    interact();
    flushIdle();
  }
  // Normalise objects created inside the vm realm.
  return {
    get calls(): unknown[][] {
      return JSON.parse(
        JSON.stringify(dataLayer.map((entry) => Array.from(entry as ArrayLike<unknown>))),
      );
    },
    win,
    policies,
    get reloads() { return reloads; },
    storage(key = "cookieConsent") { storageListeners.forEach((fn) => fn({ key })); },
    pageshow() { pageshowListeners.forEach((fn) => fn()); },
    requests,
    navigator: sandbox.navigator,
    document: sandbox.document,
    change(choice: "refused" | "accepted") {
      sandbox.document.cookie = "cookieConsent=" + (choice === "refused" ? "minimal" : choice);
      const g = globalThis as Record<string, unknown>;
      g.window = win;
      try {
        updateConsentMode(choice);
      } finally {
        delete g.window;
      }
    },
    scripts,
    fireLoad,
    flushIdle,
    interact,
    fireTimers,
    idleOptions,
  };
}

test("bootstrap sets regional defaults before js/config", () => {
  const { calls, scripts } = runBootstrap({});
  const commands = calls.map((c) => `${c[0]}:${c[1]}`);
  assert.deepEqual(commands.slice(0, 3), [
    "consent:default",
    "consent:default",
    "consent:default",
  ]);
  const [eea, ch, rest] = calls.slice(0, 3).map((c) => c[2] as Record<string, unknown>);
  assert.deepEqual(eea.region, [...EEA_UK_REGIONS]);
  assert.equal(eea.analytics_storage, "denied");
  assert.equal(eea.ad_storage, "denied");
  assert.equal(eea.ad_user_data, "denied");
  assert.equal(eea.ad_personalization, "denied");
  assert.deepEqual(ch.region, ["CH"]);
  assert.equal(ch.analytics_storage, "granted");
  assert.equal(ch.ad_storage, "denied");
  assert.equal(ch.ad_user_data, "denied");
  assert.equal(ch.ad_personalization, "denied");
  assert.equal(rest.region, undefined);
  assert.equal(rest.analytics_storage, "granted");
  assert.equal(rest.ad_user_data, "granted");
  // undecided: no update
  assert.equal(commands.includes("consent:update"), false);
  const jsIndex = calls.findIndex((c) => c[0] === "js");
  const configIndex = commands.indexOf("config:G-TEST1234");
  assert.ok(jsIndex > 2 && configIndex > jsIndex);
  assert.equal(scripts.length, 1);
  assert.equal(
    scripts[0].src,
    "https://www.googletagmanager.com/gtag/js?id=G-TEST1234",
  );
});

test("bootstrap queues consent and config at once but loads gtag.js after load, on first interaction", () => {
  const run = runBootstrap({ readyState: "loading", hold: true, nonce: "abc" });
  const commands = run.calls.map((c) => `${c[0]}:${c[1]}`);
  assert.deepEqual(commands.slice(0, 3), ["consent:default", "consent:default", "consent:default"]);
  assert.ok(commands.includes("config:G-TEST1234"));
  assert.equal(run.scripts.length, 0, "no script before the load event");
  run.fireLoad();
  assert.equal(run.scripts.length, 0, "no script before an interaction");
  run.interact();
  run.interact();
  assert.deepEqual(JSON.parse(JSON.stringify(run.idleOptions)), [{ timeout: 1000 }]);
  run.flushIdle();
  assert.equal(run.scripts.length, 1);
  assert.equal(run.scripts[0].src, "https://www.googletagmanager.com/gtag/js?id=G-TEST1234");
  assert.equal(run.scripts[0].nonce, "abc", "nonce captured before the deferral");
});

test("bootstrap loads gtag.js after 6 s when the visitor does nothing", () => {
  const run = runBootstrap({ readyState: "loading", hold: true });
  run.fireLoad();
  run.fireTimers();
  run.flushIdle();
  assert.equal(run.scripts.length, 1);
});

test("bootstrap applies a stored acceptance as an update without region", () => {
  const { calls } = runBootstrap({ cookie: "cookieConsent=accepted" });
  const update = calls.find((c) => c[0] === "consent" && c[1] === "update");
  assert.ok(update);
  const state = update[2] as Record<string, unknown>;
  assert.equal(state.region, undefined);
  assert.equal(state.analytics_storage, "granted");
  assert.equal(state.ad_storage, "granted");
  assert.equal(state.ad_user_data, "granted");
  assert.equal(state.ad_personalization, "granted");
  const updateIndex = calls.indexOf(update);
  const configIndex = calls.findIndex((c) => c[0] === "config");
  assert.ok(updateIndex < configIndex);
});

for (const legacy of ["minimal", "declined"]) {
  test(`stored "${legacy}" skips all GA commands and script loading`, () => {
    const run = runBootstrap({ cookie: `cookieConsent=${legacy}`, stored: "accepted" });
    run.fireTimers();
    run.flushIdle();
    assert.equal(run.win["ga-disable-G-TEST1234"], true);
    assert.deepEqual(run.calls, []);
    assert.deepEqual(run.idleOptions, []);
    assert.deepEqual(run.scripts, []);
  });
}

test("refusal cancels pending loads even after re-acceptance on the same page", () => {
  for (const phase of ["loading", "timer", "idle"]) {
    const run = runBootstrap({ readyState: "loading", hold: true });
    if (phase !== "loading") run.fireLoad();
    if (phase === "idle") run.interact();
    run.change("refused");
    run.fireLoad();
    run.interact();
    run.fireTimers();
    run.flushIdle();
    assert.equal(run.win["ga-disable-G-TEST1234"], true);
    assert.deepEqual(run.calls, []);
    assert.deepEqual(run.scripts, []);
    run.change("accepted");
    run.flushIdle();
    assert.equal(run.reloads, 0);
    assert.deepEqual(run.scripts, []);
    assert.deepEqual(run.calls, []);
    assert.equal(runBootstrap({ cookie: run.document.cookie }).scripts.length, 1);
  }
});

test("a refusal saved in another tab before hydration cancels pending injection", () => {
  const run = runBootstrap({ hold: true });
  run.interact();
  run.document.cookie = "foo=1;cookieConsent=minimal";
  run.flushIdle();
  assert.equal(run.win["ga-disable-G-TEST1234"], true);
  assert.deepEqual(run.scripts, []);
});

test("cross-tab refusal after injection stops GA before hydration, including on page restore", () => {
  for (const event of ["storage", "pageshow"] as const) {
    const run = runBootstrap({ cookie: "cookieConsent=accepted", stored: "accepted" });
    assert.equal(run.scripts.length, 1);
    run.document.cookie = "cookieConsent=declined";
    run.storage("another-key");
    assert.equal(run.win["ga-disable-G-TEST1234"], undefined);
    run[event]();
    assert.equal(run.win["ga-disable-G-TEST1234"], true);
    run.navigator.sendBeacon("https://www.google-analytics.com/g/collect");
    assert.deepEqual(run.requests, []);
    assert.deepEqual(run.calls, []);
    run.document.cookie = "cookieConsent=accepted";
    run.storage();
    assert.equal(run.reloads, 0, "never reload another tab");
  }
});

test("GTM-only bootstrap handles live mirror changes before hydration", () => {
  const run = runBootstrap({ gtmOnly: true, stored: "minimal" });
  run.win.gtmDataLayer = [];
  run.storage();
  assert.equal(run.policies.length, 1);
  run.navigator.sendBeacon("https://www.google-analytics.com/g/collect");
  assert.deepEqual(run.requests, []);
});

test("refusal silences both loaded tags and cached transports until a fresh document", async () => {
  const run = runBootstrap({ cookie: "cookieConsent=accepted" });
  const { win, navigator, requests } = run;
  const url = "https://region1.google-analytics.com/g/collect?gcs=G100";
  const { fetch, gtag, dataLayer } = win;
  const { sendBeacon } = navigator;
  const gtm = win.gtmDataLayer = [] as unknown[];
  const hits: unknown[] = [];
  dataLayer.push = gtm.push = (...args) => hits.push(...args);
  await fetch(url);
  sendBeacon(url);
  assert.deepEqual(requests, [url, url]);
  requests.length = 0;

  run.change("refused");
  run.change("refused");
  assert.equal(run.policies.length, 1);
  for (const directive of ["connect-src", "img-src", "script-src-elem", "frame-src"]) {
    assert.match(run.policies[0], new RegExp(directive + " 'self'"));
  }
  assert.equal(win["ga-disable-G-TEST1234"], true);
  gtag("event", "page_view");
  dataLayer.push({ event: "click" });
  gtm.push({ event: "generate_lead" });
  assert.deepEqual(hits, [], "even a denied consent update would be a hit");
  assert.equal(sendBeacon(url), true);
  sendBeacon(new URL("https://stats.g.doubleclick.net/g/collect"));
  await fetch(new Request(url));
  await fetch("//www.googletagmanager.com/gtm.js");
  await fetch(new URL("https://www.google.ch/pagead/1p-conversion/"));
  assert.deepEqual(requests, []);
  await fetch("/api/contact");
  sendBeacon("https://google-analytics.com.example.org/collect");
  await fetch("https://example.org/?dest=google.com");
  assert.deepEqual(requests, ["/api/contact", "https://google-analytics.com.example.org/collect", "https://example.org/?dest=google.com"]);

  requests.length = 0;
  run.change("accepted");
  assert.equal(run.reloads, 0);
  assert.equal(win["ga-disable-G-TEST1234"], true);
  gtag("event", "page_view");
  gtm.push({ event: "generate_lead" });
  assert.deepEqual(hits, []);
  await fetch(url);
  sendBeacon(url);
  assert.deepEqual(requests, []);

  const next = runBootstrap({ cookie: run.document.cookie });
  assert.ok(next.calls.some(([cmd, action]) => cmd === "consent" && action === "update"));
  assert.equal(next.scripts.length, 1);
  assert.deepEqual(next.policies, []);
  await next.win.fetch(url);
  next.navigator.sendBeacon(url);
  assert.deepEqual(next.requests, [url, url]);
});

test("accepting after a refused reload starts GA once with the original nonce", () => {
  const run = runBootstrap({ cookie: "cookieConsent=minimal", nonce: "abc" });
  run.change("accepted");
  run.flushIdle();
  run.fireTimers();
  run.flushIdle();
  assert.equal(run.scripts.length, 1);
  assert.equal(run.scripts[0].nonce, "abc");
  assert.equal(run.calls.filter(([cmd]) => cmd === "config").length, 1);
  assert.ok(run.calls.some(([cmd, action]) => cmd === "consent" && action === "update"));
});

test("GTM-only setup still blocks a running container on refusal", async () => {
  const run = runBootstrap({ gtmOnly: true });
  run.win.gtmDataLayer = [];
  run.change("refused");
  run.win.gtmDataLayer.push({ event: "click" });
  await run.win.fetch("https://www.google-analytics.com/g/collect");
  assert.equal(run.win.gtmDataLayer.length, 0);
  assert.deepEqual(run.requests, []);
  assert.deepEqual(run.scripts, []);
});

test("trackEvent skips both Google layers after refusal even if a tag replaced gtag", () => {
  const g = globalThis as Record<string, unknown>;
  const calls: unknown[] = [];
  const gtmDataLayer: unknown[] = [];
  const win = { gtag: (...args: unknown[]) => calls.push(args), gtmDataLayer, __ridgerGoogleStopped: false };
  g.window = win;
  const doc = { cookie: "" };
  g.document = doc;
  try {
    trackEvent("page_view");
    doc.cookie = "cookieConsent=accepted";
    trackEvent("generate_lead");
    doc.cookie = "cookieConsent=minimal";
    trackEvent("generate_lead");
    trackEvent("page_view");
    doc.cookie = "cookieConsent=accepted";
    win.__ridgerGoogleStopped = true;
    trackEvent("generate_lead");
    assert.equal(calls.length, 2);
    assert.equal(gtmDataLayer.length, 1);
  } finally {
    delete g.window;
    delete g.document;
  }
});

test("bootstrap reads the consent cookie and forwards the nonce", () => {
  const { calls, scripts } = runBootstrap({
    cookie: "foo=1; cookieConsent=accepted",
    nonce: "abc123",
  });
  const update = calls.find((c) => c[0] === "consent" && c[1] === "update");
  assert.equal((update?.[2] as Record<string, unknown>).analytics_storage, "granted");
  assert.equal(scripts[0].nonce, "abc123");
});

test("bootstrap rejects unsafe measurement ids", () => {
  assert.throws(() => buildConsentBootstrap("G-1');alert(1);//"));
});

test("normaliseStoredConsent maps old and new values", () => {
  assert.equal(normaliseStoredConsent("accepted"), "accepted");
  assert.equal(normaliseStoredConsent("minimal"), "refused");
  assert.equal(normaliseStoredConsent("declined"), "refused");
  assert.equal(normaliseStoredConsent("other"), null);
  assert.equal(normaliseStoredConsent(null), null);
});

test("GA client id is read unless the visitor refused", () => {
  const cookies = "foo=1; _ga=GA1.1.1194917214.1689149133; _ga_ABC=GS1.1.x";
  assert.equal(gaClientIdFromCookies(cookies, "accepted"), "1194917214.1689149133");
  // Undecided: present only where the regional default granted storage.
  assert.equal(gaClientIdFromCookies(cookies, null), "1194917214.1689149133");
  assert.equal(gaClientIdFromCookies(cookies, "refused"), undefined);
  assert.equal(gaClientIdFromCookies("foo=1", null), undefined);
  assert.equal(gaClientIdFromCookies("_ga=GA1.1.abc.def", null), undefined);
  assert.equal(gaClientIdFromCookies("_ga_ABC=GS1.1.1.2", null), undefined);
});

test("cookie is authoritative; localStorage only counts without cookies", () => {
  // Invalid local value never hides a valid cookie (e.g. a refusal).
  assert.equal(pickStoredConsent("garbage", "minimal", true), "minimal");
  assert.equal(pickStoredConsent("accepted", "declined", true), "declined");
  // Cookie expired (12 months) while localStorage remains: undecided again.
  assert.equal(pickStoredConsent("accepted", null, true), null);
  // Cookies blocked: the localStorage entry is the only store.
  assert.equal(pickStoredConsent("declined", null, false), "declined");
  assert.equal(pickStoredConsent("garbage", null, false), null);
});

test("bootstrap follows the same storage rule", () => {
  const refused = runBootstrap({ stored: "garbage", cookie: "cookieConsent=minimal" });
  assert.deepEqual(refused.scripts, []);
  const localRefusal = runBootstrap({ stored: "declined", cookiesEnabled: false });
  assert.deepEqual(localRefusal.scripts, []);
  const expiredRefusal = runBootstrap({ stored: "minimal" });
  assert.equal(expiredRefusal.scripts.length, 1);
  const expired = runBootstrap({ stored: "accepted" });
  assert.equal(expired.calls.some((c) => c[0] === "consent" && c[1] === "update"), false);
  const noCookies = runBootstrap({ stored: "accepted", cookiesEnabled: false });
  const local = noCookies.calls.find((c) => c[0] === "consent" && c[1] === "update");
  assert.equal((local?.[2] as Record<string, unknown>).analytics_storage, "granted");
});

test("cookies and storage blocked: a refusal made on this page still reads as refused", async () => {
  const g = globalThis as Record<string, unknown>;
  g.window = { localStorage: { getItem: () => { throw new Error("blocked"); } } };
  g.document = { get cookie() { throw new Error("blocked"); } };
  try {
    const m = await import("./consent-mode.ts");
    assert.equal(m.readConsentChoice(), null);
    m.rememberConsentChoice("declined");
    assert.equal(m.readConsentChoice(), "refused");
    m.rememberConsentChoice("accepted");
    assert.equal(m.readConsentChoice(), "accepted");
  } finally {
    delete g.window;
    delete g.document;
  }
});

test("the banner records the choice in memory after trying to store it", () => {
  const src = readFileSync(new URL("../components/CookieConsent.tsx", import.meta.url), "utf8");
  assert.match(src, /localStorage\.setItem\(CONSENT_KEY, value\);[\s\S]{0,200}rememberConsentChoice\(value\);\s*\}/);
});

test("mount applies stored refusals even if the storage event never fired", () => {
  const g = globalThis as Record<string, unknown>;
  for (const value of ["minimal", "declined"]) {
    const run = runBootstrap({ cookie: "cookieConsent=accepted" });
    assert.equal(run.scripts.length, 1);
    run.document.cookie = "cookieConsent=" + value;
    g.window = run.win;
    g.document = run.document;
    try {
      assert.equal(syncConsentOnMount(), value);
      assert.equal(run.win["ga-disable-G-TEST1234"], true);
      run.navigator.sendBeacon("https://www.google-analytics.com/g/collect");
      assert.deepEqual(run.requests, []);
    } finally {
      delete g.window;
      delete g.document;
    }
  }
});

test("a refusal that could not be stored wins over a readable earlier acceptance", async () => {
  const g = globalThis as Record<string, unknown>;
  g.window = { localStorage: { getItem: () => { throw new Error("blocked"); } } };
  g.document = { cookie: "cookieConsent=accepted" };
  try {
    const m = await import("./consent-mode.ts");
    m.rememberConsentChoice("declined");
    assert.equal(m.readConsentChoice(), "refused");
  } finally {
    delete g.window;
    delete g.document;
  }
});

test("a stored choice clears the memory, so another tab's later choice is read", async () => {
  const g = globalThis as Record<string, unknown>;
  const doc = { cookie: "cookieConsent=accepted" };
  g.window = { localStorage: { getItem: () => { throw new Error("blocked"); } } };
  g.document = doc;
  try {
    const m = await import("./consent-mode.ts");
    m.rememberConsentChoice("accepted");
    doc.cookie = "cookieConsent=declined";
    assert.equal(m.readConsentChoice(), "refused");
  } finally {
    delete g.window;
    delete g.document;
  }
});

test("an unstored acceptance gives way to a refusal stored later by another tab", async () => {
  const g = globalThis as Record<string, unknown>;
  const doc = { cookie: "" };
  g.window = { localStorage: { getItem: () => { throw new Error("blocked"); } } };
  g.document = doc;
  try {
    const m = await import("./consent-mode.ts");
    m.rememberConsentChoice("accepted"); // nothing stored: kept in memory
    assert.equal(m.readConsentChoice(), "accepted");
    doc.cookie = "cookieConsent=declined";
    assert.equal(m.readConsentChoice(), "refused");
  } finally {
    delete g.window;
    delete g.document;
  }
});

test("a choice made in another tab is applied from the storage event, even when unreadable here", () => {
  const src = readFileSync(new URL("../components/CookieConsent.tsx", import.meta.url), "utf8");
  assert.match(src, /const value = getStoredConsent\(\) \?\? currentLocalConsent\(\);/);
  assert.doesNotMatch(src, /e\.newValue/); // a queued event can be stale
  assert.match(src, /if \(!value\) return;\s*rememberConsentChoice\(value\);/);
});
