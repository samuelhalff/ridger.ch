// Install the browser once with `npx playwright-core install chromium`.
// All traffic is fulfilled locally, including the simulated GTM container.
import assert from "node:assert/strict";
import test from "node:test";
import { chromium } from "playwright-core";
import { buildConsentBootstrap } from "../src/lib/consent-mode.ts";

const origin = "https://ridger.test";
const containerUrl = "https://www.googletagmanager.com/gtm.js?id=GTM-TEST";

// Run in the page as a third-party script. Cache transports before refusal,
// including an already-open XHR, and keep running after the layer is muted.
function container() {
  const fetch = window.fetch.bind(window);
  const beacon = navigator.sendBeacon.bind(navigator);
  const Image = window.Image;
  const endpoint = "https://region1.google-analytics.com/g/collect";
  const xhr = new XMLHttpRequest();
  xhr.open("GET", endpoint + "?xhr");
  window.sendHits = async () => {
    beacon(endpoint + "?beacon");
    await Promise.all([
      fetch(endpoint + "?fetch", { mode: "no-cors" }).catch(() => {}),
      new Promise((done) => {
        xhr.onloadend = done;
        xhr.send();
      }),
      new Promise((done) => {
        const pixel = new Image();
        pixel.onload = pixel.onerror = done;
        pixel.src = "https://stats.g.doubleclick.net/pixel";
      }),
      new Promise((done) => {
        const script = document.createElement("script");
        script.nonce = document.querySelector("script[nonce]").nonce;
        script.setAttribute("src", "https://www.googletagmanager.com/tag.js");
        script.onload = script.onerror = done;
        document.head.appendChild(script);
      }),
    ]);
    xhr.open("GET", endpoint + "?xhr");
    return (await fetch("/api/contact")).status;
  };
}

test("a running container cannot send via native transports after cross-tab refusal", { timeout: 30000 }, async (t) => {
  const browser = await chromium.launch();
  t.after(() => browser.close());
  const context = await browser.newContext();
  const hits = [];
  await context.route("**/*", async (route) => {
    const url = new URL(route.request().url());
    if (url.origin === origin && ["/", "/next"].includes(url.pathname)) {
      return route.fulfill({
        contentType: "text/html",
        headers: { "Content-Security-Policy": "script-src 'nonce-dGVzdA==' 'strict-dynamic'" },
        body: `<!doctype html><head>
          <script nonce="dGVzdA==">${buildConsentBootstrap(null)}</script>
          <script nonce="dGVzdA==">
            if (document.cookie.includes("cookieConsent=accepted")) {
              window.gtmDataLayer = [];
              const tag = document.createElement("script");
              tag.src = "${containerUrl}";
              document.head.appendChild(tag);
            }
          </script></head><body><textarea></textarea></body>`,
      });
    }
    if (url.origin === origin) return route.fulfill({ status: 200, body: "ok" });
    if (url.href === containerUrl) {
      return route.fulfill({ contentType: "application/javascript", body: `(${container})();` });
    }
    hits.push(url.pathname + url.search);
    return route.fulfill({
      headers: { "Access-Control-Allow-Origin": "*" },
      contentType: "application/javascript",
      body: "",
    });
  });

  const tab = await context.newPage();
  await tab.goto(origin + "/settings");
  const choose = (value) => tab.evaluate((v) => {
    document.cookie = "cookieConsent=" + v + "; Path=/";
    localStorage.setItem("cookieConsent", v);
  }, value);
  await choose("accepted");
  const page = await context.newPage();
  await page.goto(origin);
  const send = async () => assert.equal(await page.evaluate(() => window.sendHits()), 200);
  const expected = ["/g/collect?beacon", "/g/collect?fetch", "/g/collect?xhr", "/pixel", "/tag.js"];
  await send();
  assert.deepEqual(hits.sort(), expected);
  hits.length = 0;

  await choose("minimal");
  await page.waitForSelector('meta[http-equiv="Content-Security-Policy"]', { state: "attached" });
  await send();
  assert.deepEqual(hits, []);

  const draft = page.locator("textarea");
  await draft.fill("Unsent message");
  await page.evaluate(() => {
    document.cookie = "cookieConsent=accepted; Path=/";
    localStorage.setItem("cookieConsent", "accepted");
    window.__ridgerGoogleConsent("accepted");
  });
  await send();
  assert.deepEqual(hits, []);
  assert.equal(await draft.inputValue(), "Unsent message");
  assert.ok(await draft.evaluate((el) => el === document.activeElement));

  await page.goto(origin + "/next");
  await send();
  assert.deepEqual(hits.sort(), expected);
});
