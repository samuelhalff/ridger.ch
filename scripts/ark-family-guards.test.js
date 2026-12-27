#!/usr/bin/env node
// Ark design family checklist (LECONS-SITES.md §12), one guard per class of
// defect fixed in the quality pass of 2026-12-25. Each test fails on the
// defect it names.
//
// Run: node --import ./scripts/lib/register-ts.mjs --test scripts/ark-family-guards.test.js
const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.resolve(__dirname, "..");
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf8");

function walk(dir, exts, acc = []) {
  for (const e of fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true })) {
    if (/node_modules|\.next|\.git/.test(e.name)) continue;
    const rel = path.join(dir, e.name);
    if (e.isDirectory()) walk(rel, exts, acc);
    else if (exts.test(e.name) && !/\.test\./.test(e.name)) acc.push(rel);
  }
  return acc;
}
const TSX = [...walk("app", /\.tsx$/), ...walk("src", /\.tsx$/)];

describe("contrast: shared opaque tokens", () => {
  it("no text colour with an opacity suffix (text-foreground/80, text-white/75…)", () => {
    const bad = [];
    for (const f of TSX) {
      for (const m of read(f).matchAll(/(?<![\w:-])text-(?:muted-foreground|foreground|background|white|black|primary|muted-inverse|card-foreground)\/[0-9.]+/g)) {
        bad.push(`${f}: ${m[0]}`);
      }
    }
    assert.deepEqual(bad, [], "use text-foreground, text-muted-foreground or text-muted-inverse");
  });

  it("no partial opacity class on its own (only 0/100 toggles or hover/disabled states)", () => {
    const bad = [];
    for (const f of TSX) {
      for (const m of read(f).matchAll(/(?<![\w:\[\]-])opacity-([1-9][0-9]?)\b/g)) {
        if (f.endsWith(path.join("ui", "sheet.tsx"))) continue; // icon-only close button
        bad.push(`${f}: ${m[0]}`);
      }
    }
    assert.deepEqual(bad, []);
  });

  it("bronze accent is never a text colour (3.3:1 on white): text-brand-hover instead", () => {
    const bad = [];
    for (const f of TSX) {
      for (const m of read(f).matchAll(/(?<![\w-])text-accent(?![\w-])|text-\[#9a7b4f\]|#b6542b/g)) bad.push(`${f}: ${m[0]}`);
    }
    assert.deepEqual(bad, []);
  });

  it("muted text token stays dark enough on white (oklch L <= 0.45)", () => {
    const css = read("app/globals.css");
    const l = Number(/--muted-foreground:\s*([0-9.]+)/.exec(css)[1]);
    assert.ok(l <= 0.45, `--muted-foreground L=${l}`);
    assert.match(css, /--muted-inverse:/);
  });
});

describe("mobile headings: no word cut", () => {
  it("no h1 starts above 3rem on phones (clamp or <= text-4xl)", () => {
    const bad = [];
    for (const f of TSX) {
      const src = read(f);
      for (const m of src.matchAll(/<h1\b[^>]*className="([^"]+)"/g)) {
        if (/(?<![\w:-])text-[5-9]xl\b/.test(m[1])) bad.push(`${f}: ${m[1]}`);
      }
    }
    const hero = read("src/components/site/page-hero.tsx");
    assert.doesNotMatch(hero, /"(?:[^"]*\s)?text-[5-9]xl/, "page-hero title starts above 3rem");
    assert.deepEqual(bad, []);
  });

  it("German hyphenation never applies to headings marked hyphens-manual", () => {
    const css = read("app/globals.css");
    assert.doesNotMatch(css, /\[data-locale="de"\] h1,/);
    assert.match(css, /\[data-locale="de"\] h1:not\(\.hyphens-manual\)/);
  });
});

describe("floating controls and navigation", () => {
  it("cookie settings disc is hidden on phones (footer link instead)", () => {
    const src = read("src/components/CookieConsent.tsx");
    assert.match(src, /cookieButtonPositionClasses =\s*"[^"]*max-sm:hidden/);
    assert.match(read("app/[locale]/shared/footer.tsx"), /CookieSettingsLink/);
  });

  it("breadcrumb wraps and is never truncated", () => {
    const src = read("src/components/navigation/Breadcrumbs.tsx");
    assert.doesNotMatch(src, /truncate|line-clamp|max-w-\[|maxLabelChars|…/);
    assert.match(src, /flex-wrap/);
  });
});

describe("server-rendered content", () => {
  it("home renders About, FAQ and the contact form on the server (no Defer)", () => {
    const home = read("app/[locale]/page.tsx");
    assert.doesNotMatch(home, /<Defer\b|import Defer/);
    assert.match(home, /<About \/>/);
    assert.match(home, /<FAQ \/>/);
    assert.match(home, /<ContactForm strings=\{contactStrings\} \/>/);
  });

  it("services hub renders its contact form on the server", () => {
    const src = read("app/[locale]/services/page.tsx");
    assert.doesNotMatch(src, /<Defer\b/);
  });

  it("one FAQPage per page: the resources page leaves it to FAQSection", () => {
    assert.doesNotMatch(read("app/[locale]/ressources/page.tsx"), /"@type":\s*"FAQPage"/);
    assert.match(read("app/[locale]/ressources/components/FAQSection.tsx"), /"@type": "FAQPage"/);
  });
});

describe("structured data and generated content", () => {
  it("no default rating, AggregateRating or Review", () => {
    const files = [...walk("app", /\.(tsx?|js)$/), ...walk("src", /\.(tsx?|js)$/)];
    const bad = files.filter((f) => /rating\s*\?\?|AggregateRating|"Review"|ratingValue/.test(read(f)));
    assert.deepEqual(bad, []);
  });

  it("no search-intent or keyword-list block in any translation", () => {
    const bad = [];
    for (const f of walk("src/translations", /\.json$/)) {
      if (/intentions? de recherche|search intents?|suchintention|intenciones de búsqueda|intenções de pesquisa/i.test(read(f))) bad.push(f);
    }
    assert.deepEqual(bad, []);
  });

  it("every script a workflow runs exists (no dead generator step)", () => {
    const bad = [];
    for (const f of walk(".github/workflows", /\.ya?ml$/)) {
      for (const m of read(f).matchAll(/node\s+(scripts\/[\w./-]+\.(?:m?js|ts))/g)) {
        if (!fs.existsSync(path.join(ROOT, m[1]))) bad.push(`${f}: ${m[1]}`);
      }
    }
    assert.deepEqual(bad, []);
  });
});

describe("sitemap lastmod", () => {
  it("each static, service and city page has its own real content date, never one constant", async () => {
    const route = read("app/sitemap.xml/route.ts");
    assert.doesNotMatch(route, /STATIC_LASTMOD|new Date\(\)/);
    const { PAGE_CONTENT_DATES, pageContentDate } = await import(path.join(ROOT, "src/lib/content-dates.ts"));
    const paths = [...route.matchAll(/^\s+"(\/[a-z/-]*)",$/gm)].map((m) => m[1]);
    assert.ok(paths.length >= 20, `found ${paths.length} paths`);
    const today = new Date().toISOString().slice(0, 10);
    for (const p of [...paths, "/family-office/geneva"]) {
      const d = pageContentDate(p);
      assert.match(d || "", /^\d{4}-\d{2}-\d{2}$/, `${p} has no content date`);
      assert.ok(d <= today, `${p}: ${d} is in the future`);
    }
    assert.ok(new Set(Object.values(PAGE_CONTENT_DATES)).size >= 3, "dates look constant (legal pages keep their own dates)");
  });
});

describe("owner-confirmed claims (5 locales)", () => {
  const savings = /248.?900/;
  const cost = /fraction (du co[uû]t|of the cost)|Bruchteil der Kosten|fracci[oó]n del coste|fra[cç][aã]o do custo/i;
  const official = /Guide officiel|Offizieller Leitfaden|Gu[ií]a oficial|Guia oficial|official guide/i;
  const secrecy = /secret professionnel|professional secrecy|Berufsgeheimnis|secreto profesional|sigilo profissional/i;
  const confidentiality = /confidentialité contractuelle|contractual confidentiality|vertragliche Vertraulichkeit|confidencialidad contractual|confidencialidade contratual/i;
  const reply = /un jour ouvré|one business day|eines Werktags|un día hábil|um dia útil/i;
  const hosting = /hébergées en Suisse|hosted in Switzerland|in der Schweiz gehostet|alojados en Suiza|alojados na Suíça/i;
  const donations = "deduction-des-dons-impots-geneve-plafonds-institutions-justificatifs";

  const locales = ["fr", "en", "de", "es", "pt"];
  for (const l of locales) {
    const dir = path.join("src/translations", l);
    const load = (file) => JSON.parse(read(path.join(dir, file)));

    it(`${l}: home and contact reflect the published commitments`, () => {
      const summary = load("home.json").Platform.Facts.join(". ");
      for (const re of [hosting, confidentiality]) assert.match(summary, re);
      const contact = load("contact.json");
      assert.match(contact.Subtitle, reply);
      assert.match(contact.Form.Success, reply);
    });

    it(`${l}: savings, cost comparison and official label stay in their approved fields`, () => {
      for (const f of fs.readdirSync(path.join(ROOT, dir))) {
        if (!f.endsWith(".json") || f === "legal.json") continue;
        const data = load(f);
        if (f === "platform.json") {
          assert.match(data.reporting.feesTotal, /CHF 248'900 .*2024/);
          delete data.reporting.feesTotal;
        }
        if (f === "faq.json") {
          assert.match(data.Answer2, cost);
          delete data.Answer2;
        }
        if (f === "ressources.json") {
          const article = data.Articles.find((a) => a.slug === donations);
          assert.ok(article);
          if (l !== "en") {
            assert.match(article.metaDescription, official);
            article.metaDescription = article.metaDescription.replace(official, "");
          }
        }
        const text = JSON.stringify(data);
        // Generated articles cannot introduce new service promises.
        const rules = [savings, cost, official];
        if (f === "ressources.json") rules.push(/jour ouvré|business day|Werktag|día hábil|dia útil/i);
        for (const re of rules) assert.ok(!re.test(text), `${f}: ${re}`);
      }
    });
  }

  it("never claims statutory professional secrecy, only contractual confidentiality", () => {
    const files = locales.flatMap((l) => fs.readdirSync(path.join(ROOT, "src/translations", l))
      .filter((f) => f.endsWith(".json")).map((f) => path.join("src/translations", l, f)));
    for (const f of [...files, "app/[locale]/legal/terms/page.tsx", "src/lib/llms.ts", "src/lib/llms-full.ts", "src/lib/structuredData.ts"])
      assert.doesNotMatch(read(f), secrecy, f);
  });

  it("the organization and vault service describe Swiss data residency in each graph", async () => {
    const { arkEntityIds, buildOrganizationGraph } = await import("../src/lib/structuredData.ts");
    for (const locale of locales) {
      const graph = buildOrganizationGraph(locale)["@graph"];
      const organization = graph.find((node) => node["@id"] === arkEntityIds.organization);
      const vault = graph.find((node) => node["@id"] === arkEntityIds.serviceVault);
      assert.ok(organization.knowsAbout.includes("Swiss data residency"), locale);
      assert.equal(vault["@type"], "Service");
      assert.equal(vault.provider["@id"], organization["@id"]);
      assert.match(vault.serviceType, locale === "fr" ? /données en Suisse/ : /Swiss data residency/);
    }
  });

  it("llms retains the published profile and promotional figures stay out of the machine-readable summaries", () => {
    assert.match(read("src/lib/llms.ts"), /contractual confidentiality and Swiss data residency/);
    assert.match(read("src/lib/llms.ts"), /encrypted document vault with Swiss data residency/);
    for (const f of ["src/lib/llms.ts", "src/lib/llms-full.ts", "src/lib/structuredData.ts"]) {
      for (const re of [savings, cost, official]) assert.doesNotMatch(read(f), re, f);
    }
  });
});

describe("inverse muted text", () => {
  // --muted-inverse is for surfaces that stay dark in light mode and turn light in dark
  // mode (bg-primary). Surfaces that stay dark in dark mode need dark:text-muted-foreground.
  it("every text-muted-inverse outside a bg-primary panel carries dark:text-muted-foreground", () => {
    const bad = [];
    for (const f of TSX) {
      const src = read(f);
      for (const m of src.matchAll(/"[^"]*\btext-muted-inverse\b[^"]*"/g)) {
        if (m[0].includes("dark:text-muted-foreground")) continue;
        // nearest surface colour above it must be bg-primary (light in dark mode)
        const before = src.slice(Math.max(0, m.index - 2000), m.index);
        const surfaces = [...before.matchAll(/(?<![:\w-])bg-(primary|foreground|card|surface-warm|background|\[#[0-9a-fA-F]+\])(?![\w/-])/g)];
        if (surfaces.length && surfaces[surfaces.length - 1][1] === "primary") continue;
        bad.push(`${f}: ${m[0]}`);
      }
    }
    assert.deepEqual(bad, []);
  });
  it("the main CTA hover fill keeps white text at 4.5:1 (L <= 0.47)", () => {
    const m = /\.btn-main-cta \{[^}]*--btn-wave-fill: oklch\(([\d.]+) /.exec(read("app/globals.css"));
    assert.ok(m && Number(m[1]) <= 0.47, "wave fill too light");
  });
});

describe("main CTA focus", () => {
  it("every btn-main-cta that turns white on hover also turns white on keyboard focus", () => {
    const bad = [];
    for (const f of TSX) {
      for (const m of read(f).matchAll(/"[^"]*\bbtn-main-cta\b[^"]*"/g)) {
        const c = m[0];
        if (/(^|[\s"])hover:!text-white/.test(c) && !/(^|[\s"])focus-visible:!text-white/.test(c)) bad.push(`${f}: ${c}`);
        if (/dark:hover:!text-white/.test(c) && !/dark:focus-visible:!text-white/.test(c)) bad.push(`${f} (dark): ${c}`);
      }
    }
    assert.deepEqual(bad, []);
  });
});

describe("localised article metadata", () => {
  it("no hard-coded English 'words' count in article templates", () => {
    const bad = TSX.filter((f) => /\bwords\)/.test(read(f)));
    assert.deepEqual(bad, []);
  });
});

describe("service descriptions shown in full", () => {
  it("service cards and city service lists do not clip descriptions", () => {
    for (const f of ["app/[locale]/home/components/services.tsx", "app/[locale]/family-office/[city]/page.tsx"]) {
      assert.ok(!/line-clamp-/.test(read(f)), `${f} clips text`);
    }
  });
});

describe("platform illustration coherence", () => {
  it("the fixed YTD chart matches the net worth change and has no inactive period controls", () => {
    const dashboard = read("src/components/platform/dashboard-mockup.tsx");
    assert.doesNotMatch(dashboard, /setPeriod|s\.periods/);
    assert.match(dashboard, /Number\.parseFloat\(s.netWorthDelta\)/);
    assert.match(dashboard, /s\.chartNote/);
    for (const l of ["fr", "en", "de", "es", "pt"]) {
      const p = JSON.parse(read(`src/translations/${l}/platform.json`));
      assert.equal(p.overview.netWorthDelta, "+2.4% YTD");
      assert.ok(p.overview.chartNote.includes("100"));
      const ytd = { fr: /début de l'année/, en: /[Yy]ear-to-date|year to date/, de: /seit Jahresbeginn/, es: /desde inicio de año/, pt: /desde o início do ano/ }[l];
      for (const k of ["chartTitle", "chartAria"]) {
        assert.match(String(p.overview[k] || ""), ytd, `${l} ${k}: ${p.overview[k]}`);
        assert.ok(!/12|douze|twelve|zwölf|doce/i.test(p.overview[k]), `${l} ${k}`);
      }
    }
  });
});

describe("mobile performance and overlap", () => {
  it("no framer-motion in the app (it re-rendered first-screen text at hydration and delayed the LCP)", () => {
    const bad = [...TSX, ...walk("src", /\.ts$/)].filter((f) => /from "framer-motion"/.test(read(f)));
    assert.deepEqual(bad, []);
  });
  it("the floating WhatsApp button is hidden on mobile (footer and contact carry the link)", () => {
    assert.match(read("src/components/ui/whatsapp-link.tsx"), /whatsapp-float-entry group fixed max-sm:hidden/);
  });
});
