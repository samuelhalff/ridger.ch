import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { createFormSchema } from "./contact-validation";
import { createElement } from "react";
import { renderToString } from "react-dom/server";

import { HYDRATION_PENDING_LABEL, hydrationPendingLabel, useHydrated } from "./use-hydrated";

test("useHydrated : false dans le HTML du serveur (bouton rendu désactivé)", () => {
  const Probe = () => createElement("button", { disabled: !useHydrated() }, "Envoyer");
  assert.match(renderToString(createElement(Probe)), /<button disabled="">Envoyer<\/button>/);
});

test("état de chargement accessible dans les 5 langues", () => {
  assert.deepEqual(Object.keys(HYDRATION_PENDING_LABEL).sort(), ["de", "en", "es", "fr", "pt"]);
  assert.equal(hydrationPendingLabel("de"), "Wird geladen…");
  assert.equal(hydrationPendingLabel(undefined), "Chargement…");
});

const src = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");

test("formulaire de contact : bouton d'envoi désactivé jusqu'à l'hydratation, état annoncé", () => {
  const form = src("../components/ui/contact-form.tsx");
  assert.match(form, /const hydrated = useHydrated\(\);/);
  assert.match(form, /type="submit"\s+name="submit"\s+disabled=\{sending \|\| !hydrated\}\s+aria-busy=\{sending \|\| !hydrated \|\| undefined\}[\s\S]{0,200}<HydrationPending hydrated=\{hydrated\} \/>/);
});

test("useHydrated : champs en lecture seule dans le HTML du serveur (aucune saisie perdue avant l'hydratation)", () => {
  const Probe = () => {
    const hydrated = useHydrated();
    return createElement("input", { readOnly: !hydrated, "aria-busy": !hydrated || undefined, value: "", onChange: () => {} });
  };
  assert.match(renderToString(createElement(Probe)), /<input readonly="" aria-busy="true" value=""\/>/);
});

/** Chaque balise de champ du fichier, avec ses attributs (jusqu'à la fermeture de la balise). */
const fieldTags = (code: string, tag: string) =>
  [...code.matchAll(new RegExp(`<${tag}\\b[\\s\\S]*?\\n\\s*\\/?>\\n`, "g"))].map((m) => m[0]);

test("formulaire de contact : champs texte en lecture seule et listes/case désactivées jusqu'à l'hydratation", () => {
  const form = src("../components/ui/contact-form.tsx");
  const texts = [...fieldTags(form, "Input"), ...fieldTags(form, "Textarea")];
  assert.equal(texts.length, 5);
  for (const tag of texts) {
    assert.match(tag, /readOnly=\{!hydrated\}/, tag);
    assert.match(tag, /aria-busy=\{!hydrated \|\| undefined\}/, tag);
  }
  // Native selects share one template and receive their label ID directly.
  assert.match(form, /<FormControl>\s*<select\s/);
  assert.doesNotMatch(form, /aria-haspopup="listbox"/);
  assert.match(form, /name="firstName"[\s\S]*name="email"[\s\S]*name="message"[\s\S]*<details/);
  for (const name of ["serviceInterest", "aumBand", "horizon"]) {
    assert.ok(form.includes(`name: "${name}"`));
  }
  assert.match(form, /<details[\s\S]*name="companyName"[\s\S]*<select[\s\S]*<\/details>/);
  const others = [
    ...fieldTags(form, "select"),
    ...fieldTags(form, "Checkbox"),
  ];
  assert.equal(others.length, 2);
  for (const tag of others) {
    assert.match(tag, /disabled=\{sending \|\| !hydrated\}/, tag);
    assert.match(tag, /aria-busy=\{!hydrated \|\| undefined\}/, tag);
  }
  assert.match(form, /id="contact-form"[\s\S]{0,200}aria-busy=\{sending \|\| !hydrated \|\| undefined\}/);
  // A click before hydration must never put the typed fields in a URL (native GET).
  assert.match(form, /id="contact-form"\s+method="post"/);
});

test("aucune capture ni rejeu d'événements dans le chargeur différé", () => {
  const loader = src("./defer-next-scripts.ts");
  assert.doesNotMatch(loader, /addEventListener|preventDefault|requestSubmit|dispatchEvent/);
});

test("contact : verrou avant validation, nouvelle vérification après échec, limites du serveur", () => {
  const form = src("../components/ui/contact-form.tsx");
  assert.match(form, /submitting.current = true;\s+try \{\s+await form.handleSubmit/);
  assert.match(form, /if \(turnstileToken\) renew\(\)/);
  assert.match(form, /setToken\(""\);[\s\S]{0,130}turnstile\?\.reset\(id\)/);
  for (const limit of [120, 160, 80]) assert.ok(form.includes(`maxLength={${limit}}`));
  // A pasted message is never cut silently: validation reports the 500 limit.
  assert.ok(!form.includes("maxLength={500}"));
});

test("contact : validation à la demande, champs obligatoires après suppression des espaces", () => {
  const form = src("../components/ui/contact-form.tsx");
  assert.ok(form.includes('import("@/src/lib/contact-validation")'));
  assert.doesNotMatch(form, /from "zod"/);
  // The resolver also runs on blur: it must not raise the send error or move focus.
  const resolver = form.slice(form.indexOf("const resolver = useMemo"), form.indexOf("const form = useForm"));
  assert.ok(resolver.includes("[VALIDATION_UNAVAILABLE]") && !resolver.includes("setFailed"));
  assert.match(resolver, /const values = \{ \.\.\.current \};[\s\S]+validate\(values, \.\.\.rest\)/);
  assert.match(form, /setFailed\(VALIDATION_UNAVAILABLE in errors\)/);
  const schema = createFormSchema({ required: "required", invalidEmail: "email", maxLength: "max", consent: "consent" });
  const valid = { firstName: " Test ", email: " test@example.org ", message: " Message ", consent: true };
  assert.equal(schema.parse(valid).message, "Message");
  for (const field of ["firstName", "email", "message"]) {
    assert.equal(schema.safeParse({ ...valid, [field]: "   " }).success, false);
  }
  assert.equal(schema.safeParse({ ...valid, consent: false }).success, false);
  assert.equal(schema.safeParse({ ...valid, message: "a".repeat(501) }).success, false);
});
