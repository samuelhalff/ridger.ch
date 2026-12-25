#!/usr/bin/env node
// Crawl of the built site (blocking in CI, before any deploy).
//
//   node scripts/check-built-site.mjs [origin]     (default http://127.0.0.1:5011)
//
// Starts from /sitemap.xml (every locale, es and pt included) and checks:
// - every sitemap URL and every internal link found on those pages answers 200
//   (after at most one 308/301 redirect): no 404 on any locale;
// - at most one FAQPage per page, and each of its questions is visible text;
// - every sitemap URL has a <lastmod>;
// - the home page carries its content and contact form in the server HTML,
//   and the contact form posts (a click before hydration never puts fields in a URL);
// - accessibility of the served HTML: exactly one <main>; a link or button with an
//   aria-label contains its visible text in that label; no aria-label on a plain
//   div/span; a tablist only holds tabs.
const ORIGIN = (process.argv[2] || process.env.CHECK_ORIGIN || "http://127.0.0.1:5011").replace(/\/$/, "");
const PROD = "https://ridger.ch";
const CONCURRENCY = 8;

const problems = [];
const fail = (msg) => problems.push(msg);

const decode = (s) =>
  s
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;|&#160;/g, " ");
const norm = (s) => decode(s).replace(/[*_`#>\[\]()]/g, "").replace(/\s+/g, " ").trim().toLowerCase();
const visibleText = (html) =>
  norm(
    html
      .replace(/<script\b[\s\S]*?<\/script>/gi, " ")
      .replace(/<style\b[\s\S]*?<\/style>/gi, " ")
      .replace(/<[^>]+>/g, " "),
  );

async function get(path, redirects = 1) {
  const res = await fetch(ORIGIN + path, { redirect: "manual", headers: { accept: "text/html" } });
  if ((res.status === 301 || res.status === 308) && redirects > 0) {
    const loc = res.headers.get("location") || "";
    const next = new URL(loc, ORIGIN);
    return get(next.pathname + next.search, redirects - 1);
  }
  const type = res.headers.get("content-type") || "";
  const body = /text|xml/.test(type) ? await res.text() : "";
  return { status: res.status, body };
}

async function pool(items, fn) {
  let i = 0;
  await Promise.all(
    Array.from({ length: CONCURRENCY }, async () => {
      while (i < items.length) await fn(items[i++]);
    }),
  );
}

const sitemap = await get("/sitemap.xml");
if (sitemap.status !== 200) {
  console.error(`sitemap.xml: HTTP ${sitemap.status}`);
  process.exit(1);
}
const urls = [...sitemap.body.matchAll(/<url>([\s\S]*?)<\/url>/g)].map((m) => {
  const loc = /<loc>([^<]+)<\/loc>/.exec(m[1])?.[1] || "";
  if (!/<lastmod>\d{4}-\d{2}-\d{2}<\/lastmod>/.test(m[1])) fail(`sitemap: no lastmod for ${loc}`);
  return decode(loc).replace(PROD, "");
});
const locales = new Set(urls.map((u) => u.split("/")[1]));
for (const l of ["fr", "en", "de", "es", "pt"]) if (!locales.has(l)) fail(`sitemap: no ${l} URL`);

const links = new Set();
await pool(urls, async (path) => {
  const { status, body } = await get(path);
  if (status !== 200) return fail(`${path}: HTTP ${status}`);
  // Relative and absolute same-site links are both followed.
  for (const m of body.matchAll(/<a\b[^>]*\shref="((?:https:\/\/ridger\.ch)?\/[^"#?]*)/g)) {
    const href = m[1].replace(PROD, "") || "/";
    if (!href.startsWith("/_next/") && !href.startsWith("/api/")) links.add(decode(href));
  }
  // Framework JS starts after the first paint: no Next chunk in the HTML except the
  // noModule polyfill, and the loader is present.
  for (const m of body.matchAll(/<script\b[^>]*\ssrc="\/_next\/[^"]*"[^>]*>/g)) {
    if (!/\snoModule=""/i.test(m[0])) fail(`${path}: eager framework script ${m[0].slice(0, 90)}`);
  }
  if (body.includes("/_next/static/") && !body.includes("ark-defer-js")) fail(`${path}: deferred-script loader missing`);
  // Before hydration the form cannot be sent (no lost submission, no replay).
  if (body.includes('id="contact-form"')) {
    const submit = /<form\b[^>]*id="contact-form"[\s\S]*?<button\b[^>]*type="submit"[^>]*>/.exec(body)?.[0] || "";
    if (!/<button\b[^>]*type="submit"[^>]*\sdisabled=""/.test(submit)) fail(`${path}: submit not disabled in the server HTML`);
  }
  const blocks = [...body.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
  const faqs = [];
  const typesById = new Map();
  for (const raw of blocks) {
    let data;
    try {
      data = JSON.parse(raw);
    } catch {
      fail(`${path}: invalid JSON-LD`);
      continue;
    }
    const nodes = (Array.isArray(data) ? data : [data]).flatMap((n) => (n && n["@graph"] ? n["@graph"] : [n]));
    for (const n of nodes) {
      // An offering is a Service of the organisation, never a business entity of its own.
      if (n && n.provider && n["@type"] !== "Service") fail(`${path}: offering typed ${n["@type"]} (expected Service)`);
      if (n && n["@id"]) {
        const t = JSON.stringify(n["@type"]);
        const seenType = typesById.get(n["@id"]);
        if (seenType && seenType !== t) fail(`${path}: ${n["@id"]} typed ${seenType} and ${t}`);
        typesById.set(n["@id"], t);
      }
      if (n && n["@type"] === "FAQPage") faqs.push(n);
      // A trail is at least Home > page, with absolute canonical URLs.
      if (n && n["@type"] === "BreadcrumbList") {
        const items = n.itemListElement || [];
        if (items.length < 2) fail(`${path}: BreadcrumbList with ${items.length} item(s)`);
      }
    }
  }
  if (faqs.length > 1) fail(`${path}: ${faqs.length} FAQPage blocks`);
  if (faqs.length) {
    const text = visibleText(body);
    for (const q of faqs[0].mainEntity || []) {
      const name = norm(String(q.name || "")).slice(0, 60);
      if (name && !text.includes(name)) fail(`${path}: FAQPage question not visible: "${q.name}"`);
    }
  }
  const html = body.replace(/<script\b[\s\S]*?<\/script>/gi, "").replace(/<template\b[\s\S]*?<\/template>/gi, "");
  const mains = html.match(/<main[\s>]/gi) || [];
  if (mains.length !== 1) fail(`${path}: ${mains.length} <main> landmarks`);
  if (/role="main"/.test(html.replace(/<main\b[^>]*>/i, ""))) fail(`${path}: extra role="main"`);
  for (const m of html.matchAll(/<(a|button)\b([^>]*\saria-label="([^"]*)"[^>]*)>([\s\S]*?)<\/\1>/gi)) {
    const visible = norm(m[4].replace(/<span[^>]*class="[^"]*sr-only[^"]*"[^>]*>[\s\S]*?<\/span>/gi, " ").replace(/<[^>]+>/g, " "));
    if (visible && !norm(m[3]).includes(visible)) fail(`${path}: accessible name "${m[3]}" lacks the visible text "${visible.slice(0, 60)}"`);
  }
  for (const m of html.matchAll(/<(div|span)\b([^>]*)>/gi)) {
    if (/\saria-label="/.test(m[2]) && !/\srole="/.test(m[2])) fail(`${path}: aria-label on a <${m[1]}> without a role`);
  }
  for (const m of html.matchAll(/role="tablist"[^>]*>([\s\S]*?)<\/div>/gi)) {
    if (/<button\b(?![^>]*role="tab")/.test(m[1])) fail(`${path}: tablist holds buttons that are not tabs`);
  }
  // One interactive element per control: no <button> inside a link.
  for (const m of html.matchAll(/<a\b[^>]*>([\s\S]*?)<\/a>/gi)) {
    if (/<button\b/i.test(m[1])) fail(`${path}: <button> nested in a link`);
  }
  // The resources hub ships card summaries only, never the article bodies.
  if (/^\/[a-z]{2}\/(ressources|resources|ressourcen|recursos)\/$/.test(path) && body.length > 300_000) {
    fail(`${path}: ${Math.round(body.length / 1024)} KB of HTML (article bodies sent to the client?)`);
  }
  // Every id is unique, and every aria-describedby/labelledby reference resolves.
  const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
  const seen = new Set();
  for (const id of ids) {
    if (seen.has(id)) fail(`${path}: duplicate id="${id}"`);
    seen.add(id);
  }
  for (const m of html.matchAll(/\saria-(?:describedby|labelledby)="([^"]*)"/g)) {
    for (const ref of m[1].split(/\s+/).filter(Boolean)) {
      if (!seen.has(ref)) fail(`${path}: aria reference to missing id "${ref}"`);
    }
  }
  if (/^\/[a-z]{2}\/(platform|plataforma|plattform|plateforme)\/$/.test(path) && !/data-platform-cta=""/.test(html)) {
    fail(`${path}: no next step after the platform illustration`);
  }
  if (/\/family-office\/[a-z-]+\/$/.test(path) && !/data-closing-cta="">\s*<a\b[^>]*\shref="\/[a-z]{2}\/(contact|kontakt|contacto|contato)\/"[^>]*>[^<]{3,}<\/a>/.test(html)) {
    fail(`${path}: no contact action under the closing paragraph`);
  }
  if (/^\/[a-z]{2}\/(contact|kontakt|contacto|contato)\/$/.test(path)) {
    const ch = html.indexOf("data-contact-channels"), form = html.indexOf('id="contact-form"');
    if (ch < 0 || form < 0 || ch > form) fail(`${path}: direct channels must come before the form`);
    const addr = /<address[^>]*data-contact-address=""[^>]*>([\s\S]*?)<\/address>/.exec(html)?.[1] || "";
    if (!/Georges-Favon/.test(addr) || !/1204 Gen/.test(addr) || !/\shref="https:\/\/www\.google\.com\/maps\/dir\/\?api=1&amp;destination=[^"&]{10,}"/.test(addr)) {
      fail(`${path}: address or directions link missing from the server HTML`);
    }
    const facts = html.indexOf("data-decision-facts");
    const factsBlock = /<dl[^>]*data-decision-facts=""[^>]*>([\s\S]*?)<\/dl>/.exec(html)?.[1] || "";
    const dds = [...factsBlock.matchAll(/<dd\b[^>]*>([^<]*)<\/dd>/g)].filter((m) => m[1].trim().length >= 20).length;
    if (facts < 0 || facts > form || dds !== 3) fail(`${path}: fees, suitability and first meeting must come before the form (${dds}/3)`);
  }
  if (/^\/[a-z]{2}\/$/.test(path)) {
    if (!/id="contact-form"[^>]*method="post"|method="post"[^>]*id="contact-form"/.test(body)) {
      fail(`${path}: contact form missing from the server HTML or not method="post"`);
    }
    if (!body.includes('id="about"') || !/data-next-step=""/.test(body)) {
      fail(`${path}: About section or next-step line missing from the server HTML`);
    }
  }
});

const sitemapSet = new Set(urls);
const extra = [...links].filter((l) => !sitemapSet.has(l));
await pool(extra, async (path) => {
  const { status, body } = await get(path);
  if (status !== 200) return fail(`link ${path}: HTTP ${status}`);
  // An internal link must point at the canonical URL, not a duplicate (e.g. /fr/approach/ vs /fr/approche/).
  const canonical = /<link rel="canonical" href="([^"]+)"/.exec(body)?.[1];
  if (canonical && decode(canonical).replace(PROD, "") !== path) {
    fail(`link ${path}: not canonical (canonical is ${canonical})`);
  }
});

console.log(`checked ${urls.length} sitemap URLs and ${extra.length} other internal links on ${ORIGIN}`);
if (problems.length) {
  console.error(problems.slice(0, 400).join("\n"));
  console.error(`${problems.length} problem(s)`);
  process.exit(1);
}
console.log("built site: OK");
