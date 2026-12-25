/** Sign-in helpers shared by the website and the app. */

export type Provider = "google" | "apple" | "phone";

/**
 * Whether a sign-in method is switched on in the Supabase project. Checking first avoids
 * sending the user to a raw error page. Unknown (network trouble) counts as on, so the
 * real error from Supabase is shown instead of a guess.
 */
export async function providerEnabled(url: string, anonKey: string, provider: Provider): Promise<boolean> {
  try {
    const res = await fetch(`${url}/auth/v1/settings`, { headers: { apikey: anonKey } });
    if (!res.ok) return true;
    const settings = (await res.json()) as { external?: Partial<Record<Provider, boolean>> };
    return settings.external?.[provider] !== false;
  } catch {
    return true;
  }
}

/** "98765 43210" or "+91 9876543210" → "+919876543210"; null if it is not an Indian mobile number. */
export function indianMobile(input: string): string | null {
  const digits = input.replace(/[\s-]/g, "").replace(/^(\+91|91(?=\d{10}$)|0)/, "");
  return /^[6-9]\d{9}$/.test(digits) ? `+91${digits}` : null;
}

/** A person's name with tidy spaces; null when it is too short, too long or not a name. */
export function personName(input: string): string | null {
  const name = input.trim().replace(/\s+/g, " ");
  return name.length >= 2 && name.length <= 60 && /^[\p{L}\p{M}][\p{L}\p{M} .'’-]*$/u.test(name) ? name : null;
}

/** Where to go after the login: only a page of this website, never another address. */
export const nextPage = (next: string | null | undefined): string => (next && /^\/(?![/\\])[^\\\s]*$/.test(next) ? next : "/");

/** Plans are deleted this many months after they were last planned (supabase/migrations/0002_accounts.sql). */
export const KEEP_MONTHS = 6;

/** Supabase's messages in plain words. */
export function loginError({ message, code = "" }: { message: string; code?: string }): string {
  const says = (words: RegExp) => words.test(code) || words.test(message);
  if (says(/invalid_credentials|invalid login credentials/i)) return "The email or password is not right. New here? Press Sign Up.";
  if (says(/already_exists|already registered/i)) return "This email already has an account. Press Login above.";
  if (says(/email_not_confirmed|email not confirmed/i)) return "Open the link we sent to your email first, then log in.";
  if (says(/rate_limit|rate limit|for security purposes/i)) return "Too many tries. Please wait a few minutes and try again.";
  if (says(/weak_password|password should/i)) return "Choose a stronger password: 8 characters or more, with letters and numbers.";
  if (says(/same_password/i)) return "This is your old password. Choose a new one.";
  if (says(/email_address_invalid|validate email|invalid format/i)) return "This email address does not look right. Please check it.";
  if (says(/signup_disabled|signups not allowed|provider_disabled/i)) return "New accounts are closed just now. Please try again later.";
  if (says(/failed to fetch|networkerror|load failed|fetch failed/i)) return "No connection to the login. Check your internet and try again.";
  if (says(/database error|unexpected_failure/i)) return "Your account could not be saved. Please try again in a minute.";
  return message || "Something went wrong. Please try again.";
}

export const notEnabled = (name: string) => `${name} login is not turned on yet. Enable it in Supabase → Authentication → Providers.`;
