/**
 * Google Consent Mode v2 helpers shared by the root layout bootstrap, the
 * cookie banner and the analytics helpers. Dependency-free so it can be unit
 * tested with `node --test`.
 *
 * Legal line (see privacy/cookie policy):
 * - EEA + UK: everything denied until the visitor accepts (opt-in).
 * - Switzerland: analytics measurement on by default, ad signals denied until
 *   the visitor accepts (Swiss information + opt-out; Google's EU user consent
 *   policy also covers CH for ad signals).
 * - Rest of world: granted by default, the visitor can refuse.
 * A stored choice always overrides the regional default.
 */

export const CONSENT_KEY = "cookieConsent";

/** Values written by current and older banner versions. */
export type StoredConsent = "accepted" | "minimal" | "declined";
/** Normalised choice: accepted = all granted, refused = stop Google entirely. */
export type ConsentChoice = "accepted" | "refused";

export type ConsentModeState = {
  ad_storage: "granted" | "denied";
  analytics_storage: "granted" | "denied";
  ad_user_data: "granted" | "denied";
  ad_personalization: "granted" | "denied";
};

/** EEA member states (EU 27 + IS, LI, NO) and the United Kingdom. */
export const EEA_UK_REGIONS = [
  "AT", "BE", "BG", "HR", "CY", "CZ", "DK", "EE", "FI", "FR", "DE", "GR",
  "HU", "IS", "IE", "IT", "LV", "LI", "LT", "LU", "MT", "NL", "NO", "PL",
  "PT", "RO", "SK", "SI", "ES", "SE", "GB",
] as const;

export function consentStateFor(granted: boolean): ConsentModeState {
  const value = granted ? "granted" : "denied";
  return {
    ad_storage: value,
    analytics_storage: value,
    ad_user_data: value,
    ad_personalization: value,
  };
}

/** Maps any stored value (old or new) to a concrete choice, or null. */
export function normaliseStoredConsent(value: unknown): ConsentChoice | null {
  if (value === "accepted") return "accepted";
  if (value === "minimal" || value === "declined") return "refused";
  return null;
}

function isStoredConsent(value: unknown): value is StoredConsent {
  return value === "accepted" || value === "minimal" || value === "declined";
}

/**
 * Picks the stored choice from the cookie and the localStorage mirror.
 * The cookie carries the 12-month expiry stated in the cookies policy, so it
 * wins; the localStorage entry only counts where the browser cannot store
 * cookies at all. An expired cookie therefore means "undecided" again, and an
 * invalid localStorage value never hides a valid cookie (e.g. a refusal).
 */
export function pickStoredConsent(
  localValue: string | null,
  cookieValue: string | null,
  cookiesEnabled: boolean
): StoredConsent | null {
  if (isStoredConsent(cookieValue)) return cookieValue;
  if (!cookiesEnabled && isStoredConsent(localValue)) return localValue;
  return null;
}

/** Raw stored value (see pickStoredConsent). */
export function readStoredConsentValue(): StoredConsent | null {
  if (typeof window === "undefined") return null;
  let localValue: string | null = null;
  let cookieValue: string | null = null;
  let cookiesEnabled = true;
  try {
    localValue = window.localStorage.getItem(CONSENT_KEY);
  } catch {
    localValue = null;
  }
  try {
    const match = document.cookie.match(
      new RegExp(`(?:^|;\\s*)${CONSENT_KEY}=([^;]*)`),
    );
    cookieValue = match ? match[1] : null;
  } catch {
    cookieValue = null;
  }
  try {
    cookiesEnabled = navigator.cookieEnabled !== false;
  } catch {
    cookiesEnabled = true;
  }
  return pickStoredConsent(localValue, cookieValue, cookiesEnabled);
}

// Choice made in this page view that could not be stored (cookies and storage
// blocked or not writable): it wins until a choice is stored. A stored choice
// (including one from another tab) clears it.
let pageChoice: StoredConsent | null = null;

/** Called right after the banner tried to store a choice, and on a storage event. */
export function rememberConsentChoice(value: unknown) {
  if (!isStoredConsent(value)) return;
  pageChoice = readStoredConsentValue() === value ? null : value;
}

export function readConsentChoice(): ConsentChoice | null {
  // Safe side: an unstored refusal always holds; an unstored acceptance only
  // fills in when nothing is stored (a refusal stored by another tab wins).
  if (normaliseStoredConsent(pageChoice) === "refused") return "refused";
  return normaliseStoredConsent(readStoredConsentValue() ?? pageChoice);
}

type GoogleConsentWindow = Window & {
  __ridgerGoogleConsent?: (choice: ConsentChoice) => void;
  __ridgerGoogleStopped?: boolean;
};

/** A refusal on this page keeps Google off until the next document loads. */
export function readGoogleConsentChoice(): ConsentChoice | null {
  if (typeof window !== "undefined" && (window as GoogleConsentWindow).__ridgerGoogleStopped) {
    return "refused";
  }
  return readConsentChoice();
}

/** A denied Consent Mode update can itself send a ping. Stop the tags instead. */
export function updateConsentMode(choice: ConsentChoice) {
  try {
    if (typeof window === "undefined") return;
    const google = window as GoogleConsentWindow;
    google.__ridgerGoogleConsent?.(choice);
  } catch {
    // Analytics must never surface errors to users.
  }
}

/** A cookie write during hydration need not produce a storage event. */
export function syncConsentOnMount(): StoredConsent | null {
  const value = readStoredConsentValue();
  if (normaliseStoredConsent(value) === "refused") updateConsentMode("refused");
  return value;
}

/**
 * GA client id ("<a>.<b>") from a `document.cookie` string ("_ga=GA1.1.<a>.<b>").
 * Used to join a lead sent by the visitor back to GA acquisition data.
 *
 * Returned whenever a valid _ga cookie exists and the stored choice is not a
 * refusal. Undecided visitors only carry a _ga cookie where the regional
 * default grants analytics storage (Switzerland, rest of world); EEA/UK
 * defaults deny it, so no cookie is set there before "accept". A refusal
 * always wins, even over a leftover cookie from an earlier "accept".
 */
export function gaClientIdFromCookies(
  cookies: string,
  choice: ConsentChoice | null
): string | undefined {
  if (choice === "refused") return undefined;
  const raw = cookies
    .split(";")
    .map((entry) => entry.trim())
    .find((entry) => entry.startsWith("_ga="))
    ?.slice("_ga=".length);
  if (!raw) return undefined;
  const parts = raw.split(".");
  if (parts.length < 4) return undefined;
  const clientId = parts.slice(-2).join(".");
  return /^\d+\.\d+$/.test(clientId) ? clientId : undefined;
}

const MEASUREMENT_ID_PATTERN = /^G-[A-Z0-9]{4,20}$/;

export function isValidMeasurementId(id: string | undefined | null): id is string {
  return typeof id === "string" && MEASUREMENT_ID_PATTERN.test(id);
}

/**
 * Runs before Google can capture the transports. A null id is for GTM-only
 * deployments, which still need the network and data layer guards.
 */
export function buildConsentBootstrap(measurementId: string | null): string {
  if (measurementId !== null && !isValidMeasurementId(measurementId)) {
    throw new Error(`Invalid GA4 measurement id: ${measurementId}`);
  }
  const denied = consentStateFor(false);
  const granted = consentStateFor(true);
  const ch = { ...denied, analytics_storage: "granted" as const };
  const key = JSON.stringify(CONSENT_KEY);

  // The wrappers must also protect references cached before refusal. Report
  // success for dropped hits to avoid retries or fallback transports. Empty
  // the queues so a script in flight cannot replay them after refusal.
  // Keep the storage precedence in sync with pickStoredConsent. The nonce
  // must be captured now, before document.currentScript goes away.
  return String.raw`(function(){
    var id=${JSON.stringify(measurementId)}, nonce=document.currentScript && document.currentScript.nonce;
    function ok(v){return v==='accepted'||v==='minimal'||v==='declined';}
    function stored(onChange){
      var c=null, l=null, ce=true;
      try{l=window.localStorage.getItem(${key});}catch(e){}
      try{var m=document.cookie.match(/(?:^|;\s*)${CONSENT_KEY}=([^;]*)/);if(m)c=m[1];}catch(e){}
      try{ce=navigator.cookieEnabled!==false;}catch(e){}
      return ok(c)?c:((!ce||onChange)&&ok(l)?l:null);
    }
    function refused(v){return v==='minimal'||v==='declined';}

    var blocked=false, restore=[], configured=false, pending=false, injected=false;
    function blockRequest(input){
      if(!blocked) return false;
      try{
        var host=new URL(input.url || input,document.baseURI).hostname;
        return /(^|\.)(google-analytics\.com|googletagmanager\.com|googletagservices\.com|doubleclick\.net|googleadservices\.com|googlesyndication\.com|googleapis\.com|gstatic\.com|google\.(com|[a-z]{2}|(?:com|co)\.[a-z]{2}))\.?$/i.test(host);
      }catch(e){return false;}
    }
    var beacon=navigator.sendBeacon, fetch=window.fetch;
    if(typeof beacon==='function') navigator.sendBeacon=function(url){
      if(blockRequest(url)) return true;
      return beacon.apply(navigator,arguments);
    };
    if(typeof fetch==='function') window.fetch=function(input){
      if(blockRequest(input)) return Promise.resolve(new Response(null,{status:204}));
      return fetch.apply(window,arguments);
    };

    function mute(layer){
      if(!layer) return;
      var push=layer.push;
      layer.length=0;
      function guardedPush(){return blocked?0:push.apply(layer,arguments);}
      layer.push=guardedPush;
      restore.push(function(){
        if(layer.push===guardedPush) layer.push=push;
      });
    }
    // A running tag can use cached native APIs, pixels, XHR or new scripts.
    // Add a second policy (intersected with the response CSP). Allow the
    // site's own resources, Turnstile, forms and the user-opened map. Do not
    // whitelist the nonce here: a tag could copy it to an external script.
    function restrictNetwork(){
      var policy=document.createElement('meta');
      policy.httpEquiv='Content-Security-Policy';
      policy.content="connect-src 'self' https://api.formspark.io https://challenges.cloudflare.com; "+
        "img-src 'self' data: blob: https://challenges.cloudflare.com; "+
        "script-src-elem 'self' 'unsafe-inline' https://challenges.cloudflare.com; "+
        "frame-src 'self' https://www.google.com/maps https://challenges.cloudflare.com";
      document.head.appendChild(policy);
    }
    function stop(initial){
      if(blocked) return;
      blocked=true;
      // Only a refusal carried over from a previous page can be reversed here.
      var tagsLoaded=injected||!!window.gtmDataLayer;
      if(!initial||tagsLoaded) window.__ridgerGoogleStopped=true;
      if(id) window['ga-disable-'+id]=true;
      if(tagsLoaded) restrictNetwork();
      mute(window.dataLayer);
      mute(window.gtmDataLayer);
      configured=false;
    }
    function gtag(){if(!blocked) window.dataLayer.push(arguments);}
    function start(accepted){
      if(!id) return;
      window.dataLayer=window.dataLayer||[];
      window.gtag=gtag;
      if(!configured){
        gtag('consent','default',${JSON.stringify({ ...denied, region: EEA_UK_REGIONS })});
        gtag('consent','default',${JSON.stringify({ ...ch, region: ["CH"] })});
        gtag('consent','default',${JSON.stringify(granted)});
        gtag('set','ads_data_redaction',true);
      }
      if(accepted) gtag('consent','update',${JSON.stringify(granted)});
      if(!configured){
        gtag('js',new Date());
        gtag('config',id);
        configured=true;
      }
    }

    var events=['pointerdown','keydown','touchstart','scroll'];
    function inject(){
      pending=false;
      if(blocked||injected) return;
      if(refused(stored())) return stop();
      injected=true;
      var s=document.createElement('script');
      s.async=true;
      s.src='https://www.googletagmanager.com/gtag/js?id='+encodeURIComponent(id);
      if(nonce) s.nonce=nonce;
      (document.head||document.documentElement).appendChild(s);
    }
    function schedule(){
      if(blocked||pending||injected) return;
      pending=true;
      events.forEach(function(event){window.removeEventListener(event,schedule);});
      if(typeof window.requestIdleCallback==='function') window.requestIdleCallback(inject,{timeout:1000});
      else window.setTimeout(inject,1);
    }
    function arm(){
      if(blocked) return;
      events.forEach(function(event){window.addEventListener(event,schedule,{once:true,passive:true});});
      window.setTimeout(schedule,6000);
    }

    window.__ridgerGoogleConsent=function(choice){
      if(choice==='refused') return stop();
      if(window.__ridgerGoogleStopped) return;
      var resume=blocked;
      if(resume){
        blocked=false;
        if(id) window['ga-disable-'+id]=false;
        while(restore.length) restore.pop()();
      }
      start(true);
      if(resume&&id) schedule();
    };
    // Listen before the first read, including in GTM-only deployments. As
    // in the banner, re-read current storage instead of trusting a queued
    // event. Only a live change can use the mirror with cookies enabled.
    window.addEventListener('storage',function(event){
      if(event.key!==${key}) return;
      var value=stored(true);
      if(refused(value)) stop();
      else if(value==='accepted') window.__ridgerGoogleConsent('accepted');
    });
    window.addEventListener('pageshow',function(){
      if(refused(stored())) stop();
    });
    var c=stored();
    if(refused(c)) return stop(true);
    if(!id) return;
    start(c==='accepted');
    if(document.readyState==='complete') arm();
    else window.addEventListener('load',arm,{once:true});
  })();`;
}
