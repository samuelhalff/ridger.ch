"use client";

import { FC, useEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/src/lib/utils";
import { getGaClientId, trackEvent } from "@/src/lib/analytics";
import { currentPageUrl, getAttributionPayload } from "@/src/lib/attribution";
import { readConsentChoice } from "@/src/lib/consent-mode";
import { hydrationPendingLabel, useHydrated } from "@/src/lib/use-hydrated";
import { HydrationPending } from "@/src/components/ui/hydration-pending";
import { Card, CardContent } from "@/src/components/ui/card";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/src/components/ui/form";
import { SubmitHandler, useForm } from "react-hook-form";
import type { FieldErrors, Resolver } from "react-hook-form";
import type { FormValues } from "@/src/lib/contact-validation";
import { Input } from "@/src/components/ui/input";
import { Button } from "@/src/components/ui/button";
import { Checkbox } from "@/src/components/ui/checkbox";
import { Textarea } from "@/src/components/ui/textarea";
import { useParams } from "next/navigation";
import React from "react";
import { CircleNotch } from "@phosphor-icons/react";

const TURNSTILE_SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || "";
const TURNSTILE_SRC =
  "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";

declare global {
  interface Window {
    turnstile?: {
      render: (el: HTMLElement, opts: Record<string, unknown>) => string;
      reset: (id?: string) => void;
    };
  }
}

/**
 * Invisible-first Turnstile: loads the script on mount, renders an
 * interaction-only widget and exposes the current token. Absent site key
 * (local dev) the hook is inert and the API skips verification too.
 */
const useTurnstile = () => {
  const [token, setToken] = useState("");
  const containerRef = useRef<HTMLDivElement | null>(null);
  const widgetIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (!TURNSTILE_SITE_KEY || !containerRef.current) return;
    let cancelled = false;
    const renderWidget = () => {
      if (cancelled || !window.turnstile || !containerRef.current) return;
      if (widgetIdRef.current !== null) return;
      widgetIdRef.current = window.turnstile.render(containerRef.current, {
        sitekey: TURNSTILE_SITE_KEY,
        appearance: "interaction-only",
        "refresh-expired": "auto",
        callback: (t: string) => setToken(t),
        "expired-callback": () => setToken(""),
        "error-callback": () => setToken(""),
      });
    };
    const load = () => {
      if (cancelled) return;
      if (window.turnstile) {
        renderWidget();
        return;
      }
      const existing = document.querySelector(`script[src="${TURNSTILE_SRC}"]`);
      const script = (existing as HTMLScriptElement) || document.createElement("script");
      if (!existing) {
        script.src = TURNSTILE_SRC;
        script.async = true;
        document.head.appendChild(script);
      }
      script.addEventListener("load", renderWidget);
    };
    // The script is fetched when the form nears the viewport or receives
    // focus, not at first paint.
    const form = containerRef.current.closest("form") || containerRef.current;
    let observer: IntersectionObserver | null = null;
    const start = () => {
      observer?.disconnect();
      form.removeEventListener("focusin", start);
      load();
    };
    form.addEventListener("focusin", start);
    if (typeof IntersectionObserver === "function") {
      observer = new IntersectionObserver(
        (entries) => {
          if (entries.some((e) => e.isIntersecting)) start();
        },
        { rootMargin: "400px 0px" },
      );
      observer.observe(form);
    } else {
      start();
    }
    return () => {
      cancelled = true;
      observer?.disconnect();
      form.removeEventListener("focusin", start);
    };
  }, []);

  // A token may already be consumed even when the downstream CRM failed.
  const renew = () => {
    setToken("");
    const id = widgetIdRef.current;
    if (id !== null) window.turnstile?.reset(id);
  };
  return { token, containerRef, renew };
};

const defaultValues = {
  firstName: "",
  email: "",
  message: "",
  consent: false,
  companyName: "",
  phone: "",
  subject: "",
  aumBand: "",
  horizon: "",
  serviceInterest: "",
};

// Not a field name, and not "root": react-hook-form drops root errors on submit.
const VALIDATION_UNAVAILABLE = "validationUnavailable";

interface ContactFormProps {
  showTitle?: boolean;
  showSubtitle?: boolean;
  strings: {
    title: string;
    subtitle: string;
    meeting: string;
    labels: {
      optional: string;
      name: string;
      companyName: string;
      phone: string;
      subject?: string;
      aumBand?: string;
      horizon?: string;
      serviceInterest?: string;
      email: string;
      message: string;
      consent: string;
      submit: string;
      sending: string;
      /** One-line notice about the attribution sent with the message. */
      attributionNotice?: string;
      /** Text of the link to the privacy policy, under the consent box. */
      privacyLink?: string;
    };
    placeholders: {
      name: string;
      companyName: string;
      phone: string;
      subject?: string;
      select?: string;
      email: string;
      message: string;
    };
    errors: {
      required: string;
      invalidEmail: string;
      maxLength: string;
      consent: string;
    };
    toasts: {
      success: string;
      error: string;
    };
    subjects?: Array<{ label: string; value: string }>;
    aumBands?: Array<{ label: string; value: string }>;
    horizons?: Array<{ label: string; value: string }>;
    serviceInterests?: Array<{ label: string; value: string }>;
  };
  locale?: string;
  /** Optional, allowlisted service from a detail page. */
  initialServiceInterest?: string;
  /** Additional classes merged into the inner Card element */
  cardClassName?: string;
  /** Hidden form type sent with the lead (e.g. "introducer" on /advisers/). */
  formType?: "consultation" | "introducer";
}

const ContactForm: FC<ContactFormProps> = ({
  showTitle = true,
  showSubtitle = true,
  strings,
  locale,
  cardClassName,
  initialServiceInterest = "",
  formType = "consultation",
}) => {
  const hydrated = useHydrated();
  const params = useParams();
  const pageLocale = (typeof params?.locale === "string" ? params.locale : locale) || "fr";
  const privacyHref = `/${pageLocale}/legal/privacy/`;
  // After "Refuser" no attribution is sent, so its notice is not shown either.
  const [refused, setRefused] = React.useState(false);
  useEffect(() => {
    const sync = () => setRefused(readConsentChoice() === "refused");
    sync();
    window.addEventListener("cookie-consent-changed", sync);
    return () => window.removeEventListener("cookie-consent-changed", sync);
  }, []);
  const [failed, setFailed] = useState(false);
  const failureRef = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (!failed) return;
    const alert = failureRef.current;
    if (document.activeElement === document.body || alert?.closest("form")?.contains(document.activeElement)) {
      alert?.focus();
    }
  }, [failed]);
  const [sending, setSending] = React.useState(false);
  // Durable confirmation, shown only after the server confirmed the lead store accepted it.
  const [sent, setSent] = React.useState(false);
  const confirmationRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    if (sent) {
      confirmationRef.current?.focus({ preventScroll: true });
      confirmationRef.current?.scrollIntoView({ block: "center" });
    }
  }, [sent]);
  const eventLocale = pageLocale;

  // Keep the form in the initial HTML. Fetch validation on first use.
  const resolver = useMemo<Resolver<FormValues>>(() => {
    let validate: Resolver<FormValues> | undefined;
    return async (current, ...rest) => {
      // Judge what the visitor submitted, not edits made while the code loads.
      const values = { ...current };
      try {
        validate ??= (await import("@/src/lib/contact-validation")).contactResolver(strings.errors);
      } catch {
        // Any error blocks submission; this key marks no field as invalid.
        // It also runs on blur: only an actual submission reports it (see submit).
        return { values: {}, errors: { [VALIDATION_UNAVAILABLE]: { type: "load" } } as FieldErrors<FormValues> };
      }
      return validate(values, ...rest);
    };
  }, [strings.errors]);

  const form = useForm<FormValues>({
    resolver,
    defaultValues: { ...defaultValues, serviceInterest: initialServiceInterest },
    mode: "onTouched",
  });
  const { token: turnstileToken, containerRef: turnstileRef, renew } = useTurnstile();

  const formStartTracked = React.useRef(false);
  const handleFormFocus = () => {
    if (formStartTracked.current) return;
    formStartTracked.current = true;
    void import("@/src/lib/contact-validation").catch(() => {});
    trackEvent("consultation_form_start", {
      form_id: "consultation",
      form_type: formType,
      locale: eventLocale,
    });
  };

  // Lock before validation so concurrent Enter and click cannot reuse a token.
  const submitting = useRef(false);
  const onSubmit: SubmitHandler<FormValues> = async (data) => {
    setFailed(false);
    if (TURNSTILE_SITE_KEY && !turnstileToken) {
      // Do not reset a challenge that the visitor may be completing.
      setFailed(true);
      return;
    }
    setSending(true);
    let errorType = "network";
    try {
      // After "Refuser": no attribution, no GA client id (getGaClientId reads the same choice).
      const consented = readConsentChoice() !== "refused";
      const attribution = getAttributionPayload(consented);
      const res = await fetch("/api/contact/", {
        method: "POST",
        // After "Refuser" the Referer header would carry the campaign URL: none is sent.
        referrerPolicy: consented ? "strict-origin-when-cross-origin" : "no-referrer",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          ...data,
          formType,
          pageUrl: currentPageUrl(),
          referrer: attribution.referrer,
          gaClientId: getGaClientId() || "",
          attribution,
          turnstileToken,
        }),
      });
      if (!res.ok) {
        errorType = res.status >= 500 ? "http_5xx" : "http_4xx";
        throw new Error("Network response was not ok");
      }
      // Success only when the API confirms the lead store accepted the request.
      const body = (await res.json().catch(() => null)) as { ok?: unknown } | null;
      if (!body || body.ok !== true) {
        errorType = "unconfirmed";
        throw new Error("Lead not confirmed");
      }
      const eventParams = {
        form_id: "consultation",
        form_type: formType,
        aum_band: data.aumBand || "",
        service_interest: data.serviceInterest || "",
        horizon: data.horizon || "",
        locale: eventLocale,
      } as const;
      trackEvent("consultation_form_submit_success", eventParams);
      trackEvent("generate_lead", { method: "consultation_form", ...eventParams });
      form.reset(defaultValues);
      setSent(true);
    } catch (e) {
      trackEvent("consultation_form_error", {
        form_id: "consultation",
        form_type: formType,
        error_type: errorType,
        locale: eventLocale,
      });
      setFailed(true);
      if (turnstileToken) renew();
    } finally {
      setSending(false);
    }
  };

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!hydrated || submitting.current) return;
    submitting.current = true;
    try {
      await form.handleSubmit(onSubmit, (errors) => {
        // Field errors have their own message.
        setFailed(VALIDATION_UNAVAILABLE in errors);
      })(event);
    } finally {
      submitting.current = false;
    }
  };

  return (
    <div className="w-full max-w-[var(--breakpoint-xl)] mx-auto">
      {showTitle && (
        <h2 className="d-h2 mb-6 text-left">
          {strings.title}
        </h2>
      )}
      {showSubtitle ? (
        <p className="mb-3 w-full text-left text-muted-foreground">
          {strings.subtitle}
        </p>
      ) : null}
      {strings.meeting ? (
        <p className="mb-4 max-w-[72ch] text-sm leading-6 text-muted-foreground">
          {strings.meeting}
        </p>
      ) : null}
      <div className="flex items-center justify-center">
        <Card className={cn("w-full max-w-[1200px] min-w-0 rounded-[4px] border-0 bg-background shadow-none", cardClassName)}>
          <CardContent>
            {sent ? (
              <div
                ref={confirmationRef}
                tabIndex={-1}
                role="status"
                data-lead-confirmed=""
                className="rounded-md border border-border bg-surface-warm p-6 text-base text-foreground focus:outline-none"
              >
                {strings.toasts.success}
              </div>
            ) : (
            <Form {...form}>
              <form
                className="flex scroll-mt-28 flex-col gap-4"
                id="contact-form"
                method="post"
                onSubmit={submit}
                onFocusCapture={handleFormFocus}
                aria-busy={sending || !hydrated || undefined}
              >
                <p className="flex flex-wrap justify-between gap-x-3 text-sm text-muted-foreground">
                  <a href="mailto:contact@ridger.ch" className="underline underline-offset-2">contact@ridger.ch</a>
                  <span role="status">{!hydrated && hydrationPendingLabel(pageLocale)}</span>
                </p>
                <div className="grid gap-4 md:grid-cols-2">
                  <FormField
                    control={form.control}
                    name="firstName"
                    render={({ field }) => (
                      <FormItem className="flex-auto">
                        <FormLabel className="form-label">
                          {strings.labels.name}
                          <span className="text-green-600">*</span>
                        </FormLabel>
                        <FormControl>
                          <Input
                            {...field}
                            type="text"
                            autoComplete="name"
                            maxLength={120}
                            aria-required="true"
                            placeholder={strings.placeholders.name}
                            disabled={sending}
                            readOnly={!hydrated}
                            aria-busy={!hydrated || undefined}
                          />
                        </FormControl>
                        <FormMessage className="place-self-start text-primary-red m-1!" />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="email"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="form-label">
                          {strings.labels.email}
                          <span className="text-green-600">*</span>
                        </FormLabel>
                        <FormControl>
                          <Input
                            {...field}
                            type="email"
                            autoComplete="email"
                            aria-required="true"
                            placeholder={strings.placeholders.email}
                            disabled={sending}
                            readOnly={!hydrated}
                            aria-busy={!hydrated || undefined}
                          />
                        </FormControl>
                        <FormMessage className="place-self-start text-primary-red m-1!" />
                      </FormItem>
                    )}
                  />
                </div>
                <FormField
                  control={form.control}
                  name="message"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="form-label">
                        {strings.labels.message}
                        <span className="text-green-600">*</span>
                      </FormLabel>
                      <FormControl>
                        <Textarea
                          {...field}
                          rows={4}
                          aria-required="true"
                          placeholder={strings.placeholders.message}
                          disabled={sending}
                          readOnly={!hydrated}
                          aria-busy={!hydrated || undefined}
                        />
                      </FormControl>
                      <FormMessage className="place-self-start text-primary-red m-1!" />
                    </FormItem>
                  )}
                />
                <details open={initialServiceInterest ? true : undefined} className="min-w-0 border-y border-border">
                  <summary className="disclosure py-3 text-sm font-medium">{strings.labels.optional}</summary>
                  <div className="grid gap-4 pb-4 sm:grid-cols-2">
                    <FormField
                      control={form.control}
                      name="companyName"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="form-label">
                            {strings.labels.companyName}
                          </FormLabel>
                          <FormControl>
                            <Input
                              {...field}
                              type="text"
                              autoComplete="organization"
                              maxLength={160}
                              placeholder={strings.placeholders.companyName}
                              disabled={sending}
                              readOnly={!hydrated}
                              aria-busy={!hydrated || undefined}
                            />
                          </FormControl>
                          <FormMessage className="place-self-start text-primary-red m-1!" />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="phone"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="form-label">
                            {strings.labels.phone}
                          </FormLabel>
                          <FormControl>
                            <Input
                              {...field}
                              type="tel"
                              autoComplete="tel"
                              maxLength={80}
                              placeholder={strings.placeholders.phone}
                              disabled={sending}
                              readOnly={!hydrated}
                              aria-busy={!hydrated || undefined}
                            />
                          </FormControl>
                          <FormMessage className="place-self-start text-primary-red m-1!" />
                        </FormItem>
                      )}
                    />
                    {(
                      [
                        {
                          name: "subject" as const,
                          label: strings.labels.subject,
                          options: strings.subjects,
                          event: "",
                          param: "subject",
                        },
                        {
                          name: "serviceInterest" as const,
                          label: strings.labels.serviceInterest,
                          options: strings.serviceInterests,
                          event: "service_interest_select",
                          param: "service_interest",
                        },
                        {
                          name: "aumBand" as const,
                          label: strings.labels.aumBand,
                          options: strings.aumBands,
                          event: "aum_band_select",
                          param: "aum_band",
                        },
                        {
                          name: "horizon" as const,
                          label: strings.labels.horizon,
                          options: strings.horizons,
                          event: "",
                          param: "horizon",
                        },
                      ] as const
                    )
                      .filter((sel) => sel.options?.length)
                      .map((sel) => (
                        <FormField
                          key={sel.name}
                          control={form.control}
                          name={sel.name}
                          render={({ field }) => (
                            <FormItem className="min-w-0">
                              <FormLabel className="form-label">{sel.label}</FormLabel>
                              <FormControl>
                                <select
                                  {...field}
                                  className="select-chevron min-h-11 w-full min-w-0 appearance-none rounded-md border border-input bg-background pl-3 pr-10 text-base outline-none transition-colors hover:border-foreground/40 focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/50"
                                  disabled={sending || !hydrated}
                                  aria-busy={!hydrated || undefined}
                                  onChange={(event) => {
                                    const value = event.target.value;
                                    field.onChange(value);
                                    if (sel.event && value) {
                                      trackEvent(sel.event, { [sel.param]: value, locale: eventLocale });
                                    }
                                  }}
                                >
                                  <option value="">{strings.placeholders.select}</option>
                                  {sel.options?.map(({ value, label }) => (
                                    <option key={value} value={value}>{label}</option>
                                  ))}
                                </select>
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      ))}
                  </div>
                </details>
                <FormField
                  control={form.control}
                  name="consent"
                  render={({ field }) => (
                    <FormItem className="flex flex-col">
                      <div className="flex items-start gap-3">
                        <FormControl>
                          <Checkbox
                            checked={field.value}
                            onCheckedChange={field.onChange}
                            aria-required="true"
                            disabled={sending || !hydrated}
                            aria-busy={!hydrated || undefined}
                            className="mt-1 rounded-sm bg-background text-brand-hover focus-visible:ring-2 focus-visible:ring-brand dark:bg-muted"
                          />
                        </FormControl>
                        <FormLabel className="!block !leading-6 hover:cursor-pointer">
                          {strings.labels.consent}
                          <span className="text-green-600">*</span>
                        </FormLabel>
                      </div>
                      <FormMessage className="text-primary-red m-1! place-self-start" />
                    </FormItem>
                  )}
                />
                {/* Attribution notice only when attribution is actually sent (not after "Refuser"). */}
                {strings.labels.attributionNotice && !refused ? (
                  <p className="text-xs text-muted-foreground">{strings.labels.attributionNotice}</p>
                ) : null}
                {strings.labels.privacyLink ? (
                  <p className="text-xs text-muted-foreground">
                    <a href={privacyHref} className="underline underline-offset-2 hover:text-foreground">
                      {strings.labels.privacyLink}
                    </a>
                  </p>
                ) : null}
                <div ref={turnstileRef} className="empty:hidden" />
                {failed && (
                  <p ref={failureRef} tabIndex={-1} role="alert" className="scroll-mt-28 text-sm font-medium">
                    {strings.toasts.error}{" "}
                    <a href="mailto:contact@ridger.ch" className="underline">contact@ridger.ch</a>
                  </p>
                )}
                <Button
                  type="submit"
                  name="submit"
                  disabled={sending || !hydrated}
                  aria-busy={sending || !hydrated || undefined}
                  className="h-auto min-h-11 cursor-pointer whitespace-normal rounded-full"
                >
                  <HydrationPending hydrated={hydrated} />
                  {sending ? (
                    <span className="inline-flex items-center gap-2">
                      <CircleNotch className="size-4 animate-spin" aria-hidden />
                      {strings.labels.sending || "Sending..."}
                    </span>
                  ) : (
                    <>{strings.labels.submit}</>
                  )}
                </Button>
              </form>
            </Form>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default ContactForm;
