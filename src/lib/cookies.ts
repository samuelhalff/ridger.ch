import { cookies } from "next/headers";
import { CONSENT_KEY, normaliseStoredConsent } from "./consent-mode";

export async function getConsentFromCookies(): Promise<"accepted" | "declined" | null> {
  try {
    const c = (await cookies()).get(CONSENT_KEY)?.value;
    const choice = normaliseStoredConsent(c);
    return choice === "refused" ? "declined" : choice;
  } catch {
    return null;
  }
}
