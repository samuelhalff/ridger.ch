"use client";

import { FC, useEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/src/lib/utils";
import { getGaClientId, trackEvent } from "@/src/lib/analytics";
import { currentPageUrl, getAttributionPayload } from "@/src/lib/attribution";
import { readConsentChoice } from "@/src/lib/consent-mode";
import { useHydrated } from "@/src/lib/use-hydrated";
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
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Input } from "@/src/components/ui/input";
import { Button } from "@/src/components/ui/button";
import { Checkbox } from "@/src/components/ui/checkbox";
import { Textarea } from "@/src/components/ui/textarea";
import { toast, Toaster } from "sonner";
import { useParams } from "next/navigation";
import React from "react";
import { CaretDown as ChevronDownIcon, CircleNotch } from "@phosphor-icons/react";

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

  return { token, containerRef };
};

// We keep the types and defaults outside the component
type FormValues = z.infer<ReturnType<typeof createFormSchema>>;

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

// Build the schema from provided error messages (server-supplied)
const createFormSchema = (errors: {
  required: string;
  invalidEmail: string;
  maxLength: string;
  consent: string;
}) =>
  z.object({
    firstName: z.string().min(1, { message: errors.required }),
    email: z.string().email({ message: errors.invalidEmail }),
    companyName: z.string().optional(),
    phone: z.string().optional(),
    subject: z.string().optional(),
    aumBand: z.string().optional(),
    horizon: z.string().optional(),
    serviceInterest: z.string().optional(),
    message: z
      .string()
      .min(1, { message: errors.required })
      .max(500, { message: errors.maxLength }),
    consent: z.boolean().refine((val) => val === true, {
      message: errors.consent,
    }),
  });

interface ContactFormProps {
  showTitle?: boolean;
  showSubtitle?: boolean;
  strings: {
    title: string;
    subtitle: string;
    labels: {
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
  const [subjectOpen, setSubjectOpen] = React.useState(false);
  const [openSelect, setOpenSelect] = React.useState<string | null>(null);
  const eventLocale = locale || "";

  // Memoize schema based on provided error strings
  const formSchema = useMemo(
    () => createFormSchema(strings.errors),
    [strings.errors]
  );

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues,
    mode: "onTouched",
  });
  const { token: turnstileToken, containerRef: turnstileRef } = useTurnstile();

  const formStartTracked = React.useRef(false);
  const handleFormFocus = () => {
    if (formStartTracked.current) return;
    formStartTracked.current = true;
    trackEvent("consultation_form_start", {
      form_id: "consultation",
      form_type: formType,
      locale: eventLocale,
    });
  };

  const onSubmit: SubmitHandler<FormValues> = async (data) => {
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
      toast.error(strings.toasts.error || "Something went wrong.");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="w-full max-w-[var(--breakpoint-xl)] mx-auto">
      {showTitle && (
        <h2 className="mb-6 text-left text-2xl font-semibold tracking-tight sm:text-3xl">
          {strings.title}
        </h2>
      )}
      {showSubtitle ? (
        <p className="mb-8 w-full text-left text-muted-foreground">
          {strings.subtitle}
        </p>
      ) : null}
      <div className="flex items-center justify-center">
        <Card className={cn("w-full max-w-[1200px] min-w-0 animate-in slide-in-from-bottom-7 duration-500", cardClassName)}>
          <CardContent>
            <Toaster
              position="top-center"
              toastOptions={{
                style: {
                  marginTop: '1rem',
                },
              }}
              expand={true}
              richColors
            />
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
                className="flex flex-col gap-6"
                id="contact-form"
                method="post"
                onSubmit={form.handleSubmit(onSubmit)}
                onFocusCapture={handleFormFocus}
                aria-busy={sending || !hydrated || undefined}
              >
                <div className="flex flex-col md:flex-row justify-between gap-4">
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
                </div>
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
                      render={({ field }) => {
                        const options = sel.options || [];
                        const selected = options.find(
                          (o) => o.value === field.value
                        );
                        const isOpen = openSelect === sel.name;
                        return (
                          <FormItem>
                            <FormLabel className="form-label">
                              {sel.label}
                            </FormLabel>
                            <FormControl>
                              <div className="relative">
                                <button
                                  type="button"
                                  disabled={sending || !hydrated}
                                  aria-busy={!hydrated || undefined}
                                  aria-haspopup="listbox"
                                  aria-expanded={isOpen}
                                  className="flex h-10 w-full items-center justify-between rounded-md bg-surface-warm px-3 py-2 text-left text-sm text-foreground shadow-[inset_0_0_0_1px_rgba(20,16,14,0.06),0_1px_2px_rgba(20,16,14,0.04)] transition-[background-color,box-shadow] hover:bg-surface-warm/85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 dark:bg-card dark:shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08),0_1px_2px_rgba(0,0,0,0.22)]"
                                  onClick={() =>
                                    setOpenSelect((cur) =>
                                      cur === sel.name ? null : sel.name
                                    )
                                  }
                                >
                                  <span
                                    className={cn(
                                      "truncate",
                                      !selected && "text-muted-foreground"
                                    )}
                                  >
                                    {selected?.label ||
                                      strings.placeholders.select ||
                                      "—"}
                                  </span>
                                  <ChevronDownIcon className="size-4 shrink-0 text-muted-foreground" />
                                </button>
                                {isOpen ? (
                                  <div
                                    role="listbox"
                                    className="absolute z-30 mt-2 max-h-72 w-full overflow-auto rounded-xl bg-popover p-1 text-popover-foreground shadow-lg"
                                  >
                                    {options.map((option) => (
                                      <button
                                        key={option.value}
                                        type="button"
                                        role="option"
                                        aria-selected={field.value === option.value}
                                        className={cn(
                                          "flex w-full rounded-lg px-3 py-2 text-left text-sm transition-colors hover:bg-muted",
                                          field.value === option.value &&
                                            "bg-brand-soft text-brand-hover dark:bg-brand/15 dark:text-brand"
                                        )}
                                        onClick={() => {
                                          field.onChange(option.value);
                                          setOpenSelect(null);
                                          if (sel.event) {
                                            trackEvent(sel.event, {
                                              [sel.param]: option.value,
                                              locale: eventLocale,
                                            });
                                          }
                                        }}
                                      >
                                        {option.label}
                                      </button>
                                    ))}
                                  </div>
                                ) : null}
                              </div>
                            </FormControl>
                            <FormMessage className="place-self-start text-primary-red m-1!" />
                          </FormItem>
                        );
                      }}
                    />
                  ))}
                {strings.subjects?.length ? (
                  <FormField
                    control={form.control}
                    name="subject"
                    render={({ field }) => {
                      const subjects = strings.subjects || [];
                      const selected = subjects.find(
                        (subject) => subject.value === field.value
                      );
                      return (
                        <FormItem>
                          <FormLabel className="form-label">
                            {strings.labels.subject || "Sujet"}
                          </FormLabel>
                          <FormControl>
                            <div className="relative">
                              <button
                                type="button"
                                disabled={sending || !hydrated}
                                aria-busy={!hydrated || undefined}
                                aria-haspopup="listbox"
                                aria-expanded={subjectOpen}
                                className="flex h-10 w-full items-center justify-between rounded-md bg-surface-warm px-3 py-2 text-left text-sm text-foreground shadow-[inset_0_0_0_1px_rgba(20,16,14,0.06),0_1px_2px_rgba(20,16,14,0.04)] transition-[background-color,box-shadow] hover:bg-surface-warm/85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 dark:bg-card dark:shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08),0_1px_2px_rgba(0,0,0,0.22)]"
                                onClick={() =>
                                  setSubjectOpen((current) => !current)
                                }
                              >
                                <span
                                  className={cn(
                                    "truncate",
                                    !selected && "text-muted-foreground"
                                  )}
                                >
                                  {selected?.label ||
                                    strings.placeholders.subject ||
                                    "Choisir un sujet"}
                                </span>
                                <ChevronDownIcon className="size-4 shrink-0 text-muted-foreground" />
                              </button>
                              {subjectOpen ? (
                                <div
                                  role="listbox"
                                  className="absolute z-30 mt-2 max-h-72 w-full overflow-auto rounded-xl bg-popover p-1 text-popover-foreground shadow-lg"
                                >
                                  {subjects.map((subject) => (
                                    <button
                                      key={subject.value}
                                      type="button"
                                      role="option"
                                      aria-selected={field.value === subject.value}
                                      className={cn(
                                        "flex w-full rounded-lg px-3 py-2 text-left text-sm transition-colors hover:bg-muted",
                                        field.value === subject.value &&
                                          "bg-brand-soft text-brand-hover dark:bg-brand/15 dark:text-brand"
                                      )}
                                      onClick={() => {
                                        field.onChange(subject.value);
                                        setSubjectOpen(false);
                                      }}
                                    >
                                      {subject.label}
                                    </button>
                                  ))}
                                </div>
                              ) : null}
                            </div>
                          </FormControl>
                          <FormMessage className="place-self-start text-primary-red m-1!" />
                        </FormItem>
                      );
                    }}
                  />
                ) : null}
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
                          rows={8}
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
                <FormField
                  control={form.control}
                  name="consent"
                  render={({ field }) => (
                    <FormItem className="flex flex-col">
                      <div className="flex flex-row content-center justify-items-start items-center gap-3">
                        <FormControl>
                          <Checkbox
                            checked={field.value}
                            onCheckedChange={field.onChange}
                            aria-required="true"
                            disabled={sending || !hydrated}
                            aria-busy={!hydrated || undefined}
                            className="h-4 w-4 rounded-sm bg-background text-brand-hover focus-visible:ring-2 focus-visible:ring-brand dark:bg-muted"
                          />
                        </FormControl>
                        <FormLabel className="mt-0! hover:cursor-pointer">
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
                <Button
                  type="submit"
                  name="submit"
                  disabled={sending || !hydrated}
                  aria-busy={sending || !hydrated || undefined}
                  style={{ cursor: "pointer" }}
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
              <div ref={turnstileRef} className="min-h-0" aria-hidden="true" />
            </Form>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default ContactForm;
