import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import {
  ATTRIBUTION_MAX_PAGES,
  addAttributionPage,
  cleanPathname,
  createAttribution,
  emptyAttribution,
  forgetAttribution,
  getAttributionPayload,
  getAttribution,
  recordAttributionPage,
  resetAttributionForTests,
  leadAttributionPayload,
  parseStoredAttribution,
  referrerOrigin,
} from "./attribution.ts";

test("createAttribution keeps pathname, allowlisted params and referrer origin only", () => {
  const a = createAttribution(
    "https://ridger.ch/fr/services/?utm_source=google&utm_medium=cpc&utm_campaign=<b>brand</b>&gclid=abc.123&email=x@y.ch#top",
    "https://www.google.com/search?q=fiduciaire+geneve",
  );
  assert.equal(a.landingPage, "/fr/services/");
  assert.equal(a.referrer, "https://www.google.com");
  assert.equal(a.utm.source, "google");
  assert.equal(a.utm.medium, "cpc");
  assert.equal(a.utm.campaign, "bbrand/b");
  assert.equal(a.gclid, "abc.123");
  assert.deepEqual(a.pages, ["/fr/services/"]);
  assert.equal(JSON.stringify(a).includes("email"), false);
  assert.equal(JSON.stringify(a).includes("q="), false);
});

test("same-site and non-http referrers are dropped", () => {
  assert.equal(referrerOrigin("https://www.ridger.ch/fr/", "ridger.ch"), "");
  assert.equal(referrerOrigin("android-app://com.google", "ridger.ch"), "");
  assert.equal(referrerOrigin("not a url", "ridger.ch"), "");
  assert.equal(referrerOrigin("https://linkedin.com/feed/x", "ridger.ch"), "https://linkedin.com");
});

test("page trail is deduplicated, query-free and capped", () => {
  let a = createAttribution("https://ridger.ch/fr/", "");
  a = addAttributionPage(a, "/fr/");
  a = addAttributionPage(a, "/fr/contact/?x=1#y");
  a = addAttributionPage(a, "/fr/contact/");
  assert.deepEqual(a.pages, ["/fr/", "/fr/contact/"]);
  for (let i = 0; i < 40; i += 1) a = addAttributionPage(a, `/fr/p${i}`);
  assert.equal(a.pages.length, ATTRIBUTION_MAX_PAGES);
});

test("cleanPathname rejects non-paths and strips query/hash", () => {
  assert.equal(cleanPathname("https://evil.example/x"), "");
  assert.equal(cleanPathname("/a?b=c#d"), "/a");
  assert.equal(cleanPathname("/" + "x".repeat(500)).length, 200);
});

test("parseStoredAttribution re-validates stored data", () => {
  const parsed = parseStoredAttribution(
    JSON.stringify({
      landingPage: "/fr/?utm_source=x",
      referrer: "https://google.com",
      utm: { source: "a\nb" },
      gclid: "g",
      pages: ["/a", "/a", "bad", "/b?c"],
    }),
  );
  assert.ok(parsed);
  assert.equal(parsed.landingPage, "/fr/");
  assert.equal(parsed.utm.source, "ab");
  assert.deepEqual(parsed.pages, ["/a", "/b"]);
  assert.equal(parseStoredAttribution("{broken"), null);
  assert.equal(parseStoredAttribution(null), null);
});

test("lead payload after Refuser: no gclid, no utm (campaign), no referrer and no page trail reach Formspark", () => {
  const a = createAttribution(
    "https://ridger.ch/fr/?utm_source=google&utm_campaign=geneve&gclid=abc123",
    "https://www.google.com/",
  );
  const withTrail = addAttributionPage(a, "/fr/services/");
  const refused = leadAttributionPayload(withTrail, false);
  assert.deepEqual(refused, emptyAttribution());
  assert.equal(JSON.stringify(refused).includes("abc123"), false);
  assert.equal(JSON.stringify(refused).includes("geneve"), false);
  const accepted = leadAttributionPayload(withTrail, true);
  assert.equal(accepted.gclid, "abc123");
  assert.equal(accepted.utm.campaign, "geneve");
  assert.deepEqual(leadAttributionPayload(null, true), emptyAttribution());
});

test("contact form reads the cookie choice before attaching attribution to a lead", () => {
  const form = readFileSync(new URL("../components/ui/contact-form.tsx", import.meta.url), "utf8");
  assert.match(form, /getAttributionPayload\(consented\)/);
  assert.match(form, /const consented = readConsentChoice\(\) !== "refused";/);
});

test("after Refuser the in-memory history is dropped, and a later acceptance starts fresh", () => {
  const g = globalThis as Record<string, unknown>;
  const store = new Map<string, string>();
  g.window = {
    location: { href: "https://ridger.ch/fr/?utm_source=news&gclid=abc" },
    sessionStorage: {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, v),
      removeItem: (k: string) => void store.delete(k),
    },
  };
  g.document = { referrer: "https://example.org/" };
  try {
    resetAttributionForTests();
    recordAttributionPage("/fr/", true);
    recordAttributionPage("/fr/services/", true);
    assert.equal(getAttribution()?.pages.length, 2);
    forgetAttribution();
    assert.equal(getAttribution(), null);
    assert.equal(store.size, 0);
    // Accept again and submit at once (no navigation): the payload is built from a fresh record.
    const payload = getAttributionPayload(true);
    assert.equal(payload.gclid, "");
    assert.equal(payload.referrer, "");
    assert.equal(payload.utm.source ?? "", "");
    // Accepting again on the same page: the old campaign URL and referrer do not come back.
    (g.window as { location: Record<string, string> }).location = {
      href: "https://ridger.ch/fr/?utm_source=news&gclid=abc",
      origin: "https://ridger.ch",
      pathname: "/fr/",
    };
    recordAttributionPage("/fr/", true);
    assert.equal(getAttribution()?.gclid, "");
    assert.equal(getAttribution()?.referrer, "");
    assert.equal(getAttribution()?.utm.source ?? "", "");
    assert.deepEqual(getAttribution()?.pages, ["/fr/"]);
  } finally {
    resetAttributionForTests();
    delete g.window;
    delete g.document;
  }
});

test("the tracker forgets attribution when the choice is Refuser", () => {
  const src = readFileSync(new URL("../components/AttributionTracker.tsx", import.meta.url), "utf8");
  assert.equal((src.match(/=== "refused"\) return forgetAttribution\(\)/g) || []).length, 2);
});

test("after Refuser the contact POST carries no Referer, and success needs ok === true", () => {
  const src = readFileSync(new URL("../components/ui/contact-form.tsx", import.meta.url), "utf8");
  assert.match(src, /referrerPolicy: consented \? "strict-origin-when-cross-origin" : "no-referrer"/);
  assert.match(src, /if \(!body \|\| body\.ok !== true\) \{\s*errorType = "unconfirmed";\s*throw/);
  // the confirmation is only set after that check
  assert.ok(src.indexOf("body.ok !== true") < src.indexOf("setSent(true)"));
});
